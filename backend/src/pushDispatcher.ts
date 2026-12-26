import type { Announcement, NotificationPrefs, UserProfile } from './types.ts';
import type { KadroDatabase } from './db.ts';
import { evaluateAnnouncementMatch } from './matchingEngine.ts';

export interface PushDispatchSummary {
  matchedSubscribers: number;
  skippedAlreadySent: number;
  skippedByPrefs: number;
  expoDelivered: number;
  localLogged: number;
}

function isExpoPushToken(token: string): boolean {
  return token.startsWith('ExponentPushToken[') || token.startsWith('ExpoPushToken[');
}

function parseMinutes(hhmm: string | undefined, fallbackMin: number): number {
  if (!hhmm) return fallbackMin;
  const m = hhmm.match(/^(\d{1,2}):(\d{2})$/);
  if (!m) return fallbackMin;
  return Number(m[1]) * 60 + Number(m[2]);
}

function isQuietHoursTurkey(prefs?: NotificationPrefs, now = new Date()): boolean {
  if (!prefs?.quietHoursEnabled) return false;
  // Türkiye saati (UTC+3)
  const trDate = new Date(now.getTime() + 3 * 60 * 60 * 1000);
  const currentMin = trDate.getUTCHours() * 60 + trDate.getUTCMinutes();
  const startMin = parseMinutes(prefs.quietStart, 23 * 60);
  const endMin = parseMinutes(prefs.quietEnd, 8 * 60);
  if (startMin === endMin) return false;
  if (startMin > endMin) {
    // Gece yarısını aşan aralık (örn. 23:00 -> 08:00)
    return currentMin >= startMin || currentMin < endMin;
  }
  return currentMin >= startMin && currentMin < endMin;
}

interface ExpoPushMessage {
  to: string;
  sound?: 'default' | null;
  title: string;
  body: string;
  channelId: string;
  priority: 'high' | 'default';
  data: Record<string, string>;
}

async function sendExpoPushBatch(
  db: KadroDatabase,
  messages: ExpoPushMessage[]
): Promise<number> {
  let delivered = 0;
  // Expo Push API tek istekte en fazla 100 mesaj kabul eder
  for (let i = 0; i < messages.length; i += 100) {
    const chunk = messages.slice(i, i + 100);
    try {
      const res = await fetch('https://exp.host/--/api/v2/push/send', {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          'Accept-Encoding': 'gzip, deflate',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(chunk),
      });
      if (!res.ok) continue;
      const json = (await res.json().catch(() => null)) as {
        data?: Array<{ status?: string; details?: { error?: string } }>;
      } | null;
      if (Array.isArray(json?.data)) {
        json.data.forEach((ticket, idx) => {
          const targetToken = chunk[idx]?.to;
          if (ticket.status === 'ok') {
            delivered += 1;
          } else if (ticket.details?.error === 'DeviceNotRegistered' && targetToken) {
            // Uygulamayı silmiş veya token'ı geçersizleşmiş cihazı temizle
            db.deletePushSubscription(targetToken);
          }
        });
      } else {
        delivered += chunk.length;
      }
    } catch {
      // Ağ hatasında diğer parçalara devam et
    }
  }
  return delivered;
}

/**
 * Yeni bir gerçek resmi ilan tespit edildiğinde kayıtlı tüm mobil cihazları
 * milimetrik eşleştirme motorundan geçirir; %100 uyumlu adaylara tekrar spam atmadan
 * Expo Push API (iOS APNs + Android FCM) üzerinden anında bildirim gönderir.
 */
export async function dispatchMatchingPushNotifications(
  db: KadroDatabase,
  announcement: Announcement
): Promise<PushDispatchSummary> {
  const subs = db.listPushSubscriptions();
  const matchedExpoMessages: ExpoPushMessage[] = [];
  const matchedAllTokens: string[] = [];
  let skippedAlreadySent = 0;
  let skippedByPrefs = 0;

  for (const sub of subs) {
    if (sub.prefs && sub.prefs.instantMatch === false) {
      skippedByPrefs += 1;
      continue;
    }

    const ev = evaluateAnnouncementMatch(announcement, sub.profile);
    if (ev.tier !== 'perfect') continue;

    if (db.hasPushBeenSent(sub.token, announcement.id)) {
      skippedAlreadySent += 1;
      continue;
    }

    matchedAllTokens.push(sub.token);

    if (isExpoPushToken(sub.token)) {
      const quiet = isQuietHoursTurkey(sub.prefs);
      const cityText =
        announcement.cities.length > 0 && announcement.cities[0] !== '81 İl'
          ? ` · ${announcement.cities[0]}`
          : '';
      matchedExpoMessages.push({
        to: sub.token,
        sound: quiet ? null : 'default',
        channelId: 'kadro-matches',
        priority: quiet ? 'default' : 'high',
        title: `⚡ Sana %100 Uygun İlan: ${announcement.institutionShort}`,
        body: `${announcement.title} (${announcement.quota} kontenjan${cityText}) · Son: ${announcement.deadlineDate}`,
        data: {
          announcementId: announcement.id,
          url: announcement.officialApplyUrl,
        },
      });
    }
  }

  const expoDelivered =
    matchedExpoMessages.length > 0 ? await sendExpoPushBatch(db, matchedExpoMessages) : 0;

  // Tekrar bildirim gitmemesi için tüm eşleşen cihazları işaretle
  for (const token of matchedAllTokens) {
    db.markPushSent(token, announcement.id);
  }

  return {
    matchedSubscribers: matchedAllTokens.length,
    skippedAlreadySent,
    skippedByPrefs,
    expoDelivered,
    localLogged: Math.max(0, matchedAllTokens.length - expoDelivered),
  };
}

/**
 * Kullanıcının telefonuna anlık push bağlantısını doğrulamak için tek seferlik test bildirimi gönderir.
 */
export async function sendTestPushToDevice(
  db: KadroDatabase,
  token: string,
  profile: UserProfile,
  announcements: Announcement[]
): Promise<{ ok: boolean; expoDelivered: boolean; reason?: string }> {
  if (!isExpoPushToken(token)) {
    return {
      ok: false,
      expoDelivered: false,
      reason: 'Geçerli bir iOS/Android Expo Push anahtarı bulunamadı (web tarayıcıda yalnızca uygulama içi bildirim çalışır).',
    };
  }

  const matched = announcements.find((a) => evaluateAnnouncementMatch(a, profile).tier === 'perfect');
  const msg: ExpoPushMessage = matched
    ? {
        to: token,
        sound: 'default',
        channelId: 'kadro-matches',
        priority: 'high',
        title: `🦉 Kadro Baykuşu Bildirimi Aktif!`,
        body: `Profiline %100 uyan örnek ilan: ${matched.institutionShort} — ${matched.title}. Yeni ilan açıldığında anında haber vereceğiz!`,
        data: { announcementId: matched.id },
      }
    : {
        to: token,
        sound: 'default',
        channelId: 'kadro-matches',
        priority: 'high',
        title: `🦉 Kadro Baykuşu Bildirimi Aktif!`,
        body: 'Resmî kaynaklar 10 dakikada bir taranıyor. Profiline %100 uyan yeni ilan açıldığı an telefonuna bildirim gelecek!',
        data: { announcementId: '' },
      };

  const delivered = await sendExpoPushBatch(db, [msg]);
  return {
    ok: delivered > 0,
    expoDelivered: delivered > 0,
    reason: delivered > 0 ? undefined : 'Expo Push servisi yanıt vermedi.',
  };
}
