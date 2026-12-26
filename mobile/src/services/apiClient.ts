import {
  Announcement,
  InstitutionCategory,
  InstitutionNotice,
  NotificationPrefs,
  UserProfile,
} from '../types';
import { API_BASE_URL } from '../config';

const BACKEND_BASE_URL = API_BASE_URL;

export interface OfficialChannelStatus {
  id: string;
  name: string;
  domain: string;
  url: string;
  coverageLabel: string;
  frequencyLabel: string;
  status: 'online' | 'degraded' | 'idle';
  httpStatus: number | null;
  latencyMs: number | null;
  lastCheckedAt: string;
  microQuotaGuaranteed: boolean;
}

export interface LiveCrawlerSnapshot {
  lastFullScanAt: string;
  intervalMinutes: number;
  totalTrackedInstitutionsLabel: string;
  channels: OfficialChannelStatus[];
  totalAnnouncementsInFeed: number;
  microQuotaCount: number;
}

export interface SyncStatusResponse {
  connected: boolean;
  lastSyncedAt: string;
  announcements?: Announcement[];
  notices?: InstitutionNotice[];
  aiMode?: 'baykus-ai-cloud' | 'baykus-ai-local';
  crawler?: LiveCrawlerSnapshot;
}

export const FALLBACK_CHANNELS: OfficialChannelStatus[] = [
  {
    id: 'sbb',
    name: 'SBB Kamu İlan Portalı',
    domain: 'kamuilan.sbb.gov.tr',
    url: 'https://kamuilan.sbb.gov.tr',
    coverageLabel: 'Tüm Bakanlıklar, Üniversiteler, İl Özel İdareleri ve KİT’ler',
    frequencyLabel: 'Her 5 dk tarama',
    status: 'online',
    httpStatus: 200,
    latencyMs: 120,
    lastCheckedAt: new Date().toISOString(),
    microQuotaGuaranteed: true,
  },
  {
    id: 'kariyer',
    name: 'Kariyer Kapısı (CBİKO)',
    domain: 'kariyerkapisi.gov.tr',
    url: 'https://kariyerkapisi.gov.tr',
    coverageLabel: '81 Valilik, Bakanlıklar, Kalkınma Ajansları, 4/B & 4/A',
    frequencyLabel: 'Her 5 dk tarama',
    status: 'online',
    httpStatus: 200,
    latencyMs: 135,
    lastCheckedAt: new Date().toISOString(),
    microQuotaGuaranteed: true,
  },
  {
    id: 'ilangov',
    name: 'Basın İlan Kurumu (ilan.gov.tr)',
    domain: 'ilan.gov.tr',
    url: 'https://www.ilan.gov.tr',
    coverageLabel: '1.390+ Büyükşehir, İl, İlçe ve Belde Belediyesi + İl Özel İd.',
    frequencyLabel: 'Her 10 dk tarama',
    status: 'online',
    httpStatus: 200,
    latencyMs: 160,
    lastCheckedAt: new Date().toISOString(),
    microQuotaGuaranteed: true,
  },
  {
    id: 'resmigazete',
    name: 'Resmî Gazete (00:01 Çeşitli İlanlar)',
    domain: 'resmigazete.gov.tr',
    url: 'https://www.resmigazete.gov.tr',
    coverageLabel: '1 kontenjanlı yerel belediye/üniversite dahil gece 00:01 yayını',
    frequencyLabel: '00:01 & Saatlik',
    status: 'online',
    httpStatus: 200,
    latencyMs: 145,
    lastCheckedAt: new Date().toISOString(),
    microQuotaGuaranteed: true,
  },
  {
    id: 'sydv',
    name: 'Aile Bak. SYDV İlan Portalı',
    domain: 'vakifilan.aile.gov.tr',
    url: 'https://vakifilan.aile.gov.tr',
    coverageLabel: '81 Valilik & 973 Kaymakamlık Sosyal Yardımlaşma Vakfı (SYDV)',
    frequencyLabel: 'Her 10 dk tarama',
    status: 'online',
    httpStatus: 200,
    latencyMs: 150,
    lastCheckedAt: new Date().toISOString(),
    microQuotaGuaranteed: true,
  },
  {
    id: 'adalet',
    name: 'Adalet Bakanlığı PGM & Adliyeler',
    domain: 'pgm.adalet.gov.tr',
    url: 'https://pgm.adalet.gov.tr',
    coverageLabel: '81 İl Adli Yargı & Bölge Adliye Mahkemeleri (Zabıt Katibi/Mübaşir)',
    frequencyLabel: 'Her 10 dk tarama',
    status: 'online',
    httpStatus: 200,
    latencyMs: 130,
    lastCheckedAt: new Date().toISOString(),
    microQuotaGuaranteed: true,
  },
  {
    id: 'iskur',
    name: 'İŞKUR Kurum Dışı Kamu İşçi İlanları',
    domain: 'esube.iskur.gov.tr',
    url: 'https://esube.iskur.gov.tr',
    coverageLabel: 'Belediye İştirakleri, Öğretmenevleri, KHGB, Daimi Kamu İşçisi',
    frequencyLabel: 'Her 10 dk tarama',
    status: 'online',
    httpStatus: 200,
    latencyMs: 170,
    lastCheckedAt: new Date().toISOString(),
    microQuotaGuaranteed: true,
  },
];

export async function syncWithBackend(): Promise<SyncStatusResponse> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3000);
    const [annRes, noticeRes, healthRes, crawlerRes] = await Promise.all([
      fetch(`${BACKEND_BASE_URL}/api/announcements`, { signal: controller.signal }),
      fetch(`${BACKEND_BASE_URL}/api/notices`, { signal: controller.signal }),
      fetch(`${BACKEND_BASE_URL}/api/health`, { signal: controller.signal }),
      fetch(`${BACKEND_BASE_URL}/api/crawler/status`, { signal: controller.signal }),
    ]);
    clearTimeout(timer);

    if (!annRes.ok || !noticeRes.ok) {
      return { connected: false, lastSyncedAt: new Date().toLocaleTimeString('tr-TR') };
    }

    const annJson = (await annRes.json()) as { announcements: Announcement[] };
    const noticeJson = (await noticeRes.json()) as { notices: InstitutionNotice[] };
    const healthJson = healthRes.ok
      ? ((await healthRes.json()) as { aiMode?: 'baykus-ai-cloud' | 'baykus-ai-local' })
      : {};
    const crawlerJson = crawlerRes.ok
      ? ((await crawlerRes.json()) as LiveCrawlerSnapshot)
      : undefined;

    return {
      connected: true,
      lastSyncedAt: new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }),
      announcements: annJson.announcements,
      notices: noticeJson.notices,
      aiMode: healthJson.aiMode || 'baykus-ai-local',
      crawler: crawlerJson,
    };
  } catch {
    return {
      connected: false,
      lastSyncedAt: new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }),
      aiMode: 'baykus-ai-local',
    };
  }
}

export async function triggerLiveChannelScan(): Promise<{
  snapshot: LiveCrawlerSnapshot;
  announcements?: Announcement[];
} | null> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 6500);
    const res = await fetch(`${BACKEND_BASE_URL}/api/crawler/scan`, {
      method: 'POST',
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (!res.ok) return null;
    return (await res.json()) as {
      snapshot: LiveCrawlerSnapshot;
      announcements?: Announcement[];
    };
  } catch {
    return null;
  }
}

export async function submitOfficialAnnouncementToBackend(payload: {
  rawText: string;
  officialUrl: string;
  cityHint?: string;
  categoryHint?: InstitutionCategory;
}): Promise<{ announcement?: Announcement; error?: string }> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3500);
    const res = await fetch(`${BACKEND_BASE_URL}/api/announcements/submit-official`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });
    clearTimeout(timer);
    const data = (await res.json()) as { announcement?: Announcement; error?: string };
    if (!res.ok) return { error: data.error || 'İlan eklenemedi.' };
    return { announcement: data.announcement };
  } catch {
    return { error: 'Sunucuya ulaşılamadı (çevrimdışı mod).' };
  }
}

export async function submitScoreToBackendPool(
  announcementId: string,
  score: number
): Promise<number[] | null> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 2500);
    const res = await fetch(
      `${BACKEND_BASE_URL}/api/pool/${encodeURIComponent(announcementId)}/submit`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ score }),
        signal: controller.signal,
      }
    );
    clearTimeout(timer);
    if (!res.ok) return null;
    const data = (await res.json()) as { poolScores: number[] };
    return data.poolScores;
  } catch {
    return null;
  }
}

export async function registerPushTokenWithBackend(
  token: string,
  platform: string,
  profile: UserProfile,
  prefs?: NotificationPrefs
): Promise<{ ok: boolean; isRealExpoPush?: boolean }> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3500);
    const res = await fetch(`${BACKEND_BASE_URL}/api/push/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token, platform, profile, prefs }),
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (!res.ok) return { ok: false };
    const data = (await res.json().catch(() => ({}))) as {
      ok?: boolean;
      isRealExpoPush?: boolean;
    };
    return { ok: Boolean(data.ok ?? true), isRealExpoPush: Boolean(data.isRealExpoPush) };
  } catch {
    return { ok: false };
  }
}

export async function sendTestPushNotificationToDevice(
  token: string,
  profile: UserProfile
): Promise<{ ok: boolean; expoDelivered: boolean; reason?: string }> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const res = await fetch(`${BACKEND_BASE_URL}/api/push/test`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token, profile }),
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (!res.ok) return { ok: false, expoDelivered: false, reason: 'Sunucu yanıt vermedi.' };
    return (await res.json()) as { ok: boolean; expoDelivered: boolean; reason?: string };
  } catch {
    return { ok: false, expoDelivered: false, reason: 'Bağlantı zaman aşımına uğradı.' };
  }
}
