import type {
  Announcement,
  DraftPreferencePlan,
  DraftPreferenceSlot,
  MatchEvaluation,
  PreferenceAuditIssue,
  PreferenceAuditReport,
  PreferenceScope,
  PreferenceStrategy,
  RiskBand,
  UserProfile,
} from './types.ts';
import { getUserScoreForAnnouncement } from './matchingEngine.ts';

const STRATEGY_LABELS: Record<PreferenceStrategy, string> = {
  balanced: 'Dengeli ÖSYM Stratejisi (Hayal → Hedef → Emniyet Kemeri)',
  city_first: 'Şehir & Memleket Öncelikli Strateji',
  salary_kit_first: 'Yüksek Maaş & 399 KİT / 4/A Öncelikli',
  safe_first: 'Garanti Atanma (Yüksek Olasılık Öncelikli)',
};

const SCOPE_LABELS: Record<PreferenceScope, string> = {
  central_osym: 'ÖSYM Merkezi Yerleştirme (4/A, 399 KİT & Merkezi 4/B)',
  all_eligible: 'Tüm Uygun İlanlar (ÖSYM Merkezi + Kurum Açıktan Alımları)',
  ekpss: 'EKPSS Merkezi Tercih',
};

const ALL_TR_CITIES_LOWER = [
  'adana', 'adıyaman', 'afyonkarahisar', 'ağrı', 'aksaray', 'amasya', 'ankara', 'antalya', 'ardahan',
  'artvin', 'aydın', 'balıkesir', 'bartın', 'batman', 'bayburt', 'bilecik', 'bingöl', 'bitlis', 'bolu',
  'burdur', 'bursa', 'çanakkale', 'çankırı', 'çorum', 'denizli', 'diyarbakır', 'düzce', 'edirne',
  'elazığ', 'erzincan', 'erzurum', 'eskişehir', 'gaziantep', 'giresun', 'gümüşhane', 'hakkari', 'hatay',
  'iğdır', 'ığdır', 'isparta', 'ısparta', 'istanbul', 'izmir', 'kahramanmaraş', 'karabük', 'karaman',
  'kars', 'kastamonu', 'kayseri', 'kırıkkale', 'kırklareli', 'kırşehir', 'kilis', 'kocaeli', 'konya',
  'kütahya', 'malatya', 'manisa', 'mardin', 'mersin', 'muğla', 'muş', 'nevşehir', 'niğde', 'ordu',
  'osmaniye', 'rize', 'sakarya', 'samsun', 'siirt', 'sinop', 'sivas', 'şanlıurfa', 'şırnak', 'tekirdağ',
  'tokat', 'trabzon', 'tunceli', 'uşak', 'van', 'yalova', 'yozgat', 'zonguldak',
];

function isNationwidePool(pool: string[]): boolean {
  return pool.some((c) => {
    const lc = c.toLocaleLowerCase('tr-TR');
    return lc === 'tüm türkiye' || lc === 'türkiye geneli' || lc === '81 il';
  });
}

function pickBestCity(
  announcement: Announcement,
  profile: UserProfile,
  forcedCity?: string | null,
  excludedCities: string[] = []
): string {
  const usable = announcement.cities.filter(
    (c) => !excludedCities.some((ex) => c.toLocaleLowerCase('tr-TR').includes(ex))
  );
  const pool = usable.length > 0 ? usable : announcement.cities;
  const nationwide = isNationwidePool(pool);

  if (forcedCity) {
    const exactForced = pool.find((c) => c.toLocaleLowerCase('tr-TR') === forcedCity);
    if (exactForced) return exactForced;
    if (nationwide) {
      return forcedCity.charAt(0).toLocaleUpperCase('tr-TR') + forcedCity.slice(1);
    }
  }
  if (pool.includes(profile.residenceCity)) return profile.residenceCity;
  const prefHit = pool.find((c) => profile.preferredCities.includes(c));
  if (prefHit) return prefHit;
  if (nationwide) return profile.residenceCity || 'Türkiye Geneli';
  return pool[0] || 'Ankara';
}

function classifyRiskBand(
  announcement: Announcement,
  evaluation: MatchEvaluation,
  userScore: number
): { band: RiskBand; label: string } {
  if (announcement.scoreType === 'KPSS_SIZ') {
    return { band: 'target', label: '🎲 Kura / Ek Fırsat' };
  }
  const cutoff = evaluation.chance.lastNormalCutoff;
  if (cutoff === null) {
    const margin = userScore - (announcement.minScore || 60);
    if (announcement.quota <= 2 && (announcement.interview || margin < 10)) {
      return { band: 'dream', label: '🚀 Hayal / Sürpriz' };
    }
    if (!announcement.interview && (announcement.quota >= 10 || margin >= 12)) {
      return { band: 'safety', label: '🛡️ Emniyet Kemeri' };
    }
    if (announcement.quota >= 20 && margin >= 8) {
      return { band: 'safety', label: '🛡️ Emniyet Kemeri' };
    }
    return { band: 'target', label: '⚖️ Dengeli Hedef' };
  }
  const diff = userScore - cutoff;
  if (diff <= -1.6) {
    return { band: 'dream', label: '🚀 Hayal / Sürpriz' };
  }
  if (diff < 0.8) {
    return { band: 'target', label: '⚖️ Dengeli Hedef' };
  }
  return { band: 'safety', label: '🛡️ Emniyet Kemeri' };
}

function parseCustomInstruction(raw?: string): {
  onlyNoInterview: boolean;
  exclude4B: boolean;
  reduceRisky: boolean;
  forcedCity: string | null;
  excludedCities: string[];
  preferredInstitutionHint: string | null;
  noteParts: string[];
} {
  const lower = (raw || '').trim().toLocaleLowerCase('tr-TR');
  const noteParts: string[] = [];
  if (!lower) {
    return {
      onlyNoInterview: false,
      exclude4B: false,
      reduceRisky: false,
      forcedCity: null,
      excludedCities: [],
      preferredInstitutionHint: null,
      noteParts,
    };
  }

  const onlyNoInterview =
    lower.includes('mülakatsız') || lower.includes('mülakat olmasın') || lower.includes('sözlü olmasın');
  if (onlyNoInterview) noteParts.push('Sadece mülakatsız kadrolar bırakıldı');

  const exclude4B = lower.includes('4/b olmasın') || lower.includes('sadece 4/a') || lower.includes('sadece kit');
  if (exclude4B) noteParts.push('4/B sözleşmeli kadrolar dışarıda bırakıldı');

  const reduceRisky =
    lower.includes('riskli') ||
    lower.includes('sürpriz') ||
    lower.includes('garanti') ||
    lower.includes('azalt');
  if (reduceRisky) noteParts.push('Düşük ihtimalli sürpriz tercihler azaltılıp güvenli kadrolar öne çekildi');

  let forcedCity: string | null = null;
  const excludedCities: string[] = [];

  for (const city of ALL_TR_CITIES_LOWER) {
    if (lower.includes(city)) {
      if (
        lower.includes(`${city}'u çıkar`) ||
        lower.includes(`${city}'ı çıkar`) ||
        lower.includes(`${city}'i çıkar`) ||
        lower.includes(`${city}'ü çıkar`) ||
        lower.includes(`${city} olmasın`) ||
        lower.includes(`${city} hariç`) ||
        lower.includes(`${city} istemiyorum`)
      ) {
        if (!excludedCities.includes(city)) {
          excludedCities.push(city);
          noteParts.push(`${city.toLocaleUpperCase('tr-TR')} tercihten çıkarıldı`);
        }
      } else if (!forcedCity) {
        forcedCity = city;
        noteParts.push(`${city.toLocaleUpperCase('tr-TR')} öncelikli şehir seçildi`);
      }
    }
  }

  const instHints = ['dhmi', 'tcdd', 'teiaş', 'teias', 'sağlık', 'adalet', 'karayolları', 'kgm', 'tapu', 'tkgm', 'dsİ', 'dsi'];
  const preferredInstitutionHint = instHints.find((h) => lower.includes(h)) || null;
  if (preferredInstitutionHint) {
    noteParts.push(`"${preferredInstitutionHint.toLocaleUpperCase('tr-TR')}" kurumu üst sıraya taşındı`);
  }

  return {
    onlyNoInterview,
    exclude4B,
    reduceRisky,
    forcedCity,
    excludedCities,
    preferredInstitutionHint,
    noteParts,
  };
}

export function buildLocalDraftPreferencePlan(
  profile: UserProfile,
  announcements: Announcement[],
  evaluations: Record<string, MatchEvaluation>,
  options: {
    strategy: PreferenceStrategy;
    scope: PreferenceScope;
    customInstruction?: string;
  }
): DraftPreferencePlan {
  const { strategy, scope, customInstruction } = options;
  const inst = parseCustomInstruction(customInstruction);

  // 1) Kapsam ve uygunluk filtresi
  let candidates = announcements.filter((a) => {
    const ev = evaluations[a.id];
    if (!ev || ev.tier !== 'perfect') return false;
    if (scope === 'central_osym' && (!a.isCentralAtama || a.isEkpss)) return false;
    if (scope === 'ekpss' && !a.isEkpss) return false;
    if (scope === 'all_eligible' && a.isEkpss && !profile.isEkpssCandidate) return false;
    if (inst.onlyNoInterview && a.interview) return false;
    if (inst.exclude4B && a.statusCode === '4b') return false;
    if (profile.currentlyWorking4B && scope === 'all_eligible' && a.statusCode === '4b') {
      // 4/B çalışan için 1 yıl ceza yemeyeceği kadroları önceliklendir; tamamen dışlama yerine uyaracağız
    }
    return true;
  });

  // Eğer şehir hariç bırakıldıysa sadece o şehirde olan ilanları çıkar
  if (inst.excludedCities.length > 0) {
    candidates = candidates.filter((a) => {
      const remaining = a.cities.filter(
        (c) => !inst.excludedCities.some((ex) => c.toLocaleLowerCase('tr-TR').includes(ex))
      );
      return remaining.length > 0;
    });
  }

  // Eğer sürprizleri azalt istendiyse çok uzak hayal kadroları ele
  if (inst.reduceRisky) {
    const safer = candidates.filter((a) => {
      const ev = evaluations[a.id];
      const userScore = getUserScoreForAnnouncement(profile, a);
      const cutoff = ev.chance.lastNormalCutoff;
      return cutoff === null || userScore - cutoff >= -2.5;
    });
    if (safer.length > 0) candidates = safer;
  }

  // 2) Her aday kadroya akıllı skor & risk bandı ata
  const enriched = candidates.map((ann) => {
    const ev = evaluations[ann.id];
    const userScore = getUserScoreForAnnouncement(profile, ann);
    const risk = classifyRiskBand(ann, ev, userScore);
    const bestCity = pickBestCity(ann, profile, inst.forcedCity, inst.excludedCities);
    const cityIsHome =
      bestCity.toLocaleLowerCase('tr-TR') === (inst.forcedCity || profile.residenceCity.toLocaleLowerCase('tr-TR'));
    const cityIsPreferred = profile.preferredCities.includes(bestCity) || cityIsHome;
    const isKit = ann.statusType.includes('KİT');
    const is4A = ann.statusCode === '4a' || ann.statusCode === 'a_grubu';
    const avgSalary = (ann.salaryMinNet + ann.salaryMaxNet) / 2;
    const cutoff = ev.chance.lastNormalCutoff ?? 80;
    const instBoost =
      inst.preferredInstitutionHint &&
      `${ann.institution} ${ann.institutionShort}`.toLocaleLowerCase('tr-TR').includes(inst.preferredInstitutionHint)
        ? 500
        : 0;
    const penalty4BDrag = profile.currentlyWorking4B && ann.statusCode === '4b' ? -300 : 0;

    let sortPriority = 0;
    if (strategy === 'balanced') {
      // ÖSYM Altın Kuralı: Yüksek değerli hayal/KİT üstte -> Dengeli hedef ortada -> Güvenli emniyet kemeri altta!
      const bandOrder = risk.band === 'dream' ? 300 : risk.band === 'target' ? 200 : 100;
      sortPriority =
        bandOrder +
        avgSalary / 1000 +
        (isKit ? 25 : is4A ? 15 : 0) +
        (cityIsHome ? 14 : cityIsPreferred ? 7 : 0) +
        cutoff * 0.4;
    } else if (strategy === 'city_first') {
      sortPriority =
        (cityIsHome ? 400 : cityIsPreferred ? 220 : 50) +
        avgSalary / 1200 +
        (isKit ? 20 : is4A ? 10 : 0) +
        cutoff * 0.3;
    } else if (strategy === 'salary_kit_first') {
      sortPriority = avgSalary / 500 + (isKit ? 150 : is4A ? 80 : 0) + (cityIsHome ? 10 : 0);
    } else {
      // safe_first: En yüksek kazanma olasılığı en üstte
      const probScore =
        ev.chance.lastNormalCutoff !== null ? (userScore - ev.chance.lastNormalCutoff) * 30 : 20;
      sortPriority = probScore + ann.quota * 0.6 + (ann.interview ? -25 : 20) + (cityIsHome ? 15 : 0);
    }

    return {
      ann,
      ev,
      userScore,
      risk,
      bestCity,
      cityIsHome,
      isKit,
      avgSalary,
      sortPriority: sortPriority + instBoost + penalty4BDrag,
    };
  });

  enriched.sort((a, b) => b.sortPriority - a.sortPriority);

  // 3) Her satır için doğal, danışman üsluplu açıklama ("Şunu şuraya yazalım çünkü...")
  const userGenericCode =
    profile.educationLevel === 'ortaogretim'
      ? '2001'
      : profile.educationLevel === 'onlisans'
        ? '3001'
        : '4001';

  const slots: DraftPreferenceSlot[] = enriched.slice(0, 12).map((item, idx) => {
    const rank = idx + 1;
    const { ann, ev, userScore, risk, bestCity, cityIsHome, isKit } = item;
    const cutoff = ev.chance.lastNormalCutoff;
    const scoreMargin = Math.max(0, userScore - (ann.minScore || 0));
    const diffText =
      cutoff !== null
        ? userScore >= cutoff
          ? `puanın geçmiş kapanışın (${cutoff}) +${(userScore - cutoff).toFixed(1)} puan üzerinde`
          : `geçmiş kapanış ${cutoff} (puanından ${(cutoff - userScore).toFixed(1)} puan yukarıda)`
        : ann.scoreType === 'KPSS_SIZ'
          ? 'KPSS puan şartı aranmıyor (kura / sınav değerlendirmesi)'
          : ann.minScore > 0
            ? `puanın (${userScore.toFixed(1)}) ilan taban şartının (${ann.minScore}) +${scoreMargin.toFixed(1)} puan üzerinde (${
                ann.interview ? `mülakatlı • ${ann.interviewMultiplier}x çağrı` : 'mülakatsız puan sıralaması'
              })`
            : `KPSS ${ann.scoreType} puan sıralamasına göre alım yapılıyor (${ann.interview ? 'mülakatlı' : 'mülakatsız'})`;

    let advisorReason = '';
    if (risk.band === 'dream') {
      advisorReason = `${rank}. sıraya ${ann.institutionShort} (${bestCity}) yazalım: ${
        isKit
          ? `${ann.salaryMaxNet.toLocaleString('tr-TR')} ₺ bandıyla çok yüksek maaşlı 399 KİT kadrosu.`
          : ann.isCentralAtama
            ? 'yüksek özlük haklı prestijli kadro.'
            : `${ann.quota} kişilik dar kontenjanlı ve rekabeti yüksek bir kadro.`
      } ${diffText}${
        ann.isCentralAtama
          ? ` olsa bile ÖSYM sıralama kuralında hayal kadroyu üstte tutmak hiç risk yaratmaz; gelmezse otomatik ${rank + 1}. sıraya geçer!`
          : ' — şansını denemeye değer, ancak mutlaka alttaki geniş kontenjanlı yedek seçeneklerle destekle.'
      }`;
    } else if (risk.band === 'target') {
      const deptSpecial =
        profile.departmentCode !== userGenericCode &&
        !ann.acceptedDeptCodes.includes(userGenericCode) &&
        ann.acceptedDeptCodes.includes(profile.departmentCode);
      advisorReason = `${rank}. sıraya ${ann.institutionShort} (${bestCity}) tam isabet olur: ${
        deptSpecial
          ? `sadece kendi bölüm koduna (${profile.departmentCode}) açık olduğu için ${userGenericCode} genel alımlarına göre rekabet çok daha makul ve `
          : ''
      }${diffText}.${cityIsHome ? ` Üstelik kendi şehrin ${bestCity} avantajı var!` : ''}`;
    } else {
      advisorReason = `${rank}. sıraya ${ann.institutionShort} (${bestCity}) koyarak güçlü bir emniyet kemeri oluşturalım: ${diffText} ve ${ann.quota} kişilik kadroyla şansın oldukça dengeli${
        cityIsHome ? ` (kendi şehrin ${bestCity})` : ''
      }.`;
    }

    let warningNote: string | undefined;
    if (ev.penalty4BWarning) {
      warningNote = '⚠️ 4/B 1 yıl bekleme cezası riski var — sadece istisna kapsamındaysan yaz!';
    } else if (ev.checks.some((c) => c.id === 'cert6225' && c.status === 'warn')) {
      warningNote = '📄 6225 şartı için barkodlu e-Devlet transkriptini (bilgisayar dersi) hazır tut.';
    }

    return {
      rank,
      announcementId: ann.id,
      institutionShort: ann.institutionShort,
      title: ann.title,
      recommendedCity: bestCity,
      statusType: ann.statusType,
      salaryRange: `${ann.salaryMinNet.toLocaleString('tr-TR')}–${ann.salaryMaxNet.toLocaleString('tr-TR')} ₺`,
      lastCutoff: cutoff,
      riskBand: risk.band,
      riskLabel: risk.label,
      advisorReason,
      warningNote,
    };
  });

  const dreamCount = slots.filter((s) => s.riskBand === 'dream').length;
  const targetCount = slots.filter((s) => s.riskBand === 'target').length;
  const safetyCount = slots.filter((s) => s.riskBand === 'safety').length;

  const primaryScore =
    profile.educationLevel === 'lisans'
      ? `P3 ${profile.scores.P3.toFixed(2)}`
      : profile.educationLevel === 'onlisans'
        ? `P93 ${profile.scores.P93.toFixed(2)}`
        : `P94 ${profile.scores.P94.toFixed(2)}`;

  const candidateName = profile.fullName.trim();
  const hasCentralInSlots = enriched.slice(0, 12).some((e) => e.ann.isCentralAtama);
  const advisorIntro =
    slots.length === 0
      ? `Seçili kapsamda (${SCOPE_LABELS[scope]}) profilinle tam uyumlu açık kadro bulunamadı. Kapsamı "Tüm Uygun Alımlar" yapabilir veya Profilim sekmesinden eğitim/puan bilgini kontrol edebilirsin.`
      : `${candidateName ? `${candidateName}, ` : ''}${primaryScore} puanın, ${profile.departmentCode} bölüm kodun ve ${profile.residenceCity} şehir önceliğine göre ${slots.length} sıralık taslak başvuru planını hazırladım (${dreamCount} Hayal, ${targetCount} Hedef, ${safetyCount} Emniyet Kemeri). ${
          hasCentralInSlots
            ? 'ÖSYM mantığı gereği en yüksek değerli/maaşlı kadroları üste, güvenli kadroları en alta yerleştirdim.'
            : 'Yüksek öncelikli kadroları üste, geniş kontenjanlı ve mülakatsız güvenli seçenekleri dengelemek için alta sıraladım.'
        }`;

  const keyRules = hasCentralInSlots
    ? [
        'ÖSYM 1. sıradan başlar: Gelme ihtimali düşük ama maaşı yüksek 399 KİT kadrosunu üste yazmak puanını yakmaz; gelmezse sırayla alttakini dener.',
        'Ölü tercih tuzağına düşme: Kapanış puanı düşük ve daha az istediğin bir kadroyu, daha çok istediğin yüksek puanlı kadronun ÜSTÜNE asla yazma!',
        'Açıkta kalmamak için listenin son 2–3 sırasında puanının geçmiş kapanışın üzerinde olduğu geniş kontenjanlı emniyet kemeri kadroları mutlaka bulundur.',
      ]
    : [
        'Açıktan 4/B alımlarda aynı anda birden fazla kurumun ilanına başvurabilirsin; ancak birine yerleşip sözleşme imzaladıktan sonra istifa edersen 1 yıl yeni 4/B alımlarına başvuramazsın.',
        'Mülakatsız ve kontenjanı geniş ilanlarda sadece KPSS puan sıralaması geçerlidir; yedek listeleri de sıkça çağrıldığı için başvuru sonrası kurum duyurularını takip et.',
        'Son başvuru günü Kariyer Kapısı ve kurum portalları yoğunluktan yavaşlayabildiği için başvurularını son 24 saate bırakma.',
      ];

  if (profile.currentlyWorking4B) {
    keyRules.unshift(
      '4/B Kalkanı Aktif: Şu an 4/B çalıştığın için 4/A Kadrolu ve 399 KHK KİT kadrolarına öncelik verdim; bu kadrolara 1 yıl bekleme cezasına takılmadan geçebilirsin!'
    );
  }

  return {
    provider: 'baykus-ai-local',
    strategyLabel: STRATEGY_LABELS[strategy],
    scopeLabel: SCOPE_LABELS[scope],
    advisorIntro,
    slots,
    portfolioStats: { dreamCount, targetCount, safetyCount },
    keyRules,
    appliedInstructionNote:
      inst.noteParts.length > 0 ? `Uygulanan özel isteğin: ${inst.noteParts.join(' • ')}` : undefined,
  };
}

/**
 * Kullanıcının mevcut tercih listesini ÖSYM kurallarına göre denetler (Ölü tercih, eksik emniyet kemeri, 4/B cezası, şart uyumsuzluğu).
 */
export function auditUserPreferenceList(
  orderedAnnouncementIds: string[],
  profile: UserProfile,
  announcements: Announcement[],
  evaluations: Record<string, MatchEvaluation>
): PreferenceAuditReport {
  const items = orderedAnnouncementIds
    .map((id) => announcements.find((a) => a.id === id))
    .filter((x): x is Announcement => Boolean(x));

  if (items.length === 0) {
    return {
      score: 0,
      summary: 'Tercih listen boş. Önce "Baykuş AI Taslak Oluştur" ile saniyeler içinde listeni hazırlayabilirsin.',
      issues: [],
      recommendedOrderIds: [],
    };
  }

  const issues: PreferenceAuditIssue[] = [];
  let score = 100;

  // 1. Şartı tutmayan veya 4/B ceza riskli tercihler
  for (let i = 0; i < items.length; i++) {
    const ann = items[i];
    const ev = evaluations[ann.id];
    if (!ev) continue;
    if (ev.failCount > 0) {
      score -= 25;
      issues.push({
        severity: 'error',
        title: `${i + 1}. Sıradaki Kadroda Eksik Şart Var (${ann.institutionShort})`,
        detail: `Bu kadroda ${ev.failCount} şartın uyuşmuyor. Yerleşsen bile ataman iptal olur ve merkezi atama puanın yanar!`,
        suggestedAction: `${ann.institutionShort} tercihini listeden çıkar.`,
      });
    }
    if (ev.penalty4BWarning) {
      score -= 18;
      issues.push({
        severity: 'error',
        title: `${i + 1}. Sırada 4/B 1 Yıl Ceza Riski (${ann.institutionShort})`,
        detail: ev.penalty4BWarning,
        suggestedAction: '4/A kadrolu veya 399 KİT kadrolarını tercih et.',
      });
    }
  }

  // 2. Ölü Tercih / Ters Sıralama Kontrolü
  for (let i = 0; i < items.length - 1; i++) {
    for (let j = i + 1; j < items.length; j++) {
      const upper = items[i];
      const lower = items[j];
      const evUpper = evaluations[upper.id];
      const evLower = evaluations[lower.id];
      const cutUpper = evUpper?.chance.lastNormalCutoff;
      const cutLower = evLower?.chance.lastNormalCutoff;
      const userScore = getUserScoreForAnnouncement(profile, upper);

      if (
        cutUpper !== null &&
        cutLower !== null &&
        userScore >= cutUpper - 0.5 &&
        cutLower >= cutUpper + 2.0 &&
        lower.salaryMaxNet >= upper.salaryMaxNet + 2500
      ) {
        score -= 22;
        issues.push({
          severity: 'error',
          title: `Ölü Tercih / Sıralama Hatası: #${i + 1} ile #${j + 1} Yer Değiştirmeli!`,
          detail: `${i + 1}. sıraya yazdığın ${upper.institutionShort} (kapanış ${cutUpper}) büyük ihtimalle gelir; bu durumda ${j + 1}. sıradaki daha yüksek maaşlı ${lower.institutionShort} (kapanış ${cutLower}) ÖSYM tarafından hiç değerlendirilmez!`,
          suggestedAction: `${lower.institutionShort} kadrosunu ${upper.institutionShort} üstüne taşı.`,
        });
        break;
      }
    }
  }

  // 3. Emniyet Kemeri Kontrolü
  const hasSafety = items.some((a) => {
    const ev = evaluations[a.id];
    if (ev?.tier !== 'perfect') return false;
    const userScore = getUserScoreForAnnouncement(profile, a);
    if (ev.chance.lastNormalCutoff !== null) {
      return userScore - ev.chance.lastNormalCutoff >= 0.8;
    }
    if (a.scoreType !== 'KPSS_SIZ' && a.minScore > 0) {
      const margin = userScore - a.minScore;
      return (!a.interview && (a.quota >= 10 || margin >= 12)) || (a.quota >= 20 && margin >= 8);
    }
    return false;
  });
  if (!hasSafety) {
    score -= 15;
    issues.push({
      severity: 'warning',
      title: 'Emniyet Kemeri (Güvenli Tercih) Eksik!',
      detail: 'Listende puanının rahatça üzerinde kaldığı, geniş kontenjanlı veya mülakatsız bir güvenli kadro görünmüyor. Açıkta kalma riski yüksek.',
      suggestedAction: 'Listenin son sıralarına mülakatsız veya yüksek kontenjanlı, puan marjının yüksek olduğu en az 1-2 güvenli kadro ekle.',
    });
  }

  if (items.length < 4) {
    score -= 8;
    issues.push({
      severity: 'tip',
      title: `Listende Yalnızca ${items.length} Tercih Var`,
      detail: 'ÖSYM merkezi atamada 30 tercih hakkın vardır. Listeni 6–10 dengeli seçenekle güçlendirmen atanma olasılığını ciddi artırır.',
      suggestedAction: 'Baykuş AI Taslak Oluşturucuyu kullanarak eksik sıraları tamamla.',
    });
  }

  // Önerilen doğru sıralama (geçmiş kapanış + maaş yüksekten düşüğe, uygun olmayanlar hariç)
  const recommendedOrderIds = [...items]
    .filter((a) => evaluations[a.id]?.failCount === 0)
    .sort((a, b) => {
      const cutA = evaluations[a.id]?.chance.lastNormalCutoff ?? 80;
      const cutB = evaluations[b.id]?.chance.lastNormalCutoff ?? 80;
      const valA = cutA * 2 + a.salaryMaxNet / 2000;
      const valB = cutB * 2 + b.salaryMaxNet / 2000;
      return valB - valA;
    })
    .map((a) => a.id);

  const clampedScore = Math.max(15, Math.min(100, score));
  const summary =
    issues.length === 0
      ? '🏆 Harika! Tercih listen ÖSYM sıralama mantığına uygun, ölü tercih veya mevzuat riski taşımıyor.'
      : `Listende ${issues.length} stratejik geliştirme noktası buldum (Sağlık Puanı: ${clampedScore}/100). Tek dokunuşla AI önerisine göre sıralayabilirsin.`;

  return {
    score: clampedScore,
    summary,
    issues,
    recommendedOrderIds,
  };
}
