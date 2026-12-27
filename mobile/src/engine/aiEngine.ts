import {
  AiAnswerResponse,
  Announcement,
  CareerCoachReport,
  DraftPreferencePlan,
  InterviewEvalResponse,
  MatchEvaluation,
  ParsedAnnouncementDraft,
  PreferenceAuditReport,
  PreferenceScope,
  PreferenceStrategy,
  UserProfile,
} from '../types';
import { buildMissingSkillRadar } from './matchingEngine';
import {
  auditUserPreferenceList,
  buildLocalDraftPreferencePlan,
} from './preferenceAdvisor';
import { API_BASE_URL } from '../config';

const BACKEND_BASE_URL = API_BASE_URL;

async function postBackend<T>(path: string, payload: unknown): Promise<T | null> {
  try {
    const controller = new AbortController();
    // Canlı Baykuş AI yanıtlarının erken kesilmemesi için 14 sn bekleme süresi
    const timer = setTimeout(() => controller.abort(), 14000);
    const res = await fetch(`${BACKEND_BASE_URL}${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

export async function askKadroAiAboutJob(
  announcement: Announcement,
  profile: UserProfile,
  evaluation: MatchEvaluation,
  question: string
): Promise<AiAnswerResponse> {
  const remote = await postBackend<AiAnswerResponse>('/api/ai/ask', {
    announcementId: announcement.id,
    profile,
    question,
  });
  if (remote) return remote;

  // Çevrimdışı / Yerel Madde-Kanıtlı Baykuş AI Motoru
  const qLower = question.trim().toLocaleLowerCase('tr-TR');
  const matchedClauses = announcement.clauses.filter((cl) =>
    cl.keywords.some((kw) => qLower.includes(kw.toLocaleLowerCase('tr-TR')))
  );

  const citations: string[] = [];
  const parts: string[] = [];

  for (const cl of matchedClauses) {
    citations.push(cl.clauseRef);
    parts.push(`📌 ${cl.clauseRef}: ${cl.text}`);
  }

  if (qLower.includes('4/b') || qLower.includes('ceza') || qLower.includes('istifa')) {
    if (announcement.statusCode === '4b') {
      parts.push(
        `🛡️ 4/B Mevzuat Notu: Bu ilan 4/B sözleşmeli statüdedir. ${
          profile.currentlyWorking4B
            ? 'Profilinde şu an 4/B çalıştığın işaretli — sözleşmeni tek taraflı feshedersen 1 yıl bekleme cezasına takılabilirsin (Ek-1 öğrenim unvan değişikliği istisnası hariç).'
            : 'Şu an 4/B çalışmıyorsan ceza riskin yoktur; ancak yerleştikten sonra istifa edersen 1 yıl yeni 4/B alımlarına başvuramazsın.'
        }`
      );
    } else {
      parts.push(
        `✅ Statü Avantajı: Bu ilan ${announcement.statusType} statüsündedir; halihazırda 4/B çalışanlar 1 yıl bekleme cezasına takılmadan bu kadroya geçebilir!`
      );
    }
    citations.push('Sözleşmeli Personel Esasları Ek-1');
  }

  if (qLower.includes('şans') || qLower.includes('puan') || qLower.includes('kapat') || qLower.includes('sıra')) {
    parts.push(`📊 Kişisel Şans Analizin: ${evaluation.chance.explanation}`);
    citations.push('Geçmiş Atama Arşivi & Anonim Havuz');
  }

  if (qLower.includes('belge') || qLower.includes('evrak') || qLower.includes('nasıl başvur')) {
    parts.push(
      `📋 Gerekli Belgeler (${announcement.sourceLabel}):\n` +
        announcement.documents.map((d) => `• ${d.name} → ${d.edevletPath}`).join('\n')
    );
    citations.push(`Resmi Kanal: ${announcement.sourceDomain}`);
  }

  if (qLower.includes('maaş') || qLower.includes('ücret')) {
    parts.push(
      `💰 Tahmini Net Maaş: ${announcement.salaryMinNet.toLocaleString('tr-TR')} ₺ – ${announcement.salaryMaxNet.toLocaleString('tr-TR')} ₺ (${announcement.salaryNote}).`
    );
  }

  if (qLower.includes('uygun') || qLower.includes('başvurabilir miyim')) {
    const failed = evaluation.checks.filter((c) => c.status === 'fail');
    if (failed.length === 0) {
      parts.push(
        `✅ Profilinle %${evaluation.matchPercentage} Uyumlu! Tüm zorunlu şartları karşılıyorsun. Son tarih: ${announcement.deadlineDate} ${announcement.deadlineTime}.`
      );
    } else {
      parts.push(
        `⚠️ Profilinde şu ${failed.length} şart karşılanmıyor:\n` +
          failed.map((f) => `• ${f.label}: ${f.detail}`).join('\n')
      );
    }
  }

  if (parts.length === 0) {
    parts.push(
      `🔎 İlan Özeti (${announcement.institutionShort}): ${announcement.summary}\n` +
        `• Mülakat: ${announcement.interview ? `Var (${announcement.interviewMultiplier} katı)` : 'Yok (Doğrudan KPSS sıralaması)'}\n` +
        `• Yaş Şartı: ${announcement.ageCutoffLabel}\n` +
        `• Son Başvuru: ${announcement.deadlineDate} (${announcement.sourceLabel})`
    );
    citations.push('Resmi İlan Metni');
  }

  const dynamicFollowUps = [
    'Bu ilana başvurabilir miyim, eksik şartım var mı?',
    'Hangi belgeleri e-Devlet üzerinden hazırlamalıyım?',
    ...(announcement.needs6225 ? ['Transkriptteki bilgisayar dersi 6225 yerine geçer mi?'] : []),
    ...(announcement.statusCode === '4b' ? ['4/B 1 yıl bekleme cezası burada geçerli mi?'] : []),
    ...(announcement.interview ? ['Mülakat süreci ve çağrı sayısı nasıl?'] : []),
  ].slice(0, 4);

  return {
    provider: 'baykus-ai-local',
    answer: parts.join('\n\n'),
    citations: Array.from(new Set(citations)),
    suggestedFollowUps: dynamicFollowUps,
  };
}

export async function getKadroAiCareerCoach(
  profile: UserProfile,
  announcements: Announcement[],
  evaluations: Record<string, MatchEvaluation>
): Promise<CareerCoachReport> {
  const remote = await postBackend<CareerCoachReport>('/api/ai/coach', { profile });
  if (remote) return remote;

  const perfect = announcements
    .filter((a) => evaluations[a.id]?.tier === 'perfect')
    .sort((a, b) => {
      const rankWeight = { high: 4, lottery: 3, medium: 2, low: 1, ineligible: 0 };
      const diff =
        rankWeight[evaluations[b.id].chance.level] - rankWeight[evaluations[a.id].chance.level];
      if (diff !== 0) return diff;
      return evaluations[a.id].daysLeft - evaluations[b.id].daysLeft;
    });

  const radar = buildMissingSkillRadar(announcements, evaluations);
  const topPicks = perfect.slice(0, 3).map((a) => {
    const ev = evaluations[a.id];
    return {
      id: a.id,
      institution: a.institutionShort,
      title: a.title,
      reason: `${ev.chance.label} • ${a.interview ? `Mülakat (${a.interviewMultiplier}x)` : 'Mülakatsız'} • ${a.statusType}`,
      urgency: ev.daysLeft <= 2 ? `🔴 Son ${ev.daysLeft} gün!` : `Son ${ev.daysLeft} gün`,
    };
  });

  const strategicAdvice: string[] = [];
  if (perfect.some((a) => evaluations[a.id].isUrgent48h)) {
    strategicAdvice.push(
      '⏰ Acil Eylem: Profilinle tam uyumlu en az 1 ilanın kapanmasına 48 saatten az kaldı! Kariyer Kapısı / ÖSYM AİS son gün yoğunluktan donabildiği için başvurunu bugün tamamla.'
    );
  }
  if (profile.currentlyWorking4B) {
    strategicAdvice.push(
      '🛡️ 4/B Stratejin: Şu an 4/B çalıştığın için önceliğini 4/A Kadrolu ve 399 KHK KİT alımlarına ver; 1 yıl bekleme cezasına hiç takılmazsın.'
    );
  }
  const has6225InRadar = radar.some((r) => r.reason.includes('6225'));
  if (!profile.hasCert6225 && profile.hasTranscriptComputerCourse && perfect.some((a) => a.needs6225)) {
    strategicAdvice.push(
      '📄 6225 Eşdeğerlik Avantajı: Transkriptindeki bilgisayar dersi seni 6225 isteyen kadrolara taşıyor. Barkodlu e-Devlet transkriptini PDF olarak hazır tut.'
    );
  } else if (!profile.hasCert6225 && !profile.hasTranscriptComputerCourse && has6225InRadar) {
    strategicAdvice.push(
      '🚀 Hızlı Kaldıraç: 6225 sertifikan veya transkript bilgisayar dersin eksik görünüyor. Önce transkriptini kontrol et, yoksa Halk Eğitimden ücretsiz 6225 al!'
    );
  }
  if (perfect.some((a) => !a.interview)) {
    strategicAdvice.push(
      'Mülakatsız öncelik: Puanınla doğrudan sıralamaya girdiğin mülakatsız kadrolara başvurup yedek duyurularını takibe al; feragatlerle yedekler sıkça çağrılır.'
    );
  }

  const candidateName = profile.fullName.trim();
  return {
    provider: 'baykus-ai-local',
    headline: `${candidateName ? `${candidateName}, p` : 'P'}rofilinle %100 uyumlu ${perfect.length} resmi kamu ilanı bulduk! Önceliğini mülakatsız ve kapanmasına az kalan yüksek şanslı kadrolara vermelisin.`,
    topPicks,
    strategicAdvice,
    missingSkillSummary:
      radar.length > 0
        ? `Tek şartla kaçırdığın en büyük fırsat: ${radar[0].reason} (+${radar[0].unlockedCount} yeni ilan). ${radar[0].recommendation}`
        : 'Harika! Profilinde tek şartla kaçırdığın kritik bir sertifika/belge açığı yok.',
  };
}

export async function evaluateKadroAiInterview(
  institution: string,
  role: string,
  question: string,
  answer: string
): Promise<InterviewEvalResponse> {
  const remote = await postBackend<InterviewEvalResponse>('/api/ai/interview-eval', {
    institution,
    role,
    question,
    answer,
  });
  if (remote) return remote;

  const trimmed = answer.trim();
  const words = trimmed.split(/\s+/).filter(Boolean);
  const wordCount = words.length;
  const lower = trimmed.toLocaleLowerCase('tr-TR');
  const qWords = question
    .toLocaleLowerCase('tr-TR')
    .replace(/[^a-zçğıöşü0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 4);
  const questionOverlap = qWords.filter((w) => lower.includes(w.slice(0, 5))).length;

  const keyTerms = [
    '657', 'kanun', 'anayasa', 'kamu', 'tarafsız', 'yetki', 'şekil', 'sebep', 'konu', 'maksat',
    '4/a', '4/b', 'sözleşmeli', 'kadrolu', 'hizmet', 'disiplin', 'mevzuat', 'veri', 'güvenlik',
    'vatandaş', 'etik', 'gizlilik', 'tutanak', 'belediye', 'meclis', 'ihale', 'bütçe', 'denetim',
    'bakanlık', 'müdür', 'kurum', 'sorumluluk', 'koordinasyon', 'süreç', 'rapor', 'kayıt', 'hukuk',
  ];
  const hits = keyTerms.filter((t) => lower.includes(t)).length;
  const meaningfulWords = words.filter((w) => /[a-zçğıöşü]{3,}/i.test(w)).length;
  const hasGibberish =
    wordCount > 0 &&
    (meaningfulWords / wordCount < 0.5 ||
      /(.)\1{4,}/.test(lower) ||
      /^(asdf|qwer|zxcv|test|deneme|merhaba|selam|bilmiyorum|yok|boş|naber)/i.test(lower));

  const isOffTopicOrTooShort = hasGibberish || wordCount < 6 || (hits === 0 && questionOverlap === 0 && wordCount < 16);

  if (isOffTopicOrTooShort) {
    const overallScore = hasGibberish ? 10 : Math.min(32, Math.max(12, wordCount * 3 + hits * 8));
    return {
      provider: 'baykus-ai-local',
      overallScore,
      breakdown: {
        mevzuatDogrulugu: Math.max(5, overallScore - 5),
        yapiVeNetlik: Math.max(10, overallScore + 3),
        kurumsalYaklasim: Math.max(10, overallScore),
      },
      strengths: [],
      improvements: [
        'Cevabın sorunun içeriğine doğrudan değinmiyor veya çok kısa kalmış. Komisyonda bu düzeyde bir yanıt elenme riski taşır.',
        'Sorudaki kavramı önce 1 cümleyle tanımla, ardından 2 somut kurumsal örnek ve mevzuat/ilke dayanağı ekle.',
        `Cevabını doğrudan "${institution} — ${role}" göreviyle ilişkilendirerek resmi bir kapanış cümlesi kur.`,
      ],
      modelAnswer:
        `Sayın Komisyon; "${question}" sorusunu ${institution} (${role}) çerçevesinde 3 temel noktada yanıtlayabilirim: ` +
        `İlk olarak ilgili mevzuat ve 657 sayılı DMK ilkeleri doğrultusunda tarafsızlık, şeffaflık ve hukuka bağlılık esas alınmalıdır. ` +
        `İkinci olarak görev sürecinde kayıt doğruluğu, gizlilik ve vatandaş odaklı hızlı çözüm üretmek kritik önem taşır. ` +
        `Son olarak kurum içi koordinasyon ve hesap verebilirlikle kamu yararını en üst düzeyde korumayı hedeflerim.`,
    };
  }

  const yapiVeNetlik = Math.min(92, Math.max(38, 42 + Math.min(wordCount, 40) + questionOverlap * 4));
  const mevzuatDogrulugu = Math.min(94, Math.max(35, 38 + hits * 11 + questionOverlap * 5));
  const kurumsalYaklasim = Math.min(92, Math.max(40, 46 + (wordCount >= 18 ? 16 : 6) + hits * 6));
  const overallScore = Math.round(
    mevzuatDogrulugu * 0.45 + yapiVeNetlik * 0.3 + kurumsalYaklasim * 0.25
  );

  const strengths: string[] = [];
  const improvements: string[] = [];
  if (wordCount >= 18) {
    strengths.push('Cevabın yeterli detay uzunluğuna sahip ve açıklayıcı ilerliyor.');
  } else {
    improvements.push('Cevabın biraz kısa kaldı; Tanım + 2 Somut Madde + Kurumsal Kapanış formülünü kullan.');
  }
  if (hits >= 2) {
    strengths.push('Kamu mevzuatı ve kurumsal kavramları doğru anahtar terimlerle destekledin.');
  } else {
    improvements.push('657 sayılı DMK, kamu yararı, tarafsızlık veya ilgili kanun maddesine doğrudan atıf ekle.');
  }
  if (questionOverlap >= 1) {
    strengths.push('Sorunun temel odağına doğrudan temas eden ifadeler kullandın.');
  } else {
    improvements.push('Cevabının ilk cümlesinde soruda geçen temel kavrama doğrudan yanıt ver.');
  }
  improvements.push('Sonda "Sayın Komisyon, özetle..." diyerek net 1 cümlelik sonuç cümlesi ekle.');

  return {
    provider: 'baykus-ai-local',
    overallScore,
    breakdown: { mevzuatDogrulugu, yapiVeNetlik, kurumsalYaklasim },
    strengths,
    improvements,
    modelAnswer:
      `Sayın Komisyon; bu konuyu mevzuat ve ${institution} hizmet ilkeleri çerçevesinde 3 maddede özetleyebilirim: ` +
      `Birincisi, 657 sayılı DMK gereği tarafsızlık, şeffaflık ve hukuka bağlılık esastır. ` +
      `İkincisi, ${role} görevinde vatandaş odaklı hızlı hizmet ve veri güvenliği temel önceliktir. ` +
      `Üçüncüsü, kurum içi koordinasyonla kamu yararını en üst düzeyde gözetmeyi hedeflerim.`,
  };
}

export async function parseRawAnnouncementWithAi(
  rawText: string,
  profile: UserProfile
): Promise<ParsedAnnouncementDraft> {
  const remote = await postBackend<ParsedAnnouncementDraft>('/api/ai/parse-announcement', {
    rawText,
    profile,
  });
  if (remote) return remote;

  const text = rawText.trim();
  const lower = text.toLocaleLowerCase('tr-TR');

  const instMatch = text.match(
    /([A-ZÇĞİÖŞÜ][^\n,.]{3,60}(?:Bakanlığı|Üniversitesi|Belediyesi|Genel Müdürlüğü|Kurumu|Başkanlığı))/
  );
  const institution = instMatch ? instMatch[1].trim() : 'Kamu Kurumu (Metinden Çıkarıldı)';

  let statusType = '4/B Sözleşmeli';
  if (lower.includes('4/a') || lower.includes('kadrolu')) statusType = '4/A Kadrolu';
  else if (lower.includes('işkur') || lower.includes('sürekli işçi')) statusType = 'Kamu İşçisi (İŞKUR)';
  else if (lower.includes('uzman yardımcısı') || lower.includes('p48')) statusType = 'KPSS A Grubu';

  const scoreTypeMatch = text.match(/\b(P3|P93|P94|P48|P1|EKPSS)\b/i);
  const scoreType = scoreTypeMatch
    ? scoreTypeMatch[1].toUpperCase()
    : lower.includes('kpss şartı aranmaz') || lower.includes("kpss'siz")
      ? 'KPSS_SIZ'
      : lower.includes('ortaöğretim') || lower.includes('lise')
        ? 'P94'
        : lower.includes('önlisans') || lower.includes('ön lisans')
          ? 'P93'
          : 'P3';

  const minScoreMatch = text.match(/(?:en az|taban puan[ı]?|asgari)\s*[:\-]?\s*(\d{2}(?:[.,]\d{1,2})?)/i);
  const minScore = minScoreMatch
    ? parseFloat(minScoreMatch[1].replace(',', '.'))
    : scoreType === 'KPSS_SIZ'
      ? 0
      : 70;

  const ageMatch = text.match(/(\d{2})\s*yaşını\s*(?:doldurmamış|geçmemiş)/i);
  const maxAge = ageMatch ? parseInt(ageMatch[1], 10) : null;

  const codeMatches = Array.from(
    new Set(
      text.match(
        /\b(?:2001|3001|3003|3047|3179|3249|4001|4419|4421|4429|4431|4459|4503|4531|4605|4611|6225|6506|6510|6514|6519|6551|7225|7257|7300|7361)\b/g
      ) || []
    )
  );
  const needs6225 = codeMatches.includes('6225') || lower.includes('bilgisayar işletmen');
  const needsLicenseB =
    codeMatches.includes('6506') || lower.includes('b sınıfı sürücü') || lower.includes('ehliyet');
  const hasNoInterviewPhrase =
    /(?:mülakatsız|(?:mülakat|sözlü\s*(?:sınav|mülakat)?)\s*(?:yapılmaksızın|yapılmadan|yoktur|uygulanmaz))/i.test(
      lower
    );
  const interview =
    (lower.includes('mülakat') || lower.includes('sözlü sınav')) && !hasNoInterviewPhrase;

  const dateMatch = text.match(
    /(\d{1,2}[./]\d{1,2}[./]202\d|\d{1,2}\s+(?:Ocak|Şubat|Mart|Nisan|Mayıs|Haziran|Temmuz|Ağustos|Eylül|Ekim|Kasım|Aralık)\s+202\d)/i
  );
  const deadlineHint = dateMatch ? dateMatch[1] : 'Metinde net tarih bulunamadı — resmi PDF kontrol et';

  const documents: string[] = ['Barkodlu Mezuniyet Belgesi (e-Devlet)'];
  if (needs6225) documents.push('6225 Bilgisayar Sertifikası veya Transkript');
  if (needsLicenseB) documents.push('B Sınıfı Sürücü Belgesi');
  if (lower.includes('adli sicil')) documents.push('Adli Sicil Kaydı (e-Devlet)');
  if (lower.includes('hizmet dökümü') || lower.includes('sgk')) documents.push('Barkodlu SGK Hizmet Dökümü');

  const warnings: string[] = [];
  const userScore =
    scoreType === 'P3'
      ? profile.scores.P3
      : scoreType === 'P93'
        ? profile.scores.P93
        : scoreType === 'P94'
          ? profile.scores.P94
          : scoreType === 'P48'
            ? profile.scores.P48
            : scoreType === 'EKPSS'
              ? profile.scores.EKPSS
              : 100;

  if (minScore > 0 && userScore < minScore) {
    warnings.push(`${scoreType} puanın (${userScore}) taban puanın (${minScore}) altında.`);
  }
  if (needs6225 && !profile.hasCert6225 && !profile.hasTranscriptComputerCourse) {
    warnings.push('6225 Bilgisayar Sertifikası veya transkriptte bilgisayar dersi eksik.');
  }
  if (needsLicenseB && !profile.driverLicenses.includes('B')) {
    warnings.push('B sınıfı sürücü belgesi şartı profilinde bulunmuyor.');
  }
  if (profile.currentlyWorking4B && statusType.includes('4/B')) {
    warnings.push('4/B 1 Yıl Ceza Kalkanı: Şu an 4/B çalıştığın için istifa cezası riski var!');
  }

  return {
    provider: 'baykus-ai-local',
    institution,
    title: lower.includes('büro')
      ? 'Sözleşmeli Büro Personeli'
      : lower.includes('mühendis')
        ? 'Mühendis'
        : lower.includes('vhki')
          ? 'VHKİ'
          : 'Kamu Personeli Alımı',
    statusType,
    scoreType,
    minScore,
    maxAge,
    qualCodes: codeMatches.length > 0 ? codeMatches : ['Metinden otomatik analiz edildi'],
    interview,
    needs6225,
    needsLicenseB,
    deadlineHint,
    documents,
    profileVerdict: {
      compatible: warnings.length === 0,
      summary:
        warnings.length === 0
          ? '🎉 Yapıştırdığın ilan metni profilindeki temel şartlarla uyumlu görünüyor!'
          : `⚠️ Yapıştırdığın ilanda profilinle ilgili ${warnings.length} kritik nokta tespit edildi.`,
      warnings,
    },
  };
}

export async function generateKadroAiDraftPreferences(
  profile: UserProfile,
  announcements: Announcement[],
  evaluations: Record<string, MatchEvaluation>,
  options: {
    strategy: PreferenceStrategy;
    scope: PreferenceScope;
    customInstruction?: string;
  }
): Promise<DraftPreferencePlan> {
  const remote = await postBackend<DraftPreferencePlan>('/api/ai/draft-preferences', {
    profile,
    ...options,
  });
  if (remote) return remote;
  return buildLocalDraftPreferencePlan(profile, announcements, evaluations, options);
}

export async function auditKadroAiPreferences(
  orderedIds: string[],
  profile: UserProfile,
  announcements: Announcement[],
  evaluations: Record<string, MatchEvaluation>
): Promise<PreferenceAuditReport> {
  const remote = await postBackend<PreferenceAuditReport>('/api/ai/audit-preferences', {
    orderedIds,
    profile,
  });
  if (remote) return remote;
  return auditUserPreferenceList(orderedIds, profile, announcements, evaluations);
}

export async function parseAnnouncementFileWithAi(
  fileName: string,
  payload: { contentBase64?: string; plainText?: string },
  profile: UserProfile
): Promise<{ draft?: ParsedAnnouncementDraft; extractedPreview?: string; error?: string }> {
  const remote = await postBackend<{
    draft?: ParsedAnnouncementDraft;
    extractedPreview?: string;
    error?: string;
  }>('/api/ai/parse-file', {
    fileName,
    contentBase64: payload.contentBase64,
    plainText: payload.plainText,
    profile,
  });
  if (remote?.draft) return remote;

  if (payload.plainText && payload.plainText.trim().length >= 15) {
    const draft = await parseRawAnnouncementWithAi(payload.plainText, profile);
    return { draft, extractedPreview: payload.plainText.slice(0, 220) };
  }
  return {
    error:
      remote?.error ||
      'PDF metin akışı okunamadı (taranmış görsel PDF olabilir). Metni kopyalayıp yapıştırarak anında analiz edebilirsiniz.',
  };
}

export interface BranchRankAiResult {
  provider: 'baykus-ai-cloud' | 'baykus-ai-local';
  osymRank: number;
  estimatedPlacedCentral: number;
  estimatedPlacedOpen4B: number;
  expectedNewQuota: number;
  liveOpenQuota: number;
  liveMatchingJobsCount: number;
  netDropped: number;
  currentEffectiveRank: number;
  status: 'strong' | 'mid' | 'hard';
  badge: string;
  aiCommentary: string;
  methodologyNote: string;
}

const LOCAL_BRANCH_BENCHMARKS: Record<
  string,
  { central: number; open4B: number; expectedQuota: number; note: string }
> = {
  '2001': {
    central: 420,
    open4B: 3800,
    expectedQuota: 2800,
    note: '2001 Lise kadrolarında merkezi atama sınırlı olup asıl alım Adalet, KYK, Sağlık, Orman ve Üniversite 4/B açıktan alımlarından gelir.',
  },
  '3001': {
    central: 650,
    open4B: 2600,
    expectedQuota: 2200,
    note: '3001 genel önlisans kadrolarında hem ÖSYM merkezi hem 4/B sözleşmeli alımlarda ön sıralardan düzenli düşüş olur.',
  },
  '3179': {
    central: 480,
    open4B: 1450,
    expectedQuota: 1200,
    note: 'Büro Yönetimi (3179) hem merkezi hem de 4/B büro personeli alımlarında güçlü kontenjan alır.',
  },
  '3003': {
    central: 220,
    open4B: 3400,
    expectedQuota: 2900,
    note: 'Adalet (3003) mezunlarında ana alım Adalet Bakanlığı Zabıt Kâtibi, Mübaşir ve İKM kadrolarındadır.',
  },
  '3047': {
    central: 350,
    open4B: 4500,
    expectedQuota: 3500,
    note: 'Tıbbi Dokümantasyon ve Sekreterlik (3047) Sağlık Bakanlığı ve üniversite hastanelerinde en yüksek kontenjan açılan bölümlerdendir.',
  },
  '4001': {
    central: 950,
    open4B: 4200,
    expectedQuota: 3200,
    note: '4001 lisans kodunda merkezi puanlar yüksek kapatır; 4/B bakanlık, üniversite ve belediye alımları büyük fırsat sunar.',
  },
  '4431': {
    central: 620,
    open4B: 1850,
    expectedQuota: 1450,
    note: 'İşletme / İİBF (4431) merkezi VHKİ, 4/B büro personeli ve KPSS A Grubu alımlarıyla geniş seçenek sunar.',
  },
  '4531': {
    central: 310,
    open4B: 1100,
    expectedQuota: 950,
    note: 'Bilgisayar/Yazılım Mühendisliği (4531) sözleşmeli bilişim ve KİT mühendis kadrolarında yüksek atama oranına sahiptir.',
  },
  '4605': {
    central: 520,
    open4B: 8500,
    expectedQuota: 6500,
    note: 'Hemşirelik (4605) Sağlık Bakanlığı ve üniversite hastaneleri alımlarıyla düzenli yüksek kontenjan açar.',
  },
};

export function buildLocalBranchRankEstimate(
  profile: UserProfile,
  osymRank: number,
  liveOpenQuota: number,
  liveMatchingJobsCount: number
): BranchRankAiResult {
  const rank = Math.max(1, Math.round(osymRank || 1));
  const bench =
    LOCAL_BRANCH_BENCHMARKS[profile.departmentCode] ||
    (profile.educationLevel === 'ortaogretim'
      ? LOCAL_BRANCH_BENCHMARKS['2001']
      : profile.educationLevel === 'onlisans'
        ? LOCAL_BRANCH_BENCHMARKS['3001']
        : LOCAL_BRANCH_BENCHMARKS['4001']);

  const estimatedPlacedCentral = Math.min(bench.central, Math.round(rank * 0.42));
  const estimatedPlacedOpen4B = Math.min(bench.open4B, Math.round(rank * 0.48));
  const expectedNewQuota = Math.max(bench.expectedQuota, liveOpenQuota);
  const netDropped = Math.min(
    rank - 1,
    Math.round((estimatedPlacedCentral + estimatedPlacedOpen4B) * 0.88)
  );
  const currentEffectiveRank = Math.max(1, rank - netDropped);
  const ratio = currentEffectiveRank / Math.max(1, expectedNewQuota);

  let status: 'strong' | 'mid' | 'hard' = 'hard';
  let badge = '🔴 Rekabet Zorlu — Açıktan 4/B ve Yerel Kurum Takibi Şart';
  if (ratio <= 1.05) {
    status = 'strong';
    badge = '🟢 Çok Güçlü — Yeni Alımda Yerleşme Şansı Yüksek';
  } else if (ratio <= 1.85) {
    status = 'mid';
    badge = '🟡 Sınırda — Doğru Tercih & Yedek Listesiyle Güçlü Şans';
  }

  return {
    provider: 'baykus-ai-local',
    osymRank: rank,
    estimatedPlacedCentral,
    estimatedPlacedOpen4B,
    expectedNewQuota,
    liveOpenQuota,
    liveMatchingJobsCount,
    netDropped,
    currentEffectiveRank,
    status,
    badge,
    aiCommentary: bench.note,
    methodologyNote:
      'ÖSYM geçmiş atama verileri, bölüm kodun ve şu an yayındaki gerçek açık kadrolar birlikte hesaplandı (yaklaşık tahmin).',
  };
}

export async function estimateBranchRankWithKadroAi(
  profile: UserProfile,
  osymRank: number,
  liveOpenQuota: number,
  liveMatchingJobsCount: number
): Promise<BranchRankAiResult> {
  const remote = await postBackend<BranchRankAiResult>('/api/ai/branch-rank', {
    profile,
    osymRank,
  });
  if (remote && typeof remote.currentEffectiveRank === 'number') {
    return remote;
  }
  return buildLocalBranchRankEstimate(profile, osymRank, liveOpenQuota, liveMatchingJobsCount);
}
