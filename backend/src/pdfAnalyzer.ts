import { extractText } from 'unpdf';
import type { EducationLevel, ScoreType } from './types.ts';

export interface ParsedPdfRequirements {
  isNonPersonnelJunk: boolean;
  hasP94: boolean;
  hasP93: boolean;
  hasP3: boolean;
  hasP48: boolean;
  isKpssSiz: boolean;
  allowedEduLevels: EducationLevel[];
  eduReq: EducationLevel;
  allowsHigherEdu: boolean;
  scoreType: ScoreType;
  minScore: number;
  maxAge: number | null;
  interview: boolean;
  genderReq: 'any' | 'erkek' | 'kadin';
  needs6225: boolean;
  requiredLicenses: string[];
  acceptedDeptCodes: string[];
  qualCodes: string[];
  extractedTitleHint: string | null;
  pdfSummaryLine: string;
}

/**
 * Resmî SBB veya Resmî Gazete PDF baytlarını okur;
 * ihale/yasaklama/zayi/akademik ilanları ayıklar, gerçek kamu personel alım şartlarını çıkarır.
 */
export async function analyzeOfficialPdfBuffer(
  buffer: Buffer,
  fallbackInst: string,
  fallbackTitle: string
): Promise<ParsedPdfRequirements | null> {
  if (!buffer || buffer.length < 400 || !buffer.subarray(0, 5).toString('ascii').startsWith('%PDF-')) {
    return null;
  }

  let text = '';
  try {
    const extracted = await extractText(new Uint8Array(buffer), { mergePages: true });
    text = typeof extracted.text === 'string' ? extracted.text : '';
  } catch {
    return null;
  }

  const cleanText = text.replace(/\s+/g, ' ').trim();
  if (cleanText.length < 60) return null;

  const low = cleanText.toLocaleLowerCase('tr-TR');
  const titleLow = `${fallbackInst} ${fallbackTitle}`.toLocaleLowerCase('tr-TR');

  // 1) Resmî Gazete / SBB personel alımı OLMAYAN kayıtları kesin olarak tespit et
  const isYasaklamaOrIhale =
    /(?:ihalelere katılmaktan yasaklama|4734 sayılı|2886 sayılı|yapım işi ihale|mal alımı ihale|hizmet alımı ihale|taşınmaz satış|dosyasının zayi|yapı denetim ltd|yürütmenin durdurulmasına ilişkin ilan)/.test(
      low
    ) && !/(?:personel alım|memur alım|işçi alım|sözleşmeli personel|itfaiye eri|zabıta memuru)/.test(low);

  const isPureAcademic =
    /(?:öğretim üyesi|profesör|doçent|doktor öğretim üyesi|2547 sayılı kanun)/.test(low) &&
    !/(?:657 sayılı|sözleşmeli personel|memur alım|işçi alım|destek personeli|büro personeli|itfaiye|zabıta)/.test(
      low
    );

  const isOnlyAmendmentOrCancel =
    /(?:ilanı iptal edilmiştir|iptal ilanı|düzeltme ilanı)/.test(low.slice(0, 400)) &&
    !/(?:başvuru şartları|kpss|genel şartlar)/.test(low);

  const hasAnyRecruitmentSignal =
    /(?:personel alım|memur alım|işçi alım|sözleşmeli personel|uzman yardımc|müfettiş yardımc|denetçi yardımc|kontrolör|itfaiye eri|zabıta memuru|zabıt k[aâ]tib|infaz ve koruma|uzman erbaş|sözleşmeli er|subay|astsubay|komiser|kpss|657 sayılı)/.test(
      low
    );

  if (isYasaklamaOrIhale || isPureAcademic || isOnlyAmendmentOrCancel || !hasAnyRecruitmentSignal) {
    return {
      isNonPersonnelJunk: true,
      hasP94: false,
      hasP93: false,
      hasP3: false,
      hasP48: false,
      isKpssSiz: false,
      allowedEduLevels: [],
      eduReq: 'lisans',
      allowsHigherEdu: false,
      scoreType: 'P3',
      minScore: 70,
      maxAge: null,
      interview: false,
      genderReq: 'any',
      needs6225: false,
      requiredLicenses: [],
      acceptedDeptCodes: [],
      qualCodes: [],
      extractedTitleHint: null,
      pdfSummaryLine: '',
    };
  }

  // 2) Kesin Eğitim Düzeyleri (KPSS P94 / P93 / P3 / P48 / KPSS'siz)
  const titleRequiresLisansOnly =
    /(?:en az dört yıl|fakülte veya yüksekokul|muvazzaf subay|komiser yardımc|müfettiş yardımc|uzman yardımc|denetçi yardımc|kontrolör|mühendis|mimar|bilişim personeli|\bavukat\b|restoratör)/.test(
      titleLow
    );

  const hasP94 =
    !titleRequiresLisansOnly &&
    /\bkpss\s*p\s*94\b|\bp\s*94\b|ortaöğretim\s*(?:\(lise\))?\s*(?:düzeyi|mezun|kurum)|lise\s*(?:ve\s*dengi\s*okul)?\s*mezun/.test(
      low
    );
  const hasP93 =
    !titleRequiresLisansOnly &&
    /\bkpss\s*p\s*93\b|\bp\s*93\b|ön\s*lisans\s*(?:düzeyi|mezun|program)/.test(low);
  const hasP48 =
    /\bkpss\s*p\s*(?:48|1|2|4|5|6|7|8|9|1\d|2\d|3\d|4[0-79])\b|\bp\s*48\b/.test(low) &&
    /(?:müfettiş|uzman yard|denetçi|kontrolör|kaymakam)/.test(`${low} ${titleLow}`);
  const hasP3 =
    titleRequiresLisansOnly ||
    hasP48 ||
    /\bkpss\s*p\s*3\b|\bp\s*3\b|lisans\s*(?:düzeyi|mezun|program)|en az dört yıl(?:lık)?\s*(?:süreli)?\s*(?:fakülte|yüksekokul|lisans)/.test(
      low
    );

  const isIskurWorker =
    /(?:sürekli işçi|daimi işçi|4857 sayılı iş kanunu|türkiye iş kurumu|işkur)/.test(low) &&
    !/\bkpss\s*p\s*(?:3|93|94|48)\b|\bp\s*(?:3|93|94)\b/.test(low);
  const isMilitaryNoKpss =
    /(?:uzman erbaş|sözleşmeli er)/.test(titleLow) &&
    !/(?:subay|en az dört yıl)/.test(titleLow);
  const isKpssSiz =
    isIskurWorker ||
    isMilitaryNoKpss ||
    (/kpss\s*(?:şartı|puanı)\s*aranmaz/.test(low) && !hasP3 && !hasP93 && !hasP94);

  const allowedEduLevels: EducationLevel[] = [];
  if (isIskurWorker) {
    // Daimi işçi alımları en az ilköğretim/ortaöğretim olup üst mezuniyete de açıktır
    allowedEduLevels.push('ortaogretim', 'onlisans', 'lisans');
  } else if (isMilitaryNoKpss) {
    allowedEduLevels.push('ortaogretim', 'onlisans', 'lisans');
  } else {
    if (hasP94) allowedEduLevels.push('ortaogretim');
    if (hasP93) allowedEduLevels.push('onlisans');
    if (hasP3) allowedEduLevels.push('lisans');
  }

  // PDF'de hiçbir seviye net geçmediyse başlığa göre güvenli varsayılan (asla körü körüne Lise'ye açma!)
  if (allowedEduLevels.length === 0) {
    if (/destek personeli|şoför|temizlik|işçi|erbaş|sözleşmeli er/.test(titleLow)) {
      allowedEduLevels.push('ortaogretim');
    } else {
      allowedEduLevels.push('lisans');
    }
  }

  const eduReq: EducationLevel = allowedEduLevels[0];
  const allowsHigherEdu =
    isIskurWorker ||
    isMilitaryNoKpss ||
    allowedEduLevels.length > 1;

  // 3) Taban KPSS Puanı (KPSSP93/94 rakamlarıyla karışmayan kesin desen!)
  let minScore = 0;
  if (!isKpssSiz) {
    const scoreMatches = [
      ...low.matchAll(
        /(?:en az|asgari|taban|puan türünden|puanından|kpss[^\n.]{0,30}?)\s*\(?([5-8][05])\)?\s*(?:ve üzeri|puan|taban|\s+ve\s+daha)/g
      ),
      ...low.matchAll(/\b([5-8][05])\s*(?:puan\s*ve\s*üzeri|ve\s*üzeri\s*puan|ve\s*daha\s*yukarı)/g),
    ]
      .map((m) => Number(m[1]))
      .filter((n) => n >= 50 && n <= 85);

    minScore = scoreMatches.length > 0 ? Math.min(...scoreMatches) : 70;
  }

  const scoreType: ScoreType = isKpssSiz
    ? 'KPSS_SIZ'
    : hasP48 && !hasP94 && !hasP93
      ? 'P48'
      : allowedEduLevels.length === 1
        ? eduReq === 'ortaogretim'
          ? 'P94'
          : eduReq === 'onlisans'
            ? 'P93'
            : 'P3'
        : 'P3'; // Çoklu KPSS ilanlarında matchingEngine adayın kendi düzey puanını (P94/P93/P3) otomatik seçer

  // 4) Yaş Sınırı
  const ageMatches = [
    ...low.matchAll(/\b(2[4-9]|3[0-9]|40)\s*yaşını\s*(?:doldurmamış|bitirmemiş|geçmemiş)/g),
    ...low.matchAll(/\b(2[4-9]|3[0-9]|40)\s*yaşından\s*gün\s*almamış/g),
  ].map((m) => Number(m[1]));
  const maxAge = ageMatches.length > 0 ? Math.max(...ageMatches) : null;

  // 5) Mülakat / Sözlü Sınav
  const interview =
    /(?:sözlü sınav|mülakat|uygulamalı sınav)/.test(low) &&
    !/sözlü\s*(?:ve\/veya\s*uygulamalı\s*)?sınav\s*yapılmaksızın|mülakatsız/.test(low);

  // 6) Cinsiyet Şartı
  const onlyMale =
    isMilitaryNoKpss ||
    (/(?:erkek aday|erkek olmak|sadece erkek)/.test(low) && !/kadın/.test(low));
  const onlyFemale = /(?:kadın aday|kadın olmak|sadece kadın)/.test(low) && !/erkek/.test(low);
  const genderReq: 'any' | 'erkek' | 'kadin' = onlyMale ? 'erkek' : onlyFemale ? 'kadin' : 'any';

  // 7) Özel Sertifika / Ehliyet / 5188 Güvenlik Şartı
  const requiredLicenses: string[] = [];
  const isSecurityOnlyPosting =
    /koruma ve güvenlik görevlisi/.test(`${titleLow} ${low.slice(0, 700)}`) &&
    !/(?:büro personeli|destek personeli|temizlik|hemşire|tekniker|mühendis|memur alım)/.test(
      low.slice(0, 1200)
    );
  if (isSecurityOnlyPosting && /5188 sayılı|özel güvenlik görevlisi kimlik|silahlı/.test(low)) {
    requiredLicenses.push('5188 Güvenlik');
  }
  const isFirefighterOrDriverOnly =
    /itfaiye eri|şoför/.test(`${titleLow} ${low.slice(0, 600)}`) &&
    !/(?:büro personeli|düz memur|veri hazırlama|mühendis)/.test(low.slice(0, 800));
  if (isFirefighterOrDriverOnly && /en az\s*\(?c\)?\s*sınıfı\s*sürücü/.test(low)) {
    requiredLicenses.push('C');
  } else if (
    /zabıta memuru/.test(`${titleLow} ${low.slice(0, 600)}`) &&
    /en az\s*\(?b\)?\s*sınıfı\s*sürücü/.test(low)
  ) {
    requiredLicenses.push('B');
  }

  const needs6225 = /6225|m\.?e\.?b\.?\s*onaylı\s*bilgisayar\s*işletmeni/.test(low);

  // 8) Nitelik Kodları ve Kabul Edilen Bölüm Kodları (Sıkı & Dürüst Eşleşme!)
  const qualCodes: string[] = [];
  if (isKpssSiz) {
    qualCodes.push(isIskurWorker ? 'İŞKUR' : "KPSS'siz");
  } else {
    if (allowedEduLevels.includes('ortaogretim')) qualCodes.push('2001');
    if (allowedEduLevels.includes('onlisans')) qualCodes.push('3001');
    if (allowedEduLevels.includes('lisans')) qualCodes.push('4001');
    if (hasP48) qualCodes.push('A-Grubu');
  }

  const acceptedDeptCodes: string[] = [];
  if (isIskurWorker || isMilitaryNoKpss) {
    acceptedDeptCodes.push('ANY');
  } else {
    // Lisans özel bölümleri tespit et
    const onlyBilisimOrEng =
      allowedEduLevels.length === 1 &&
      eduReq === 'lisans' &&
      /(?:bilişim personeli|mühendis|mimar)/.test(titleLow);
    const onlyLaw =
      allowedEduLevels.length === 1 &&
      eduReq === 'lisans' &&
      /\bavukat\b|hukuk fakültesi/.test(titleLow);
    const onlyTheology =
      allowedEduLevels.length === 1 &&
      eduReq === 'lisans' &&
      /(?:din işleri|diyanet işleri uzman|imam|kur'an kursu)/.test(titleLow);
    const onlyIibf =
      allowedEduLevels.length === 1 &&
      eduReq === 'lisans' &&
      hasP48 &&
      /(?:iktisat|işletme|maliye|kamu yönetimi|siyasal bilgiler|hukuk)/.test(low) &&
      !/herhangi bir lisans/.test(low);
    const onlyGemi = /gemi adamı|gemici/.test(`${titleLow} ${low.slice(0, 600)}`);
    const onlyRestorator = /restoratör/.test(titleLow);

    if (onlyBilisimOrEng) {
      acceptedDeptCodes.push('4531', '4611');
      if (/mimar/.test(titleLow)) acceptedDeptCodes.push('4669');
      if (/inşaat/.test(low)) acceptedDeptCodes.push('4669');
    } else if (onlyLaw) {
      acceptedDeptCodes.push('4419');
    } else if (onlyTheology) {
      acceptedDeptCodes.push('4177'); // İlahiyat
    } else if (onlyIibf) {
      acceptedDeptCodes.push('4419', '4421', '4429', '4431', '4459');
    } else if (onlyGemi) {
      acceptedDeptCodes.push('GEMI'); // Özel gemi adamı yeterliliği
    } else if (onlyRestorator) {
      acceptedDeptCodes.push('4669');
    } else {
      // Gerçekten açık seviye kodları
      if (allowedEduLevels.includes('ortaogretim')) acceptedDeptCodes.push('2001');
      if (allowedEduLevels.includes('onlisans')) acceptedDeptCodes.push('3001');
      if (allowedEduLevels.includes('lisans')) acceptedDeptCodes.push('4001');
    }
  }

  // 9) Resmî Gazete için PDF içinden gerçek başlık çıkarımı
  let extractedTitleHint: string | null = null;
  const headingMatch = cleanText.match(
    /((?:\d{4}\s+YILI\s+)?(?:\d{1,5}\s+(?:ADET\s+)?)?(?:SÖZLEŞMELİ\s+|SÜREKLİ\s+|İLK\s+DEFA\s+ATANMAK\s+ÜZERE\s+)?(?:PERSONEL|MEMUR|İŞÇİ|MÜFETTİŞ\s+YARDIMCISI|UZMAN\s+YARDIMCISI|İTFAİYE\s+ERİ|ZABITA\s+MEMURU|KORUMA\s+VE\s+GÜVENLİK\s+GÖREVLİSİ|DESTEK\s+PERSONELİ|BİLİŞİM\s+PERSONELİ|MÜHENDİS)[A-ZÇĞİÖŞÜ\s()/]{0,60}(?:ALIM\s+İLANI|SINAV\s+İLANI|ALIMI))/
  );
  if (headingMatch && headingMatch[1].length >= 12 && headingMatch[1].length <= 110) {
    extractedTitleHint = headingMatch[1].trim();
  }

  const levelNames = allowedEduLevels
    .map((l) => (l === 'ortaogretim' ? 'Lise (P94)' : l === 'onlisans' ? 'Önlisans (P93)' : 'Lisans (P3)'))
    .join(', ');
  const pdfSummaryLine = isKpssSiz
    ? `Resmî PDF şartları doğrulandı · KPSS'siz${maxAge ? ` · Max ${maxAge} yaş` : ''}`
    : `Resmî PDF şartları doğrulandı · ${levelNames} · Taban ${minScore}${maxAge ? ` · Max ${maxAge} yaş` : ''}`;

  return {
    isNonPersonnelJunk: false,
    hasP94,
    hasP93,
    hasP3,
    hasP48,
    isKpssSiz,
    allowedEduLevels,
    eduReq,
    allowsHigherEdu,
    scoreType,
    minScore,
    maxAge,
    interview,
    genderReq,
    needs6225,
    requiredLicenses,
    acceptedDeptCodes,
    qualCodes,
    extractedTitleHint,
    pdfSummaryLine,
  };
}
