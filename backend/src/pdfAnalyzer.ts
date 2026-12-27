import { extractText } from 'unpdf';
import type { EducationLevel, ScoreType } from './types.ts';

export const PDF_ANALYZER_VERSION = 'v5';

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
  extractedSpecialConditions: string[];
  extractedTitleHint: string | null;
  extractedQuota: number | null;
  extractedDeadlineIso: string | null;
  extractedApplyUrl: string | null;
  extractedApplyChannel: string | null;
  pdfSummaryLine: string;
}

/**
 * Resmî SBB veya Resmî Gazete PDF baytlarını okur;
 * ihale/yasaklama/zayi/akademik ilanları ayıklar, gerçek kamu personel alım şartlarını çıkarır.
 */
export async function analyzeOfficialPdfBuffer(
  buffer: Buffer,
  fallbackInst: string,
  fallbackTitle: string,
  publishDateIso?: string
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

  const headerLow = low.slice(0, 1200);
  const isPureAcademic =
    /(?:öğretim üyesi|öğretim elemanı|öğretim görevlisi|araştırma görevlisi|akademik personel|akademik atama ve yükseltme|öğretim üyeliğine yükseltilme|2547 sayılı yükseköğretim|profesör|doçent|dr\.\s*öğr\.\s*üyesi)/.test(
      headerLow
    ) &&
    !/(?:4\/b\s*sözleşmeli\s*personel|sözleşmeli\s*personel\s*(?:\([^)]+\)\s*)?alım|sürekli\s*işçi\s*alım|daimi\s*işçi\s*alım|memur\s*alım|destek\s*personeli|büro\s*personeli|hemşire|tekniker|koruma\s*ve\s*güvenlik|itfaiye|zabıta)/.test(
      headerLow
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
      extractedSpecialConditions: [],
      extractedTitleHint: null,
      extractedQuota: null,
      extractedDeadlineIso: null,
      extractedApplyUrl: null,
      extractedApplyChannel: null,
      pdfSummaryLine: '',
    };
  }

  // 2) Kesin Eğitim Düzeyleri (KPSS P94 / P93 / P3 / P48 / KPSS'siz)
  const isImageOnlyOrSparsePdf =
    cleanText.length < 320 &&
    !/(?:kpss\s*p|mezun\s+olmak|başvuru\s+şartlar|genel\s+şartlar)/.test(low);
  const effectiveHeadingLow = `${titleLow} ${low.slice(0, 320)}`;
  const titleRequiresLisansOnly =
    /(?:en az dört yıl|fakülte veya yüksekokul|muvazzaf subay|komiser yardımc|müfettiş yardımc|uzman yardımc|denetçi yardımc|kontrolör|sözleşmeli\s+mühendis|mühendis\s+alım|mimar\s+alım|sözleşmeli\s+bilişim\s+personeli|bilişim\s+personeli\s+alım|\bavukat\s+alım|restoratör\s+alım)/.test(
      effectiveHeadingLow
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
    !/(?:2547 sayılı|öğretim üyesi|öğretim elemanı|öğretim görevlisi|araştırma görevlisi)/.test(headerLow) &&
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

  // 6) Cinsiyet Şartı (Tablo biçimli "Ortaöğretim Kadın" / "Lisans Erkek" dahil!)
  const hasFemaleToken = /\bkadın\b/.test(low);
  const hasMaleToken = /\berkek\b/.test(low);
  const onlyMale =
    isMilitaryNoKpss ||
    ((/(?:erkek aday|erkek olmak|sadece erkek|(?:ortaöğretim|ön\s*lisans|lisans)\s+erkek|\d+\s+erkek)/.test(
      low
    ) ||
      hasMaleToken) &&
      !hasFemaleToken);
  const onlyFemale =
    (/(?:kadın aday|kadın olmak|sadece kadın|(?:ortaöğretim|ön\s*lisans|lisans)\s+kadın|\d+\s+kadın)/.test(
      low
    ) ||
      hasFemaleToken) &&
    !hasMaleToken;
  const genderReq: 'any' | 'erkek' | 'kadin' = onlyMale ? 'erkek' : onlyFemale ? 'kadin' : 'any';

  // 7) Özel Sertifika / Ehliyet / 5188 Güvenlik Şartı
  const requiredLicenses: string[] = [];
  const extractedSpecialConditions: string[] = [];

  const isSecurityOnlyPosting =
    /koruma ve güvenlik görevlisi/.test(`${titleLow} ${low.slice(0, 900)}`) &&
    !/(?:büro personeli|destek personeli|temizlik|hemşire|tekniker|mühendis|memur alım)/.test(
      low.slice(0, 1200)
    );
  if (isSecurityOnlyPosting && /5188 sayılı|özel güvenlik görevlisi kimlik|silahlı|silahsız/.test(low)) {
    const armed = /silahlı/.test(`${titleLow} ${low.slice(0, 1500)}`);
    extractedSpecialConditions.push(
      armed
        ? '5188 sayılı Kanun kapsamında geçerli Silahlı Özel Güvenlik Görevlisi Kimlik Kartına sahip olmak.'
        : '5188 sayılı Kanun kapsamında geçerli Özel Güvenlik Görevlisi Kimlik Kartına sahip olmak.'
    );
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

  // 8) Kesin Bölüm / Meslek Lisesi Alanı & Nitelik Kodu Çıkarımı
  // KRİTİK KURAL: PDF'de "Hasta ve Yaşlı Hizmetleri alanı", "Halkla İlişkiler", "Mesleki ve Teknik Anadolu Lisesi"
  // gibi özel bir meslek/bölüm şartı varsa DÜZ LİSE (2001) / HERHANGİ BİR ÖNLİSANS (3001) / HERHANGİ BİR LİSANS (4001)
  // ASLA kabul edilen bölüm kodlarına eklenmez!
  const qualCodes: string[] = [];
  if (isKpssSiz) {
    qualCodes.push(isIskurWorker ? 'İŞKUR' : "KPSS'siz");
  } else {
    if (allowedEduLevels.includes('ortaogretim')) qualCodes.push('2001');
    if (allowedEduLevels.includes('onlisans')) qualCodes.push('3001');
    if (allowedEduLevels.includes('lisans')) qualCodes.push('4001');
    if (hasP48) qualCodes.push('A-Grubu');
  }

  const acceptedDeptSet = new Set<string>();
  const branchNotes: string[] = [];

  if (isIskurWorker || isMilitaryNoKpss) {
    acceptedDeptSet.add('ANY');
  } else {
    // --- A) ORTAÖĞRETİM (LİSE • P94) BÖLÜM & MESLEK ALANI ANALİZİ ---
    if (allowedEduLevels.includes('ortaogretim')) {
      const hasMtalOnlyClause =
        /mesleki ve teknik anadolu liseleri(?:nin)?\s+(?:ya da\s+teknik ve endüstri meslek liselerinin\s+)?herhangi bir alan|teknik ve endüstri meslek liselerinin herhangi bir alan|mesleki ve teknik anadolu lisesi(?:\s+veya\s+[^.]{0,80})?\s+mezun|mesleki ve teknik ortaöğretim\s+(?:kurumlarından\s+)?mezun/.test(
          low
        );

      const hasOpenAnyLiseClause =
        !hasMtalOnlyClause &&
        /herhangi bir\s+(?:ortaöğretim|lise)|(?:^|[^a-zçğıöşü])lise ve dengi(?:\s+okul)?\s+mezunu\s+olmak|ortaöğretim\s*\(\s*lise ve dengi\s*\)\s*mezunu\s+olmak|ortaöğretim kurumlarından\s*\(\s*lise ve dengi\s*\)\s*mezun\s+olmak|(?:herhangi bir\s+)?ortaöğretim\s+mezunu\s+olmak|en az\s*(?:lise|ortaöğretim)\s*(?:ve dengi\s*)?mezunu/.test(
          low
        );

      const hasSpecificLiseBranchPhrase =
        /ortaöğretim kurumlarının\s+(?!\(lise ve dengi\)\s*mezun)[^.]{3,200}?(?:alan[ıi]|alanlar[ıi]n(?:[ıi]n)?|dal[ıi]|dallar[ıi]ndan|bölümünden|program[ıi]ndan)\s*(?:ve\s+dallar[ıi]ndan\s*)?(?:herhangi\s+birinden\s*)?mezun|sağlık meslek lisesi|mesleki ve teknik anadolu lise[^.]{0,120}?alan/.test(
          low
        );

      const liseBranchMatchers: Array<{ code: string; label: string; re: RegExp }> = [
        { code: '2053', label: 'Hasta ve Yaşlı Hizmetleri', re: /hasta ve yaşlı hizmetleri|yaşlı bakım(?:\s+ve)?\s+hizmetleri/ },
        { code: '2099', label: 'Halkla İlişkiler ve Organizasyon', re: /halkla ilişkiler(?: ve organizasyon hizmetleri)?/ },
        { code: '2065', label: 'Kimya Teknolojisi', re: /kimya teknolojisi/ },
        { code: '2033', label: 'Elektrik-Elektronik Teknolojisi', re: /elektrik[\s-]*elektronik teknolojisi/ },
        { code: '2023', label: 'Bilişim Teknolojileri', re: /bilişim teknolojileri\s*(?:alan|dal|bölüm)/ },
        { code: '2027', label: 'Büro Yönetimi', re: /büro yönetimi(?: ve yönetici asistanlığı)?\s*(?:alan|dal)/ },
        { code: '2029', label: 'Çocuk Gelişimi ve Eğitimi', re: /çocuk gelişimi ve eğitimi\s*(?:alan|dal)/ },
        { code: '2003', label: 'Adalet Alanı', re: /adalet\s+alan/ },
        { code: '2037', label: 'Endüstriyel Otomasyon', re: /endüstriyel otomasyon teknolojileri/ },
        { code: '2045', label: 'Gıda Teknolojisi', re: /gıda teknolojisi\s*(?:alan|dal)/ },
        { code: '2049', label: 'Grafik ve Fotoğraf', re: /grafik ve fotoğraf\s*(?:alan|dal)/ },
        { code: '2051', label: 'Harita-Tapu-Kadastro', re: /harita[\s-]*tapu[\s-]*kadastro\s*(?:alan|dal)/ },
        { code: '2061', label: 'İnşaat Teknolojisi', re: /inşaat teknolojisi|yapı teknolojisi/ },
        { code: '2063', label: 'İtfaiyecilik ve Yangın Güvenliği', re: /itfaiyecilik ve yangın güvenliği\s*(?:alan|dal)/ },
        { code: '2067', label: 'Konaklama ve Seyahat', re: /konaklama ve seyahat hizmetleri/ },
        { code: '2071', label: 'Laboratuvar Hizmetleri', re: /laboratuvar hizmetleri\s*(?:alan|dal)/ },
        { code: '2073', label: 'Makine Teknolojisi', re: /makine(?:\s+ve\s+tasarım)?\s+teknolojisi/ },
        { code: '2077', label: 'Metal Teknolojisi', re: /metal teknolojisi/ },
        { code: '2081', label: 'Mobilya ve İç Mekân', re: /mobilya ve iç mek[aâ]n/ },
        { code: '2085', label: 'Motorlu Araçlar Teknolojisi', re: /motorlu araçlar teknolojisi/ },
        { code: '2087', label: 'Muhasebe ve Finansman', re: /muhasebe ve finansman\s*(?:alan|dal)/ },
        { code: '2103', label: 'Hemşire Yardımcılığı / Sağlık Meslek', re: /hemşire\s*yardımc|sağlık meslek lisesi[^.]{0,60}hemşire/ },
        { code: '2105', label: 'Ebe Yardımcılığı', re: /ebe\s*yardımc/ },
        { code: '2107', label: 'Sağlık Bakım Teknisyenliği', re: /sağlık bakım teknisyen/ },
        { code: '2109', label: 'Acil Sağlık Hizmetleri (ATT)', re: /acil sağlık hizmetleri|acil tıp teknisyen/ },
        { code: '2111', label: 'Anestezi ve Reanimasyon (Lise)', re: /anestezi(?:\s+ve\s+reanimasyon)?\s*(?:alan|dal)/ },
        { code: '2113', label: 'Radyoloji / Tıbbi Görüntüleme (Lise)', re: /radyoloji\s*(?:alan|dal)|sağlık meslek[^.]{0,50}radyoloji/ },
        { code: '2114', label: 'Tıbbi Sekreterlik (Lise)', re: /tıbbi sekreterlik\s*(?:alan|dal)|sağlık hizmetleri sekreter/ },
        { code: '2117', label: 'Biyomedikal Cihaz Teknolojileri', re: /biyomedikal cihaz teknolojileri/ },
        { code: '2119', label: 'Denizcilik Alanı', re: /denizcilik\s*(?:alan|dal)/ },
        { code: '2125', label: 'Tarım Alanı', re: /tarım(?:\s+teknolojileri)?\s*(?:alan|dal)/ },
        { code: '2127', label: 'Tesisat ve İklimlendirme', re: /tesisat teknolojisi ve iklimlendirme/ },
        { code: '2133', label: 'Yiyecek İçecek Hizmetleri (Aşçılık)', re: /yiyecek içecek hizmetleri/ },
      ];

      const matchedLiseCodes: Array<{ code: string; label: string }> = [];
      if (hasSpecificLiseBranchPhrase) {
        for (const m of liseBranchMatchers) {
          if (m.re.test(low)) matchedLiseCodes.push({ code: m.code, label: m.label });
        }
      }

      if (hasOpenAnyLiseClause) {
        acceptedDeptSet.add('2001');
      }
      if (hasMtalOnlyClause) {
        acceptedDeptSet.add('2000-MTAL');
        if (!hasOpenAnyLiseClause) {
          branchNotes.push('Lise kontenjanı yalnızca Mesleki ve Teknik Anadolu Lisesi (MTAL) mezunlarına açıktır.');
        }
      }
      if (matchedLiseCodes.length > 0) {
        for (const mc of matchedLiseCodes) acceptedDeptSet.add(mc.code);
        if (!hasOpenAnyLiseClause) {
          branchNotes.push(
            `Lise kontenjanı özel meslek alanı şartı arar: ${matchedLiseCodes.map((c) => `${c.code} (${c.label})`).join(', ')}.`
          );
        }
      } else if (!hasOpenAnyLiseClause && !hasMtalOnlyClause) {
        if (hasSpecificLiseBranchPhrase) {
          acceptedDeptSet.add('2000-OZEL');
          branchNotes.push('Lise kontenjanı belirli bir meslek lisesi alanı/dalı şartı aramaktadır (düz lise hariç — resmî PDF kontrol edilmelidir).');
        } else {
          // PDF'de hiçbir özel meslek alanı kısıtı yok, genel KPSSP94/ortaöğretim şartı var
          acceptedDeptSet.add('2001');
        }
      }
      // Lise (P94) pozisyon bloklarının TAMAMI özel sertifika / ustalık / hijyen / SGK tecrübe gerektiriyorsa mutlaka yakala!
      // (Örn: Mardin Artuklu Tespihçi -> Ustalık + 3 yıl SGK; Devlet Tiyatroları -> 5188 / Hijyen + SGK; Kapadokya -> D ehliyet / Aşçı Ustalık + Hijyen + 3 yıl SGK)
      const liseWindows: string[] = [];
      for (const m of low.matchAll(/kpss\s*\/?\s*p\s*94|ortaöğretim\s*\(\s*lise ve dengi\s*\)|lise ve dengi\s+okul\s+mezunu\s+olmak|herhangi bir ortaöğretim mezunu/g)) {
        const idx = m.index ?? 0;
        // Genel şartlar özeti ("ortaöğretim mezuniyeti gerektiren pozisyonlar için KPSS P94") bloğunu atla
        const prevSlice = low.slice(Math.max(0, idx - 80), idx + 120);
        if (/mezuniyeti gerektiren pozisyonlar için|puan türlerinden ilgili pozisyon/.test(prevSlice)) continue;
        const win = low.slice(Math.max(0, idx - 180), Math.min(low.length, idx + 900));
        if (liseWindows.every((existing) => !existing.includes(win.slice(40, 140)))) {
          liseWindows.push(win);
        }
      }
      if (liseWindows.length > 0 && acceptedDeptSet.has('2001')) {
        const blockHasBarrier = (w: string) =>
          /ustalık(?:\s+yeterlilik)?\s+belge|kalfalık\s+belge|mesleki yeterlilik kurumu|hijyen(?:\s+eğitimi)?\s*(?:belge|sertifika)|5188 sayılı|özel güvenlik görevlisi kimlik|barkodlu sgk(?:\s+tescil\s+ve)?\s+hizmet dökümü|en az\s*(?:fiilen\s*)?(?:\d+|bir|iki|üç|dört|beş)\s*(?:\([^)]+\)\s*)?yıl(?:lık)?\s*(?:\([^)]+\)\s*)?(?:mesleki\s*)?(?:tecrübe|deneyim|güvenlik|[bcde]\s+sınıfı\s+sürücü)/.test(
            w
          );
        const expandedWindows = liseWindows.map((w) => {
          const start = low.indexOf(w);
          return start >= 0 ? low.slice(start, Math.min(low.length, start + 1450)) : w;
        });
        const allLiseBlocksHaveBarrier = expandedWindows.every(blockHasBarrier);
        if (allLiseBlocksHaveBarrier) {
          const allText = expandedWindows.join(' ');
          if (/ustalık(?:\s+yeterlilik)?\s+belge|kalfalık\s+belge/.test(allText)) {
            branchNotes.push('MEB / MYK onaylı Ustalık Yeterlilik Belgesi şartı aranmaktadır.');
          }
          if (/hijyen(?:\s+eğitimi)?\s*(?:belge|sertifika)/.test(allText)) {
            branchNotes.push('MEB onaylı Hijyen Eğitimi Belgesi şartı aranmaktadır.');
          }
          if (/5188 sayılı|özel güvenlik görevlisi kimlik/.test(allText) && !extractedSpecialConditions.some((s) => s.includes('5188'))) {
            branchNotes.push('5188 sayılı Kanun kapsamında Özel Güvenlik Görevlisi Kimlik Kartı şartı aranmaktadır.');
          }
          if (
            /barkodlu sgk(?:\s+tescil\s+ve)?\s+hizmet dökümü|en az\s*(?:fiilen\s*)?(?:\d+|bir|iki|üç|dört|beş)\s*(?:\([^)]+\)\s*)?yıl(?:lık)?\s*(?:\([^)]+\)\s*)?(?:mesleki\s*)?(?:tecrübe|deneyim)/.test(
              allText
            )
          ) {
            branchNotes.push('İlgili alanda barkodlu SGK mesleki tecrübe şartı aranmaktadır (resmî PDF detayını inceleyiniz).');
          }
        }
      }
    }

    // --- B) ÖNLİSANS (P93) BÖLÜM ANALİZİ ---
    if (allowedEduLevels.includes('onlisans')) {
      const hasOpenAnyOnlisans =
        /herhangi bir ön\s*lisans|ön\s*lisans\s+programlarının\s+herhangi\s+birinden|ön\s*lisans\s+mezunu\s+olmak(?![^.]{0,40}program)/.test(
          low
        );
      const hasSpecificOnlisansPhrase =
        /ön\s*lisans\s+(?:program(?:lar)?ının|bölüm(?:ler)?inin|düzeyinde\s+eğitim\s+veren)[^.]{3,200}?(?:programından|bölümünden|birinden)\s+mezun/.test(
          low
        );
      const onlisansMatchers: Array<{ code: string; label: string; re: RegExp }> = [
        { code: '3005', label: 'Özel Güvenlik ve Koruma', re: /özel güvenlik ve koruma|savunma ve güvenlik/ },
        { code: '3179', label: 'Büro Yönetimi ve Yönetici Asistanlığı', re: /büro yönetimi ve yönetici asistanlığı/ },
        { code: '3003', label: 'Adalet', re: /\badalet\b[^.]{0,40}ön\s*lisans|ön\s*lisans[^.]{0,60}\badalet\b/ },
        { code: '3047', label: 'Tıbbi Dokümantasyon ve Sekreterlik', re: /tıbbi dokümantasyon ve sekreterlik/ },
        { code: '3249', label: 'Bilgisayar Programcılığı', re: /bilgisayar programcılığı|bilgisayar teknolojisi/ },
        { code: '3173', label: 'Muhasebe ve Vergi Uygulamaları', re: /muhasebe ve vergi uygulamaları/ },
        { code: '3011', label: 'İlk ve Acil Yardım', re: /ilk ve acil yardım|paramedik/ },
        { code: '3007', label: 'Anestezi (Önlisans)', re: /anestezi\s+ön\s*lisans|ön\s*lisans[^.]{0,60}anestezi/ },
        { code: '3037', label: 'Tıbbi Görüntüleme Teknikleri', re: /tıbbi görüntüleme teknikleri/ },
        { code: '3053', label: 'Yaşlı Bakımı / Evde Hasta Bakımı', re: /yaşlı bakımı|evde hasta bakımı/ },
        { code: '3063', label: 'Çocuk Gelişimi (Önlisans)', re: /çocuk gelişimi[^.]{0,50}ön\s*lisans|ön\s*lisans[^.]{0,60}çocuk gelişimi/ },
        { code: '3293', label: 'Elektrik / Elektronik Teknolojisi', re: /elektrik\s+enerjisi|elektrik\s+ön\s*lisans|elektronik teknolojisi/ },
        { code: '3290', label: 'Makine (Önlisans)', re: /makine\s+ön\s*lisans|ön\s*lisans[^.]{0,50}makine/ },
        { code: '3225', label: 'İnşaat Teknolojisi (Önlisans)', re: /inşaat teknolojisi[^.]{0,50}ön\s*lisans/ },
        { code: '3391', label: 'İtfaiyecilik ve Sivil Savunma', re: /sivil savunma ve itfaiyecilik|itfaiyecilik ve yangın güvenliği/ },
        { code: '3155', label: 'Aşçılık (Önlisans)', re: /aşçılık\s+ön\s*lisans|ön\s*lisans[^.]{0,50}aşçılık/ },
      ];

      const matchedOnlisans: Array<{ code: string; label: string }> = [];
      if (hasSpecificOnlisansPhrase) {
        for (const m of onlisansMatchers) {
          if (m.re.test(low)) matchedOnlisans.push({ code: m.code, label: m.label });
        }
      }

      if (hasOpenAnyOnlisans) {
        acceptedDeptSet.add('3001');
      }
      if (matchedOnlisans.length > 0) {
        for (const mc of matchedOnlisans) acceptedDeptSet.add(mc.code);
        if (!hasOpenAnyOnlisans) {
          branchNotes.push(
            `Önlisans kontenjanı özel program şartı arar: ${matchedOnlisans.map((c) => `${c.code} (${c.label})`).join(', ')}.`
          );
        }
      } else if (!hasOpenAnyOnlisans) {
        if (hasSpecificOnlisansPhrase) {
          acceptedDeptSet.add('3000-OZEL');
          branchNotes.push('Önlisans kontenjanı belirli bir önlisans programı şartı aramaktadır (resmî PDF kontrol edilmelidir).');
        } else {
          acceptedDeptSet.add('3001');
        }
      }
    }

    // --- C) LİSANS (P3 / P48) BÖLÜM ANALİZİ ---
    if (allowedEduLevels.includes('lisans')) {
      const onlyMimar =
        /(?:^|\s|\d)mimar\s+(?:alım|alımı|pozisyon|kadro)|\bmimar\b/.test(effectiveHeadingLow) &&
        !/mühendis|bilişim|büro personeli|memur alım/.test(effectiveHeadingLow);
      const onlyBilisim =
        /bilişim personeli/.test(effectiveHeadingLow) ||
        /büyük ölçekli bilgi işlem birimlerinde sözleşmeli bilişim personeli/.test(low.slice(0, 900));
      const onlyEng =
        /(?:sözleşmeli\s+mühendis|mühendis\s+alım|mühendis\s+pozisyon|mühendis\s+istihdam)/.test(
          effectiveHeadingLow
        ) && !onlyBilisim;
      const onlyLaw = /(?:\bavukat\s+(?:alım|alımı|pozisyon|kadro)|sözleşmeli\s+avukat)/.test(effectiveHeadingLow);
      const onlyTheology = /(?:din işleri|diyanet işleri uzman|imam|kur'an kursu)/.test(effectiveHeadingLow);
      const onlyGemi = /gemi adamı|gemici/.test(`${titleLow} ${low.slice(0, 600)}`);
      const onlyRestorator = /restoratör/.test(effectiveHeadingLow);

      const hasOpenAnyLisans =
        !isImageOnlyOrSparsePdf &&
        !onlyMimar &&
        !onlyBilisim &&
        !onlyEng &&
        !onlyLaw &&
        !onlyTheology &&
        !onlyGemi &&
        !onlyRestorator &&
        /(?:herhangi bir lisans|lisans programlarının herhangi birinden|fakültelerin herhangi bir bölümünden|en az dört yıl(?:lık)?\s*(?:süreli)?\s*(?:fakülte|yüksekokul)(?:lardan)?\s+mezun\s+olmak)/.test(
          low
        );

      const hasSpecificLisansPhrase =
        /fakültelerin(?:in)?[;:\s]+[^.]{3,220}?(?:bölüm|lisans\s+program|fakültesi|programlarının\s+birinden|birinden)[^.]{0,60}?mezun|lisans\s+(?:düzeyinde\s+eğitim\s+veren\s+)?[^.]{3,180}?(?:bölümünden|bölümlerinden|programından|programlarından)\s+mezun|(?:mühendisliği|mimarlık|hemşirelik|hukuk|psikoloji|sosyal hizmet|beslenme ve diyetetik)\s+lisans\s+program|nitelik\s+tablosu(?:['’]?nda)?\s+belirtilen\s+öğrenim\s+dal|dört\s+yıllık\s+[^.]{3,260}?(?:mühendisliği|bölümlerinden|programlarından)\s+(?:ya da[^.]{0,120})?mezun/.test(
          low
        );

      if (isImageOnlyOrSparsePdf) {
        acceptedDeptSet.add('4001');
        branchNotes.push(
          'Resmî PDF belgesi görsel tablo formatındadır — kesin eğitim, bölüm, KPSS puanı ve yaş şartlarını orijinal PDF belgesinden doğrulayınız.'
        );
      } else if (onlyMimar) {
        acceptedDeptSet.add('4669');
      } else if (onlyBilisim) {
        acceptedDeptSet.add('4531');
        acceptedDeptSet.add('4611');
        if (/endüstri mühendis/.test(low)) acceptedDeptSet.add('4639');
        branchNotes.push(
          'Sözleşmeli Bilişim Personeli alımında ilgili mühendislik/bilişim mezuniyeti ve barkodlu SGK mesleki tecrübe şartı aranmaktadır (resmî PDF detayını inceleyiniz).'
        );
      } else if (onlyEng) {
        const engText = `${effectiveHeadingLow} ${low}`;
        if (/bilgisayar mühendis|yazılım mühendis|bilişim sistemleri/.test(engText)) acceptedDeptSet.add('4531');
        if (/elektrik[\s-]*elektronik|elektrik mühendis|elektronik mühendis/.test(engText)) acceptedDeptSet.add('4611');
        if (/makine mühendis|endüstri mühendis/.test(engText)) acceptedDeptSet.add('4639');
        if (/inşaat mühendis|mimar|harita mühendis|jeoloji|çevre mühendis/.test(engText)) acceptedDeptSet.add('4669');
        if (/orman mühendis|ziraat mühendis|gıda mühendis/.test(engText)) acceptedDeptSet.add('4825');
        if (
          !['4531', '4611', '4639', '4669', '4825'].some((code) => acceptedDeptSet.has(code))
        ) {
          acceptedDeptSet.add('4531');
          acceptedDeptSet.add('4611');
          acceptedDeptSet.add('4639');
          acceptedDeptSet.add('4669');
        }
        if (
          /en az\s*(?:\d+|bir|iki|üç|dört|beş)\s*(?:\([^)]+\)\s*)?yıl(?:lık)?\s*(?:mesleki\s*)?(?:tecrübe|deneyim)|barkodlu sgk/i.test(
            low
          )
        ) {
          branchNotes.push(
            'İlgili mühendislik alanında barkodlu SGK mesleki tecrübe şartı aranmaktadır (resmî PDF detayını inceleyiniz).'
          );
        }
      } else if (onlyLaw) {
        acceptedDeptSet.add('4419');
      } else if (onlyTheology) {
        acceptedDeptSet.add('4177');
      } else if (onlyGemi) {
        acceptedDeptSet.add('GEMI');
      } else if (onlyRestorator) {
        acceptedDeptSet.add('4669');
        acceptedDeptSet.add('4163');
      } else {
        const lisansMatchers: Array<{ code: string; label: string; re: RegExp }> = [
          { code: '4131', label: 'Psikoloji', re: /psikoloji\s*(?:bölümü|lisans)/ },
          { code: '4419', label: 'Hukuk', re: /\bhukuk\b(?:\s+fakültesi|\s+bölümü|\s+lisans|\s+program)/ },
          { code: '4421', label: 'İktisat', re: /\biktisat\b(?!\s*mühendis)/ },
          {
            code: '4431',
            label: 'İşletme',
            re: /\bişletme\b(?!\s*(?:mühendis|genel\s+müdür|müdürlü|başkan|merkez|birim|kurum|ve\s+iştirak))/,
          },
          { code: '4459', label: 'Maliye', re: /\bmaliye\b(?!\s*bakanlığ)/ },
          { code: '4503', label: 'Kamu Yönetimi / Siyaset Bilimi', re: /kamu yönetimi|siyaset bilimi|siyasal bilgiler/ },
          { code: '4429', label: 'Çalışma Ekonomisi ve Endüstri İlişkileri', re: /çalışma ekonomisi|kamu yönetimi|siyaset bilimi/ },
          { code: '4605', label: 'Hemşirelik', re: /hemşirelik\s*(?:bölümü|lisans|fakültesi)/ },
          { code: '4531', label: 'Bilgisayar / Yazılım Mühendisliği', re: /bilgisayar mühendisliği|yazılım mühendisliği/ },
          { code: '4611', label: 'Elektrik-Elektronik Mühendisliği', re: /elektrik[\s-]*elektronik mühendisliği/ },
          { code: '4669', label: 'İnşaat Mühendisliği / Mimarlık', re: /inşaat mühendisliği|\bmimarlık\b/ },
          { code: '4639', label: 'Makine Mühendisliği', re: /makine mühendisliği|endüstri mühendisliği/ },
          { code: '4177', label: 'İlahiyat', re: /\bilahiyat\b/ },
          { code: '4148', label: 'Sosyal Hizmet', re: /sosyal hizmet\s*(?:bölümü|lisans)/ },
          { code: '4729', label: 'Beslenme ve Diyetetik', re: /beslenme ve diyetetik/ },
          { code: '4587', label: 'Fizyoterapi ve Rehabilitasyon', re: /fizyoterapi ve rehabilitasyon/ },
          { code: '4603', label: 'Veterinerlik', re: /veteriner\s*fakültesi/ },
          { code: '4825', label: 'Orman / Ziraat Mühendisliği', re: /orman mühendisliği|ziraat mühendisliği/ },
          { code: '4195', label: 'Bilgi ve Belge Yönetimi / Arşiv', re: /bilgi ve belge yönetimi|arşivcilik/ },
        ];

        const matchedLisans: Array<{ code: string; label: string }> = [];
        if (hasSpecificLisansPhrase || hasP48) {
          for (const m of lisansMatchers) {
            if (m.re.test(low)) matchedLisans.push({ code: m.code, label: m.label });
          }
        }

        if (hasOpenAnyLisans) {
          acceptedDeptSet.add('4001');
        }
        if (matchedLisans.length > 0) {
          for (const mc of matchedLisans) acceptedDeptSet.add(mc.code);
          if (!hasOpenAnyLisans) {
            branchNotes.push(
              `Lisans kontenjanı özel bölüm şartı arar: ${matchedLisans.slice(0, 5).map((c) => `${c.code} (${c.label})`).join(', ')}.`
            );
          }
        } else if (!hasOpenAnyLisans) {
          if (hasSpecificLisansPhrase) {
            acceptedDeptSet.add('4000-OZEL');
            branchNotes.push('Lisans kontenjanı belirli fakülte/bölüm şartı aramaktadır (resmî PDF kontrol edilmelidir).');
          } else {
            acceptedDeptSet.add('4001');
          }
        }
      }
    }
  }

  const acceptedDeptCodes = Array.from(acceptedDeptSet);
  // Özel bölüm şartı olan (düz 4001/3001/2001 açmayan) ilanlarda yanıltıcı genel kodu qualCodes'tan çıkarıp gerçek kodları yaz
  const finalQualCodes: string[] = [];
  if (isKpssSiz) {
    finalQualCodes.push(...qualCodes);
  } else {
    if (allowedEduLevels.includes('ortaogretim')) {
      const liseCodes = acceptedDeptCodes.filter((c) => c.startsWith('2'));
      if (liseCodes.includes('2001')) finalQualCodes.push('2001');
      else if (liseCodes.length > 0) finalQualCodes.push(...liseCodes.slice(0, 3));
      else finalQualCodes.push('2001');
    }
    if (allowedEduLevels.includes('onlisans')) {
      const onlCodes = acceptedDeptCodes.filter((c) => c.startsWith('3'));
      if (onlCodes.includes('3001')) finalQualCodes.push('3001');
      else if (onlCodes.length > 0) finalQualCodes.push(...onlCodes.slice(0, 3));
      else finalQualCodes.push('3001');
    }
    if (allowedEduLevels.includes('lisans')) {
      const lisCodes = acceptedDeptCodes.filter((c) => c.startsWith('4') || c === 'GEMI');
      if (lisCodes.includes('4001')) finalQualCodes.push('4001');
      else if (lisCodes.length > 0) finalQualCodes.push(...lisCodes.slice(0, 4));
      else finalQualCodes.push('4001');
    }
    if (hasP48) finalQualCodes.push('A-Grubu');
  }
  qualCodes.splice(0, qualCodes.length, ...Array.from(new Set(finalQualCodes)));
  for (const n of branchNotes) extractedSpecialConditions.push(n);

  // PDF'deki belirgin tecrübe / özel mezuniyet cümlelerini de özel şartlara ekle
  const expMatch = cleanText.match(
    /([^.]{10,140}?(?:yıl\s+mesleki\s+tecrübe|örgün\s+öğretim\s+öğrencisi[^.]{0,60}|gemi\s+adamı\s+cüzdanı|psikoteknik|src\s*[1-5])[^.]{0,80}\.)/i
  );
  if (expMatch && expMatch[1]) {
    const cleaned = expMatch[1].replace(/^[•\-–\s]+/, '').trim();
    if (cleaned.length >= 18 && cleaned.length <= 200) {
      extractedSpecialConditions.push(cleaned);
    }
  }

  // 9) Resmî Gazete için PDF içinden gerçek başlık, kontenjan ve son başvuru tarihi çıkarımı
  let extractedTitleHint: string | null = null;
  const headingMatch = cleanText.match(
    /((?:\d{4}\s+YILI\s+)?(?:\d{1,5}\s+(?:ADET\s+)?)?(?:SÖZLEŞMELİ\s+|SÜREKLİ\s+|İLK\s+DEFA\s+ATANMAK\s+ÜZERE\s+)?(?:PERSONEL|MEMUR|İŞÇİ|MÜFETTİŞ\s+YARDIMCISI|UZMAN\s+YARDIMCISI|İTFAİYE\s+ERİ|ZABITA\s+MEMURU|KORUMA\s+VE\s+GÜVENLİK\s+GÖREVLİSİ|DESTEK\s+PERSONELİ|BİLİŞİM\s+PERSONELİ|MÜHENDİS)[A-ZÇĞİÖŞÜ\s()/]{0,60}(?:ALIM\s+İLANI|SINAV\s+İLANI|ALIMI))/
  );
  if (headingMatch && headingMatch[1].length >= 12 && headingMatch[1].length <= 110) {
    let cleanedHeading = headingMatch[1].replace(/\s+/g, ' ').trim();
    // Dengesiz parantezleri (örn. "Sözleşmeli Personel) Alım İlanı") temizle
    const openCount = (cleanedHeading.match(/\(/g) || []).length;
    const closeCount = (cleanedHeading.match(/\)/g) || []).length;
    if (openCount !== closeCount) {
      cleanedHeading = cleanedHeading.replace(/[()]/g, '').replace(/\s+/g, ' ').trim();
    }
    extractedTitleHint = cleanedHeading;
  }

  // Gerçek kontenjan çıkarımı (yıl ve kanun numaralarını dışla)
  let extractedQuota: number | null = null;
  const ignoredNums = new Set([657, 4857, 5393, 5188, 2547, 5216, 4734, 2886, 2001, 3001, 4001]);
  const quotaPatterns = [
    /toplam\s*\(?(\d{1,4})\)?\s*(?:adet\s+)?(?:sözleşmeli\s+|daimi\s+|sürekli\s+)?(?:personel|memur|işçi|kadro|pozisyon|kişi|uzman|müfettiş|itfaiye|zabıta|destek|büro)/g,
    /\b(\d{1,4})\s*(?:adet\s+)?(?:sözleşmeli\s+personel|memur|sürekli\s+işçi|uzman\s+yardımc|müfettiş\s+yardımc|itfaiye\s+eri|zabıta\s+memuru|bilişim\s+personeli|destek\s+personeli)\s*(?:alınacak|alımı|istihdam)/g,
  ];
  for (const re of quotaPatterns) {
    for (const m of low.matchAll(re)) {
      const n = Number(m[1]);
      if (n >= 1 && n <= 25000 && !(n >= 2020 && n <= 2035) && !ignoredNums.has(n)) {
        extractedQuota = Math.max(extractedQuota ?? 0, n);
      }
    }
  }

  // Gerçek son başvuru tarihi çıkarımı (DD.MM.YYYY, DD/MM/YYYY veya "15 Ocak 2027")
  const trMonths: Record<string, number> = {
    ocak: 1, şubat: 2, subat: 2, mart: 3, nisan: 4, mayıs: 5, mayis: 5,
    haziran: 6, temmuz: 7, ağustos: 8, agustos: 8, eylül: 9, eylul: 9,
    ekim: 10, kasım: 11, kasim: 11, aralık: 12, aralik: 12,
  };
  const todayMs = Date.now() + 3 * 60 * 60 * 1000;
  const deadlineCandidates: string[] = [];
  const pushValidDate = (d: number, mo: number, y: number) => {
    if (y < 2026 || y > 2028 || mo < 1 || mo > 12 || d < 1 || d > 31) return;
    const iso = `${y}-${String(mo).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    const ms = Date.parse(`${iso}T00:00:00Z`);
    if (Number.isNaN(ms)) return;
    const diffDays = (ms - todayMs) / 86400000;
    if (diffDays >= -14 && diffDays <= 120) {
      deadlineCandidates.push(iso);
    }
  };
  const primaryApplyDeadlines: string[] = [];
  const pushPrimaryDate = (d: number, mo: number, y: number) => {
    if (y < 2026 || y > 2028 || mo < 1 || mo > 12 || d < 1 || d > 31) return;
    const iso = `${y}-${String(mo).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    const ms = Date.parse(`${iso}T00:00:00Z`);
    if (Number.isNaN(ms)) return;
    const diffDays = (ms - todayMs) / 86400000;
    if (diffDays >= -14 && diffDays <= 120) {
      primaryApplyDeadlines.push(iso);
      deadlineCandidates.push(iso);
    }
  };
  // Öncelik 1: Açık "Son Başvuru Tarihi: DD.MM.YYYY" veya başvuru tarih aralığının BİTİŞ tarihi ("21.12.2026-25.12.2026")
  for (const m of low.matchAll(
    /son\s+başvuru\s+tarihi[^\n.]{0,30}?(\d{1,2})[./](\d{1,2})[./](202[6-8])/g
  )) {
    pushPrimaryDate(Number(m[1]), Number(m[2]), Number(m[3]));
  }
  for (const m of low.matchAll(
    /(?:iş\s+gücü\s+taleplerimiz|başvurular(?:ımız)?|başvuru\s+tarihleri)[^\n.]{0,120}?(\d{1,2})[./](\d{1,2})[./](202[6-8])\s*[-–—]\s*(\d{1,2})[./](\d{1,2})[./](202[6-8])/g
  )) {
    pushPrimaryDate(Number(m[4]), Number(m[5]), Number(m[6]));
  }
  for (const m of low.matchAll(
    /(?:iş\s+gücü\s+taleplerimiz|başvurular(?:ımız)?|başvuru\s+tarihleri)[^\n.]{0,120}?(\d{1,2})\s+(ocak|şubat|subat|mart|nisan|mayıs|mayis|haziran|temmuz|ağustos|agustos|eylül|eylul|ekim|kasım|kasim|aralık|aralik)\s+(202[6-8])\s*[-–—]\s*(\d{1,2})\s+(ocak|şubat|subat|mart|nisan|mayıs|mayis|haziran|temmuz|ağustos|agustos|eylül|eylul|ekim|kasım|kasim|aralık|aralik)\s+(202[6-8])/g
  )) {
    pushPrimaryDate(Number(m[4]), trMonths[m[5]], Number(m[6]));
  }
  // Tarih aralıklarını doğrudan yakala ("21.12.2026-25.12.2026 tarihleri arasında", "22 Aralık 2026 – 28 Aralık 2026")
  for (const m of low.matchAll(
    /(\d{1,2})[./](\d{1,2})[./](202[6-8])\s*[-–—]\s*(\d{1,2})[./](\d{1,2})[./](202[6-8])\s*(?:tarihleri\s+arasında|tarihine\s+kadar|mesai\s+bitimine)?/g
  )) {
    pushValidDate(Number(m[4]), Number(m[5]), Number(m[6]));
  }
  for (const m of low.matchAll(
    /(\d{1,2})\s+(ocak|şubat|subat|mart|nisan|mayıs|mayis|haziran|temmuz|ağustos|agustos|eylül|eylul|ekim|kasım|kasim|aralık|aralik)\s+(202[6-8])\s*[-–—]\s*(\d{1,2})\s+(ocak|şubat|subat|mart|nisan|mayıs|mayis|haziran|temmuz|ağustos|agustos|eylül|eylul|ekim|kasım|kasim|aralık|aralik)\s+(202[6-8])/g
  )) {
    pushValidDate(Number(m[4]), trMonths[m[5]], Number(m[6]));
  }
  const dateCtxRe = /(?:son\s+başvuru|başvuru[^\n.]{0,140}?|tarihleri\s+arasında|tarihine\s+kadar|mesai\s+bitimine)([^\n]{0,140})/g;
  for (const ctx of low.matchAll(dateCtxRe)) {
    const seg = ctx[0];
    for (const m of seg.matchAll(/(\d{1,2})[./](\d{1,2})[./](202[6-8])/g)) {
      pushValidDate(Number(m[1]), Number(m[2]), Number(m[3]));
    }
    for (const m of seg.matchAll(
      /(\d{1,2})\s+(ocak|şubat|subat|mart|nisan|mayıs|mayis|haziran|temmuz|ağustos|agustos|eylül|eylul|ekim|kasım|kasim|aralık|aralik)\s+(202[6-8])/g
    )) {
      pushValidDate(Number(m[1]), trMonths[m[2]], Number(m[3]));
    }
  }
  // "yayımlandığı tarihten itibaren 15 gün" gibi göreceli son tarih kalıplarını hesapla
  if (deadlineCandidates.length === 0 && publishDateIso) {
    const pubMs = Date.parse(`${publishDateIso}T00:00:00Z`);
    const relMatch = low.match(
      /(?:yay[ıi]mland[ıi]ğ[ıi]|yay[ıi]m[ıi])\s+tarihinden\s+itibaren\s*\(?(\d{1,2})\)?\s*(?:\([^)]+\)\s*)?(?:iş\s+)?gün/
    );
    if (!Number.isNaN(pubMs) && relMatch) {
      const addDays = Number(relMatch[1]);
      if (addDays >= 5 && addDays <= 45) {
        const calcIso = new Date(pubMs + addDays * 86400000).toISOString().slice(0, 10);
        deadlineCandidates.push(calcIso);
      }
    }
  }
  const extractedDeadlineIso =
    primaryApplyDeadlines.length > 0
      ? primaryApplyDeadlines.sort().at(-1) || null
      : deadlineCandidates.length > 0
        ? deadlineCandidates.sort().at(-1) || null
        : null;

  // 10) Gerçek Resmî Başvuru Adresi Çıkarımı (PDF dosyasının kendisi DEĞİL, başvuru yapılacak portal / kurum sitesi!)
  let extractedApplyUrl: string | null = null;
  let extractedApplyChannel: string | null = null;

  const directKkMatch = cleanText.match(
    /https?:\/\/(?:isealimkariyerkapisi\.cbiko\.gov\.tr|kariyerkapisi\.gov\.tr)\/IlanDetay\?i=[0-9a-f-]{32,40}/i
  );
  if (directKkMatch) {
    extractedApplyUrl = directKkMatch[0].replace(
      /isealimkariyerkapisi\.cbiko\.gov\.tr/i,
      'kariyerkapisi.gov.tr'
    );
    extractedApplyChannel = 'Kariyer Kapısı (Doğrudan İlan)';
  } else if (/isealimkariyerkapisi\.cbiko\.gov\.tr|kariyerkapisi\.gov\.tr|kariyer\s+kapısı/.test(low)) {
    extractedApplyUrl = 'https://kariyerkapisi.gov.tr/isealim';
    extractedApplyChannel = 'Kariyer Kapısı (e-Devlet)';
  } else if (/esube\.iskur\.gov\.tr|iskur\.gov\.tr|türkiye iş kurumu/.test(low) && isIskurWorker) {
    extractedApplyUrl = 'https://esube.iskur.gov.tr/Istihdam/AcikIsIlanAra.aspx';
    extractedApplyChannel = 'İŞKUR e-Şube';
  } else if (/personeltemin\.msb\.gov\.tr/.test(low)) {
    extractedApplyUrl = 'https://personeltemin.msb.gov.tr';
    extractedApplyChannel = 'MSB Personel Temin';
  } else if (/vakifilan\.aile\.gov\.tr/.test(low)) {
    extractedApplyUrl = 'https://vakifilan.aile.gov.tr';
    extractedApplyChannel = 'SYDV Resmî Portal';
  } else if (/vatandas\.jandarma\.gov\.tr/.test(low)) {
    extractedApplyUrl = 'https://vatandas.jandarma.gov.tr';
    extractedApplyChannel = 'Jandarma PTS';
  } else if (/ais\.osym\.gov\.tr/.test(low)) {
    extractedApplyUrl = 'https://ais.osym.gov.tr';
    extractedApplyChannel = 'ÖSYM AİS';
  } else {
    // PDF metni içinde kurumun kendi resmi web / başvuru adresi geçiyorsa yakala (.bel.tr, .edu.tr, .gov.tr)
    const urlMatches = cleanText.matchAll(
      /\b((?:https?:\/\/)?(?:www\.)?[a-z0-9][a-z0-9.-]{1,60}\.(?:bel\.tr|edu\.tr|gov\.tr)(?:\/[a-zA-Z0-9._~:/?#[\]@!$&'()*+,;=%-]*)?)/gi
    );
    const skipDomains = new Set([
      'resmigazete.gov.tr',
      'www.resmigazete.gov.tr',
      'kamuilan.sbb.gov.tr',
      'www.kamuilan.sbb.gov.tr',
      'ilan.gov.tr',
      'www.ilan.gov.tr',
      'osym.gov.tr',
      'www.osym.gov.tr',
      'yok.gov.tr',
      'www.yok.gov.tr',
      'nvi.gov.tr',
      'www.nvi.gov.tr',
      'mevzuat.gov.tr',
    ]);
    for (const um of urlMatches) {
      let rawUrl = um[1].replace(/[.,;:)"']+$/g, '');
      if (rawUrl.toLowerCase().endsWith('.pdf')) continue;
      const withProto = /^https?:\/\//i.test(rawUrl) ? rawUrl : `https://${rawUrl}`;
      try {
        const parsed = new URL(withProto);
        const hostLower = parsed.hostname.toLowerCase();
        if (skipDomains.has(hostLower)) continue;
        if (hostLower.includes('turkiye.gov.tr')) {
          extractedApplyUrl = 'https://www.turkiye.gov.tr';
          extractedApplyChannel = 'e-Devlet Kapısı';
          break;
        }
        extractedApplyUrl = parsed.toString();
        extractedApplyChannel = hostLower.replace(/^www\./, '');
        break;
      } catch {
        // Geçersiz URL parçasını atla
      }
    }
  }

  const levelNames = allowedEduLevels
    .map((l) => (l === 'ortaogretim' ? 'Lise (P94)' : l === 'onlisans' ? 'Önlisans (P93)' : 'Lisans (P3)'))
    .join(', ');
  const pdfSummaryLine = isImageOnlyOrSparsePdf
    ? 'Resmî PDF görsel tablo formatında — bölüm, puan ve yaş şartlarını PDF belgesinden doğrula'
    : isKpssSiz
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
    extractedSpecialConditions,
    extractedTitleHint,
    extractedQuota,
    extractedDeadlineIso,
    extractedApplyUrl,
    extractedApplyChannel,
    pdfSummaryLine,
  };
}
