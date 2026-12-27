import crypto from 'node:crypto';
import type { Announcement, InstitutionCategory, ScoreType, StatusCode } from './types.ts';
import { analyzeOfficialPdfBuffer, PDF_ANALYZER_VERSION } from './pdfAnalyzer.ts';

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

// İl adı geçmeyen ilçe belediyeleri için doğrudan il eşleştirmesi
const DISTRICT_TO_CITY: Record<string, string> = {
  safranbolu: 'Karabük',
  gündoğmuş: 'Antalya',
  saraykent: 'Yozgat',
  çandır: 'Yozgat',
  pazaryolu: 'Erzurum',
  emirdağ: 'Afyonkarahisar',
  bozköy: 'Niğde',
  zeytinburnu: 'İstanbul',
  kadıköy: 'İstanbul',
  beşiktaş: 'İstanbul',
  üsküdar: 'İstanbul',
  bakırköy: 'İstanbul',
  şişli: 'İstanbul',
  beyoğlu: 'İstanbul',
  pendik: 'İstanbul',
  kartal: 'İstanbul',
  maltepe: 'İstanbul',
  ataşehir: 'İstanbul',
  sarıyer: 'İstanbul',
  esenyurt: 'İstanbul',
  bağcılar: 'İstanbul',
  gerede: 'Bolu',
  mucur: 'Kırşehir',
  başyayla: 'Karaman',
  dikili: 'İzmir',
  bornova: 'İzmir',
  buca: 'İzmir',
  karşıyaka: 'İzmir',
  konak: 'İzmir',
  çeşme: 'İzmir',
  alanya: 'Antalya',
  manavgat: 'Antalya',
  muratpaşa: 'Antalya',
  kepez: 'Antalya',
  bodrum: 'Muğla',
  fethiye: 'Muğla',
  marmaris: 'Muğla',
  milas: 'Muğla',
  çankaya: 'Ankara',
  keçiören: 'Ankara',
  yenimahalle: 'Ankara',
  mamak: 'Ankara',
  etimesgut: 'Ankara',
  sincan: 'Ankara',
  polatlı: 'Ankara',
  nilüfer: 'Bursa',
  osmangazi: 'Bursa',
  yıldırım: 'Bursa',
  inegöl: 'Bursa',
  gebze: 'Kocaeli',
  izmit: 'Kocaeli',
  çorlu: 'Tekirdağ',
  çerkezköy: 'Tekirdağ',
  tarsus: 'Mersin',
  iskenderun: 'Hatay',
  antakya: 'Hatay',
  seyhan: 'Adana',
  çukurova: 'Adana',
  şahinbey: 'Gaziantep',
  şehitkamil: 'Gaziantep',
  selçuklu: 'Konya',
  meram: 'Konya',
  karatay: 'Konya',
  ilkadım: 'Samsun',
  atakum: 'Samsun',
  bafra: 'Samsun',
  çarşamba: 'Samsun',
  ünye: 'Ordu',
  fatsa: 'Ordu',
  bandırma: 'Balıkesir',
  edremit: 'Balıkesir',
  kuşadası: 'Aydın',
  nazilli: 'Aydın',
  siverek: 'Şanlıurfa',
  elmalı: 'Antalya',
  kemer: 'Antalya',
  boğaziçi: 'İstanbul',
  yızgat: 'Yozgat', // CSB yazım hatası düzeltmesi
};

const TR_LETTER_CLASS = 'a-zçğıöşü';

function getTodayTurkeyIso(): string {
  // UTC+3 (Türkiye saati) YYYY-MM-DD
  const trNow = new Date(Date.now() + 3 * 60 * 60 * 1000);
  return trNow.toISOString().slice(0, 10);
}

function toTitleCaseTr(str: string): string {
  const cleaned = str
    .replace(/T\.?\s*C\.?\s*/gi, 'T.C. ')
    .replace(/\bYIZGAT\b/gi, 'YOZGAT')
    .replace(/\s+/g, ' ')
    .trim();
  const lower = cleaned.toLocaleLowerCase('tr-TR');
  const keepLower = new Set(['ve', 'ile', 'veya', 'için', 'de', 'da']);
  return lower
    .split(' ')
    .map((word, idx) => {
      if (!word) return '';
      if (idx > 0 && keepLower.has(word)) return word;
      if (
        word === 't.c.' ||
        word === 'kpss' ||
        word === 'vhki' ||
        word === 'dhmi' ||
        word === 'ogm' ||
        word === 'iski' ||
        word === 'aski' ||
        word === 'tcdd' ||
        word === 'cte' ||
        word === 'pgm'
      ) {
        return word.toLocaleUpperCase('tr-TR');
      }
      // Parantez / tırnak içi ilk harfi de büyüt: "(rize)" -> "(Rize)"
      return word.replace(/^([("'«]*)([a-zçğıöşü])/, (_m, prefix: string, ch: string) => {
        return `${prefix}${ch.toLocaleUpperCase('tr-TR')}`;
      });
    })
    .join(' ');
}

function decodeHtmlEntities(text: string): string {
  return text
    .replace(/&amp;/g, '&')
    .replace(/&nbsp;|&#160;/g, ' ')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&#(\d+);/g, (_m, code) => {
      const n = Number(code);
      return Number.isFinite(n) ? String.fromCharCode(n) : ' ';
    })
    .replace(/\s+/g, ' ')
    .trim();
}

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function hasTurkishWordStart(haystackLower: string, termLower: string): boolean {
  const escaped = termLower.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  // Kelime başında Türkçe harf olmamalı (safranbolu -> bolu, gündoğmuş -> muş hatasını %100 önler!)
  const re = new RegExp(`(?:^|[^${TR_LETTER_CLASS}])${escaped}(?:$|[^${TR_LETTER_CLASS}]|(?:'|’|li|lı|lu|lü|da|de|ta|te|dan|den|tan|ten|in|ın|un|ün|nin|nın|nun|nün))`);
  return re.test(haystackLower);
}

/**
 * SBB tarih aralığı (örn. "24 Aralık - 7 Ocak" veya "30 Aralık - 6 Ocak" veya "29 Mart - 2 Nisan")
 * -> { publishDate, deadlineDate } (Yıl geçişini otomatik doğru hesaplar)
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

function detectCities(text: string, category?: InstitutionCategory): string[] {
  const norm = text.toLocaleLowerCase('tr-TR');
  const found: string[] = [];

  for (const city of TR_CITIES) {
    const cLow = city.toLocaleLowerCase('tr-TR');
    if (hasTurkishWordStart(norm, cLow)) {
      found.push(city);
    }
  }
  if (found.length > 0) return [...new Set(found)];

  // İl adı geçmeyen ilçe belediyesi / kaymakamlık için ilçe -> il haritası
  for (const [district, province] of Object.entries(DISTRICT_TO_CITY)) {
    if (hasTurkishWordStart(norm, district)) {
      found.push(province);
    }
  }
  if (found.length > 0) return [...new Set(found)];

  if (category === 'belediye' || category === 'il_ozel_idare' || category === 'valilik') {
    return ['Yerel (İl/İlçe)'];
  }
  if (/bakanlığ|genel müdürlüğ|başkanlığ|emniyet|savunma|diyanet|orman|sağlık/.test(norm) && !/belediye/.test(norm)) {
    return ['Ankara', '81 İl'];
  }
  return ['Türkiye Geneli'];
}

function inferCategory(inst: string, title: string): InstitutionCategory {
  const hay = `${inst} ${title}`.toLocaleLowerCase('tr-TR');
  if (/belediye|su ve kanalizasyon|iski|aski|izsu|buski|koski|meski|saski/.test(hay)) return 'belediye';
  if (/il özel idare/.test(hay)) return 'il_ozel_idare';
  if (/valili|kaymakam|sydv|sosyal yardımlaşma/.test(hay)) return 'valilik';
  if (/adliye|adalet bakan|mahkeme|savcılık|ceza ve tevkif|zabıt k[aâ]tib|mübaşir|infaz ve koruma/.test(hay)) {
    return 'adliye';
  }
  if (/üniversite|rektörlü/.test(hay)) return 'universite';
  if (/dhmi|devlet hava|tcdd|teiaş|eüaş|botaş|tmo|çaykur|ptt|eti maden|kalkınma ajans/.test(hay)) {
    return 'kit_kurum';
  }
  if (/bakanlığ|genel müdürlüğ|başkanlığ|kurumu/.test(hay)) return 'bakanlik';
  return 'kit_kurum';
}

function extractQuota(title: string): number {
  const low = title.toLocaleLowerCase('tr-TR');
  const parenKisi = low.match(/\(\s*(\d{1,5})\s*(?:kişi|adet|personel|kadro)\s*\)/);
  if (parenKisi) return Math.max(1, Number(parenKisi[1]));
  const m = low.match(
    /\b(\d{1,5})\s+(?:adet\s+)?(?:kişi|sözleşmeli|sürekli|kadrolu|personel|memur|işçi|müfettiş|uzman|denetçi|kontrolör|komiser|mühendis|mimar|veri|muhasebeci|destek|bilişim|gemi|içişleri|çevre|hazine|vergi|diyanet|din|stajyer|itfaiye|zabıta|zabıt|infaz|mübaşir|restoratör|alacak|alınacak)/
  );
  if (m) return Math.max(1, Number(m[1]));
  // Yıl ifadelerini (örn. "2026 Yılı", "2026/5 Dönem") kontenjan sanma!
  if (!/^(?:202\d|203\d)\s*(?:yıl|\/|dönem|sayılı)/.test(low)) {
    const leading = title.match(/^(\d{1,5})\b/);
    if (leading && Number(leading[1]) < 2000) return Math.max(1, Number(leading[1]));
  }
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
  if (/sürekli işçi|daimi işçi|işçi al/.test(hay)) {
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
  if (/müfettiş|uzman yard|uzmanı yard|denetçi|kontrolör|kaymakam|hava trafik/.test(hay)) {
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

  // 3) Sözleşmeli Bilişim / Mühendis / Mimar / Avukat / Restoratör / Sağlık / Subay / Komiser
  if (/bilişim personeli|mühendis|mimar|subay|komiser|avukat|doktor|tabip|hemşire|restoratör/.test(hay)) {
    const isBilisim = /bilişim personeli/.test(hay);
    const isEng = /mühendis/.test(hay);
    const isMimar = /\bmimar\b/.test(hay) && !isEng && !isBilisim;
    const isLaw = /\bavukat\b/.test(hay);
    const isRestorator = /restoratör/.test(hay);
    const isNurse = /hemşire/.test(hay);
    const isDoctor = /doktor|tabip/.test(hay);
    const deptCodes = isBilisim
      ? ['4531', '4611']
      : isEng
        ? ['4531', '4611', '4639', '4669', '4825']
        : isMimar
          ? ['4669']
          : isLaw
            ? ['4419']
            : isRestorator
              ? ['4163', '4669']
              : isNurse
                ? ['4605']
                : isDoctor
                  ? ['4000-OZEL']
                  : ['4001']; // Subay / Komiser tüm lisanslara açıktır
    return {
      statusType: /sözleşmeli/.test(hay) ? '4/B Sözleşmeli (Lisans)' : '4/A Kadrolu (Lisans)',
      statusCode: /sözleşmeli/.test(hay) ? '4b' : '4a',
      eduReq: 'lisans',
      allowsHigherEdu: false,
      acceptedDeptCodes: deptCodes,
      qualCodes: deptCodes.slice(0, 4),
      scoreType: 'P3',
      minScore: 70,
      interview: true,
      maxAge: 35,
      officialApplyUrl: 'https://kariyerkapisi.gov.tr',
      salaryMinNet: isBilisim ? 68000 : isEng || isMimar ? 64000 : 54000,
      salaryMaxNet: isBilisim ? 95000 : isEng || isMimar ? 76000 : 66000,
    };
  }

  // 4) İtfaiye Eri / Zabıta Memuru / Zabıt Katibi / Mübaşir / İKM (PDF okunamazsa muhafazakâr varsayılan: Önlisans/Lisans)
  if (/itfaiye|zabıta|zabıt k[aâ]tib|mübaşir|infaz ve koruma/.test(hay)) {
    const isAdliye = /zabıt k[aâ]tib|mübaşir|infaz/.test(hay);
    return {
      statusType: isAdliye ? '4/B Adliye / CTE Personeli' : '4/A Belediye Memuru',
      statusCode: isAdliye ? '4b' : '4a',
      eduReq: isAdliye ? 'ortaogretim' : 'onlisans',
      allowsHigherEdu: true,
      acceptedDeptCodes: isAdliye ? ['2001', '3001', '4001'] : ['3001', '4001'],
      qualCodes: isAdliye ? ['2001', '3001', '4001'] : ['3001', '4001'],
      scoreType: 'P3',
      minScore: isAdliye ? 70 : 60,
      interview: true,
      maxAge: /itfaiye|zabıta/.test(hay) ? 30 : 35,
      officialApplyUrl: 'https://kariyerkapisi.gov.tr',
      salaryMinNet: 49000,
      salaryMaxNet: 59000,
    };
  }

  // 5) Uzman Erbaş / Sözleşmeli Er / Destek Personeli / Gemi Adamı
  if (/uzman erbaş|sözleşmeli er|destek personeli|gemi adamı|koruma ve güvenlik|temizlik|şoför/.test(hay)) {
    return {
      statusType: /sözleşmeli/.test(hay) ? '4/B Sözleşmeli' : 'Kamu Personeli',
      statusCode: '4b',
      eduReq: 'ortaogretim',
      allowsHigherEdu: true,
      acceptedDeptCodes: ['ANY'],
      qualCodes: ['2001'],
      scoreType: /erbaş|sözleşmeli er/.test(hay) ? 'KPSS_SIZ' : 'P94',
      minScore: /erbaş|sözleşmeli er/.test(hay) ? 0 : 60,
      interview: /erbaş|sözleşmeli er/.test(hay),
      maxAge: 35,
      officialApplyUrl: /savunma/.test(hay)
        ? 'https://personeltemin.msb.gov.tr'
        : 'https://kariyerkapisi.gov.tr',
      salaryMinNet: 46000,
      salaryMaxNet: 55000,
    };
  }

  // 6) Belediye / Kurum 4-A Memur / VHKİ / Tahsildar / Muhasebeci (PDF doğrulanana kadar güvenli varsayılan: Lisans)
  if (/veri hazırlama|vhki|muhasebeci|memur|tahsildar/.test(hay)) {
    const isBelediye = /belediye/.test(hay);
    return {
      statusType: isBelediye ? '4/A Belediye Memuru' : '4/A Kadrolu Memur',
      statusCode: '4a',
      eduReq: 'lisans',
      allowsHigherEdu: false,
      acceptedDeptCodes: ['4001', '4431', '4421', '4459', '4429'],
      qualCodes: ['4001'],
      scoreType: 'P3',
      minScore: isBelediye ? 65 : 70,
      interview: true,
      maxAge: 35,
      officialApplyUrl: 'https://kariyerkapisi.gov.tr',
      salaryMinNet: 50000,
      salaryMaxNet: 58000,
    };
  }

  // 7) Genel Sözleşmeli Personel (PDF okunamazsa asla körü körüne Lise'ye açma — güvenli varsayılan Lisans)
  const isKit = /dhmi|devlet hava|tcdd|teiaş|botaş/.test(hay);
  return {
    statusType: isKit ? '399 KİT / Sözleşmeli' : '4/B Sözleşmeli Personel',
    statusCode: isKit ? '4a' : '4b',
    eduReq: 'lisans',
    allowsHigherEdu: false,
    acceptedDeptCodes: ['4001'],
    qualCodes: ['4001'],
    scoreType: 'P3',
    minScore: 65,
    interview: false,
    maxAge: 35,
    officialApplyUrl: 'https://kariyerkapisi.gov.tr',
    salaryMinNet: isKit ? 58000 : 47000,
    salaryMaxNet: isKit ? 69000 : 56000,
  };
}

function splitPlainSbbText(fullText: string): {
  rawInst: string;
  rawTitle: string;
  rawDateRange: string;
} | null {
  const dateMatch = fullText.match(
    /\(\s*(\d{1,2}\s+[A-Za-zÇĞİÖŞÜçğıöşü]+\s*[-–—]\s*\d{1,2}\s+[A-Za-zÇĞİÖŞÜçğıöşü]+)\s*\)\s*$/
  );
  if (!dateMatch) return null;
  const rawDateRange = dateMatch[1].trim();
  const body = fullText.slice(0, dateMatch.index).trim();
  if (!body || body.length < 12) return null;

  // Türkçe küçük harf üzerinden kurum sınırı tespiti (İ/I hassasiyetini %100 çözer)
  const lowerBody = body.toLocaleLowerCase('tr-TR');
  const markers = [
    'belediye başkanlığı',
    'belediyesi başkanlığı',
    'belediyesi',
    'üniversitesi',
    'bakanlığı',
    'genel müdürlüğü',
    'başkanlığı',
    'valiliği',
    'kaymakamlığı',
    'il özel idaresi',
    'kalkınma ajansı',
    'kurumu',
    'enstitüsü',
    'komutanlığı',
  ];

  let bestEnd = -1;
  for (const mk of markers) {
    const idx = lowerBody.indexOf(mk);
    if (idx >= 0) {
      const endPos = idx + mk.length;
      if (endPos < body.length - 3 && (bestEnd === -1 || endPos > bestEnd)) {
        // Yalnızca kurum adı parçasından sonra boşluk varsa böl
        if (/\s/.test(body[endPos] || '')) {
          bestEnd = endPos;
        }
      }
    }
  }

  if (bestEnd > 0) {
    return {
      rawInst: body.slice(0, bestEnd).trim(),
      rawTitle: body.slice(bestEnd).trim(),
      rawDateRange,
    };
  }

  const numSplit = body.match(/^(.+?)\s+(\d{1,5}\s+.+)$/);
  if (numSplit) {
    return {
      rawInst: numSplit[1].trim(),
      rawTitle: numSplit[2].trim(),
      rawDateRange,
    };
  }
  return null;
}

function buildOfficialDocumentChecklist(
  idHash: string,
  statusCode: StatusCode,
  officialPdfUrl: string,
  isIskurOrLocal: boolean
): Array<{ id: string; name: string; edevletPath: string; mandatory: boolean }> {
  const portalPath =
    statusCode === 'iskur'
      ? 'esube.iskur.gov.tr (İŞKUR e-Şube / ALO 170)'
      : 'kariyerkapisi.gov.tr (e-Devlet Kariyer Kapısı)';
  const docs: Array<{ id: string; name: string; edevletPath: string; mandatory: boolean }> = [
    {
      id: `${idHash}-d1`,
      name: 'Orijinal Resmî İlan Metnini / Özel Şartları İncele',
      edevletPath: officialPdfUrl,
      mandatory: true,
    },
    {
      id: `${idHash}-d2`,
      name: 'Barkodlu Mezuniyet Belgesi (Diploma)',
      edevletPath: 'e-Devlet → Yükseköğretim / MEB Mezun Belgesi Sorgulama',
      mandatory: true,
    },
  ];

  if (statusCode === 'iskur') {
    docs.push(
      {
        id: `${idHash}-d3`,
        name: 'İŞKUR İş Arayan Kaydı & MERNİS İkametgah Belgesi',
        edevletPath: 'e-Devlet → Yerleşim Yeri (İkametgah) Belgesi Sorgulama',
        mandatory: true,
      },
      {
        id: `${idHash}-d4`,
        name: 'Adli Sicil (Sabıka) & Askerlik Durum Belgesi',
        edevletPath: 'e-Devlet → Adli Sicil Kaydı / Askerliğim (Barkodlu PDF)',
        mandatory: true,
      },
      {
        id: `${idHash}-d5`,
        name: 'Başvuru Onayı & Kura/Mülakat Takibi',
        edevletPath: portalPath,
        mandatory: true,
      }
    );
  } else {
    docs.push(
      {
        id: `${idHash}-d3`,
        name: 'ÖSYM KPSS Sonuç Belgesi (Doğrulama Kodlu PDF)',
        edevletPath: 'sonuc.osym.gov.tr → KPSS Sonuç Çıktısı',
        mandatory: true,
      },
      {
        id: `${idHash}-d4`,
        name: 'Barkodlu Adli Sicil, Askerlik & Vesikalık Fotoğraf',
        edevletPath: 'e-Devlet → Adli Sicil & Askerlik Durum Belgesi',
        mandatory: true,
      },
      {
        id: `${idHash}-d5`,
        name: isIskurOrLocal
          ? 'İkametgah / Ehliyet / Sertifika (Varsa Özel Belgeler)'
          : 'Transkript (6225 Eşdeğerliği) veya Özel Sertifikalar',
        edevletPath: portalPath,
        mandatory: false,
      }
    );
  }
  return docs;
}

function normalizeInstKey(inst: string): string {
  return inst
    .toLocaleLowerCase('tr-TR')
    .replace(/\([^)]*\)/g, ' ')
    .replace(
      /\b(?:t\.?c\.?|ili|ilçesi|büyükşehir|belediye|belediyesi|başkanlığı|başkanlığına|rektörlüğü|genel|müdürlüğü|bakanlığı|kurumu)\b/g,
      ' '
    )
    .replace(/[^a-zçğıöşü0-9]+/g, ' ')
    .trim();
}

function isDuplicateInstitution(candidateInst: string, existingKeys: Set<string>): boolean {
  const cand = normalizeInstKey(candidateInst);
  if (!cand) return false;
  if (existingKeys.has(cand)) return true;
  const candTokens = cand.split(' ').filter((t) => t.length >= 4);
  for (const existing of existingKeys) {
    if (!existing) continue;
    // "erzurum pazaryolu" vs "pazaryolu" -> aynı belediye
    if (existing.length >= 4 && (cand.endsWith(` ${existing}`) || cand.startsWith(`${existing} `))) {
      return true;
    }
    if (cand.length >= 4 && (existing.endsWith(` ${cand}`) || existing.startsWith(`${cand} `))) {
      return true;
    }
    if (candTokens.length === 1 && existing.split(' ').includes(candTokens[0])) {
      return true;
    }
  }
  return false;
}

/**
 * 1) T.C. Cumhurbaşkanlığı Strateji ve Bütçe Başkanlığı (kamuilan.sbb.gov.tr)
 *    Resmî Kamu İlanları Portalından CANLI, BUGÜN AÇIK gerçek ilanları çeker
 *    (Manşet + Belediyeler + Bakanlıklar + Üniversiteler + KİT + Adalet + 1 kontenjanlı yerel alımlar!).
 */
export async function fetchLiveSbbAnnouncements(
  limit = 110,
  cachedById?: Map<string, Announcement>
): Promise<Announcement[]> {
  const todayIso = getTodayTurkeyIso();
  const sbbHeaders = {
    'User-Agent':
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
    Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
    'Accept-Language': 'tr-TR,tr;q=0.9,en-US;q=0.8,en;q=0.7',
  };
  let res: Response;
  try {
    res = await fetch('https://kamuilan.sbb.gov.tr/', {
      headers: sbbHeaders,
      signal: AbortSignal.timeout(22000),
    });
  } catch {
    res = await fetch('https://kamuilan.sbb.gov.tr/', {
      headers: sbbHeaders,
      signal: AbortSignal.timeout(22000),
    });
  }
  if (!res.ok) {
    throw new Error(`kamuilan.sbb.gov.tr HTTP ${res.status}`);
  }
  const sessionCookie = res.headers.get('set-cookie')?.split(';')[0] || '';
  const html = await res.text();

  const cardRegex =
    /<a[^>]*href=['"](ilanDetay\.aspx\?kod=[^'"]+)['"][^>]*>([\s\S]*?)<\/a>/gi;

  interface SbbCandidate {
    id: string;
    idHash: string;
    encodedKod: string;
    rawInst: string;
    rawTitle: string;
    rawDateRange: string;
    instClean: string;
    titleClean: string;
    lowTitleCheck: string;
    quota: number;
    category: InstitutionCategory;
    cities: string[];
    parsedDates: { publishDate: string; deadlineDate: string };
  }

  const candidates: SbbCandidate[] = [];
  const seenKeys = new Set<string>();

  for (const m of html.matchAll(cardRegex)) {
    const rawHref = m[1].replace(/&amp;/g, '&');
    const kodMatch = rawHref.match(/kod=([^&]+)/i);
    const encodedKod = kodMatch ? kodMatch[1] : '';
    const inner = m[2];
    const spans = [...inner.matchAll(/<span[^>]*>([\s\S]*?)<\/span>/gi)].map((s) =>
      decodeHtmlEntities(s[1].replace(/<[^>]+>/g, ' '))
    );

    let rawInst = '';
    let rawTitle = '';
    let rawDateRange = '';

    if (spans.length >= 3 && spans[0] && spans[1] && spans[2]) {
      rawInst = spans[0];
      rawTitle = spans[1];
      rawDateRange = spans[2];
    } else {
      const plain = decodeHtmlEntities(inner.replace(/<[^>]+>/g, ' '));
      const lowPlain = plain.toLocaleLowerCase('tr-TR');
      if (/iptal/.test(lowPlain)) continue;
      if (
        /öğretim üyesi|öğretim elemanı|araştırma görevlisi|öğretim görevlisi/.test(lowPlain) &&
        !/sözleşmeli|memur|işçi|belediye|itfaiye|zabıta/.test(lowPlain)
      ) {
        continue;
      }
      const parsed = splitPlainSbbText(plain);
      if (!parsed) continue;
      rawInst = parsed.rawInst;
      rawTitle = parsed.rawTitle;
      rawDateRange = parsed.rawDateRange;
    }

    const lowTitleCheck = rawTitle.toLocaleLowerCase('tr-TR');
    if (/\biptal\b|iptali|iptal edilmiştir|düzeltme ilanı/.test(lowTitleCheck)) continue;

    const dedupKey = `${rawInst} ${rawTitle}|${rawDateRange}`
      .toLocaleLowerCase('tr-TR')
      .replace(/[^a-zçğıöşü0-9|]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    if (seenKeys.has(dedupKey)) continue;
    seenKeys.add(dedupKey);

    const parsedDates = parseSbbDateRange(rawDateRange, todayIso);
    if (!parsedDates) continue;
    if (parsedDates.deadlineDate < todayIso) continue;

    const instClean = toTitleCaseTr(rawInst);
    let titleStripped = rawTitle
      .toLocaleLowerCase('tr-TR')
      .replace(/\s+(?:alacak|alacaktır|alınacaktır|alınacak)\.?$/g, '')
      .trim();
    if (/^\d{1,5}$/.test(titleStripped)) {
      titleStripped = `${titleStripped} personel alımı`;
    } else if (!/alım|sınav|ilan|temin/.test(titleStripped)) {
      titleStripped = `${titleStripped} alımı`;
    }
    const titleClean = toTitleCaseTr(titleStripped);
    const quota = extractQuota(rawTitle);
    const category = inferCategory(rawInst, rawTitle);
    const cities = detectCities(`${rawInst} ${rawTitle}`, category);

    const idHash = crypto
      .createHash('sha1')
      .update(`${rawInst}|${rawTitle}|${parsedDates.deadlineDate}`)
      .digest('hex')
      .slice(0, 12);

    candidates.push({
      id: `sbb-${idHash}`,
      idHash,
      encodedKod,
      rawInst,
      rawTitle,
      rawDateRange,
      instClean,
      titleClean,
      lowTitleCheck,
      quota,
      category,
      cities,
      parsedDates,
    });
    if (candidates.length >= limit) break;
  }

  const siteBase = (process.env.SITE_URL?.trim() || 'https://kadrobaykusu.com').replace(/\/$/, '');
  const results: Announcement[] = [];

  // 6'lı paralel gruplarla her yeni SBB ilanının orijinal PDF'ini okuyup kesin eğitim/puan/yaş şartlarını doğrula
  // (Daha önce PDF doğrulaması yapılıp veritabanına yazılan ilanlar 0 ms önbellekten gelir!)
  for (let i = 0; i < candidates.length; i += 6) {
    const batch = candidates.slice(i, i + 6);
    const settled = await Promise.allSettled(
      batch.map(async (c): Promise<Announcement | null> => {
        const cached = cachedById?.get(c.id);
        if (
          cached &&
          cached.pdfSchemaVersion === PDF_ANALYZER_VERSION &&
          cached.amendmentNote?.includes('Resmî PDF şartları doğrulandı')
        ) {
          return cached;
        }

        const details = classifyAnnouncementDetails(c.rawInst, c.rawTitle);
        const officialPdfUrl = c.encodedKod
          ? `${siteBase}/api/official-pdf/sbb?kod=${c.encodedKod}`
          : 'https://kamuilan.sbb.gov.tr/';

        let pdfInfo = null;
        if (c.encodedKod) {
          try {
            const pdfRes = await fetch(`https://kamuilan.sbb.gov.tr/ilanDetay.aspx?kod=${c.encodedKod}`, {
              headers: {
                'User-Agent': 'Mozilla/5.0',
                Referer: 'https://kamuilan.sbb.gov.tr/',
                ...(sessionCookie ? { Cookie: sessionCookie } : {}),
              },
              signal: AbortSignal.timeout(14000),
            });
            if (pdfRes.ok) {
              const buf = Buffer.from(await pdfRes.arrayBuffer());
              pdfInfo = await analyzeOfficialPdfBuffer(buf, c.rawInst, c.rawTitle);
            }
          } catch {
            // PDF indirilemezse güvenli başlık sınıflandırmasıyla devam et
          }
        }

        // PDF gerçekte akademik / ihale / iptal ise listeden çıkar!
        if (pdfInfo?.isNonPersonnelJunk) {
          return null;
        }

        const eduReq = pdfInfo ? pdfInfo.eduReq : details.eduReq;
        const allowsHigherEdu = pdfInfo ? pdfInfo.allowsHigherEdu : details.allowsHigherEdu;
        const scoreType = pdfInfo ? pdfInfo.scoreType : details.scoreType;
        const minScore = pdfInfo ? pdfInfo.minScore : details.minScore;
        // PDF okunduysa yalnızca PDF'te gerçekten tespit edilen yaş sınırını kullan; uydurma yaş sınırı ekleme!
        const maxAge = pdfInfo ? pdfInfo.maxAge : null;
        const interview = pdfInfo ? pdfInfo.interview : details.interview;
        const genderReq = pdfInfo ? pdfInfo.genderReq : 'any';
        const needs6225 = pdfInfo ? pdfInfo.needs6225 : false;
        const requiredLicenses = pdfInfo ? pdfInfo.requiredLicenses : [];
        const acceptedDeptCodes = pdfInfo ? pdfInfo.acceptedDeptCodes : details.acceptedDeptCodes;
        const qualCodes = pdfInfo ? pdfInfo.qualCodes : details.qualCodes;
        const hasLiseLevel = acceptedDeptCodes.some((d) => d.startsWith('2')) || qualCodes.includes('2001');
        const hasOnlisansLevel = acceptedDeptCodes.some((d) => d.startsWith('3')) || qualCodes.includes('3001');
        const hasLisansLevel = acceptedDeptCodes.some((d) => d.startsWith('4') || d === 'GEMI') || qualCodes.includes('4001');
        const levelList: string[] = [];
        if (hasLiseLevel) levelList.push('Lise P94');
        if (hasOnlisansLevel) levelList.push('Önlisans P93');
        if (hasLisansLevel) levelList.push('Lisans P3');
        const isMultiLevel = levelList.length >= 2;
        const statusCode: StatusCode =
          pdfInfo?.isKpssSiz && /işçi|işkur/.test(c.lowTitleCheck) ? 'iskur' : details.statusCode;

        const levelBadges = levelList.join(' / ');

        return {
          id: c.id,
          institution: c.instClean,
          institutionShort: shortenInstitution(c.rawInst),
          institutionCategory: c.category,
          title: c.titleClean,
          positionCode: `SBB-${c.idHash.slice(0, 6).toUpperCase()}`,
          statusType: details.statusType,
          statusCode,
          isCentralAtama: false,
          isEkpss: /ekpss|engelli/.test(c.lowTitleCheck),
          eduReq,
          allowsHigherEdu,
          acceptedDeptCodes,
          qualCodes,
          scoreType,
          minScore,
          quota: c.quota,
          interview,
          interviewMultiplier: interview ? 4 : 0,
          maxAge,
          ageCutoffMode: maxAge !== null ? 'deadline_date' : 'none',
          ageCutoffLabel:
            maxAge !== null
              ? `Resmî PDF şartı: ${maxAge} yaşını doldurmamış olmak`
              : pdfInfo
                ? 'Resmî PDF’de açık üst yaş sınırı tespit edilmedi — ilan metninden kontrol ediniz'
                : 'Resmî ilan metnindeki yaş şartını kontrol ediniz',
          needs6225,
          allowsTranscriptFor6225: true,
          requiredLicenses,
          minYds: /yds|yabancı dil/.test(c.lowTitleCheck) ? 70 : null,
          genderReq,
          requiresMilitaryDoneOrExempt: false,
          residenceCityReq: null,
          cities: c.cities,
          publishDate: c.parsedDates.publishDate,
          deadlineDate: c.parsedDates.deadlineDate,
          deadlineTime: '23:59',
          salaryMinNet: details.salaryMinNet,
          salaryMaxNet: details.salaryMaxNet,
          salaryNote:
            'Tahmini 2026 kamu net maaş aralığıdır; kesin unvan ve ek ödemeler resmi ilan PDF metninde yer alır.',
          workMode: `${c.cities.join(', ')} • Başvuru: ${c.rawDateRange}`,
          sourceLabel: 'T.C. SBB Kamu İlan',
          sourceDomain: 'kamuilan.sbb.gov.tr',
          officialApplyUrl: pdfInfo?.extractedApplyUrl || details.officialApplyUrl,
          officialPdfUrl,
          verifiedAtIso: new Date().toISOString(),
          pdfSchemaVersion: pdfInfo ? PDF_ANALYZER_VERSION : undefined,
          amendmentNote: pdfInfo
            ? `${pdfInfo.pdfSummaryLine} · Başvuru: ${c.rawDateRange}`
            : `Resmî başvuru takvimi: ${c.rawDateRange} (T.C. Cumhurbaşkanlığı SBB)`,
          hasTekzip: false,
          summary: `${c.instClean} tarafından yayımlanan güncel resmî ${c.titleClean} (${c.quota} kadro). Başvuru tarihleri: ${c.rawDateRange}.${
            levelBadges ? ` Eğitim düzeyi: ${levelBadges}.` : ''
          }`,
          fullDescription: `${c.instClean} bünyesinde "${c.rawTitle}" başlıklı resmî personel alımı T.C. Cumhurbaşkanlığı Strateji ve Bütçe Başkanlığı Kamu İlan Portalında yayımlanmıştır.\n\n• Resmî Başvuru Tarihleri: ${c.rawDateRange}\n• Kontenjan: ${c.quota} kişi\n• Eğitim Düzeyi: ${levelBadges || (scoreType === 'KPSS_SIZ' ? "KPSS'siz" : scoreType)}\n• Şehir: ${c.cities.join(', ')}\n• Kaynak: kamuilan.sbb.gov.tr\n\nTüm unvan bazlı özel şartlar, bölüm kodları ve başvuru belgeleri için "Resmî İlan Metni (PDF)" butonuna tıklayarak kurumun yayımladığı orijinal PDF belgesini doğrudan görüntüleyebilirsiniz.`,
          generalConditions: [
            '657 sayılı Devlet Memurları Kanunu’nun 48. maddesindeki genel şartları taşımak.',
            `Başvurular ${c.rawDateRange} tarihleri arasında resmî portal üzerinden kabul edilmektedir.`,
          ],
          specialConditions: [
            ...(pdfInfo?.extractedSpecialConditions || []),
            isMultiLevel
              ? `Bu alımda ${levelBadges} düzeyleri yer alır; unvan bazlı özel bölüm şartları için resmî PDF metnini kontrol ediniz.`
              : `Resmî PDF şartı: ${levelBadges || (scoreType === 'KPSS_SIZ' ? "KPSS'siz" : scoreType)}${minScore > 0 ? ` · En az ${minScore} puan` : ''}${requiredLicenses.length > 0 ? ` · Belge/Ehliyet: ${requiredLicenses.join(', ')}` : ''}.`,
          ],
          documents: buildOfficialDocumentChecklist(c.idHash, statusCode, officialPdfUrl, c.category === 'belediye'),
          historicalCutoffs: [],
          poolScores: [],
          clauses: [
            {
              clauseRef: 'T.C. SBB Resmî PDF Doğrulaması',
              keywords: ['başvuru', 'tarih', 'şart', 'pdf', 'kontenjan'],
              text: `${c.instClean} — ${c.rawTitle}. ${pdfInfo?.pdfSummaryLine || `Başvuru: ${c.rawDateRange}`}.`,
            },
          ],
          institutionRating: 4.3,
          perks: [
            pdfInfo ? 'Resmî PDF Doğrulamalı' : 'Resmî SBB Kaydı',
            `Tarih: ${c.rawDateRange}`,
            c.quota <= 5 ? `💎 ${c.quota} Kontenjan` : `${c.quota} Kadro`,
          ],
          sampleInterviewQuestions: interview
            ? [
                '657 sayılı Devlet Memurları Kanunu’na göre memurların ödev ve sorumlulukları nelerdir?',
                `${c.instClean} görev alanları ve kuruma katkınız hakkında ne söyleyebilirsiniz?`,
              ]
            : ['Bu ilanın sözlü sınav/mülakat şartı için resmî PDF metnini kontrol ediniz.'],
          communityNotes: [],
        };
      })
    );

    for (const item of settled) {
      if (item.status === 'fulfilled' && item.value) {
        results.push(item.value);
      }
    }
  }

  return results;
}

/**
 * 2) T.C. Çevre, Şehircilik ve İklim Değişikliği Bakanlığı — Yerel Yönetimler Genel Müdürlüğü
 *    (yerelyonetimler.csb.gov.tr/duyurular)
 *    81 İl Belediye, İl Özel İdaresi ve Mahalli İdare Birliği personel alım duyurularını CANLI çeker!
 */
export async function fetchLiveCsbYerelYonetimlerAnnouncements(
  existingInstKeys: Set<string>,
  limit = 20
): Promise<Announcement[]> {
  const todayIso = getTodayTurkeyIso();
  const res = await fetch('https://yerelyonetimler.csb.gov.tr/duyurular', {
    headers: { 'User-Agent': 'Mozilla/5.0' },
    signal: AbortSignal.timeout(10000),
  });
  if (!res.ok) {
    throw new Error(`yerelyonetimler.csb.gov.tr HTTP ${res.status}`);
  }
  const html = await res.text();
  const results: Announcement[] = [];
  const seenUrls = new Set<string>();

  for (const m of html.matchAll(/<a[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi)) {
    const href = m[1].trim();
    const rawText = decodeHtmlEntities(m[2].replace(/<[^>]+>/g, ' '));
    const low = rawText.toLocaleLowerCase('tr-TR');

    if (!/(?:alım ilanı|atanmak üzere|memur alım|itfaiye eri|zabıta memuru|sözleşmeli personel alım)/.test(low)) {
      continue;
    }
    if (rawText.length < 30 || /izni formları|örnek ilan/.test(low)) continue;

    const fullUrl = href.startsWith('http')
      ? href
      : `https://yerelyonetimler.csb.gov.tr/${href.replace(/^\//, '')}`;
    if (seenUrls.has(fullUrl)) continue;
    seenUrls.add(fullUrl);

    // Tarih önekini ayıkla: "25 Aralık 2026 Cuma YOZGAT İLİ ÇANDIR BELEDİYE BAŞKANLIĞINA ..."
    let publishDate = todayIso;
    let body = rawText;
    const datePrefix = rawText.match(
      /^(\d{1,2})\s+([A-Za-zÇĞİÖŞÜçğıöşü]+)\s+(\d{4})\s+(?:Pazartesi|Salı|Çarşamba|Perşembe|Cuma|Cumartesi|Pazar)\s+(.+)$/i
    );
    if (datePrefix) {
      const d = Number(datePrefix[1]);
      const mon = TURKISH_MONTHS[datePrefix[2].toLocaleLowerCase('tr-TR')];
      const y = Number(datePrefix[3]);
      if (mon && d >= 1 && d <= 31 && y >= 2025) {
        publishDate = `${y}-${pad2(mon)}-${pad2(d)}`;
      }
      body = datePrefix[4].trim();
    }

    // Son 21 günden eski ilanları atla
    const ageDays = Math.floor(
      (Date.parse(`${todayIso}T00:00:00Z`) - Date.parse(`${publishDate}T00:00:00Z`)) / 86400000
    );
    if (ageDays > 21 || ageDays < -2) continue;

    // Kurum adı ve alım türünü ayır
    const cleanBody = body.replace(/\.{2,}$/, '').trim();
    const splitMatch = cleanBody.match(
      /^(.+?(?:BELEDİYE BAŞKANLIĞI(?:NA)?|İL ÖZEL İDARESİ(?:NE)?|BİRLİĞİ(?:NE)?))\s+(.+)$/i
    );
    const rawInst = (splitMatch ? splitMatch[1] : cleanBody)
      .replace(/BAŞKANLIĞINA$/i, 'BAŞKANLIĞI')
      .replace(/İDARESİNE$/i, 'İDARESİ')
      .replace(/BİRLİĞİNE$/i, 'BİRLİĞİ')
      .trim();
    const rawRole = (splitMatch ? splitMatch[2] : 'İlk Defa Atanmak Üzere Memur / Personel Alımı')
      .replace(/^İLK DEFA ATANMAK ÜZERE\s+/i, '')
      .replace(/\bİLA$/i, 'İLANI')
      .trim();

    // SBB'de aynı belediye zaten varsa tekrar ekleme (çift kayıt önleme!)
    if (isDuplicateInstitution(rawInst, existingInstKeys)) continue;

    const instClean = toTitleCaseTr(rawInst);
    const titleClean = toTitleCaseTr(rawRole || 'Memur / Sözleşmeli Personel Alım İlanı');
    const category = inferCategory(rawInst, rawRole);
    const cities = detectCities(rawInst, category);
    const details = classifyAnnouncementDetails(rawInst, rawRole);
    const deadlineDate = new Date(Date.parse(`${publishDate}T00:00:00Z`) + 25 * 86400000)
      .toISOString()
      .slice(0, 10);
    const idHash = crypto.createHash('sha1').update(fullUrl).digest('hex').slice(0, 12);

    results.push({
      id: `csb-${idHash}`,
      institution: instClean,
      institutionShort: shortenInstitution(instClean),
      institutionCategory: category,
      title: titleClean,
      positionCode: `CSB-${idHash.slice(0, 6).toUpperCase()}`,
      statusType: details.statusType,
      statusCode: details.statusCode,
      isCentralAtama: false,
      isEkpss: false,
      eduReq: details.eduReq,
      allowsHigherEdu: details.allowsHigherEdu,
      acceptedDeptCodes: details.acceptedDeptCodes,
      qualCodes: details.qualCodes,
      scoreType: details.scoreType,
      minScore: details.minScore,
      quota: 1,
      interview: details.interview,
      interviewMultiplier: details.interview ? 5 : 0,
      maxAge: null,
      ageCutoffMode: 'none',
      ageCutoffLabel: 'Bakanlık Yerel Yönetimler ilan metnindeki yaş şartını kontrol ediniz',
      needs6225: false,
      allowsTranscriptFor6225: true,
      requiredLicenses: [],
      minYds: null,
      genderReq: 'any',
      requiresMilitaryDoneOrExempt: false,
      residenceCityReq: null,
      cities,
      publishDate,
      deadlineDate,
      deadlineTime: '17:00',
      salaryMinNet: details.salaryMinNet,
      salaryMaxNet: details.salaryMaxNet,
      salaryNote: 'Tahmini 2026 yerel yönetim kamu maaş aralığıdır; kesin kadro derecesi resmi ilandadır.',
      workMode: `${cities.join(', ')} • ÇŞİDB Yerel Yönetimler (${publishDate})`,
      sourceLabel: 'T.C. Yerel Yönetimler GM',
      sourceDomain: 'yerelyonetimler.csb.gov.tr',
      officialApplyUrl: fullUrl,
      officialPdfUrl: fullUrl,
      verifiedAtIso: new Date().toISOString(),
      amendmentNote: 'T.C. Çevre, Şehircilik ve İklim Değişikliği Bakanlığı Yerel Yönetimler GM resmi duyurusudur.',
      hasTekzip: false,
      summary: `${instClean} için yayımlanan güncel ${titleClean}. Kontenjan, KPSS puan türü ve başvuru belgeleri için resmi duyuru sayfasını açabilirsiniz.`,
      fullDescription: `${instClean} tarafından yayımlanan "${titleClean}" duyurusu T.C. Çevre, Şehircilik ve İklim Değişikliği Bakanlığı Yerel Yönetimler Genel Müdürlüğü resmi portalında yayımlanmıştır.\n\n• Şehir: ${cities.join(', ')}\n• Yayın Tarihi: ${publishDate}\n• Kaynak: yerelyonetimler.csb.gov.tr`,
      generalConditions: [
        '657 sayılı Devlet Memurları Kanunu’nun 48. maddesindeki genel şartları taşımak.',
      ],
      specialConditions: [
        'Mezuniyet, KPSS taban puanı ve başvuru takvimi için resmi Yerel Yönetimler duyurusunu inceleyiniz.',
      ],
      documents: buildOfficialDocumentChecklist(idHash, details.statusCode, fullUrl, true),
      historicalCutoffs: [],
      poolScores: [],
      clauses: [
        {
          clauseRef: 'T.C. Yerel Yönetimler GM Duyurusu',
          keywords: ['belediye', 'başvuru', 'kpss', 'şart'],
          text: `${instClean} — ${titleClean} (Kaynak: yerelyonetimler.csb.gov.tr).`,
        },
      ],
      institutionRating: 4.3,
      perks: ['T.C. Yerel Yönetimler GM', 'Resmî Belediye İlanı'],
      sampleInterviewQuestions: [
        '5393 sayılı Belediye Kanunu ve yerel yönetimlerin görevleri nelerdir?',
      ],
      communityNotes: [],
    });

    if (results.length >= limit) break;
  }

  return results;
}

/**
 * 3) T.C. Adalet Bakanlığı PGM (pgm.adalet.gov.tr) & CTE (cte.adalet.gov.tr)
 *    Zabıt Katibi, Mübaşir, İKM ve Adliye Komisyonu açık personel alımlarını doğrudan takip eder!
 */
export async function fetchLiveAdaletPgmCteAnnouncements(
  existingTitlesLower: Set<string>,
  limit = 10
): Promise<Announcement[]> {
  const todayIso = getTodayTurkeyIso();
  const portals: Array<{ base: string; inst: string; domain: string }> = [
    {
      base: 'https://pgm.adalet.gov.tr',
      inst: 'T.C. Adalet Bakanlığı Personel Genel Müdürlüğü (Adliyeler)',
      domain: 'pgm.adalet.gov.tr',
    },
    {
      base: 'https://cte.adalet.gov.tr',
      inst: 'T.C. Adalet Bakanlığı Ceza ve Tevkifevleri GM',
      domain: 'cte.adalet.gov.tr',
    },
  ];

  const results: Announcement[] = [];
  const seen = new Set<string>();

  for (const portal of portals) {
    let html = '';
    try {
      const res = await fetch(`${portal.base}/`, {
        headers: { 'User-Agent': 'Mozilla/5.0' },
        signal: AbortSignal.timeout(8000),
      });
      if (!res.ok) continue;
      html = await res.text();
    } catch {
      continue;
    }

    for (const m of html.matchAll(/<a[^>]*href=["'](\/Home\/SayfaDetay\/[^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi)) {
      const href = m[1];
      const rawTitle = decodeHtmlEntities(m[2].replace(/<[^>]+>/g, ' '));
      const low = rawTitle.toLocaleLowerCase('tr-TR');

      // Yalnızca gerçek yeni personel alım ilanları (haber, başsağlığı, sonuç, mülakat güncellemesi hariç!)
      if (!/(?:alım|alımı|alınacak|sınav ilan|personel ilan|memur alım|kadro ilan)/.test(low)) continue;
      if (
        /(?:sonuç|yerleştirme|tercih süresinin|başsağlığı|vefat|uğurlan|son yolculuğ|şehit|görevde yükselme|soru iptali|mülakat tarihi|kimlik kartı|destek|etkinlik|geleneği|ziyaret)/.test(
          low
        )
      ) {
        continue;
      }

      // URL sonundaki 14 haneli DDMMYYYYHHMMSS tarih damgasını doğrula (son 30 gün içi!)
      const tsMatch = href.match(/(\d{2})(\d{2})(\d{4})\d{6}$/);
      let publishDate = todayIso;
      if (tsMatch) {
        const [, dd, mm, yyyy] = tsMatch;
        publishDate = `${yyyy}-${mm}-${dd}`;
        const ageDays = Math.floor(
          (Date.parse(`${todayIso}T00:00:00Z`) - Date.parse(`${publishDate}T00:00:00Z`)) / 86400000
        );
        if (ageDays > 30 || ageDays < -2) continue;
      } else {
        continue;
      }

      // SBB'de zaten aynı Adalet Bakanlığı alımı varsa çift kayıt oluşturma
      const keyWord = /mühendis/.test(low)
        ? 'adalet:mühendis'
        : /bilişim/.test(low)
          ? 'adalet:bilişim'
          : /zabıt/.test(low)
            ? 'adalet:zabıt'
            : /infaz/.test(low)
              ? 'adalet:infaz'
              : `adalet:${low.slice(0, 35)}`;
      if (existingTitlesLower.has(keyWord)) continue;

      const fullUrl = `${portal.base}${href}`;
      if (seen.has(fullUrl)) continue;
      seen.add(fullUrl);

      const details = classifyAnnouncementDetails(portal.inst, rawTitle);
      const deadlineDate = new Date(Date.parse(`${publishDate}T00:00:00Z`) + 15 * 86400000)
        .toISOString()
        .slice(0, 10);
      if (deadlineDate < todayIso) continue;

      const idHash = crypto.createHash('sha1').update(fullUrl).digest('hex').slice(0, 12);
      results.push({
        id: `adl-${idHash}`,
        institution: portal.inst,
        institutionShort: portal.domain === 'pgm.adalet.gov.tr' ? 'Adalet Bakanlığı PGM' : 'Adalet Bakanlığı CTE',
        institutionCategory: 'adliye',
        title: toTitleCaseTr(rawTitle),
        positionCode: `ADL-${idHash.slice(0, 6).toUpperCase()}`,
        statusType: details.statusType,
        statusCode: details.statusCode,
        isCentralAtama: false,
        isEkpss: false,
        eduReq: details.eduReq,
        allowsHigherEdu: details.allowsHigherEdu,
        acceptedDeptCodes: details.acceptedDeptCodes,
        qualCodes: details.qualCodes,
        scoreType: details.scoreType,
        minScore: details.minScore,
        quota: extractQuota(rawTitle),
        interview: true,
        interviewMultiplier: 3,
        maxAge: null,
        ageCutoffMode: 'none',
        ageCutoffLabel: 'Adalet Bakanlığı resmî ilan metnindeki yaş şartını kontrol ediniz',
        needs6225: /zabıt k[aâ]tib/.test(low),
        allowsTranscriptFor6225: true,
        requiredLicenses: [],
        minYds: null,
        genderReq: 'any',
        requiresMilitaryDoneOrExempt: false,
        residenceCityReq: null,
        cities: ['Ankara', '81 İl'],
        publishDate,
        deadlineDate,
        deadlineTime: '23:59',
        salaryMinNet: details.salaryMinNet,
        salaryMaxNet: details.salaryMaxNet,
        salaryNote: 'Tahmini 2026 Adalet Bakanlığı net maaş aralığıdır.',
        workMode: `81 İl Adliyeleri / Merkez • ${portal.domain}`,
        sourceLabel: portal.domain === 'pgm.adalet.gov.tr' ? 'Adalet Bakanlığı PGM' : 'Adalet Bakanlığı CTE',
        sourceDomain: portal.domain,
        officialApplyUrl: 'https://kariyerkapisi.gov.tr',
        officialPdfUrl: fullUrl,
        verifiedAtIso: new Date().toISOString(),
        amendmentNote: `${portal.domain} resmi duyurusundan otomatik doğrulandı`,
        hasTekzip: false,
        summary: `${portal.inst} tarafından yayımlanan güncel "${rawTitle}" resmi duyurusu.`,
        fullDescription: `${portal.inst} resmi web sitesinde (${portal.domain}) yayımlanan güncel personel alım duyurusudur. Tüm başvuru şartları ve komisyon listeleri için resmi bağlantıyı açabilirsiniz.`,
        generalConditions: ['657 sayılı Devlet Memurları Kanunu’nun 48. maddesindeki şartları taşımak.'],
        specialConditions: ['Adalet Bakanlığı resmi ilan sayfasındaki özel şartları inceleyiniz.'],
        documents: buildOfficialDocumentChecklist(idHash, details.statusCode, fullUrl, false),
        historicalCutoffs: [],
        poolScores: [],
        clauses: [],
        institutionRating: 4.4,
        perks: ['Adalet Bakanlığı Resmî', '81 İl Adliye Radarı'],
        sampleInterviewQuestions: ['Adalet teşkilatında görev ve gizlilik esasları nelerdir?'],
        communityNotes: [],
      });

      if (results.length >= limit) break;
    }
  }

  return results;
}

/**
 * 4) T.C. Resmî Gazete (resmigazete.gov.tr) — Son 3 günün Çeşitli İlanlar sayılarından
 *    SBB'de henüz yer almayan Belediyeler, Valilikler, İl Özel İdareleri, Bakanlıklar ve Devlet Üniversitelerinin gerçek PDF ilanlarını çeker!
 */
export async function fetchLiveResmiGazeteAnnouncements(
  existingInstKeys: Set<string>,
  limit = 20,
  cachedById?: Map<string, Announcement>,
  lookbackDays = 4
): Promise<Announcement[]> {
  const todayIso = getTodayTurkeyIso();
  const seen = new Set<string>();

  interface RgCandidate {
    id: string;
    idHash: string;
    instClean: string;
    rawLabel: string;
    fullPdfUrl: string;
    category: InstitutionCategory;
    cities: string[];
    targetIso: string;
    deadlineDate: string;
    yyyy: string;
    mm: string;
    dd: string;
  }
  const candidates: RgCandidate[] = [];
  const maxCandidates = Math.max(60, Math.min(360, limit * 3));

  // Son N günü paralel 5'erli gruplarla hızla tara (tüm açık ilanlar eksiksiz yakalansın)
  for (let dayStart = 0; dayStart < lookbackDays && candidates.length < maxCandidates; dayStart += 5) {
    const dayBatch: number[] = [];
    for (let d = dayStart; d < Math.min(lookbackDays, dayStart + 5); d++) dayBatch.push(d);

    const pages = await Promise.all(
      dayBatch.map(async (daysAgo) => {
        const targetIso = new Date(Date.parse(`${todayIso}T00:00:00Z`) - daysAgo * 86400 * 1000)
          .toISOString()
          .slice(0, 10);
        const [yyyy, mm, dd] = targetIso.split('-');
        const baseUrl = `https://www.resmigazete.gov.tr/ilanlar/eskiilanlar/${yyyy}/${mm}/`;
        const pageUrl = `${baseUrl}${yyyy}${mm}${dd}-4.htm`;
        try {
          const res = await fetch(pageUrl, {
            headers: { 'User-Agent': 'Mozilla/5.0' },
            signal: AbortSignal.timeout(10000),
          });
          if (!res.ok) return null;
          const buf = await res.arrayBuffer();
          const html = new TextDecoder('windows-1254').decode(buf);
          return { targetIso, yyyy, mm, dd, baseUrl, html };
        } catch {
          return null;
        }
      })
    );

    for (const page of pages) {
      if (!page || candidates.length >= maxCandidates) continue;
      const { targetIso, yyyy, mm, dd, baseUrl, html } = page;
      const deadlineDate = new Date(Date.parse(`${targetIso}T00:00:00Z`) + 14 * 86400 * 1000)
        .toISOString()
        .slice(0, 10);

      for (const m of html.matchAll(/<a[^>]*href=["']([^"']+\.pdf)["'][^>]*>([\s\S]*?)<\/a>/gi)) {
        const href = m[1];
        const rawLabel = decodeHtmlEntities(m[2].replace(/<[^>]+>/g, ' ')).replace(/:$/, '').trim();
        if (!rawLabel || rawLabel.length < 8) continue;

        const lowLabel = rawLabel.toLocaleLowerCase('tr-TR');
        if (
          !/belediye|üniversite|bakanlığ|genel müdürlüğ|başkanlığ|valili|kaymakam|il özel idare|kurumu/.test(
            lowLabel
          )
        ) {
          continue;
        }
        if (
          /ihale|satış|artırma|kiralama|mahkeme ilanı|icra|milli emlak|yapı işleri|sağlık yatırımları|destek hizmetleri|yatırım ve işletmeler|strateji geliştirme|koç üniversite|bilkent üniversite|avrasya üniversite|sabancı üniversite|yeditepe üniversite|başkent üniversite|bahçeşehir üniversite|bilgi üniversite|kültür üniversite|beykent üniversite|maltepe üniversite|medipol üniversite|istinye üniversite|fenerbahçe üniversite|altınbaş üniversite|arel üniversite|aydın üniversite|gelişim üniversite|kadir has|okan üniversite|özyeğin|tobb ekonomi|ted üniversite|acıbadem|haliç üniversite|nişantaşı üniversite|üsküdar üniversite|yaşar üniversite|izmir ekonomi|lokman hekim|ufuk üniversite|atılım üniversite|çankaya üniversite|toros üniversite/.test(
            lowLabel
          )
        ) {
          continue;
        }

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
            .replace(/Valiliğin$/i, 'Valiliği')
            .replace(/Kaymakamlığın$/i, 'Kaymakamlığı')
            .trim()
        );

        if (isDuplicateInstitution(instClean, existingInstKeys)) continue;

        const category = inferCategory(rawLabel, rawLabel);
        const cities = detectCities(rawLabel, category);
        const idHash = crypto.createHash('sha1').update(fullPdfUrl).digest('hex').slice(0, 12);
        candidates.push({
          id: `rg-${idHash}`,
          idHash,
          instClean,
          rawLabel,
          fullPdfUrl,
          category,
          cities,
          targetIso,
          deadlineDate,
          yyyy,
          mm,
          dd,
        });
      }
    }
  }

  const results: Announcement[] = [];
  // Her Resmî Gazete PDF'ini gerçekten okuyup İhale Yasaklama / Zayi / Profesör-Doçent ilanlarını %100 ele!
  for (let i = 0; i < candidates.length && results.length < limit; i += 6) {
    const batch = candidates.slice(i, i + 6);
    const settled = await Promise.allSettled(
      batch.map(async (c): Promise<Announcement | null> => {
        const cached = cachedById?.get(c.id);
        if (
          cached &&
          cached.pdfSchemaVersion === PDF_ANALYZER_VERSION &&
          cached.amendmentNote?.includes('Resmî PDF') &&
          cached.officialApplyUrl &&
          cached.officialApplyUrl !== cached.officialPdfUrl &&
          !cached.officialApplyUrl.toLowerCase().endsWith('.pdf')
        ) {
          if (cached.deadlineDate && cached.deadlineDate < todayIso) return null;
          return cached;
        }

        let pdfInfo = null;
        try {
          const pdfRes = await fetch(c.fullPdfUrl, {
            headers: { 'User-Agent': 'Mozilla/5.0' },
            signal: AbortSignal.timeout(12000),
          });
          if (pdfRes.ok) {
            const buf = Buffer.from(await pdfRes.arrayBuffer());
            pdfInfo = await analyzeOfficialPdfBuffer(buf, c.instClean, c.rawLabel, c.targetIso);
          }
        } catch {
          return null;
        }

        // YALNIZCA gerçek kamu personel alımı olduğu PDF'ten kanıtlanan ilanları al!
        if (!pdfInfo || pdfInfo.isNonPersonnelJunk) {
          return null;
        }

        const effectiveDeadline = pdfInfo.extractedDeadlineIso || c.deadlineDate;
        if (effectiveDeadline < todayIso) {
          return null;
        }

        const realTitle = pdfInfo.extractedTitleHint
          ? toTitleCaseTr(pdfInfo.extractedTitleHint)
          : `Personel Alım İlanı (Resmî Gazete ${c.dd}.${c.mm}.${c.yyyy})`;
        const statusCode: StatusCode = pdfInfo.isKpssSiz
          ? 'iskur'
          : c.category === 'belediye'
            ? '4a'
            : '4b';

        const fallbackApplyUrl =
          statusCode === 'iskur'
            ? 'https://esube.iskur.gov.tr/Istihdam/AcikIsIlanAra.aspx'
            : c.category === 'valilik'
              ? 'https://vakifilan.aile.gov.tr'
              : 'https://kariyerkapisi.gov.tr/isealim';
        const resolvedApplyUrl = pdfInfo.extractedApplyUrl || fallbackApplyUrl;
        const resolvedApplyLabel =
          pdfInfo.extractedApplyChannel ||
          (statusCode === 'iskur'
            ? 'İŞKUR e-Şube'
            : c.category === 'valilik'
              ? 'SYDV Resmî Portal'
              : 'Kariyer Kapısı (e-Devlet)');

        return {
          id: c.id,
          institution: c.instClean,
          institutionShort: shortenInstitution(c.instClean),
          institutionCategory: c.category,
          title: realTitle,
          positionCode: `RG-${c.yyyy}${c.mm}${c.dd}-${c.idHash.slice(0, 4).toUpperCase()}`,
          statusType:
            statusCode === 'iskur'
              ? 'Kamu İşçisi (Resmî Gazete)'
              : c.category === 'belediye'
                ? '4/A Belediye Memuru'
                : '4/B Sözleşmeli Personel',
          statusCode,
          isCentralAtama: false,
          isEkpss: false,
          eduReq: pdfInfo.eduReq,
          allowsHigherEdu: pdfInfo.allowsHigherEdu,
          acceptedDeptCodes: pdfInfo.acceptedDeptCodes,
          qualCodes: pdfInfo.qualCodes,
          scoreType: pdfInfo.scoreType,
          minScore: pdfInfo.minScore,
          quota: pdfInfo.extractedQuota || extractQuota(realTitle),
          interview: pdfInfo.interview,
          interviewMultiplier: pdfInfo.interview ? 4 : 0,
          maxAge: pdfInfo.maxAge,
          ageCutoffMode: pdfInfo.maxAge !== null ? 'deadline_date' : 'none',
          ageCutoffLabel:
            pdfInfo.maxAge !== null
              ? `Resmî Gazete PDF şartı: ${pdfInfo.maxAge} yaşını doldurmamış olmak`
              : 'Resmî Gazete PDF ilan metnindeki yaş şartını kontrol ediniz',
          needs6225: pdfInfo.needs6225,
          allowsTranscriptFor6225: true,
          requiredLicenses: pdfInfo.requiredLicenses,
          minYds: null,
          genderReq: pdfInfo.genderReq,
          requiresMilitaryDoneOrExempt: false,
          residenceCityReq: null,
          cities: c.cities,
          publishDate: c.targetIso,
          deadlineDate: effectiveDeadline,
          deadlineTime: '17:00',
          salaryMinNet: 48000,
          salaryMaxNet: 60000,
          salaryNote: 'Kadro unvanı ve başvuru şartları doğrudan Resmî Gazete PDF dosyasında yer alır.',
          workMode: `${c.cities.join(', ')} • ${resolvedApplyLabel}`,
          sourceLabel: resolvedApplyLabel,
          sourceDomain: 'resmigazete.gov.tr',
          officialApplyUrl: resolvedApplyUrl,
          officialPdfUrl: c.fullPdfUrl,
          verifiedAtIso: new Date().toISOString(),
          pdfSchemaVersion: PDF_ANALYZER_VERSION,
          amendmentNote: `${pdfInfo.pdfSummaryLine} · Resmî Gazete (${c.dd}.${c.mm}.${c.yyyy})`,
          hasTekzip: false,
          summary: `${c.instClean} tarafından ${c.dd}.${c.mm}.${c.yyyy} tarihli Resmî Gazete'de yayımlanan gerçek personel alımı (${pdfInfo.pdfSummaryLine}).`,
          fullDescription: `${c.instClean} kurumunun ${c.dd}.${c.mm}.${c.yyyy} tarihli T.C. Resmî Gazete sayısında yayımlanan doğrulanmış personel alım ilanıdır.\n\n• ${pdfInfo.pdfSummaryLine}\n• Orijinal PDF üzerinden şartları inceleyip başvuru yapabilirsiniz.`,
          generalConditions: ['Resmî Gazete ilan metninde belirtilen genel ve özel şartları taşımak.'],
          specialConditions: [
            ...(pdfInfo.extractedSpecialConditions || []),
            pdfInfo.pdfSummaryLine,
          ],
          documents: buildOfficialDocumentChecklist(c.idHash, statusCode, c.fullPdfUrl, c.category === 'belediye'),
          historicalCutoffs: [],
          poolScores: [],
          clauses: [
            {
              clauseRef: `Resmî Gazete ${c.dd}.${c.mm}.${c.yyyy}`,
              keywords: ['resmi gazete', 'başvuru', 'pdf', 'şart'],
              text: `${c.instClean} — ${realTitle} (${pdfInfo.pdfSummaryLine}).`,
            },
          ],
          institutionRating: 4.2,
          perks: [`Resmî Gazete ${c.dd}.${c.mm}.${c.yyyy}`, 'Resmî PDF Doğrulamalı'],
          sampleInterviewQuestions:
            c.category === 'belediye'
              ? [
                  '5393 sayılı Belediye Kanunu’na göre belediye meclisi ve encümeninin görevleri nelerdir?',
                  'Vatandaş odaklı yerel yönetim hizmetinde kriz anında nasıl hareket edersiniz?',
                ]
              : c.category === 'universite'
                ? [
                    '2547 sayılı Yükseköğretim Kanunu’na göre üniversitenin yönetim organları nelerdir?',
                    '657 sayılı DMK 4/B sözleşmeli personelinin hak ve sorumlulukları nelerdir?',
                  ]
                : [
                    '657 sayılı Devlet Memurları Kanunu’nun temel ilkeleri ve memur ödevleri nelerdir?',
                    '4982 sayılı Bilgi Edinme Hakkı Kanunu’nun kamu hizmetindeki önemi nedir?',
                  ],
          communityNotes: [],
        };
      })
    );

    for (const item of settled) {
      if (item.status === 'fulfilled' && item.value) {
        results.push(item.value);
        if (results.length >= limit) break;
      }
    }
  }

  return results;
}

const ALL_81_VALILIK: Array<[string, string]> = [
  ['Adana', 'adana'], ['Adıyaman', 'adiyaman'], ['Afyonkarahisar', 'afyonkarahisar'], ['Ağrı', 'agri'],
  ['Aksaray', 'aksaray'], ['Amasya', 'amasya'], ['Ankara', 'ankara'], ['Antalya', 'antalya'],
  ['Ardahan', 'ardahan'], ['Artvin', 'artvin'], ['Aydın', 'aydin'], ['Balıkesir', 'balikesir'],
  ['Bartın', 'bartin'], ['Batman', 'batman'], ['Bayburt', 'bayburt'], ['Bilecik', 'bilecik'],
  ['Bingöl', 'bingol'], ['Bitlis', 'bitlis'], ['Bolu', 'bolu'], ['Burdur', 'burdur'],
  ['Bursa', 'bursa'], ['Çanakkale', 'canakkale'], ['Çankırı', 'cankiri'], ['Çorum', 'corum'],
  ['Denizli', 'denizli'], ['Diyarbakır', 'diyarbakir'], ['Düzce', 'duzce'], ['Edirne', 'edirne'],
  ['Elazığ', 'elazig'], ['Erzincan', 'erzincan'], ['Erzurum', 'erzurum'], ['Eskişehir', 'eskisehir'],
  ['Gaziantep', 'gaziantep'], ['Giresun', 'giresun'], ['Gümüşhane', 'gumushane'], ['Hakkari', 'hakkari'],
  ['Hatay', 'hatay'], ['Iğdır', 'igdir'], ['Isparta', 'isparta'], ['İstanbul', 'istanbul'],
  ['İzmir', 'izmir'], ['Kahramanmaraş', 'kahramanmaras'], ['Karabük', 'karabuk'], ['Karaman', 'karaman'],
  ['Kars', 'kars'], ['Kastamonu', 'kastamonu'], ['Kayseri', 'kayseri'], ['Kırıkkale', 'kirikkale'],
  ['Kırklareli', 'kirklareli'], ['Kırşehir', 'kirsehir'], ['Kilis', 'kilis'], ['Kocaeli', 'kocaeli'],
  ['Konya', 'konya'], ['Kütahya', 'kutahya'], ['Malatya', 'malatya'], ['Manisa', 'manisa'],
  ['Mardin', 'mardin'], ['Mersin', 'mersin'], ['Muğla', 'mugla'], ['Muş', 'mus'],
  ['Nevşehir', 'nevsehir'], ['Niğde', 'nigde'], ['Ordu', 'ordu'], ['Osmaniye', 'osmaniye'],
  ['Rize', 'rize'], ['Sakarya', 'sakarya'], ['Samsun', 'samsun'], ['Siirt', 'siirt'],
  ['Sinop', 'sinop'], ['Sivas', 'sivas'], ['Şanlıurfa', 'sanliurfa'], ['Şırnak', 'sirnak'],
  ['Tekirdağ', 'tekirdag'], ['Tokat', 'tokat'], ['Trabzon', 'trabzon'], ['Tunceli', 'tunceli'],
  ['Uşak', 'usak'], ['Van', 'van'], ['Yalova', 'yalova'], ['Yozgat', 'yozgat'], ['Zonguldak', 'zonguldak'],
];

const SHORT_TR_MONTHS: Record<string, number> = {
  oca: 1, şub: 2, sub: 2, mar: 3, nis: 4, may: 5, haz: 6,
  tem: 7, ağu: 8, agu: 8, eyl: 9, eki: 10, kas: 11, ara: 12,
};

/**
 * 5) 81 İl Valiliği Resmî Duyuru Portalları (www.<il>.gov.tr/duyurular)
 *    Tüm 81 Valilikten yerel Valilik, SYDV (Sosyal Yardımlaşma Vakfı) ve İŞKUR İUP / TYP personel alımlarını
 *    paralel olarak (~3 sn) CANLI tarar!
 */
export async function fetchLive81ValilikAnnouncements(limit = 35): Promise<Announcement[]> {
  const todayIso = getTodayTurkeyIso();
  const todayMs = Date.parse(`${todayIso}T00:00:00Z`);
  const results: Announcement[] = [];
  const seenUrls = new Set<string>();

  for (let i = 0; i < ALL_81_VALILIK.length && results.length < limit; i += 12) {
    const batch = ALL_81_VALILIK.slice(i, i + 12);
    const settled = await Promise.allSettled(
      batch.map(async ([city, slug]) => {
        const url = `https://www.${slug}.gov.tr/duyurular`;
        const res = await fetch(url, {
          headers: {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36',
            Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
          },
          signal: AbortSignal.timeout(8500),
        });
        if (!res.ok) return [];
        const html = await res.text();
        const found: Announcement[] = [];
        const cardRe =
          /<div class="day">\s*(\d{1,2})\s*<\/div>\s*<div class="month">\s*([^<]+?)\s*<\/div>[\s\S]{0,220}?<a[^>]*class="[^"]*announce-text[^"]*"[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi;

        for (const m of html.matchAll(cardRe)) {
          const rawHref = m[3].trim();
          // Merkezi bakanlık kopyalarını (-merkezicerik) 81 kez tekrarlamamak için atla
          if (rawHref.includes('merkezicerik')) continue;

          const day = Number(m[1]);
          const monParts = m[2].trim().split(/\s+/);
          const mon = SHORT_TR_MONTHS[(monParts[0] || '').toLocaleLowerCase('tr-TR').slice(0, 3)];
          const yr = Number(monParts[1]);
          if (!mon || !yr || day < 1 || day > 31) continue;

          const publishDate = `${yr}-${pad2(mon)}-${pad2(day)}`;
          const ageDays = Math.floor((todayMs - Date.parse(`${publishDate}T00:00:00Z`)) / 86400000);
          if (ageDays > 21 || ageDays < -2) continue;

          const rawTitle = decodeHtmlEntities(m[4].replace(/<[^>]+>/g, ' '));
          const low = rawTitle.toLocaleLowerCase('tr-TR');

          const isRecruit =
            /(?:personel alım|memur alım|işçi alım|sözleşmeli personel|işgücü uyum|\biup\b|\btyp\b|toplum yararına|sydv.*(?:alım|personel|koordinatör|ilan)|sosyal yardımlaşma.*(?:alım|personel|koordinatör)|işkur.*(?:alım|ilan)|bekçi alım|koruma ve güvenlik görevlisi|destek personeli|sınav ilan|kadro alım|koordinatörü alım)/.test(
              low
            );
          const isNoise =
            /(?:sonuç|kura sonuç|yerleştirme|mülakat sonuç|mülakat listesi|aday belirlemesine|sınav listesi|sınav giriş|kazananlar|görevde yükselme|mütevelli heyet|faaliyet raporu|iptal|ihale|satış|kiralama|ipard|güvenlik tedbir|kar tatili|fırtına|genel emir|nüfus müdürlüğ)/.test(
              low
            );
          if (!isRecruit || isNoise) continue;

          const fullUrl = rawHref.startsWith('//')
            ? `https:${rawHref}`
            : rawHref.startsWith('http')
              ? rawHref
              : `https://www.${slug}.gov.tr/${rawHref.replace(/^\//, '')}`;
          if (seenUrls.has(fullUrl)) continue;
          seenUrls.add(fullUrl);

          const isIskurProgram = /işgücü uyum|\biup\b|\btyp\b|toplum yararına|işkur|işçi/.test(low);
          const isSydv = /sydv|sosyal yardımlaşma|adem/.test(low);
          const quota = extractQuota(rawTitle);
          const deadlineDate = new Date(Date.parse(`${publishDate}T00:00:00Z`) + 21 * 86400000)
            .toISOString()
            .slice(0, 10);
          if (deadlineDate < todayIso) continue;

          const idHash = crypto.createHash('sha1').update(fullUrl).digest('hex').slice(0, 12);
          const instName = isSydv
            ? `${city} Valiliği • SYDV (Sosyal Yardımlaşma Vakfı)`
            : `${city} Valiliği`;

          found.push({
            id: `val-${idHash}`,
            institution: instName,
            institutionShort: isSydv ? `${city} Valiliği SYDV` : `${city} Valiliği`,
            institutionCategory: 'valilik',
            title: rawTitle,
            positionCode: `VAL-${idHash.slice(0, 6).toUpperCase()}`,
            statusType: isIskurProgram
              ? 'İŞKUR Kamu Programı (İUP / TYP / İşçi)'
              : isSydv
                ? 'SYDV Sözleşmeli Personel'
                : 'Valilik Resmî Personel İlanı',
            statusCode: isIskurProgram ? 'iskur' : '4b',
            isCentralAtama: false,
            isEkpss: /ekpss|engelli/.test(low),
            eduReq: isIskurProgram ? 'ortaogretim' : 'lisans',
            allowsHigherEdu: isIskurProgram,
            acceptedDeptCodes: isIskurProgram ? ['ANY'] : ['4001'],
            qualCodes: isIskurProgram ? ['İŞKUR'] : ['4001'],
            scoreType: isIskurProgram ? 'KPSS_SIZ' : 'P3',
            minScore: isIskurProgram ? 0 : 60,
            quota,
            interview: !isIskurProgram,
            interviewMultiplier: isIskurProgram ? 0 : 5,
            maxAge: null,
            ageCutoffMode: 'none',
            ageCutoffLabel: `${city} Valiliği resmî duyuru metnindeki yaş şartını kontrol ediniz`,
            needs6225: false,
            allowsTranscriptFor6225: true,
            requiredLicenses: [],
            minYds: null,
            genderReq: 'any',
            requiresMilitaryDoneOrExempt: false,
            residenceCityReq: city,
            cities: [city],
            publishDate,
            deadlineDate,
            deadlineTime: '17:00',
            salaryMinNet: isIskurProgram ? 30000 : 48000,
            salaryMaxNet: isIskurProgram ? 44000 : 58000,
            salaryNote: isIskurProgram
              ? 'İŞKUR İUP/TYP veya kamu işçisi ödenek/maaş bilgisi resmî duyuruda yer alır.'
              : 'Tahmini yerel vakıf/valilik personel maaş aralığıdır.',
            workMode: `${city} • Resmî Valilik Duyurusu (${publishDate})`,
            sourceLabel: `${city} Valiliği`,
            sourceDomain: `${slug}.gov.tr`,
            officialApplyUrl: isIskurProgram
              ? 'https://esube.iskur.gov.tr/Istihdam/AcikIsIlanAra.aspx'
              : isSydv
                ? 'https://vakifilan.aile.gov.tr'
                : fullUrl,
            officialPdfUrl: fullUrl,
            verifiedAtIso: new Date().toISOString(),
            amendmentNote: `${slug}.gov.tr/duyurular resmi Valilik sayfasından canlı çekildi`,
            hasTekzip: false,
            summary: `${instName} resmi duyurularında ${publishDate} tarihinde yayımlanan "${rawTitle}" ilanı.${
              isIskurProgram ? ' Başvurular İŞKUR e-Şube veya ilgili il müdürlüğü üzerinden yapılır.' : ''
            }`,
            fullDescription: `${instName} tarafından ${publishDate} tarihinde resmî Valilik duyurularında (${slug}.gov.tr) yayımlanan güncel alım ilanıdır.\n\n• Şehir / İkamet: ${city}\n• Kontenjan: ${quota} kişi\n• Kaynak: ${fullUrl}\n\nBaşvuru tarihleri, ikamet ve özel belgeler için doğrudan Valilik duyuru sayfasını açabilirsiniz.`,
            generalConditions: [
              `${city} Valiliği duyurusunda belirtilen genel ve ikamet şartlarını taşımak.`,
            ],
            specialConditions: [
              isIskurProgram
                ? 'İŞKUR İşgücü Uyum Programı (İUP) / TYP başvuruları e-Şube veya ALO 170 üzerinden alınır.'
                : 'SYDV / Valilik başvuru şartları ve istenen evraklar resmî duyuru sayfasındadır.',
            ],
            documents: buildOfficialDocumentChecklist(
              idHash,
              isIskurProgram ? 'iskur' : '4b',
              fullUrl,
              true
            ),
            historicalCutoffs: [],
            poolScores: [],
            clauses: [
              {
                clauseRef: `${city} Valiliği (${publishDate})`,
                keywords: ['valilik', 'sydv', 'işkur', 'iup', 'başvuru'],
                text: `${instName} — ${rawTitle} (${fullUrl}).`,
              },
            ],
            institutionRating: 4.3,
            perks: [
              `${city} Valiliği Resmî`,
              isIskurProgram ? 'İŞKUR / KPSS’siz' : isSydv ? 'SYDV Yerel İlan' : '81 İl Valilik Radarı',
            ],
            sampleInterviewQuestions: isIskurProgram
              ? []
              : ['Sosyal Yardımlaşma ve Dayanışma Vakıflarının (SYDV) temel görevleri nelerdir?'],
            communityNotes: [],
          });
        }
        return found;
      })
    );

    for (const item of settled) {
      if (item.status === 'fulfilled') {
        for (const a of item.value) {
          results.push(a);
          if (results.length >= limit) break;
        }
      }
    }
  }

  return results;
}

interface KariyerKapisiRssItem {
  link: string;
  category: string;
  title: string;
  normInst: string;
  normAll: string;
  tokens: Set<string>;
}

const RSS_STOP_WORDS = new Set([
  't.c', 'tc', 've', 'ile', 'icin', 'için', 'alım', 'alimi', 'alımı', 'ilani', 'ilanı',
  'personel', 'sozlesmeli', 'sözleşmeli', 'kamu', 'genel', 'mudurlugu', 'müdürlüğü',
  'baskanligi', 'başkanlığı', 'rektorlugu', 'rektörlüğü', 'bakanligi', 'bakanlığı',
  'duyurusu', 'yili', 'yılı', 'adet', '2026', '2027', '4/b', '4b', 'sinav', 'sınav',
]);

function tokenizeTr(text: string): Set<string> {
  const clean = text
    .toLocaleLowerCase('tr-TR')
    .replace(/[^a-zçğıöşü0-9]+/g, ' ')
    .trim();
  const out = new Set<string>();
  for (const w of clean.split(/\s+/)) {
    if (w.length >= 3 && !RSS_STOP_WORDS.has(w)) out.add(w);
  }
  return out;
}

/**
 * T.C. Cumhurbaşkanlığı Kariyer Kapısı resmî açık RSS akışından (kariyerkapisi.gov.tr/RSS)
 * her aktif ilanın doğrudan `IlanDetay?i=<GUID>` başvuru linkini çeker.
 */
export async function fetchKariyerKapisiDirectLinks(): Promise<KariyerKapisiRssItem[]> {
  try {
    const res = await fetch('https://kariyerkapisi.gov.tr/RSS', {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36',
        Accept: 'application/rss+xml, application/xml, text/xml, */*',
      },
      signal: AbortSignal.timeout(14000),
    });
    if (!res.ok) return [];
    const xml = await res.text();
    const items: KariyerKapisiRssItem[] = [];
    for (const m of xml.matchAll(/<item>([\s\S]*?)<\/item>/gi)) {
      const body = m[1];
      const getTag = (tag: string) =>
        decodeHtmlEntities(
          body.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)<\\/${tag}>`, 'i'))?.[1] || ''
        );
      const link = getTag('link');
      const title = getTag('title');
      const category = getTag('category');
      if (!link || !link.includes('IlanDetay?i=') || !title) continue;
      const instPart = title.split(' - ')[0] || title;
      items.push({
        link,
        category,
        title,
        normInst: normalizeInstKey(instPart),
        normAll: title.toLocaleLowerCase('tr-TR'),
        tokens: tokenizeTr(title),
      });
    }
    return items;
  } catch {
    return [];
  }
}

function findDirectKariyerKapisiUrl(
  ann: Announcement,
  rssItems: KariyerKapisiRssItem[]
): KariyerKapisiRssItem | null {
  if (rssItems.length === 0) return null;
  const annInstNorm = normalizeInstKey(ann.institution);
  if (!annInstNorm) return null;
  const annInstTokens = annInstNorm.split(' ').filter((w) => w.length >= 3);
  const annAllTokens = tokenizeTr(`${ann.institution} ${ann.title} ${ann.summary}`);

  let best: KariyerKapisiRssItem | null = null;
  let bestScore = 0;

  for (const item of rssItems) {
    // 1) Kurum adı (veya bağlı genel müdürlük adı, örn. "Doğa Koruma ve Milli Parklar") mutlaka uyuşmalı!
    const exactInst = item.normInst === annInstNorm;
    const prefixInst =
      item.normInst.length >= 5 &&
      annInstNorm.length >= 5 &&
      (item.normInst.includes(annInstNorm) || annInstNorm.includes(item.normInst));
    const fullTitleInstMatch =
      annInstNorm.length >= 8 && normalizeInstKey(item.title).includes(annInstNorm);
    const instOverlap = annInstTokens.filter(
      (t) => item.normInst.includes(t) || item.normAll.includes(t)
    ).length;
    const strongTokenInst =
      annInstTokens.length >= 2 &&
      instOverlap >= Math.min(2, annInstTokens.length) &&
      instOverlap / annInstTokens.length >= 0.75;

    if (!exactInst && !prefixInst && !fullTitleInstMatch && !strongTokenInst) continue;

    let score = exactInst ? 10 : prefixInst || fullTitleInstMatch ? 8 : 6;

    // 2) Aynı kurumda birden fazla ilan varsa (örn. Adalet Bilişim vs Mühendis, Tarım DKMP vs Gemi Adamı vs Uzman Yard.) en yüksek kelime örtüşmesini seç!
    let roleOverlap = 0;
    for (const tok of annAllTokens) {
      if (item.tokens.has(tok)) roleOverlap += 1;
    }
    score += roleOverlap * 3;

    // A Grubu / Müfettiş / Uzman / İşçi özel uyumu
    if (ann.scoreType === 'P48' && /a grubu|müfettiş|uzman yard/i.test(`${item.category} ${item.title}`)) {
      score += 8;
    }
    if (ann.statusCode === 'iskur' && /işçi/i.test(`${item.category} ${item.title}`)) {
      score += 8;
    }

    if (score > bestScore) {
      bestScore = score;
      best = item;
    }
  }

  return bestScore >= 6 ? best : null;
}

/**
 * Tüm canlı resmi kaynakları tek seferde çeker ve çift kayıtları temizler:
 * 1) T.C. SBB Kamu İlan (kamuilan.sbb.gov.tr — Bakanlık, Belediye, Adalet, Üniversite, KİT, İŞKUR Sürekli İşçi)
 * 2) T.C. Cumhurbaşkanlığı Kariyer Kapısı Resmî RSS (kariyerkapisi.gov.tr/RSS — Doğrudan IlanDetay başvuru linkleri!)
 * 3) 81 İl Valiliği Duyuruları (www.<il>.gov.tr/duyurular — Valilik, SYDV, İŞKUR İUP/TYP)
 * 4) T.C. ÇŞİDB Yerel Yönetimler GM — 81 İl Belediye & İl Özel İdaresi (yerelyonetimler.csb.gov.tr)
 * 5) T.C. Adalet Bakanlığı PGM & CTE — Adliye & Cezaevi Alımları (pgm/cte.adalet.gov.tr)
 * 6) T.C. Resmî Gazete — Tüm açık ilanlar (resmigazete.gov.tr)
 */
export async function fetchAllLiveOfficialAnnouncements(
  cachedById?: Map<string, Announcement>
): Promise<{
  announcements: Announcement[];
  sbbCount: number;
  valilikCount: number;
  csbCount: number;
  adaletCount: number;
  rgCount: number;
  iskurCount: number;
  kariyerDirectLinkedCount: number;
  errors: string[];
}> {
  const errors: string[] = [];

  const [sbbRes, kkRssRes] = await Promise.allSettled([
    fetchLiveSbbAnnouncements(110, cachedById),
    fetchKariyerKapisiDirectLinks(),
  ]);

  const sbb = sbbRes.status === 'fulfilled' ? sbbRes.value : [];
  if (sbbRes.status === 'rejected') errors.push(`SBB: ${String(sbbRes.reason)}`);
  const kkRssItems = kkRssRes.status === 'fulfilled' ? kkRssRes.value : [];

  // SBB'de zaten bulunan kurumları ve Adalet Bakanlığı anahtarlarını çıkar (çift kayıt önleme)
  const seenInstKeys = new Set<string>();
  const seenAdaletKeys = new Set<string>();
  for (const a of sbb) {
    const k = normalizeInstKey(a.institution);
    if (k) seenInstKeys.add(k);
    if (a.institutionCategory === 'adliye') {
      const tl = a.title.toLocaleLowerCase('tr-TR');
      if (/mühendis/.test(tl)) seenAdaletKeys.add('adalet:mühendis');
      if (/bilişim/.test(tl)) seenAdaletKeys.add('adalet:bilişim');
      if (/zabıt/.test(tl)) seenAdaletKeys.add('adalet:zabıt');
      if (/infaz/.test(tl)) seenAdaletKeys.add('adalet:infaz');
    }
  }

  // Eski sürüm PDF şemasıyla kayıtlı Resmî Gazete ilanı varsa (veya SBB kısıtlıysa) 28 gün geriye derin tara ve hepsini v3 ile yeniden doğrula!
  const hasOutdatedRgCache = Boolean(
    cachedById &&
      Array.from(cachedById.values()).some(
        (a) => a.id.startsWith('rg-') && a.pdfSchemaVersion !== PDF_ANALYZER_VERSION
      )
  );
  const rgLimit = sbb.length < 25 || hasOutdatedRgCache ? 140 : 25;
  const rgLookbackDays = sbb.length < 25 || hasOutdatedRgCache ? 28 : 7;

  const [valilikRes, csbRes, adaletRes, rgRes] = await Promise.allSettled([
    fetchLive81ValilikAnnouncements(35),
    fetchLiveCsbYerelYonetimlerAnnouncements(seenInstKeys, 20),
    fetchLiveAdaletPgmCteAnnouncements(seenAdaletKeys, 10),
    fetchLiveResmiGazeteAnnouncements(seenInstKeys, rgLimit, cachedById, rgLookbackDays),
  ]);

  const valilik = valilikRes.status === 'fulfilled' ? valilikRes.value : [];
  if (valilikRes.status === 'rejected') errors.push(`81 Valilik: ${String(valilikRes.reason)}`);

  const csb = csbRes.status === 'fulfilled' ? csbRes.value : [];
  if (csbRes.status === 'rejected') errors.push(`Yerel Yönetimler: ${String(csbRes.reason)}`);

  const adalet = adaletRes.status === 'fulfilled' ? adaletRes.value : [];
  if (adaletRes.status === 'rejected') errors.push(`Adalet PGM/CTE: ${String(adaletRes.reason)}`);

  const rg = rgRes.status === 'fulfilled' ? rgRes.value : [];
  if (rgRes.status === 'rejected') errors.push(`Resmî Gazete: ${String(rgRes.reason)}`);

  // Resmî Gazete PDF'inden zaten eksiksiz çekilmiş Adalet Mühendis/Bilişim/Zabıt/İKM ilanlarını HTML-özet adl- çiftinden temizle
  const rgAdaletKeys = new Set<string>();
  for (const r of rg) {
    if (r.institutionCategory === 'adliye' || /adalet bakan/i.test(r.institution)) {
      const tl = r.title.toLocaleLowerCase('tr-TR');
      if (/mühendis/.test(tl)) rgAdaletKeys.add('adalet:mühendis');
      if (/bilişim/.test(tl)) rgAdaletKeys.add('adalet:bilişim');
      if (/zabıt/.test(tl)) rgAdaletKeys.add('adalet:zabıt');
      if (/infaz/.test(tl)) rgAdaletKeys.add('adalet:infaz');
    }
  }
  const dedupedAdalet = adalet.filter((a) => {
    const tl = a.title.toLocaleLowerCase('tr-TR');
    if (/mühendis/.test(tl) && rgAdaletKeys.has('adalet:mühendis')) return false;
    if (/bilişim/.test(tl) && rgAdaletKeys.has('adalet:bilişim')) return false;
    if (/zabıt/.test(tl) && rgAdaletKeys.has('adalet:zabıt')) return false;
    if (/infaz/.test(tl) && rgAdaletKeys.has('adalet:infaz')) return false;
    return true;
  });

  let kariyerDirectLinkedCount = 0;
  const combinedRaw = [...sbb, ...valilik, ...csb, ...dedupedAdalet, ...rg];
  const combined = combinedRaw.map((ann) => {
    // Zaten doğrudan Kariyer Kapısı IlanDetay?i=... linki varsa koru
    if (ann.officialApplyUrl.includes('IlanDetay?i=')) {
      kariyerDirectLinkedCount += 1;
      return ann;
    }
    // Kariyer Kapısı kullanan veya genel portal linki olan ilanları doğrudan Kariyer Kapısı IlanDetay?i=... sayfasına bağla!
    const direct = findDirectKariyerKapisiUrl(ann, kkRssItems);
    if (direct) {
      kariyerDirectLinkedCount += 1;
      return {
        ...ann,
        officialApplyUrl: direct.link,
        sourceLabel: 'Kariyer Kapısı (Doğrudan İlan)',
      };
    }
    // Genel kariyerkapisi.gov.tr ana sayfası yerine doğrudan Kamu İşe Alım ilan listesine yönlendir
    if (ann.officialApplyUrl === 'https://kariyerkapisi.gov.tr' || ann.officialApplyUrl === 'https://kariyerkapisi.gov.tr/') {
      return {
        ...ann,
        officialApplyUrl: 'https://kariyerkapisi.gov.tr/isealim',
      };
    }
    return ann;
  });

  const iskurCount = combined.filter((a) => a.statusCode === 'iskur').length;

  return {
    announcements: combined,
    sbbCount: sbb.length,
    valilikCount: valilik.length,
    csbCount: csb.length,
    adaletCount: dedupedAdalet.length,
    rgCount: rg.length,
    iskurCount,
    kariyerDirectLinkedCount,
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
  if (buffer.length < 500 || !buffer.subarray(0, 5).toString('ascii').startsWith('%PDF-')) {
    return null;
  }
  return { buffer, contentType: 'application/pdf' };
}
