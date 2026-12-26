import type { KadroDatabase, PendingAnnouncementRecord } from './db.ts';
import {
  buildLiveAnnouncementFromOfficialText,
  isTrustedTurkishPublicDomain,
} from './officialCrawler.ts';

export interface ScrapeDiscoveryResult {
  channelId: string;
  domain: string;
  fetchedLinks: number;
  queuedNewItems: number;
  note: string;
}

const RECRUITMENT_KEYWORDS = [
  'personel alım',
  'memur alım',
  'sözleşmeli personel',
  'işçi alım',
  'zabıt katibi',
  'mübaşir',
  'belediye',
  'valiliği',
  'kaymakamlığı',
  'sydv',
  'uzman yardımcısı',
  'kpss',
  'büro personeli',
  'ilanı',
];

function stripHtml(raw: string): string {
  return raw
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Bir resmi HTML veya RSS sayfasından kamu personel alımı içeren link & başlık çiftlerini ayıklar.
 */
export function extractOfficialRecruitmentEntries(
  html: string,
  baseUrl: string
): Array<{ title: string; url: string }> {
  const results: Array<{ title: string; url: string }> = [];
  const seen = new Set<string>();
  const anchorRegex = /<a\b[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi;
  let match: RegExpExecArray | null;

  while ((match = anchorRegex.exec(html)) !== null) {
    const rawHref = match[1].trim();
    const title = stripHtml(match[2]);
    if (title.length < 18 || title.length > 220) continue;

    const lower = title.toLocaleLowerCase('tr-TR');
    if (!RECRUITMENT_KEYWORDS.some((kw) => lower.includes(kw))) continue;

    try {
      const fullUrl = new URL(rawHref, baseUrl).toString();
      if (!isTrustedTurkishPublicDomain(fullUrl).ok) continue;
      if (seen.has(fullUrl)) continue;
      seen.add(fullUrl);
      results.push({ title, url: fullUrl });
    } catch {
      continue;
    }
    if (results.length >= 12) break;
  }

  return results;
}

const SCRAPE_TARGETS = [
  { id: 'resmigazete', domain: 'resmigazete.gov.tr', url: 'https://www.resmigazete.gov.tr' },
  { id: 'sbb', domain: 'kamuilan.sbb.gov.tr', url: 'https://kamuilan.sbb.gov.tr' },
  { id: 'ilangov', domain: 'ilan.gov.tr', url: 'https://www.ilan.gov.tr' },
  { id: 'adalet', domain: 'pgm.adalet.gov.tr', url: 'https://pgm.adalet.gov.tr' },
  { id: 'sydv', domain: 'vakifilan.aile.gov.tr', url: 'https://vakifilan.aile.gov.tr' },
];

/**
 * Canlı resmi devlet sayfalarına GET isteği atar, yeni kamu alım başlıklarını yakalar
 * ve duplicate kontrolü yaparak Admin Onay Kuyruğuna (pending_announcements) yazar.
 */
export async function runLiveHtmlScraperToQueue(
  db: KadroDatabase
): Promise<ScrapeDiscoveryResult[]> {
  const outputs: ScrapeDiscoveryResult[] = [];

  await Promise.all(
    SCRAPE_TARGETS.map(async (target) => {
      try {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 3800);
        const res = await fetch(target.url, {
          signal: controller.signal,
          headers: {
            'User-Agent': 'Mozilla/5.0 (compatible; KadroBaykusuBot/1.0)',
            Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
          },
        });
        clearTimeout(timer);

        if (!res.ok) {
          outputs.push({
            channelId: target.id,
            domain: target.domain,
            fetchedLinks: 0,
            queuedNewItems: 0,
            note: `HTTP ${res.status} döndü`,
          });
          return;
        }

        const html = await res.text();
        const entries = extractOfficialRecruitmentEntries(html, target.url);
        let queued = 0;

        for (const entry of entries) {
          if (db.hasPendingUrl(entry.url)) continue;
          const draft = buildLiveAnnouncementFromOfficialText({
            rawText: entry.title,
            officialUrl: entry.url,
          });
          const pendingRec: PendingAnnouncementRecord = {
            id: `pend-${Date.now()}-${Math.floor(Math.random() * 10000)}`,
            sourceChannel: target.domain,
            officialUrl: entry.url,
            rawText: entry.title,
            draftAnnouncement: draft,
            status: 'pending',
            createdAt: new Date().toISOString(),
          };
          db.insertPending(pendingRec);
          queued += 1;
        }

        outputs.push({
          channelId: target.id,
          domain: target.domain,
          fetchedLinks: entries.length,
          queuedNewItems: queued,
          note:
            entries.length > 0
              ? `${entries.length} aday başlık okundu, ${queued} yeni ilan onay kuyruğuna alındı.`
              : 'Sayfa erişilebilir (SPA/dinamik içerik — manuel veya resmi API eklemeye hazır).',
        });
      } catch {
        outputs.push({
          channelId: target.id,
          domain: target.domain,
          fetchedLinks: 0,
          queuedNewItems: 0,
          note: 'Zaman aşımı veya ağ koruması (sonraki taramada tekrar denenir).',
        });
      }
    })
  );

  return outputs;
}
