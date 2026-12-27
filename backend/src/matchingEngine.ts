import type {
  Announcement,
  ChanceEstimate,
  EducationLevel,
  MatchEvaluation,
  RequirementCheck,
  UserProfile,
} from './types.ts';

const EDU_RANK: Record<EducationLevel, number> = {
  ortaogretim: 1,
  onlisans: 2,
  lisans: 3,
};

const EDU_LABEL: Record<EducationLevel, string> = {
  ortaogretim: 'Ortaöğretim (Lise • P94)',
  onlisans: 'Önlisans (P93)',
  lisans: 'Lisans (P3)',
};

const GENERIC_EDU_CODES: Record<EducationLevel, string> = {
  ortaogretim: '2001',
  onlisans: '3001',
  lisans: '4001',
};

const DEPT_CODE_LABELS: Record<string, string> = {
  '2001': 'Herhangi Bir Ortaöğretim (Lise)',
  '2000-MTAL': 'Mesleki ve Teknik Anadolu Lisesi (MTAL)',
  '2000-OZEL': 'Özel Meslek Lisesi Alanı (PDF Şartı)',
  '2003': 'Adalet (Meslek Lisesi)',
  '2023': 'Bilişim Teknolojileri (Meslek Lisesi)',
  '2027': 'Büro Yönetimi (Meslek Lisesi)',
  '2029': 'Çocuk Gelişimi (Meslek Lisesi)',
  '2033': 'Elektrik-Elektronik Teknolojisi',
  '2037': 'Endüstriyel Otomasyon',
  '2045': 'Gıda Teknolojisi',
  '2049': 'Grafik ve Fotoğraf',
  '2051': 'Harita-Tapu-Kadastro',
  '2053': 'Hasta ve Yaşlı Hizmetleri (Meslek Lisesi)',
  '2057': 'Hayvan Yetiştiriciliği / Veteriner Sağlık',
  '2061': 'İnşaat / Yapı Teknolojisi',
  '2063': 'İtfaiyecilik ve Yangın Güvenliği',
  '2065': 'Kimya Teknolojisi (Meslek Lisesi)',
  '2067': 'Konaklama ve Seyahat Hizmetleri',
  '2071': 'Laboratuvar Hizmetleri',
  '2073': 'Makine Teknolojisi',
  '2077': 'Metal Teknolojisi',
  '2081': 'Mobilya ve İç Mekân Tasarımı',
  '2085': 'Motorlu Araçlar Teknolojisi',
  '2087': 'Muhasebe ve Finansman',
  '2099': 'Halkla İlişkiler ve Organizasyon (Meslek Lisesi)',
  '2103': 'Hemşire Yardımcılığı / Sağlık Meslek',
  '2105': 'Ebe Yardımcılığı',
  '2107': 'Sağlık Bakım Teknisyenliği',
  '2109': 'Acil Sağlık Hizmetleri (ATT)',
  '2111': 'Anestezi ve Reanimasyon (Lise)',
  '2113': 'Radyoloji / Tıbbi Görüntüleme (Lise)',
  '2114': 'Tıbbi Sekreterlik (Lise)',
  '2117': 'Biyomedikal Cihaz Teknolojileri',
  '2119': 'Denizcilik Alanı',
  '2125': 'Tarım Alanı',
  '2127': 'Tesisat Teknolojisi ve İklimlendirme',
  '2133': 'Yiyecek İçecek Hizmetleri (Aşçılık)',
  '3001': 'Herhangi Bir Önlisans',
  '3000-OZEL': 'Özel Önlisans Programı (PDF Şartı)',
  '3003': 'Adalet (Önlisans)',
  '3005': 'Özel Güvenlik ve Koruma (Önlisans)',
  '3007': 'Anestezi (Önlisans)',
  '3011': 'İlk ve Acil Yardım / Paramedik',
  '3037': 'Tıbbi Görüntüleme Teknikleri',
  '3047': 'Tıbbi Dokümantasyon ve Sekreterlik',
  '3053': 'Yaşlı Bakımı / Evde Hasta Bakımı',
  '3063': 'Çocuk Gelişimi (Önlisans)',
  '3155': 'Aşçılık (Önlisans)',
  '3173': 'Muhasebe ve Vergi Uygulamaları',
  '3179': 'Büro Yönetimi (Önlisans)',
  '3225': 'İnşaat Teknolojisi (Önlisans)',
  '3249': 'Bilgisayar Programcılığı',
  '3290': 'Makine (Önlisans)',
  '3293': 'Elektrik / Elektronik (Önlisans)',
  '3391': 'İtfaiyecilik ve Sivil Savunma',
  '4001': 'Herhangi Bir Lisans',
  '4000-OZEL': 'Özel Lisans Bölümü (PDF Şartı)',
  '4131': 'Psikoloji',
  '4148': 'Sosyal Hizmet',
  '4163': 'Restorasyon / Arkeoloji',
  '4177': 'İlahiyat',
  '4195': 'Bilgi ve Belge Yönetimi / Arşiv',
  '4419': 'Hukuk',
  '4421': 'İktisat',
  '4429': 'Çalışma Ekonomisi ve Endüstri İlişkileri',
  '4431': 'İşletme',
  '4459': 'Maliye',
  '4503': 'Kamu Yönetimi / Siyaset Bilimi',
  '4531': 'Bilgisayar / Yazılım Mühendisliği',
  '4587': 'Fizyoterapi ve Rehabilitasyon',
  '4603': 'Veterinerlik',
  '4605': 'Hemşirelik',
  '4611': 'Elektrik-Elektronik Mühendisliği',
  '4639': 'Makine Mühendisliği',
  '4669': 'İnşaat Mühendisliği / Mimarlık',
  '4729': 'Beslenme ve Diyetetik',
  '4825': 'Orman / Ziraat Mühendisliği',
  GEMI: 'Gemi Adamı / Denizcilik Yeterliliği',
};

function formatAcceptedDeptsForUser(codes: string[], edu: EducationLevel): string {
  const prefix = edu === 'ortaogretim' ? '2' : edu === 'onlisans' ? '3' : '4';
  const sameLevel = codes.filter((c) => c.startsWith(prefix) || c === 'GEMI');
  const displayList = sameLevel.length > 0 ? sameLevel : codes;
  return displayList
    .slice(0, 4)
    .map((c) => (DEPT_CODE_LABELS[c] ? `${c} - ${DEPT_CODE_LABELS[c]}` : c))
    .join(', ');
}

/**
 * Doğum tarihi ve referans tarihine göre tam gün bazlı yaş hesaplar.
 * Örn: "1 Ocak 2026 itibarıyla 35 yaşını doldurmamış olmak" => 1991-01-01 ve sonrası doğumlu olmak gerekir.
 */
export function calculateExactAgeAtDate(birthDateIso: string, referenceDateIso: string): number {
  const birth = new Date(birthDateIso + 'T00:00:00');
  const ref = new Date(referenceDateIso + 'T00:00:00');
  if (Number.isNaN(birth.getTime()) || Number.isNaN(ref.getTime())) {
    return 28;
  }
  let age = ref.getFullYear() - birth.getFullYear();
  const monthDiff = ref.getMonth() - birth.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && ref.getDate() < birth.getDate())) {
    age -= 1;
  }
  return age;
}

function getTodayTurkeyIso(): string {
  return new Date(Date.now() + 3 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

export function calculateDaysLeft(
  deadlineDateIso: string,
  todayIso = getTodayTurkeyIso()
): number {
  const deadline = new Date(deadlineDateIso + 'T23:59:59');
  const today = new Date(todayIso + 'T00:00:00');
  const diffMs = deadline.getTime() - today.getTime();
  return Math.max(0, Math.ceil(diffMs / (1000 * 60 * 60 * 24)));
}

function getExplicitKpssLevels(announcement: Announcement): EducationLevel[] {
  const levels: EducationLevel[] = [];
  if (
    announcement.qualCodes.includes('2001') ||
    announcement.acceptedDeptCodes.some((c) => c.startsWith('2'))
  ) {
    levels.push('ortaogretim');
  }
  if (
    announcement.qualCodes.includes('3001') ||
    announcement.acceptedDeptCodes.some((c) => c.startsWith('3'))
  ) {
    levels.push('onlisans');
  }
  if (
    announcement.qualCodes.includes('4001') ||
    announcement.acceptedDeptCodes.some((c) => c.startsWith('4') || c === 'GEMI')
  ) {
    levels.push('lisans');
  }
  return levels;
}

export function getUserScoreForAnnouncement(profile: UserProfile, announcement: Announcement): number {
  const explicitLevels = getExplicitKpssLevels(announcement);
  // Çoklu eğitim düzeyli (örn. Lise+Lisans veya Lise+Önlisans+Lisans) resmi ilanlarda adayın kendi düzey puanını kullan
  if (announcement.scoreType !== 'KPSS_SIZ' && explicitLevels.length >= 2) {
    return profile.educationLevel === 'lisans'
      ? profile.scores.P3
      : profile.educationLevel === 'onlisans'
        ? profile.scores.P93
        : profile.scores.P94;
  }
  switch (announcement.scoreType) {
    case 'P3':
      return profile.scores.P3;
    case 'P93':
      return profile.scores.P93;
    case 'P94':
      return profile.scores.P94;
    case 'P1':
    case 'P48':
      return profile.educationLevel === 'lisans' ? profile.scores.P48 : 0;
    case 'EKPSS':
      return profile.scores.EKPSS;
    case 'KPSS_SIZ':
      return 0;
  }
}

export function isProfileBlank(profile: UserProfile): boolean {
  const hasAnyScore =
    profile.scores.P3 > 0 ||
    profile.scores.P93 > 0 ||
    profile.scores.P94 > 0 ||
    profile.scores.P48 > 0 ||
    profile.scores.EKPSS > 0;
  return (
    !profile.onboardingCompleted &&
    !profile.departmentCode.trim() &&
    !hasAnyScore &&
    !profile.birthDate.trim() &&
    !profile.residenceCity.trim()
  );
}

export function evaluateAnnouncementMatch(
  announcement: Announcement,
  profile: UserProfile,
  todayIso = getTodayTurkeyIso()
): MatchEvaluation {
  const daysLeftEarly = calculateDaysLeft(announcement.deadlineDate, todayIso);
  if (isProfileBlank(profile)) {
    const callLimitEarly = announcement.quota * announcement.interviewMultiplier;
    const relevantEarly = announcement.historicalCutoffs.filter(
      (h) => h.isEkpss === announcement.isEkpss
    );
    const lastEarly =
      relevantEarly.length > 0 ? relevantEarly[relevantEarly.length - 1].minScore : null;
    return {
      announcementId: announcement.id,
      matchPercentage: 0,
      tier: 'ineligible',
      failCount: 0,
      warnCount: 3,
      passCount: 0,
      missingSingleReason: null,
      checks: [
        {
          id: 'education',
          label: 'Eğitim & Bölüm Bilgisi Girilmedi',
          status: 'warn',
          detail: 'Uygunluk hesabının yapılabilmesi için Profilim sekmesinden eğitim düzeyini ve bölümünü seç.',
        },
        {
          id: 'score',
          label: 'KPSS Puanı Girilmedi',
          status: 'warn',
          detail: 'KPSS puanını girdiğinde bu ilanın taban puanı ve sıralaman otomatik hesaplanır.',
        },
        {
          id: 'age',
          label: 'Doğum Tarihi & Şehir Girilmedi',
          status: 'warn',
          detail: 'Doğum tarihini ve ikamet şehrini eklediğinde yaş ve şehir şartları anında kontrol edilir.',
        },
      ],
      penalty4BWarning: null,
      centralAtamaWarning: null,
      daysLeft: daysLeftEarly,
      isUrgent48h: daysLeftEarly <= 2,
      chance: {
        level: 'ineligible',
        label: 'Profil Gerekli',
        rankEstimate: null,
        callLimit: callLimitEarly,
        lastNormalCutoff: lastEarly,
        scoreDiffFromLastCutoff: null,
        explanation: 'Kişiselleştirilmiş uygunluk analizi ve sıralama tahmini için önce profil bilgilerini gir.',
      },
    };
  }

  const checks: RequirementCheck[] = [];

  // 1. EKPSS Kontrolü (Normal KPSS ile EKPSS asla karıştırılmaz!)
  if (announcement.isEkpss) {
    checks.push({
      id: 'ekpss',
      label: 'EKPSS Adaylık Şartı',
      status: profile.isEkpssCandidate ? 'pass' : 'fail',
      detail: profile.isEkpssCandidate
        ? `EKPSS aday statün aktif (Puan: ${profile.scores.EKPSS.toFixed(2)})`
        : 'Bu kadro yalnızca EKPSS (Engelli KPSS) adaylarına özeldir.',
    });
  }

  // 2. Eğitim Düzeyi Kontrolü (KPSS'de her aday yalnızca kendi düzeyinin ilanına başvurabilir!)
  const userGenericCode = GENERIC_EDU_CODES[profile.educationLevel];
  const explicitLevels = getExplicitKpssLevels(announcement);
  const isAGroupAnnouncement = announcement.scoreType === 'P48' || announcement.scoreType === 'P1';
  const eduOk = isAGroupAnnouncement
    ? profile.educationLevel === 'lisans'
    : announcement.scoreType !== 'KPSS_SIZ' &&
        announcement.statusCode !== 'iskur' &&
        explicitLevels.length > 0
      ? explicitLevels.includes(profile.educationLevel)
      : announcement.allowsHigherEdu
        ? EDU_RANK[profile.educationLevel] >= EDU_RANK[announcement.eduReq]
        : profile.educationLevel === announcement.eduReq;

  const allowedLevelsLabel = isAGroupAnnouncement
    ? 'Lisans (KPSS A Grubu)'
    : explicitLevels.length > 0 && announcement.scoreType !== 'KPSS_SIZ'
      ? explicitLevels
          .map((lvl) =>
            lvl === 'ortaogretim' ? 'Lise (P94)' : lvl === 'onlisans' ? 'Önlisans (P93)' : 'Lisans (P3)'
          )
          .join(' / ')
      : EDU_LABEL[announcement.eduReq];

  checks.push({
    id: 'education',
    label: 'Eğitim Düzeyi',
    status: eduOk ? 'pass' : 'fail',
    detail: eduOk
      ? `${allowedLevelsLabel} şartını sağlıyorsun (Profilin: ${EDU_LABEL[profile.educationLevel]}).`
      : `Bu ilan ${allowedLevelsLabel} mezunları içindir; profilin ${EDU_LABEL[profile.educationLevel]}.`,
  });

  const isImageTablePdf = /görsel tablo formatındadır|görsel tablo formatında/i.test(
    `${announcement.amendmentNote || ''} ${(announcement.specialConditions || []).join(' ')}`
  );

  const hasDepartmentEntered = profile.departmentCode.trim().length > 0;
  const accepted = announcement.acceptedDeptCodes;
  const hasMtalMatch =
    hasDepartmentEntered &&
    profile.educationLevel === 'ortaogretim' &&
    profile.departmentCode !== '2001' &&
    accepted.includes('2000-MTAL');
  const hasPublicAdminAlias =
    (profile.departmentCode === '4503' && accepted.includes('4429')) ||
    (profile.departmentCode === '4429' && accepted.includes('4503'));
  const deptOk =
    hasDepartmentEntered &&
    (accepted.includes('ANY') ||
      accepted.includes(profile.departmentCode) ||
      hasMtalMatch ||
      hasPublicAdminAlias ||
      (eduOk && accepted.includes(userGenericCode)));
  const acceptedHumanLabel = formatAcceptedDeptsForUser(accepted, profile.educationLevel);

  checks.push({
    id: 'department',
    label: !hasDepartmentEntered
      ? 'Bölüm / Nitelik Kodu (Girilmedi)'
      : isImageTablePdf
        ? 'Bölüm / Nitelik Kodu (PDF’ten Doğrula)'
        : 'Bölüm / Nitelik Kodu',
    status: !hasDepartmentEntered ? 'warn' : !deptOk ? 'fail' : isImageTablePdf ? 'warn' : 'pass',
    detail: !hasDepartmentEntered
      ? `Profilinde bölüm bilgin henüz seçilmedi (İlan şartı: ${acceptedHumanLabel || announcement.qualCodes.join(', ')}).`
      : !deptOk
        ? `Bu ilan özel meslek/bölüm mezuniyeti istiyor (${acceptedHumanLabel}); profilin (${profile.departmentCode} - ${profile.departmentName}) ile uyuşmuyor.`
        : isImageTablePdf
          ? 'Resmî PDF belgesi görsel tablo formatında olduğu için bölüm şartı otomatik doğrulanamadı — başvuru öncesi orijinal PDF’ten kontrol et.'
          : `Bölümün (${profile.departmentCode} - ${profile.departmentName}) istenen şartlarla (${acceptedHumanLabel || announcement.qualCodes.join(', ')}) uyumlu.`,
    actionTip: !hasDepartmentEntered
      ? 'Profilim > Eğitim bölümünden mezun olduğun bölümü seç.'
      : isImageTablePdf
        ? 'Resmî İlan Metni (PDF) butonundan bölüm/unvan tablosunu incele.'
        : undefined,
  });

  // 4. KPSS Puan Kontrolü
  const userScore = getUserScoreForAnnouncement(profile, announcement);
  const effectiveScoreType =
    announcement.scoreType !== 'KPSS_SIZ' && explicitLevels.length >= 2
      ? profile.educationLevel === 'lisans'
        ? 'P3'
        : profile.educationLevel === 'onlisans'
          ? 'P93'
          : 'P94'
      : announcement.scoreType;
  if (announcement.scoreType === 'KPSS_SIZ' || announcement.minScore === 0) {
    checks.push({
      id: 'score',
      label: 'KPSS Puan Şartı',
      status: 'pass',
      detail:
        announcement.scoreType === 'KPSS_SIZ'
          ? 'KPSS puanı aranmaz (İŞKUR noter kurası / mülakat ile alım).'
          : `Merkezi atama: taban barajı yok (Puanın ${effectiveScoreType}: ${userScore.toFixed(2)}).`,
    });
  } else {
    const scoreOk = userScore >= announcement.minScore;
    checks.push({
      id: 'score',
      label: isImageTablePdf
        ? `KPSS ${effectiveScoreType} Puanı (PDF’ten Doğrula)`
        : `KPSS ${effectiveScoreType} Taban Puanı`,
      status: !scoreOk ? 'fail' : isImageTablePdf ? 'warn' : 'pass',
      detail: !scoreOk
        ? `${effectiveScoreType} puanın (${userScore.toFixed(2)}) taban puanın (${announcement.minScore.toFixed(2)}) altında (${(announcement.minScore - userScore).toFixed(2)} puan eksik).`
        : isImageTablePdf
          ? `${effectiveScoreType} puanın (${userScore.toFixed(2)}) kayıtlı; kesin taban puanı görsel tablo içeren resmî PDF’ten doğrula.`
          : `${effectiveScoreType} puanın (${userScore.toFixed(2)}) taban puanın (${announcement.minScore.toFixed(2)}) üzerinde (+${(userScore - announcement.minScore).toFixed(2)}).`,
      actionTip: !scoreOk
        ? 'KPSS Puan Hesaplayıcı ile bir sonraki sınav için hedef netini planlayabilirsin.'
        : isImageTablePdf
          ? 'Resmî PDF tablosundaki unvan bazlı KPSS puan türünü ve barajını kontrol et.'
          : undefined,
    });
  }

  // 5. Gün Bazlı Yaş Kesim Kontrolü (Doğrulanmamış yaş şartlarına ASLA yeşil onay verme!)
  const ageLabelText = announcement.ageCutoffLabel || '';
  const isAgeUnverifiedLabel =
    /kontrol ediniz|kontrol et|doğrula|tespit edilmedi|ilan metnindeki.*(?:yaş|şart)|duyuru metnindeki.*(?:yaş|şart)|pdf.*şartlar geçerlidir/i.test(
      ageLabelText
    );
  const isExplicitNoAgeLimit =
    !isAgeUnverifiedLabel &&
    /yaş sınırı\s*(?:yok|aranmamaktadır|aranmaz|bulunmamaktadır)/i.test(ageLabelText);

  const hasValidBirthDate = /^\d{4}-\d{2}-\d{2}$/.test((profile.birthDate || '').trim());

  if (announcement.maxAge !== null && announcement.ageCutoffMode !== 'none') {
    if (!hasValidBirthDate) {
      checks.push({
        id: 'age',
        label: `Yaş Sınırı (${announcement.maxAge} Yaş • Doğum Tarihi Girilmedi)`,
        status: 'warn',
        detail: `Bu ilanda ${announcement.maxAge} yaş sınırı var; profiline doğum tarihini eklediğinde gün bazında otomatik kontrol edilir.`,
        actionTip: 'Profilim > Kişisel bilgiler bölümünden doğum tarihini ekle.',
      });
    } else {
      const refDate =
        announcement.ageCutoffMode === 'jan1_exam_year'
          ? `${profile.examYear}-01-01`
          : announcement.deadlineDate;
      const exactAge = calculateExactAgeAtDate(profile.birthDate, refDate);
      const ageOk = exactAge < announcement.maxAge;
      checks.push({
        id: 'age',
        label: isAgeUnverifiedLabel
          ? `Yaş Şartı (Ön Kontrol • ${announcement.maxAge} Yaş)`
          : `Yaş Sınırı (${announcement.maxAge} Yaş)`,
        status: !ageOk ? 'fail' : isAgeUnverifiedLabel ? 'warn' : 'pass',
        detail: !ageOk
          ? `${refDate} itibarıyla yaşın ${exactAge} — ${announcement.maxAge} yaş sınırını aşıyor (${ageLabelText}).`
          : isAgeUnverifiedLabel
            ? `${refDate} itibarıyla yaşın ${exactAge}; kesin yaş kesim tarihini resmî ilandan doğrula (${ageLabelText}).`
            : `${refDate} itibarıyla yaşın ${exactAge} — şartı sağlıyorsun (${ageLabelText}).`,
        actionTip: isAgeUnverifiedLabel
          ? 'Resmî İlan Metni (PDF) üzerinden yaş şartını ve doğum tarihi kesim gününü doğrula.'
          : undefined,
      });
    }
  } else if (isExplicitNoAgeLimit) {
    checks.push({
      id: 'age',
      label: 'Üst Yaş Sınırı',
      status: 'pass',
      detail: ageLabelText,
    });
  } else {
    checks.push({
      id: 'age',
      label: 'Yaş Şartı (PDF’ten Doğrula)',
      status: 'warn',
      detail:
        ageLabelText ||
        'Bu ilanda üst yaş sınırı otomatik doğrulanamadı — resmî PDF ilan metninden kontrol et.',
      actionTip: 'Başvuru öncesi "Resmî İlan Metni (PDF)" butonundan yaş şartını kontrol et.',
    });
  }

  // 6. 6225 Bilgisayar Sertifikası + Transkript Eşdeğerlik Zekası
  if (announcement.needs6225) {
    if (profile.hasCert6225) {
      checks.push({
        id: 'cert6225',
        label: '6225 Bilgisayar Sertifikası',
        status: 'pass',
        detail: 'MEB onaylı 6225 Bilgisayar İşletmenliği sertifikan profilinde kayıtlı.',
      });
    } else if (announcement.allowsTranscriptFor6225 && profile.hasTranscriptComputerCourse) {
      checks.push({
        id: 'cert6225',
        label: '6225 Bilgisayar (Transkript Eşdeğerliği!)',
        status: 'warn',
        detail:
          'MEB sertifikan yok AMA transkriptinde bilgisayar dersi olduğu için ÖSYM/kurum kurallarına göre 6225 şartını SAĞLIYORSUN!',
        actionTip:
          'e-Devlet üzerinden barkodlu transkriptini indir; ders adı soyutsa (örn. Enformatik) üniversitenden ders içeriği yazısı al.',
      });
    } else {
      checks.push({
        id: 'cert6225',
        label: '6225 Bilgisayar Sertifikası',
        status: 'fail',
        detail:
          '6225 sertifikası veya transkriptte bilgisayar dersi görünmüyor. Üniversite transkriptini kontrol et veya Halk Eğitimden 6225 sertifikası al!',
        actionTip: 'Üniversitede "Temel Bilgi Teknolojileri" benzeri bir ders aldıysan Profilimden ilgili kutuyu aç!',
      });
    }
  }

  // 6b. Özel Belge & Sertifika Şartları (5188 Güvenlik, SRC, Psikoteknik, Gemi Adamı, Avukatlık, Hijyen, Kalorifer vb.)
  const annCertText = [
    announcement.title,
    announcement.summary,
    ...(announcement.specialConditions || []),
    ...(announcement.documents || []).map((d) => d.name),
  ]
    .join(' ')
    .toLocaleLowerCase('tr-TR');
  const userCertSet = new Set<string>(profile.certificates || []);
  const customCertList = (profile.customCertificates || []).map((c) => c.toLocaleLowerCase('tr-TR'));
  const hasProfileCert = (ids: string[], customRe?: RegExp) =>
    ids.some((id) => userCertSet.has(id)) ||
    (customRe ? customCertList.some((c) => customRe.test(c)) : false);

  const specialCertRules: Array<{
    id: string;
    label: string;
    detect: RegExp;
    matched: () => boolean;
    tip: string;
  }> = [
    {
      id: 'cert_ogg',
      label: /silahlı\s+özel\s+güvenlik|5188.*silahlı/i.test(annCertText)
        ? 'Özel Güvenlik Kimlik Kartı (Silahlı — 5188)'
        : 'Özel Güvenlik Kimlik Kartı (5188)',
      detect: /5188 sayılı|özel güvenlik kimlik|silahlı\s+özel\s+güvenlik|silahsız\s+özel\s+güvenlik/i,
      matched: () =>
        /silahlı\s+özel\s+güvenlik|5188.*silahlı/i.test(annCertText)
          ? hasProfileCert(['cert_ogg_silahli'], /silahlı.*güvenlik|5188.*silahlı/i)
          : hasProfileCert(['cert_ogg_silahli', 'cert_ogg_silahsiz'], /özel güvenlik|5188/i),
      tip: 'Profilim > Belgeler ve sertifikalar bölümünden Özel Güvenlik (5188) kartını işaretleyebilirsin.',
    },
    {
      id: 'cert_src',
      label: 'SRC Mesleki Yeterlilik Belgesi',
      detect: /\bsrc\s*[1-5]?\s*(?:belge|sertifika|sahip)/i,
      matched: () =>
        hasProfileCert(['cert_src1_2', 'cert_src3_4', 'cert_src5_adr'], /\bsrc\b/i),
      tip: 'Profilim > Belgeler ve sertifikalar > SRC & Ulaşım bölümünden SRC belgeni ekle.',
    },
    {
      id: 'cert_psikoteknik',
      label: 'Psikoteknik Değerlendirme Belgesi',
      detect: /psikoteknik/i,
      matched: () => hasProfileCert(['cert_psikoteknik'], /psikoteknik/i),
      tip: 'Şoför ilanlarında SRC yanında Psikoteknik belgesi istenir; Profilim > Belgeler bölümünden ekle.',
    },
    {
      id: 'cert_gemi',
      label: 'Gemi Adamı Cüzdanı / STCW Sertifikası',
      detect: /gemi adam|stcw/i,
      matched: () => hasProfileCert(['cert_gemi_adami'], /gemi|stcw/i),
      tip: 'Profilim > Belgeler ve sertifikalar > SRC & Ulaşım bölümünden Gemi Adamı / STCW belgeni ekle.',
    },
    {
      id: 'cert_avukat',
      label: 'Avukatlık Ruhsatnamesi (Baro Kaydı)',
      detect: /avukatlık ruhsat|\bavukat\s+alımı\b/i,
      matched: () => hasProfileCert(['cert_avukatlik'], /avukat/i),
      tip: 'Profilim > Belgeler ve sertifikalar > Uzmanlık bölümünden Avukatlık Ruhsatını işaretle.',
    },
    {
      id: 'cert_kalorifer',
      label: 'Kalorifer Ateşçiliği Sertifikası',
      detect: /kalorifer ateşçi|doğalgaz yakıcı/i,
      matched: () => hasProfileCert(['cert_kalorifer'], /kalorifer/i),
      tip: 'Profilim > Belgeler ve sertifikalar > Destek & MYK bölümünden Kalorifer Ateşçiliği belgeni ekle.',
    },
    {
      id: 'cert_hijyen',
      label: 'MEB Onaylı Hijyen Belgesi',
      detect: /hijyen(?:\s+eğitimi)?\s*(?:belge|sertifika)/i,
      matched: () => hasProfileCert(['cert_hijyen'], /hijyen/i),
      tip: 'Profilim > Belgeler ve sertifikalar > Destek & MYK bölümünden Hijyen belgeni ekle.',
    },
    {
      id: 'cert_ustalik',
      label: 'MEB / MYK Ustalık veya Kalfalık Belgesi',
      detect: /ustalık(?:\s+yeterlilik)?\s+belge|kalfalık\s+belge|myk\s+onaylı\s+ustalık/i,
      matched: () => hasProfileCert(['cert_myk_ustalik', 'cert_ascilik'], /ustalık|kalfalık|myk/i),
      tip: 'Bu ilanda mesleki ustalık/MYK belgesi isteniyor; belgen varsa Profilim > Belgeler bölümünden ekle.',
    },
    {
      id: 'cert_sgk_tecrube',
      label: 'Zorunlu SGK Mesleki Tecrübe Şartı',
      detect: /barkodlu\s+sgk\s+mesleki\s+tecrübe\s+şartı/i,
      matched: () => hasProfileCert([], /sgk|tecrübe|deneyim/i),
      tip: 'Bu ilanda ilgili alanda 1–5 yıl arası barkodlu SGK hizmet dökümüyle belgelenen mesleki deneyim şartı aranmaktadır; resmî PDF detayını kontrol et.',
    },
    {
      id: 'cert_operator',
      label: 'İş Makinesi Operatörlük Belgesi',
      detect: /operatörlük belgesi|forklift.*belge|ekskavatör.*belge/i,
      matched: () =>
        hasProfileCert(['cert_operator_g'], /operatör|forklift|ekskavatör/i) ||
        profile.driverLicenses.includes('G'),
      tip: 'Profilim > Belgeler ve sertifikalar veya Ehliyet (G) bölümünden ekleyebilirsin.',
    },
    {
      id: 'cert_ascilik',
      label: 'Aşçılık Kalfalık / Ustalık veya MYK Belgesi',
      detect: /aşçılık.*(?:belge|sertifika|ustalık|kalfalık|myk)|aşçı.*(?:ustalık|kalfalık)/i,
      matched: () => hasProfileCert(['cert_ascilik', 'cert_myk_ustalik'], /aşçı/i),
      tip: 'Profilim > Belgeler ve sertifikalar > Destek & MYK bölümünden Aşçılık belgeni ekle.',
    },
    {
      id: 'cert_isg',
      label: 'İş Sağlığı ve Güvenliği (İSG) Uzmanlığı',
      detect: /iş güvenliği uzmanı\s*(?:alımı|sertifika|belge)/i,
      matched: () => hasProfileCert(['cert_isg'], /isg|iş güvenliği/i),
      tip: 'Profilim > Belgeler ve sertifikalar > Destek & MYK bölümünden İSG belgeni ekle.',
    },
    {
      id: 'cert_hasta_yasli',
      label: 'Hasta ve Yaşlı Bakım Sertifikası',
      detect: /hasta ve yaşlı bakım.*(?:sertifika|belge)|yaşlı bakım.*(?:sertifika|belge)/i,
      matched: () => hasProfileCert(['cert_hasta_yasli'], /bakım/i),
      tip: 'Profilim > Belgeler ve sertifikalar > Uzmanlık bölümünden Hasta & Yaşlı Bakım belgeni ekle.',
    },
  ];

  for (const rule of specialCertRules) {
    if (!rule.detect.test(annCertText)) continue;
    const ok = rule.matched();
    checks.push({
      id: rule.id,
      label: rule.label,
      status: ok ? 'pass' : 'fail',
      detail: ok
        ? `${rule.label} profilinde kayıtlı — şartı sağlıyorsun.`
        : `Bu ilanda ${rule.label} isteniyor; profilinde kayıtlı görünmüyor.`,
      actionTip: ok ? undefined : rule.tip,
    });
  }

  // 7. Sürücü Belgesi Şartı
  if (announcement.requiredLicenses.length > 0) {
    const missingLicenses = announcement.requiredLicenses.filter(
      (lic) => !profile.driverLicenses.includes(lic)
    );
    checks.push({
      id: 'license',
      label: `Sürücü Belgesi (${announcement.requiredLicenses.join(', ')})`,
      status: missingLicenses.length === 0 ? 'pass' : 'fail',
      detail:
        missingLicenses.length === 0
          ? `İstenen ${announcement.requiredLicenses.join(', ')} sınıfı sürücü belgesine sahipsin.`
          : `Eksik sürücü belgesi: ${missingLicenses.join(', ')} sınıfı ehliyet zorunlu.`,
    });
  }

  // 8. YDS / YÖKDİL Şartı
  if (announcement.minYds !== null) {
    const ydsOk = profile.ydsScore >= announcement.minYds;
    checks.push({
      id: 'yds',
      label: `YDS / YÖKDİL (En az ${announcement.minYds})`,
      status: ydsOk ? 'pass' : 'fail',
      detail: ydsOk
        ? `Yabancı dil puanın (${profile.ydsScore}) şartı sağlıyor.`
        : `YDS/YÖKDİL puanın (${profile.ydsScore}) istenen ${announcement.minYds} puanın altında.`,
    });
  }

  // 9. Cinsiyet & Askerlik Şartı
  if (announcement.genderReq !== 'any') {
    const genderOk =
      profile.gender === 'belirtilmedi' || profile.gender === announcement.genderReq;
    checks.push({
      id: 'gender',
      label: 'Cinsiyet Şartı',
      status: profile.gender === 'belirtilmedi' ? 'warn' : genderOk ? 'pass' : 'fail',
      detail:
        profile.gender === 'belirtilmedi'
          ? `Bu ilan ${announcement.genderReq === 'erkek' ? 'Erkek' : 'Kadın'} adaylar içindir — profilinde cinsiyet belirtilmedi.`
          : genderOk
            ? 'Cinsiyet şartı uyumlu.'
            : `Bu kadro yalnızca ${announcement.genderReq === 'erkek' ? 'Erkek' : 'Kadın'} adaylara açıktır.`,
    });
  }

  if (announcement.requiresMilitaryDoneOrExempt && profile.gender === 'erkek') {
    const milOk = profile.militaryStatus === 'yapildi' || profile.militaryStatus === 'muaf';
    checks.push({
      id: 'military',
      label: 'Askerlik Durumu',
      status: milOk ? 'pass' : 'fail',
      detail: milOk
        ? 'Askerlik şartı (yapmış/muaf) sağlanıyor.'
        : 'Bu ilanda askerliği yapmış veya muaf olma şartı aranıyor (tecilli kabul edilmiyor).',
    });
  }

  // 10. İkametgah Şartı (İŞKUR vb.) & Tercih Şehri Uyumu
  if (announcement.residenceCityReq) {
    const hasResCity = (profile.residenceCity || '').trim().length > 0;
    const resOk =
      hasResCity &&
      profile.residenceCity.toLowerCase() === announcement.residenceCityReq.toLowerCase();
    checks.push({
      id: 'residence',
      label: `İkametgah Şartı (${announcement.residenceCityReq})`,
      status: !hasResCity ? 'warn' : resOk ? 'pass' : 'fail',
      detail: !hasResCity
        ? `Bu ilan ${announcement.residenceCityReq} ikamet şartı arıyor — profilinde ikamet şehri henüz girilmedi.`
        : resOk
          ? `MERNİS ikamet şehrin (${profile.residenceCity}) bu ilanla birebir eşleşiyor.`
          : `Bu ilan yalnızca ${announcement.residenceCityReq} ikametli adaylara açıktır (profilin: ${profile.residenceCity}).`,
    });
  } else if (
    profile.preferredCities.length > 0 &&
    !profile.preferredCities.includes('Tüm Türkiye') &&
    !announcement.cities.includes('Tüm Türkiye')
  ) {
    const cityMatch = announcement.cities.some((c) => profile.preferredCities.includes(c));
    checks.push({
      id: 'cityPref',
      label: 'Hedef Şehir Tercihi',
      status: cityMatch ? 'pass' : 'warn',
      detail: cityMatch
        ? `Hedeflediğin şehirlerden biri bu ilanda mevcut (${announcement.cities.join(', ')}).`
        : `İlan şehirleri (${announcement.cities.join(', ')}) hedef listende değil, ama başvurmana engel değil.`,
    });
  }

  // 11. Mevzuat Kalkanları: 4/B 1 Yıl Bekleme Cezası & Merkezi Atama Tekrar Tercih Kalkanı
  let penalty4BWarning: string | null = null;
  if (profile.currentlyWorking4B && announcement.statusCode === '4b') {
    penalty4BWarning =
      'DİKKAT — 4/B 1 Yıl Bekleme Cezası Kalkanı: Halihazırda 4/B sözleşmeli çalıştığın için sözleşmeni tek taraflı feshedersen 1 yıl boyunca yeni bir 4/B kadroya atanamazsın! İstisna: Öğrenim durumuyla elde edilen farklı bir unvana geçiş (Sözleşmeli Personel Çalıştırılmasına İlişkin Esaslar Ek-1) kapsamındaysan ceza uygulanmaz.';
  }

  let centralAtamaWarning: string | null = null;
  if (profile.placedViaCentralAtama && announcement.isCentralAtama) {
    centralAtamaWarning =
      'DİKKAT — Merkezi Atama Kalkanı: Aynı KPSS puanıyla ÖSYM merkezi yerleştirmesinde bir kadroya yerleştiysen (göreve başlamasan bile) aynı puanla yeni bir ÖSYM merkezi atama tercihi yapamazsın; yalnızca açıktan alımlara (Kariyer Kapısı vb.) başvurabilirsin.';
  }

  const failChecks = checks.filter((c) => c.status === 'fail');
  const warnChecks = checks.filter((c) => c.status === 'warn');
  const passChecks = checks.filter((c) => c.status === 'pass');

  const failCount = failChecks.length;
  const warnCount = warnChecks.length;
  const passCount = passChecks.length;
  const rawMatchPct = Math.round(
    ((passCount + warnCount * 0.65) / Math.max(1, checks.length)) * 100
  );
  // Doğrulanmamış/uyarılı (warn) bir şart varken ASLA %100 kesinlik gösterme!
  const matchPercentage =
    failCount === 0 && warnCount > 0 ? Math.min(94, rawMatchPct) : rawMatchPct;

  const hasHardDisqualifier = failChecks.some(
    (c) => c.id === 'education' || c.id === 'department' || c.id === 'gender'
  );
  const tier: MatchEvaluation['tier'] =
    failCount === 0
      ? 'perfect'
      : failCount === 1 && !hasHardDisqualifier
        ? 'almost'
        : 'ineligible';

  const missingSingleReason = failCount === 1 ? failChecks[0].label : null;

  // 12. Atanma Şansı, Geçmiş Kapanış (Normal/EKPSS ayrı!) ve Anonim Puan Havuzu Sıralaması
  const daysLeft = calculateDaysLeft(announcement.deadlineDate, todayIso);
  const isUrgent48h = daysLeft <= 2;

  const relevantCutoffs = announcement.historicalCutoffs.filter(
    (h) => h.isEkpss === announcement.isEkpss
  );
  const lastCutoffObj =
    relevantCutoffs.length > 0 ? relevantCutoffs[relevantCutoffs.length - 1] : null;
  const lastNormalCutoff = lastCutoffObj ? lastCutoffObj.minScore : null;
  const callLimit = announcement.quota * announcement.interviewMultiplier;

  let chance: ChanceEstimate;
  if (failCount > 0) {
    chance = {
      level: 'ineligible',
      label: `${failCount} Şart Eksik`,
      rankEstimate: null,
      callLimit,
      lastNormalCutoff,
      scoreDiffFromLastCutoff:
        lastNormalCutoff !== null && userScore > 0
          ? Number((userScore - lastNormalCutoff).toFixed(2))
          : null,
      explanation: 'Başvuru şartlarının tamamı karşılanmadığı için sıralama tahmini devre dışı.',
    };
  } else if (announcement.scoreType === 'KPSS_SIZ') {
    chance = {
      level: 'lottery',
      label: 'Noter Kurası / Şans',
      rankEstimate: null,
      callLimit,
      lastNormalCutoff: null,
      scoreDiffFromLastCutoff: null,
      explanation: `KPSS şartsız alım: ${announcement.quota} kadro için noter kurasıyla ${callLimit} aday belirlenir.`,
    };
  } else {
    const MIN_POOL_FOR_RANK = 3;
    const poolCount = announcement.poolScores.length;
    const hasReliablePool = poolCount >= MIN_POOL_FOR_RANK;
    const higherInPool = announcement.poolScores.filter((s) => s > userScore).length;
    const rankEstimate = hasReliablePool ? higherInPool + 1 : null;
    const scoreDiff =
      lastNormalCutoff !== null ? Number((userScore - lastNormalCutoff).toFixed(2)) : null;

    const poolNote = hasReliablePool
      ? `Anonim aday havuzunda (${poolCount} aday) tahmini ${rankEstimate}. sıradasın (Çağrı/Kadro sınırı: ${callLimit}).`
      : poolCount === 0
        ? 'Bu ilan için henüz anonim aday puan verisi girilmedi — sıralama tahmini için yeterli veri yok.'
        : `Anonim aday havuzunda henüz yalnızca ${poolCount} veri var — güvenilir sıralama için en az ${MIN_POOL_FOR_RANK} aday puanı gerekir.`;

    if (scoreDiff !== null && scoreDiff >= 1.2) {
      chance = {
        level: 'high',
        label: 'Yüksek Atanma Şansı',
        rankEstimate,
        callLimit,
        lastNormalCutoff,
        scoreDiffFromLastCutoff: scoreDiff,
        explanation: `Geçmiş kapanışın (${lastNormalCutoff}) +${scoreDiff} puan üzerindesin. ${poolNote}`,
      };
    } else if (scoreDiff !== null && scoreDiff >= -1.5) {
      chance = {
        level: 'medium',
        label: 'Sınırda / Yedek Şansı',
        rankEstimate,
        callLimit,
        lastNormalCutoff,
        scoreDiffFromLastCutoff: scoreDiff,
        explanation: `Geçmiş kapanışa (${lastNormalCutoff}) çok yakınsın (${scoreDiff >= 0 ? '+' : ''}${scoreDiff}). ${poolNote}`,
      };
    } else if (lastNormalCutoff !== null) {
      chance = {
        level: 'low',
        label: 'Rekabet Yüksek',
        rankEstimate,
        callLimit,
        lastNormalCutoff,
        scoreDiffFromLastCutoff: scoreDiff,
        explanation: `Geçmiş dönem ${lastNormalCutoff} ile kapattı (${scoreDiff} puan fark). Başvuru ücretsiz olduğu için şansını deneyebilirsin; ${poolNote}`,
      };
    } else if (!hasReliablePool) {
      chance = {
        level: 'medium',
        label: 'Yeterli Veri Yok',
        rankEstimate: null,
        callLimit,
        lastNormalCutoff: null,
        scoreDiffFromLastCutoff: null,
        explanation:
          'Bu ilan için geçmiş kapanış puanı ve yeterli anonim aday havuzu verisi henüz oluşmadı. Aşağıdan puanını anonim ekleyerek havuzun oluşmasına katkı sağlayabilirsin.',
      };
    } else {
      chance = {
        level: 'medium',
        label: 'Havuz Tahmini',
        rankEstimate,
        callLimit,
        lastNormalCutoff: null,
        scoreDiffFromLastCutoff: null,
        explanation: poolNote,
      };
    }
  }

  return {
    announcementId: announcement.id,
    matchPercentage,
    tier,
    failCount,
    warnCount,
    passCount,
    missingSingleReason,
    checks,
    penalty4BWarning,
    centralAtamaWarning,
    daysLeft,
    isUrgent48h,
    chance,
  };
}

export interface MissingSkillInsight {
  reason: string;
  unlockedCount: number;
  announcementTitles: string[];
  recommendation: string;
}

/**
 * "Eksik Tamamlama Radarı": Kullanıcının tek şartla kaçırdığı ilanları gruplayarak
 * hangi sertifika/belge/şartın en fazla yeni kadro açacağını raporlar.
 */
export function buildMissingSkillRadar(
  announcements: Announcement[],
  evaluations: Record<string, MatchEvaluation>
): MissingSkillInsight[] {
  const buckets = new Map<string, string[]>();
  for (const ann of announcements) {
    const ev = evaluations[ann.id];
    if (ev && ev.tier === 'almost' && ev.missingSingleReason) {
      const list = buckets.get(ev.missingSingleReason) || [];
      list.push(`${ann.institutionShort} — ${ann.title}`);
      buckets.set(ev.missingSingleReason, list);
    }
  }

  const recommendations: Record<string, string> = {
    '6225 Bilgisayar Sertifikası':
      'Önce üniversite/lise transkriptinde bilgisayar dersi olup olmadığını kontrol et (varsa sertifikasız geçerli!). Yoksa Halk Eğitim Merkezinden ücretsiz 6225 kursuna yazılabilirsin.',
    'Sürücü Belgesi (B)':
      'B sınıfı sürücü belgesi birçok taşra ve arazi kadrosunun kapısını açar.',
    'YDS / YÖKDİL':
      'YDS veya e-YDS puanı alarak A Grubu ve uzman yardımcılığı kadrolarına erişebilirsin.',
  };

  return Array.from(buckets.entries())
    .map(([reason, titles]) => ({
      reason,
      unlockedCount: titles.length,
      announcementTitles: titles,
      recommendation:
        recommendations[reason] ||
        'Bu kriteri tamamladığında veya profilini güncellediğinde bu kadrolara doğrudan başvurabilirsin.',
    }))
    .sort((a, b) => b.unlockedCount - a.unlockedCount);
}
