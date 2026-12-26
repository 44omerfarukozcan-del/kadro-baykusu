import crypto from 'node:crypto';
import type { Announcement, InstitutionCategory, ScoreType, StatusCode } from './types.ts';

const TURKISH_MONTHS: Record<string, number> = {
  ocak: 1,
  subat: 2,
  şubat: 2,
  mart: 3,
  nisan: 4,
  mayis: 5,
  mayıs: 5,
  haziran: 6,
  temmuz: 7,
  agustos: 8,
  ağustos: 8,
  eylul: 9,
  eylül: 9,
  ekim: 10,
  kasim: 11,
  kasım: 11,
  aralik: 12,
  aralık: 12,
};

const TR_CITIES = [
  'Adana', 'Adıyaman', 'Afyonkarahisar', 'Ağrı', 'Aksaray', 'Amasya', 'Ankara', 'Antalya',
  'Ardahan', 'Artvin', 'Aydın', 'Balıkesir', 'Bartın', 'Batman', 'Bayburt', 'Bilecik',
  'Bingöl', 'Bitlis', 'Bolu', 'Burdur', 'Bursa', 'Çanakkale', 'Çankırı', 'Çorum',
  'Denizli', 'Diyarbakır', 'Düzce', 'Edirne', 'Elazığ', 'Erzincan', 'Erzurum', 'Eskişehir',
  'Gaziantep', 'Giresun', 'Gümüşhane', 'Hakkari', 'Hatay', 'Iğdır', 'Isparta', 'İstanbul',
  'İzmir', 'Kahramanmaraş', 'Karabük', 'Karaman', 'Kars', 'Kastamonu', 'Kayseri', 'Kırıkkale',
  'Kırklareli', 'Kırşehir', 'Kilis', 'Kocaeli', 'Konya', 'Kütahya', 'Malatya', 'Manisa',
  'Mardin', 'Mersin', 'Muğla', 'Muş', 'Nevşehir', 'Niğde', 'Ordu', 'Osmaniye', 'Rize',
  'Sakarya', 'Samsun', 'Siirt', 'Sinop', 'Sivas', 'Şanlıurfa', 'Şırnak', 'Tekirdağ',
  'Tokat', 'Trabzon', 'Tunceli', 'Uşak', 'Van', 'Yalova', 'Yozgat', 'Zonguldak',
];

function getTodayTurkeyIso(): string {
  // UTC+3 (Türkiye saati) YYYY-MM-DD
  const trNow = new Date(Date.now() + 3 * 60 * 60 * 1000);
  return trNow.toISOString().slice(0, 10);
}

function toTitleCaseTr(str: string): string {
  const lower = str.toLocaleLowerCase('tr-TR').replace(/\s+/g, ' ').trim();
  const keepLower = new Set(['ve', 'ile', 'veya', 'için', 'de', 'da']);
  return lower
    .split(' ')
    .map((word, idx) => {
      if (!word) return '';
      if (idx > 0 && keepLower.has(word)) return word;
      if (word === 't.c.' || word === 'kpss' || word === 'vhki' || word === 'dhmi' || word === 'ogm') {
        return word.toLocaleUpperCase('tr-TR');
      }
      return word[0].toLocaleUpperCase('tr-TR') + word.slice(1);
    })
    .join(' ');
}

function decodeHtmlEntities(text: string): string {
  return text
    .replace(/&amp;/g, '&')
    .replace(/&nbsp;/g, ' ')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/\s+/g, ' ')
    .trim();
}

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

/**
 * SBB tarih aralığı (örn. "24 Aralık - 7 Ocak" veya "30 Aralık - 6 Ocak" veya "29 Mart - 2 Nisan")
 * -> { startIso, endIso } (Yıl geçişini otomatik doğru hesaplar)
 */
export function parseSbbDateRange(
  dateRange: string,
  referenceIso = getTodayTurkeyIso()
): { publishDate: string; deadlineDate: string } | null {
  const [refYear, refMonth] = referenceIso.split('-').map(Number);
  const parts = dateRange
    .replace(/–|—/g, '-')
    .split('-')
    .map((s) => s.trim())
    .filter(Boolean);
  if (parts.length < 2) return null;

  const parseSingle = (part: string): { day: number; month: number } | null => {
    const m = part.match(/(\d{1,2})\s+([A-Za-zÇĞİÖŞÜçğıöşü]+)/);
    if (!m) return null;
    const day = Number(m[1]);
    const monthKey = m[2].toLocaleLowerCase('tr-TR');
    const month = TURKISH_MONTHS[monthKey];
    if (!month || day < 1 || day > 31) return null;
    return { day, month };
  };

  const start = parseSingle(parts[0]);
  const end = parseSingle(parts[1]);
  if (!start || !end) return null;

  // Başlangıç yılı: şu an Aralık'tayız ve başlangıç Ocak-Haziran ise gelecek yıl; aksi halde bu yıl
  let startYear = refYear;
  if (refMonth >= 11 && start.month <= 6) {
    startYear = refYear + 1;
  } else if (refMonth <= 2 && start.month >= 11) {
    startYear = refYear - 1;
  }
  let endYear = startYear;
  if (end.month < start.month) {
    endYear = startYear + 1;
  }

  return {
    publishDate: `${startYear}-${pad2(start.month)}-${pad2(start.day)}`,
    deadlineDate: `${endYear}-${pad2(end.month)}-${pad2(end.day)}`,
  };
}

function detectCities(text: string): string[] {
  const norm = text.toLocaleLowerCase('tr-TR');
  const found: string[] = [];
  for (const city of TR_CITIES) {
    const cLow = city.toLocaleLowerCase('tr-TR');
    if (norm.includes(cLow)) {
      found.push(city);
    }
  }
  if (found.length > 0) return [...new Set(found)];
  if (/bakanlığ|genel müdürlüğ|başkanlığ|emniyet|savunma|diyanet|orman|sağlık/i.test(norm)) {
    return ['Ankara', '81 İl'];
  }
  return ['Türkiye Geneli'];
}

function inferCategory(inst: string, title: string): InstitutionCategory {
  const hay = `${inst} ${title}`.toLocaleLowerCase('tr-TR');
  if (/belediye/i.test(hay)) return 'belediye';
  if (/üniversite|rektörlü/i.test(hay)) return 'universite';
  if (/adliye|adalet bakan|mahkeme|savcılık|ceza ve tevkif/i.test(hay)) return 'adliye';
  if (/valili|kaymakam|sydv|sosyal yardımlaşma/i.test(hay)) return 'valilik';
  if (/il özel idare/i.test(hay)) return 'il_ozel_idare';
  if (/dhmi|devlet hava|tcdd|teiaş|eüaş|botaş|tmo|çaykur|ptt|eti maden/i.test(hay)) {
    return 'kit_kurum';
  }
  if (/bakanlığ|genel müdürlüğ|başkanlığ|kurumu/i.test(hay)) return 'bakanlik';
  return 'kit_kurum';
}

function extractQuota(title: string): number {
  const m = title.match(/\b(\d{1,5})\s+(?:adet\s+)?(?:sözleşmeli|sürekli|kadrolu|personel|memur|işçi|müfettiş|uzman|denetçi|kontrolör|komiser|mühendis|veri|muhasebeci|destek|bilişim|gemi|içişleri|çevre|hazine|vergi|diyanet|din|stajyer)/i);
  if (m) return Math.max(1, Number(m[1]));
  const leading = title.match(/^(\d{1,5})\b/);
  if (leading) return Math.max(1, Number(leading[1]));
  return 1;
}

function shortenInstitution(raw: string): string {
  const t = toTitleCaseTr(raw)
    .replace(/Genel Müdürlüğü$/i, 'GM')
    .replace(/Rektörlüğü$/i, '')
    .replace(/Başkanlığı$/i, 'Bşk.')
    .trim();
  return t.length > 34 ? `${t.slice(0, 32).trim()}…` : t;
}

function classifyAnnouncementDetails(inst: string, rawTitle: string): {
  statusType: string;
  statusCode: StatusCode;
  eduReq: 'ortaogretim' | 'onlisans' | 'lisans';
  allowsHigherEdu: boolean;
  acceptedDeptCodes: string[];
  qualCodes: string[];
  scoreType: ScoreType;
  minScore: number;
  interview: boolean;
  maxAge: number | null;
  officialApplyUrl: string;
  salaryMinNet: number;
  salaryMaxNet: number;
} {
  const hay = `${inst} ${rawTitle}`.toLocaleLowerCase('tr-TR');

  // 1) Sürekli İşçi / İŞKUR
  if (/sürekli işçi|daimi işçi|işçi al/i.test(hay)) {
    return {
      statusType: 'Daimi Kamu İşçisi (İŞKUR)',
      statusCode: 'iskur',
      eduReq: 'ortaogretim',
      allowsHigherEdu: true,
      acceptedDeptCodes: ['ANY'],
      qualCodes: ['İŞKUR'],
      scoreType: 'KPSS_SIZ',
      minScore: 0,
      interview: false,
      maxAge: 40,
      officialApplyUrl: 'https://esube.iskur.gov.tr',
      salaryMinNet: 44000,
      salaryMaxNet: 52000,
    };
  }

  // 2) A Grubu Kariyer (Müfettiş, Uzman Yrd., Denetçi, Kontrolör, Kaymakam)
  if (/müfettiş|uzman yard|uzmanı yard|denetçi|kontrolör|kaymakam|hava trafik/i.test(hay)) {
    return {
      statusType: 'A Grubu Kariyer (4/A)',
      statusCode: 'a_grubu',
      eduReq: 'lisans',
      allowsHigherEdu: false,
      acceptedDeptCodes: ['4001', '4431', '4421', '4459', '4429', '4419'],
      qualCodes: ['4001', 'A-Grubu'],
      scoreType: 'P48',
      minScore: 75,
      interview: true,
      maxAge: 35,
      officialApplyUrl: 'https://kariyerkapisi.gov.tr',
      salaryMinNet: 64000,
      salaryMaxNet: 78000,
    };
  }

  // 3) Sözleşmeli Bilişim / Mühendis / Subay / Komiser
  if (/bilişim personeli|mühendis|subay|komiser|avukat|doktor|akademik|öğretim/i.test(hay)) {
    const isBilisim = /bilişim|mühendis/i.test(hay);
    return {
      statusType: /sözleşmeli/i.test(hay) ? '4/B Sözleşmeli (Lisans)' : '4/A Kadrolu (Lisans)',
      statusCode: /sözleşmeli/i.test(hay) ? '4b' : '4a',
      eduReq: 'lisans',
      allowsHigherEdu: false,
      acceptedDeptCodes: isBilisim ? ['4531', '4611', '4001'] : ['4001'],
      qualCodes: isBilisim ? ['4531', '4001'] : ['4001'],
      scoreType: 'P3',
      minScore: 70,
      interview: true,
      maxAge: 35,
      officialApplyUrl: 'https://kariyerkapisi.gov.tr',
      salaryMinNet: isBilisim ? 68000 : 54000,
      salaryMaxNet: isBilisim ? 95000 : 66000,
    };
  }

  // 4) Uzman Erbaş / Sözleşmeli Er / Destek Personeli / Gemi Adamı
  if (/uzman erbaş|sözleşmeli er|destek personeli|gemi adamı|koruma ve güvenlik|temizlik|şoför/i.test(hay)) {
    return {
      statusType: /sözleşmeli/i.test(hay) ? '4/B Sözleşmeli' : 'Kamu Personeli',
      statusCode: '4b',
      eduReq: 'ortaogretim',
      allowsHigherEdu: true,
      acceptedDeptCodes: ['ANY'],
      qualCodes: ['2001'],
      scoreType: /erbaş|sözleşmeli er/i.test(hay) ? 'KPSS_SIZ' : 'P94',
      minScore: /erbaş|sözleşmeli er/i.test(hay) ? 0 : 60,
      interview: /erbaş|sözleşmeli er/i.test(hay),
      maxAge: 35,
      officialApplyUrl: /savunma/i.test(hay)
        ? 'https://personeltemin.msb.gov.tr'
        : 'https://kariyerkapisi.gov.tr',
      salaryMinNet: 46000,
      salaryMaxNet: 55000,
    };
  }

  // 5) VHKİ / Muhasebeci / 4-A Memur
  if (/veri hazırlama|vhki|muhasebeci|memur|zabıt|tahsildar|itfaiye|zabıta/i.test(hay)) {
    return {
      statusType: '4/A Kadrolu Memur',
      statusCode: '4a',
      eduReq: 'lisans',
      allowsHigherEdu: false,
      acceptedDeptCodes: ['4001', '4431', '4421', '4459', '4429'],
      qualCodes: ['4001'],
      scoreType: 'P3',
      minScore: 70,
      interview: true,
      maxAge: 35,
      officialApplyUrl: 'https://kariyerkapisi.gov.tr',
      salaryMinNet: 50000,
      salaryMaxNet: 58000,
    };
  }

  // 6) Çoklu Kadrolu Sözleşmeli Personel (Üniversiteler, Bakanlıklar, DHMİ, OGM vb.)
  // Bu ilanların tek PDF'i içinde Lise + Önlisans + Lisans kadroları birlikte yer alır.
  const isKit = /dhmi|devlet hava|tcdd|teiaş|botaş/i.test(hay);
  return {
    statusType: isKit ? '399 KİT / Sözleşmeli' : '4/B Sözleşmeli (Çoklu Kadro)',
    statusCode: isKit ? '4a' : '4b',
    eduReq: 'ortaogretim',
    allowsHigherEdu: true,
    acceptedDeptCodes: ['ANY'],
    qualCodes: ['2001', '3001', '4001'],
    scoreType: 'P3',
    minScore: 60,
    interview: false,
    maxAge: 35,
    officialApplyUrl: 'https://kariyerkapisi.gov.tr',
    salaryMinNet: isKit ? 58000 : 47000,
    salaryMaxNet: isKit ? 69000 : 56000,
  };
}

/**
 * 1) T.C. Cumhurbaşkanlığı Strateji ve Bütçe Başkanlığı (kamuilan.sbb.gov.tr)
 *    Resmî Kamu İlanları Portalından CANLI, BUGÜN AÇIK gerçek ilanları çeker.
 */
export async function fetchLiveSbbAnnouncements(limit = 60): Promise<Announcement[]> {
  const todayIso = getTodayTurkeyIso();
  const res = await fetch('https://kamuilan.sbb.gov.tr/', {
    headers: {
      'User-Agent':
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
      'Accept-Language': 'tr-TR,tr;q=0.9',
    },
    signal: AbortSignal.timeout(12000),
  });
  if (!res.ok) {
    throw new Error(`kamuilan.sbb.gov.tr HTTP ${res.status}`);
  }
  const html = await res.text();

  const cardRegex =
    /<a[^>]*href=['"](ilanDetay\.aspx\?kod=[^'"]+)['"][^>]*>([\s\S]*?)<\/a>/gi;

  const results: Announcement[] = [];
  const seenKeys = new Set<string>();

  for (const m of html.matchAll(cardRegex)) {
    const rawHref = m[1].replace(/&amp;/g, '&');
    const kodMatch = rawHref.match(/kod=([^&]+)/i);
    const encodedKod = kodMatch ? kodMatch[1] : '';
    const inner = m[2];
    const spans = [...inner.matchAll(/<span[^>]*>([\s\S]*?)<\/span>/gi)].map((s) =>
      decodeHtmlEntities(s[1].replace(/<[^>]+>/g, ' '))
    );
    if (spans.length < 3) continue;

    const rawInst = spans[0];
    const rawTitle = spans[1];
    const rawDateRange = spans[2];
    if (!rawInst || !rawTitle || !rawDateRange) continue;

    const dedupKey = `${rawInst}|${rawTitle}|${rawDateRange}`.toLocaleLowerCase('tr-TR');
    if (seenKeys.has(dedupKey)) continue;
    seenKeys.add(dedupKey);

    const parsedDates = parseSbbDateRange(rawDateRange, todayIso);
    if (!parsedDates) continue;
    // Süresi geçmiş ilanları ele — sadece bugün veya ileri tarihli açık ilanlar!
    if (parsedDates.deadlineDate < todayIso) continue;

    const instClean = toTitleCaseTr(rawInst);
    const titleClean = toTitleCaseTr(
      rawTitle.replace(/\s+(?:alacak|alacaktır|alınacaktır)\.?$/i, '').trim()
    );
    const quota = extractQuota(rawTitle);
    const cities = detectCities(`${rawInst} ${rawTitle}`);
    const category = inferCategory(rawInst, rawTitle);
    const details = classifyAnnouncementDetails(rawInst, rawTitle);

    const idHash = crypto
      .createHash('sha1')
      .update(`${rawInst}|${rawTitle}|${parsedDates.deadlineDate}`)
      .digest('hex')
      .slice(0, 12);

    // Resmi SBB PDF proxy ucu (ASP.NET oturum çerezini sunucu otomatik yönetir ve doğrudan resmi PDF açar)
    const siteBase = (process.env.SITE_URL?.trim() || 'https://kadrobaykusu.com').replace(/\/$/, '');
    const officialPdfUrl = encodedKod
      ? `${siteBase}/api/official-pdf/sbb?kod=${encodedKod}`
      : 'https://kamuilan.sbb.gov.tr/';

    const isMultiLevel = details.qualCodes.includes('2001') && details.qualCodes.includes('4001');

    results.push({
      id: `sbb-${idHash}`,
      institution: instClean,
      institutionShort: shortenInstitution(rawInst),
      institutionCategory: category,
      title: titleClean,
      positionCode: `SBB-${idHash.slice(0, 6).toUpperCase()}`,
      statusType: details.statusType,
      statusCode: details.statusCode,
      isCentralAtama: false,
      isEkpss: /ekpss|engelli/i.test(rawTitle),
      eduReq: details.eduReq,
      allowsHigherEdu: details.allowsHigherEdu,
      acceptedDeptCodes: details.acceptedDeptCodes,
      qualCodes: details.qualCodes,
      scoreType: details.scoreType,
      minScore: details.minScore,
      quota,
      interview: details.interview,
      interviewMultiplier: details.interview ? 4 : 0,
      maxAge: details.maxAge,
      ageCutoffMode: 'deadline_date',
      ageCutoffLabel: details.maxAge
        ? `Resmî ilanda belirtilen yaş şartı (genellikle ${details.maxAge} yaş)`
        : 'Resmî ilan metnindeki yaş şartını kontrol ediniz',
      needs6225: false,
      allowsTranscriptFor6225: true,
      requiredLicenses: [],
      minYds: /yds|yabancı dil/i.test(rawTitle) ? 70 : null,
      genderReq: 'any',
      requiresMilitaryDoneOrExempt: false,
      residenceCityReq: null,
      cities,
      publishDate: parsedDates.publishDate,
      deadlineDate: parsedDates.deadlineDate,
      deadlineTime: '23:59',
      salaryMinNet: details.salaryMinNet,
      salaryMaxNet: details.salaryMaxNet,
      salaryNote:
        'Tahmini 2026 kamu net maaş aralığıdır; kesin unvan ve ek ödemeler resmi ilan PDF metninde yer alır.',
      workMode: `${cities.join(', ')} • Resmî Başvuru Tarihleri: ${rawDateRange}`,
      sourceLabel: 'T.C. SBB Kamu İlan',
      sourceDomain: 'kamuilan.sbb.gov.tr',
      officialApplyUrl: details.officialApplyUrl,
      officialPdfUrl,
      verifiedAtIso: new Date().toISOString(),
      amendmentNote: `Resmî başvuru takvimi: ${rawDateRange} (T.C. Cumhurbaşkanlığı SBB)`,
      hasTekzip: false,
      summary: `${instClean} tarafından yayımlanan güncel resmî ${titleClean} ilanı (${quota} kadro). Başvuru tarihleri: ${rawDateRange}.${
        isMultiLevel
          ? ' Lise, Önlisans ve Lisans kadro dağılımı için resmî ilan PDF dosyasını inceleyin.'
          : ''
      }`,
      fullDescription: `${instClean} bünyesinde "${rawTitle}" başlıklı resmî personel alımı T.C. Cumhurbaşkanlığı Strateji ve Bütçe Başkanlığı Kamu İlan Portalında yayımlanmıştır.\n\n• Resmî Başvuru Tarihleri: ${rawDateRange}\n• Kontenjan: ${quota} kişi\n• Kaynak: kamuilan.sbb.gov.tr\n\nTüm unvan bazlı özel şartlar, bölüm kodları ve başvuru belgeleri için "Resmî İlan Metni (PDF)" butonuna tıklayarak kurumun yayımladığı orijinal PDF belgesini doğrudan görüntüleyebilirsiniz.`,
      generalConditions: [
        '657 sayılı Devlet Memurları Kanunu’nun 48. maddesindeki genel şartları taşımak.',
        `Başvurular ${rawDateRange} tarihleri arasında resmî portal üzerinden kabul edilmektedir.`,
      ],
      specialConditions: [
        isMultiLevel
          ? 'Bu alım birden fazla unvan içerebilir; mezuniyet ve KPSS taban puanı için resmî PDF metnini kontrol ediniz.'
          : 'Unvana özel mezuniyet, KPSS puan türü ve belge şartları resmî PDF ilan metninde belirtilmiştir.',
      ],
      documents: [
        {
          id: `${idHash}-d1`,
          name: 'Resmî İlan Metni (PDF) ve e-Devlet Barkodlu Belgeler',
          edevletPath:
            details.statusCode === 'iskur'
              ? 'esube.iskur.gov.tr üzerinden çevrimiçi başvuru'
              : 'kariyerkapisi.gov.tr (e-Devlet) üzerinden çevrimiçi başvuru',
          mandatory: true,
        },
      ],
      historicalCutoffs: [],
      poolScores: [],
      clauses: [
        {
          clauseRef: 'T.C. SBB Resmî İlan Kaydı',
          keywords: ['başvuru', 'tarih', 'şart', 'pdf', 'kontenjan'],
          text: `${instClean} — ${rawTitle}. Resmî başvuru tarihleri: ${rawDateRange}. Ayrıntılı şartlar orijinal PDF metninde yer alır.`,
        },
      ],
      institutionRating: 4.3,
      perks: [
        'Resmî SBB Doğrulamalı',
        `Tarih: ${rawDateRange}`,
        quota <= 5 ? `💎 ${quota} Kontenjan` : `${quota} Kadro`,
      ],
      sampleInterviewQuestions: details.interview
        ? [
            '657 sayılı Devlet Memurları Kanunu’na göre memurların ödev ve sorumlulukları nelerdir?',
            `${instClean} görev alanları ve kuruma katkınız hakkında ne söyleyebilirsiniz?`,
          ]
        : ['Bu ilanın sözlü sınav/mülakat şartı için resmî PDF metnini kontrol ediniz.'],
      communityNotes: [],
    });

    if (results.length >= limit) break;
  }

  return results;
}

/**
 * 2) T.C. Resmî Gazete (resmigazete.gov.tr) — Bugünün Çeşitli İlanlar (Belediyeler, Üniversiteler, Bakanlıklar)
 *    Doğrudan resmi PDF linkleriyle canlı çeker!
 */
export async function fetchLiveResmiGazeteAnnouncements(limit = 15): Promise<Announcement[]> {
  const todayIso = getTodayTurkeyIso();
  const [yyyy, mm, dd] = todayIso.split('-');
  const baseUrl = `https://www.resmigazete.gov.tr/ilanlar/eskiilanlar/${yyyy}/${mm}/`;
  const pageUrl = `${baseUrl}${yyyy}${mm}${dd}-4.htm`;

  const res = await fetch(pageUrl, {
    headers: { 'User-Agent': 'Mozilla/5.0' },
    signal: AbortSignal.timeout(10000),
  });
  if (!res.ok) return [];

  const buf = await res.arrayBuffer();
  const html = new TextDecoder('windows-1254').decode(buf);

  const deadlineDate = new Date(Date.parse(`${todayIso}T00:00:00Z`) + 14 * 86400 * 1000)
    .toISOString()
    .slice(0, 10);

  const results: Announcement[] = [];
  const seen = new Set<string>();

  for (const m of html.matchAll(/<a[^>]*href=["']([^"']+\.pdf)["'][^>]*>([\s\S]*?)<\/a>/gi)) {
    const href = m[1];
    const rawLabel = decodeHtmlEntities(m[2].replace(/<[^>]+>/g, ' ')).replace(/:$/, '').trim();
    if (!rawLabel || rawLabel.length < 8) continue;

    // Yalnızca belediye / üniversite / bakanlık / kamu kurumu personel & duyuru ilanları
    if (
      !/belediye|üniversite|bakanlığ|genel müdürlüğ|başkanlığ|valili|kaymakam|kurumu/i.test(
        rawLabel
      )
    ) {
      continue;
    }
    // İhale/satış değil personel/belediye/üniversite başlıklarını öne al
    if (/ihale|satış|artırma|kiralama|mahkeme ilanı|icra/i.test(rawLabel)) continue;

    const fullPdfUrl = href.startsWith('http') ? href : `${baseUrl}${href}`;
    if (seen.has(fullPdfUrl)) continue;
    seen.add(fullPdfUrl);

    const instClean = toTitleCaseTr(
      rawLabel
        .replace(/ndan$|nden$|dan$|den$/i, '')
        .replace(/Rektörlüğün$/i, 'Rektörlüğü')
        .replace(/Başkanlığın$/i, 'Başkanlığı')
        .replace(/Bakanlığın$/i, 'Bakanlığı')
        .replace(/Müdürlüğün$/i, 'Müdürlüğü')
        .trim()
    );
    const category = inferCategory(rawLabel, rawLabel);
    const cities = detectCities(rawLabel);
    const idHash = crypto.createHash('sha1').update(fullPdfUrl).digest('hex').slice(0, 12);

    results.push({
      id: `rg-${idHash}`,
      institution: instClean,
      institutionShort: shortenInstitution(instClean),
      institutionCategory: category,
      title: `Resmî Gazete Güncel İlanı (${dd}.${mm}.${yyyy})`,
      positionCode: `RG-${yyyy}${mm}${dd}-${results.length + 1}`,
      statusType: category === 'belediye' ? 'Belediye Resmî İlanı' : 'Resmî Gazete İlanı',
      statusCode: category === 'belediye' ? '4a' : '4b',
      isCentralAtama: false,
      isEkpss: false,
      eduReq: 'ortaogretim',
      allowsHigherEdu: true,
      acceptedDeptCodes: ['ANY'],
      qualCodes: ['2001', '3001', '4001'],
      scoreType: 'P3',
      minScore: 60,
      quota: 1,
      interview: false,
      interviewMultiplier: 0,
      maxAge: 35,
      ageCutoffMode: 'deadline_date',
      ageCutoffLabel: 'Resmî Gazete PDF ilan metnindeki şartlar geçerlidir',
      needs6225: false,
      allowsTranscriptFor6225: true,
      requiredLicenses: [],
      minYds: null,
      genderReq: 'any',
      requiresMilitaryDoneOrExempt: false,
      residenceCityReq: null,
      cities,
      publishDate: todayIso,
      deadlineDate,
      deadlineTime: '17:00',
      salaryMinNet: 48000,
      salaryMaxNet: 60000,
      salaryNote: 'Kadro unvanı ve başvuru şartları doğrudan Resmî Gazete PDF dosyasında yer alır.',
      workMode: `${cities.join(', ')} • Resmî Gazete (${dd}.${mm}.${yyyy})`,
      sourceLabel: 'T.C. Resmî Gazete',
      sourceDomain: 'resmigazete.gov.tr',
      officialApplyUrl: fullPdfUrl,
      officialPdfUrl: fullPdfUrl,
      verifiedAtIso: new Date().toISOString(),
      amendmentNote: `Bugünün Resmî Gazete (${dd}.${mm}.${yyyy}) Çeşitli İlanlar sayısından otomatik eklendi`,
      hasTekzip: false,
      summary: `${instClean} tarafından ${dd}.${mm}.${yyyy} tarihli Resmî Gazete'de yayımlanan güncel resmî ilan. Detaylar ve başvuru şartları için orijinal PDF belgesini açabilirsiniz.`,
      fullDescription: `${instClean} kurumunun ${dd}.${mm}.${yyyy} tarihli T.C. Resmî Gazete Çeşitli İlanlar bölümünde yayımlanan orijinal ilanıdır.\n\nDoğrudan Resmî Gazete PDF belgesini açarak tüm kadro, kontenjan, KPSS puanı ve son başvuru tarihi bilgilerini inceleyebilirsiniz.`,
      generalConditions: ['Resmî Gazete ilan metninde belirtilen genel ve özel şartları taşımak.'],
      specialConditions: ['Orijinal Resmî Gazete PDF belgesindeki başvuru adresi ve belgeler geçerlidir.'],
      documents: [
        {
          id: `${idHash}-pdf`,
          name: 'Resmî Gazete Orijinal İlan Metni (PDF)',
          edevletPath: fullPdfUrl,
          mandatory: true,
        },
      ],
      historicalCutoffs: [],
      poolScores: [],
      clauses: [
        {
          clauseRef: `Resmî Gazete ${dd}.${mm}.${yyyy}`,
          keywords: ['resmi gazete', 'başvuru', 'pdf', 'şart'],
          text: `${instClean} tarafından ${dd}.${mm}.${yyyy} tarihli Resmî Gazete'de yayımlanmıştır.`,
        },
      ],
      institutionRating: 4.2,
      perks: ['Bugünün Resmî Gazetesi', 'Doğrudan Orijinal PDF'],
      sampleInterviewQuestions: [],
      communityNotes: [],
    });

    if (results.length >= limit) break;
  }

  return results;
}

/**
 * Tüm canlı resmi kaynakları tek seferde çeker (SBB Kamu İlan + Resmî Gazete).
 */
export async function fetchAllLiveOfficialAnnouncements(): Promise<{
  announcements: Announcement[];
  sbbCount: number;
  rgCount: number;
  errors: string[];
}> {
  const errors: string[] = [];
  const [sbbRes, rgRes] = await Promise.allSettled([
    fetchLiveSbbAnnouncements(65),
    fetchLiveResmiGazeteAnnouncements(12),
  ]);

  const sbb = sbbRes.status === 'fulfilled' ? sbbRes.value : [];
  if (sbbRes.status === 'rejected') errors.push(`SBB: ${String(sbbRes.reason)}`);

  const rg = rgRes.status === 'fulfilled' ? rgRes.value : [];
  if (rgRes.status === 'rejected') errors.push(`Resmî Gazete: ${String(rgRes.reason)}`);

  return {
    announcements: [...sbb, ...rg],
    sbbCount: sbb.length,
    rgCount: rg.length,
    errors,
  };
}

/**
 * SBB ASP.NET oturum çerezini otomatik alarak orijinal resmi ilan PDF'ini byte olarak indirir.
 */
export async function fetchSbbOfficialPdfBytes(encodedKod: string): Promise<{
  buffer: Buffer;
  contentType: string;
} | null> {
  if (!encodedKod || !/^[A-Za-z0-9%+/=_-]+$/.test(encodedKod)) {
    return null;
  }
  const homeRes = await fetch('https://kamuilan.sbb.gov.tr/', {
    headers: { 'User-Agent': 'Mozilla/5.0' },
    signal: AbortSignal.timeout(10000),
  });
  const cookie = homeRes.headers.get('set-cookie')?.split(';')[0] || '';
  const pdfUrl = `https://kamuilan.sbb.gov.tr/ilanDetay.aspx?kod=${encodedKod}`;
  const pdfRes = await fetch(pdfUrl, {
    headers: {
      'User-Agent': 'Mozilla/5.0',
      Referer: 'https://kamuilan.sbb.gov.tr/',
      ...(cookie ? { Cookie: cookie } : {}),
    },
    signal: AbortSignal.timeout(15000),
  });
  if (!pdfRes.ok) return null;
  const contentType = pdfRes.headers.get('content-type') || 'application/pdf';
  const arr = await pdfRes.arrayBuffer();
  const buffer = Buffer.from(arr);
  // 404 HTML döndüyse geçersiz say
  if (buffer.length < 500 || !buffer.subarray(0, 5).toString('ascii').startsWith('%PDF-')) {
    return null;
  }
  return { buffer, contentType: 'application/pdf' };
}
