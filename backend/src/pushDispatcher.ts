import type { Announcement } from './types.ts';
import type { KadroDatabase } from './db.ts';
import { evaluateAnnouncementMatch } from './matchingEngine.ts';

export interface PushDispatchSummary {
  matchedSubscribers: number;
  expoDelivered: number;
  localLogged: number;
}

/**
 * Yeni bir resmi ilan yayınlandığında SQLite'da kayıtlı tüm push abonelerini
 * milimetrik eşleştirme motorundan geçirir; %100 uyumlu adaylara Expo Push API üzerinden bildirim gönderir.
 */
export async function dispatchMatchingPushNotifications(
  db: KadroDatabase,
  announcement: Announcement
): Promise<PushDispatchSummary> {
  const subs = db.listPushSubscriptions();
  const matchedTokens: string[] = [];

  for (const sub of subs) {
    const ev = evaluateAnnouncementMatch(announcement, sub.profile);
    if (ev.tier === 'perfect') {
      matchedTokens.push(sub.token);
    }
  }

  const expoTokens = matchedTokens.filter(
    (t) => t.startsWith('ExponentPushToken[') || t.startsWith('ExpoPushToken[')
  );
  let expoDelivered = 0;

  if (expoTokens.length > 0) {
    try {
      const messages = expoTokens.map((to) => ({
        to,
        sound: 'default',
        title: `⚡ Yeni Uygun İlan (${announcement.quota} Kontenjan): ${announcement.institutionShort}`,
        body: `${announcement.title} • Son başvuru: ${announcement.deadlineDate}. Detaylar ve resmi başvuru için dokun!`,
        data: { announcementId: announcement.id },
      }));
      const res = await fetch('https://exp.host/--/api/v2/push/send', {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(messages),
      });
      if (res.ok) expoDelivered = expoTokens.length;
    } catch {
      // Ağ hatasında sessizce loglanır
    }
  }

  return {
    matchedSubscribers: matchedTokens.length,
    expoDelivered,
    localLogged: matchedTokens.length - expoDelivered,
  };
}
