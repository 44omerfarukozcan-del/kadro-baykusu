import { Linking, Platform, Share } from 'react-native';
import { Announcement, InstitutionNotice } from '../types';

export interface CalendarEventInput {
  uid: string;
  title: string;
  dateIso: string; // YYYY-MM-DD
  startTime?: string; // HH:mm
  endTime?: string; // HH:mm
  description: string;
  url?: string;
  alarmMinutesBefore?: number[]; // örn. [2880, 360] => 48 saat & 6 saat önce
}

function toIcsStamp(dateIso: string, hhmm = '09:00'): string {
  const [h = '09', m = '00'] = hhmm.split(':');
  return `${dateIso.replace(/-/g, '')}T${h.padStart(2, '0')}${m.padStart(2, '0')}00`;
}

function escapeIcsText(str: string): string {
  return str
    .replace(/\\/g, '\\\\')
    .replace(/\n/g, '\\n')
    .replace(/,/g, '\\,')
    .replace(/;/g, '\\;');
}

function buildVEventBlock(ev: CalendarEventInput): string {
  const dtStart = toIcsStamp(ev.dateIso, ev.startTime || '09:00');
  const dtEnd = toIcsStamp(ev.dateIso, ev.endTime || '17:00');
  const alarms = (ev.alarmMinutesBefore || [2880, 360]).map((mins) =>
    [
      'BEGIN:VALARM',
      `TRIGGER:-PT${mins}M`,
      'ACTION:DISPLAY',
      `DESCRIPTION:${escapeIcsText(`Kadro Baykuşu Hatırlatma: ${ev.title}`)}`,
      'END:VALARM',
    ].join('\r\n')
  );

  const lines = [
    'BEGIN:VEVENT',
    `UID:${ev.uid}@kadrobaykusu.app`,
    `DTSTART:${dtStart}`,
    `DTEND:${dtEnd}`,
    `SUMMARY:${escapeIcsText(ev.title)}`,
    `DESCRIPTION:${escapeIcsText(ev.description)}`,
  ];
  if (ev.url) lines.push(`URL:${ev.url}`);
  lines.push(...alarms, 'END:VEVENT');
  return lines.join('\r\n');
}

export function buildIcsCalendarFile(events: CalendarEventInput[]): string {
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'CALSCALE:GREGORIAN',
    'PRODID:-//KadroBaykusu//KPSS Akilli Takvim//TR',
    ...events.map(buildVEventBlock),
    'END:VCALENDAR',
  ].join('\r\n');
}

function triggerWebIcsDownload(icsContent: string, fileName: string) {
  if (typeof document === 'undefined') return;
  const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function addEventToCalendar(ev: CalendarEventInput): Promise<string> {
  if (Platform.OS === 'web') {
    const ics = buildIcsCalendarFile([ev]);
    const safeName = ev.uid.replace(/[^a-zA-Z0-9_-]/g, '_');
    triggerWebIcsDownload(ics, `KadroBaykusu-${safeName}.ics`);
    return `Takvime eklendi (.ics indirildi): ${ev.title}`;
  }

  const dtStart = toIcsStamp(ev.dateIso, ev.startTime || '09:00');
  const dtEnd = toIcsStamp(ev.dateIso, ev.endTime || '17:00');
  const gcalUrl =
    `https://calendar.google.com/calendar/render?action=TEMPLATE` +
    `&text=${encodeURIComponent(ev.title)}` +
    `&dates=${dtStart}/${dtEnd}` +
    `&details=${encodeURIComponent(ev.description)}`;

  try {
    await Linking.openURL(gcalUrl);
    return `Google Takvim hatırlatıcısı açıldı: ${ev.title}`;
  } catch {
    await Share.share({
      title: ev.title,
      message: `${ev.title}\nTarih: ${ev.dateIso} ${ev.startTime || '09:00'}\n${ev.description}`,
    });
    return `Takvim bilgisi paylaşıldı: ${ev.title}`;
  }
}

export async function addAnnouncementToCalendar(ann: Announcement): Promise<string> {
  return addEventToCalendar({
    uid: `ilan-${ann.id}`,
    title: `KPSS Son Başvuru: ${ann.institutionShort} — ${ann.title}`,
    dateIso: ann.deadlineDate,
    startTime: '09:00',
    endTime: ann.deadlineTime || '17:00',
    description: `Resmi Başvuru: ${ann.officialApplyUrl}\nStatü: ${ann.statusType}\nKontenjan: ${ann.quota}\nKadro Baykuşu 48 saat & 6 saat erken alarmlı hatırlatıcı.`,
    url: ann.officialApplyUrl,
    alarmMinutesBefore: [2880, 360],
  });
}

export async function addMilestoneToCalendar(milestone: {
  title: string;
  date: string;
  tag: string;
}): Promise<string> {
  return addEventToCalendar({
    uid: `takvim-${milestone.date}-${milestone.tag}`,
    title: `KPSS Takvimi: ${milestone.title}`,
    dateIso: milestone.date,
    startTime: '09:00',
    endTime: '12:00',
    description: `Kategori: ${milestone.tag}\nKadro Baykuşu Sınav & Atama Takvimi (7 gün & 1 gün erken alarmlı).`,
    alarmMinutesBefore: [10080, 1440],
  });
}

export async function addTrackedProcessToCalendar(
  ann: Announcement,
  stageLabel: string
): Promise<string> {
  return addEventToCalendar({
    uid: `surec-${ann.id}-${Date.now()}`,
    title: `Başvuru Takibi (${stageLabel}): ${ann.institutionShort}`,
    dateIso: ann.deadlineDate,
    startTime: '10:00',
    endTime: '11:00',
    description: `${ann.title}\nMevcut Aşama: ${stageLabel}\nKurum Duyurularını Kontrol Et: ${ann.officialPdfUrl}`,
    url: ann.officialPdfUrl,
    alarmMinutesBefore: [1440, 120],
  });
}

export async function addNoticeToCalendar(notice: InstitutionNotice): Promise<string> {
  const targetDate = new Date();
  targetDate.setDate(targetDate.getDate() + (notice.deadlineDays || 2));
  const dateIso = targetDate.toISOString().slice(0, 10);
  return addEventToCalendar({
    uid: `duyuru-${notice.id}`,
    title: `Kurum Duyurusu (${notice.noticeType.toUpperCase()}): ${notice.institution}`,
    dateIso,
    startTime: '09:30',
    endTime: '12:00',
    description: `${notice.title}\n${notice.body}\nResmi Link: ${notice.officialUrl}`,
    url: notice.officialUrl,
    alarmMinutesBefore: [1440, 180],
  });
}

export async function exportBulkDeadlinesToCalendar(
  announcements: Announcement[],
  milestones: Array<{ title: string; date: string; tag: string }>
): Promise<string> {
  const events: CalendarEventInput[] = [
    ...announcements.map((ann) => ({
      uid: `bulk-ilan-${ann.id}`,
      title: `KPSS Son Başvuru: ${ann.institutionShort} (${ann.quota} Kadro)`,
      dateIso: ann.deadlineDate,
      startTime: '09:00',
      endTime: '17:00',
      description: `${ann.title}\nResmi Link: ${ann.officialApplyUrl}`,
      url: ann.officialApplyUrl,
      alarmMinutesBefore: [2880, 360],
    })),
    ...milestones.map((m) => ({
      uid: `bulk-ms-${m.date}-${m.tag}`,
      title: `KPSS Takvim: ${m.title}`,
      dateIso: m.date,
      startTime: '09:00',
      endTime: '12:00',
      description: `Kategori: ${m.tag}`,
      alarmMinutesBefore: [10080, 1440],
    })),
  ];

  if (Platform.OS === 'web') {
    const ics = buildIcsCalendarFile(events);
    triggerWebIcsDownload(ics, 'KadroBaykusu-Tum-KPSS-Takvimi.ics');
    return `${events.length} ilan ve sınav tarihi tek .ics takvim paketi olarak indirildi!`;
  }

  await Share.share({
    title: 'Kadro Baykuşu Toplu KPSS Takvimi',
    message: events
      .slice(0, 10)
      .map((e) => `• ${e.dateIso}: ${e.title}`)
      .join('\n'),
  });
  return `${events.length} etkinlik takvim özeti olarak paylaşıldı!`;
}
