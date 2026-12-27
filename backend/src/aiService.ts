import type {
  Announcement,
  DraftPreferencePlan,
  MatchEvaluation,
  PreferenceAuditReport,
  PreferenceScope,
  PreferenceStrategy,
  UserProfile,
} from './types.ts';
import { buildMissingSkillRadar, getUserScoreForAnnouncement } from './matchingEngine.ts';
import {
  auditUserPreferenceList,
  buildLocalDraftPreferencePlan,
} from './preferenceAdvisor.ts';

function getPrimaryScoreLabel(profile: UserProfile): string {
  if (profile.educationLevel === 'lisans') {
    const aPart =
      profile.isAGroupCandidate && profile.scores.P48 > 0
        ? `, P48: ${profile.scores.P48}`
        : '';
    return `Lisans (P3: ${profile.scores.P3}${aPart})`;
  }
  if (profile.educationLevel === 'onlisans') {
    return `Önlisans (P93: ${profile.scores.P93})`;
  }
  return `Lise / Ortaöğretim (P94: ${profile.scores.P94})`;
}

export interface AiAnswerResponse {
  provider: 'baykus-ai-cloud' | 'baykus-ai-local';
  answer: string;
  citations: string[];
  suggestedFollowUps: string[];
}

export interface InterviewEvalResponse {
  provider: 'baykus-ai-cloud' | 'baykus-ai-local';
  overallScore: number;
  breakdown: {
    mevzuatDogrulugu: number;
    yapiVeNetlik: number;
    kurumsalYaklasim: number;
  };
  strengths: string[];
  improvements: string[];
  modelAnswer: string;
}

export interface ParsedAnnouncementDraft {
  provider: 'baykus-ai-cloud' | 'baykus-ai-local';
  institution: string;
  title: string;
  statusType: string;
  scoreType: string;
  minScore: number;
  maxAge: number | null;
  qualCodes: string[];
  interview: boolean;
  needs6225: boolean;
  needsLicenseB: boolean;
  deadlineHint: string;
  documents: string[];
  profileVerdict: {
    compatible: boolean;
    summary: string;
    warnings: string[];
  };
}

async function callGeminiIfConfigured(prompt: string): Promise<string | null> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;

  const primaryModel = process.env.GEMINI_MODEL?.trim() || 'gemini-3.5-flash-lite';
  const candidateModels = Array.from(
    new Set([primaryModel, 'gemini-3.5-flash-lite', 'gemini-3.1-flash-lite'])
  );
  const payload = JSON.stringify({
    contents: [{ role: 'user', parts: [{ text: prompt }] }],
    generationConfig: { temperature: 0.25, maxOutputTokens: 1200 },
  });

  for (const model of candidateModels) {
    const endpoints = [
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`,
      ...(apiKey.startsWith('AQ.')
        ? [
            `https://aiplatform.googleapis.com/v1/publishers/google/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`,
          ]
        : []),
    ];

    for (const url of endpoints) {
      try {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 11000);
        const res = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: payload,
          signal: controller.signal,
        });
        clearTimeout(timer);
        if (!res.ok) continue;
        const data = (await res.json()) as {
          candidates?: Array<{
            content?: { parts?: Array<{ text?: string; thought?: boolean }> };
          }>;
        };
        const text = data.candidates?.[0]?.content?.parts
          ?.filter((p) => !p.thought && typeof p.text === 'string')
          .map((p) => p.text)
          .join('')
          .trim();
        if (text) return text.replace(/\*\*/g, '');
      } catch {
        continue;
      }
    }
  }
  return null;
}

/**
 * 1) İlan Özelinde Madde Kanıtlı Yapay Zeka Asistanı ("Bu İlana Sor")
 */
export async function askAboutAnnouncement(
  announcement: Announcement,
  profile: UserProfile,
  evaluation: MatchEvaluation,
  question: string
): Promise<AiAnswerResponse> {
  const cleanQ = question.trim();
  const userScore = getUserScoreForAnnouncement(profile, announcement);
  const failedChecks = evaluation.checks
    .filter((c) => c.status === 'fail')
    .map((c) => `${c.label}: ${c.detail}`);
  const warnChecks = evaluation.checks
    .filter((c) => c.status === 'warn')
    .map((c) => `${c.label}: ${c.detail}`);

  const dynamicFollowUps = [
    'Bu ilana başvurabilir miyim, eksik şartım var mı?',
    'Hangi belgeleri e-Devlet üzerinden hazırlamalıyım?',
    ...(announcement.needs6225 ? ['Transkriptteki bilgisayar dersi 6225 yerine geçer mi?'] : []),
    ...(announcement.statusCode === '4b' ? ['4/B 1 yıl bekleme cezası burada geçerli mi?'] : []),
    ...(announcement.interview ? ['Mülakat süreci ve çağrı sayısı nasıl?'] : []),
  ].slice(0, 4);

  const prompt = `Sen Kadro Baykuşu'nun KPSS ve kamu alımları rehberi Baykuş AI'sın.
Sadece aşağıdaki gerçek ilan verilerine ve adayın profiline dayanarak kısa, dürüst, sade ve doğal bir insan Türkçesiyle yanıt ver.
Kurallar:
- "Harika soru", "Elbette yardımcı olayım", "İşte detaylı analiz" gibi yapay zeka kalıpları ASLA kullanma.
- Gemini, Google veya yapay zeka modeli isimlerini ASLA geçirme.
- Yıldız (**), markdown başlığı (#) kullanma; düz ve temiz paragraf veya kısa maddeler yaz.
- Adayın eksik şartı varsa açıkça söyle, uydurma bilgi verme.

İLAN: ${announcement.institution} — ${announcement.title}
STATÜ: ${announcement.statusType}, KADRO: ${announcement.quota}, ŞEHİR: ${announcement.cities.join(', ')}
MÜLAKAT: ${announcement.interview ? `Var (${announcement.interviewMultiplier} katı)` : 'Yok (Mülakatsız)'}
TABAN PUAN: ${announcement.scoreType} ${announcement.minScore}, SON BAŞVURU: ${announcement.deadlineDate}
YAŞ: ${announcement.ageCutoffLabel}
GENEL ŞARTLAR: ${announcement.generalConditions.join(' | ')}
ÖZEL ŞARTLAR: ${announcement.specialConditions.join(' | ')}
RESMİ MADDELER: ${announcement.clauses.map((c) => `[${c.clauseRef}] ${c.text}`).join(' || ')}
ADAY PROFİLİ: ${getPrimaryScoreLabel(profile)}, Bölüm=${profile.departmentCode} (${profile.departmentName}), Bu İlan İçin Puanı=${userScore}, İkamet=${profile.residenceCity}, 6225=${profile.hasCert6225}, Transkript6225=${profile.hasTranscriptComputerCourse}, Ehliyet=${profile.driverLicenses.join(',') || 'Yok'}, YDS=${profile.ydsScore || 0}, 4/BÇalışıyor=${profile.currentlyWorking4B}
EŞLEŞTİRME SONUCU: Uyum=%${evaluation.matchPercentage}, Durum=${evaluation.tier}
KARŞILANMAYAN ŞARTLAR: ${failedChecks.length > 0 ? failedChecks.join(' | ') : 'Yok (tüm temel şartlar uygun)'}
UYARILAR: ${warnChecks.length > 0 ? warnChecks.join(' | ') : 'Yok'}
KULLANICI SORUSU: ${cleanQ}`;

  const cloudText = await callGeminiIfConfigured(prompt);
  if (cloudText) {
    return {
      provider: 'baykus-ai-cloud',
      answer: cloudText,
      citations: announcement.clauses.map((c) => c.clauseRef),
      suggestedFollowUps: dynamicFollowUps,
    };
  }

  // Madde-kanıtlı yerel akıllı NLP çözümleyici (API anahtarı olmadan da kusursuz çalışır!)
  const qLower = cleanQ.toLocaleLowerCase('tr-TR');
  const matchedClauses = announcement.clauses.filter((cl) =>
    cl.keywords.some((kw) => qLower.includes(kw.toLocaleLowerCase('tr-TR')))
  );

  const citations: string[] = [];
  const parts: string[] = [];

  if (matchedClauses.length > 0) {
    for (const cl of matchedClauses) {
      citations.push(cl.clauseRef);
      parts.push(`📌 ${cl.clauseRef}: ${cl.text}`);
    }
  }

  if (qLower.includes('4/b') || qLower.includes('ceza') || qLower.includes('istifa')) {
    if (announcement.statusCode === '4b') {
      parts.push(
        `🛡️ 4/B Mevzuat Notu: Bu ilan 4/B sözleşmeli statüdedir. ${
          profile.currentlyWorking4B
            ? 'Profilinde şu an 4/B çalıştığın görünüyor — sözleşmeni tek taraflı feshedersen 1 yıl bekleme cezasına takılabilirsin (öğrenimle kazanılan unvan değişikliği Ek-1 istisnası hariç).'
            : 'Şu an 4/B çalışmıyorsan ceza riskin yoktur; ancak atandıktan sonra istifa edersen 1 yıl başka 4/B kadrolara geçemezsin.'
        }`
      );
    } else {
      parts.push(
        `✅ Statü Avantajı: Bu ilan ${announcement.statusType} statüsündedir; halihazırda 4/B çalışan adaylar 1 yıl bekleme cezasına takılmadan bu kadroya geçebilir!`
      );
    }
    citations.push('Sözleşmeli Personel Esasları Ek-1');
  }

  if (qLower.includes('şans') || qLower.includes('puan') || qLower.includes('kaçar') || qLower.includes('kapat')) {
    parts.push(`📊 Kişisel Şans Analizin: ${evaluation.chance.explanation}`);
    citations.push('Geçmiş Atama Arşivi & Anonim Havuz');
  }

  if (qLower.includes('belge') || qLower.includes('evrak') || qLower.includes('nasıl başvur')) {
    parts.push(
      `📋 Gerekli Belgeler (${announcement.sourceLabel}):\n` +
        announcement.documents.map((d) => `• ${d.name} (${d.edevletPath})`).join('\n')
    );
    citations.push(`Başvuru Kanalı: ${announcement.sourceDomain}`);
  }

  if (qLower.includes('maaş') || qLower.includes('ücret') || qLower.includes('para')) {
    parts.push(
      `💰 Tahmini Net Maaş: ${announcement.salaryMinNet.toLocaleString('tr-TR')} ₺ – ${announcement.salaryMaxNet.toLocaleString('tr-TR')} ₺ (${announcement.salaryNote}).`
    );
  }

  if (qLower.includes('uygun') || qLower.includes('başvurabilir miyim')) {
    const failed = evaluation.checks.filter((c) => c.status === 'fail');
    if (failed.length === 0) {
      parts.push(
        `✅ Profilinle %${evaluation.matchPercentage} Uyumlu! Tüm zorunlu şartları karşılıyorsun. Son başvuru: ${announcement.deadlineDate} ${announcement.deadlineTime}.`
      );
    } else {
      parts.push(
        `⚠️ Dikkat: Profilinde şu ${failed.length} şart karşılanmıyor:\n` +
          failed.map((f) => `• ${f.label}: ${f.detail}`).join('\n')
      );
    }
  }

  if (parts.length === 0) {
    parts.push(
      `🔎 İlan Özeti (${announcement.institutionShort}): ${announcement.summary}\n` +
        `• Mülakat: ${announcement.interview ? `Var (${announcement.interviewMultiplier} katı = ${announcement.quota * announcement.interviewMultiplier} aday)` : 'Yok (Doğrudan KPSS puan sıralaması)'}\n` +
        `• Yaş Şartı: ${announcement.ageCutoffLabel}\n` +
        `• Son Başvuru: ${announcement.deadlineDate} (${announcement.sourceLabel})`
    );
    citations.push('Resmi İlan Özeti');
  }

  return {
    provider: 'baykus-ai-local',
    answer: parts.join('\n\n'),
    citations: Array.from(new Set(citations)),
    suggestedFollowUps: dynamicFollowUps,
  };
}

/**
 * 2) Kişiselleştirilmiş AI KPSS Kariyer & Başvuru Strateji Koçu
 */
export async function generateCareerCoachReport(
  profile: UserProfile,
  announcements: Announcement[],
  evaluations: Record<string, MatchEvaluation>
): Promise<{
  provider: 'baykus-ai-cloud' | 'baykus-ai-local';
  headline: string;
  topPicks: Array<{ id: string; title: string; institution: string; reason: string; urgency: string }>;
  strategicAdvice: string[];
  missingSkillSummary: string;
}> {
  const perfect = announcements
    .filter((a) => evaluations[a.id]?.tier === 'perfect')
    .sort((a, b) => {
      const evA = evaluations[a.id];
      const evB = evaluations[b.id];
      const rankWeight = { high: 4, lottery: 3, medium: 2, low: 1, ineligible: 0 };
      const diff = rankWeight[evB.chance.level] - rankWeight[evA.chance.level];
      if (diff !== 0) return diff;
      return evA.daysLeft - evB.daysLeft;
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
      '⏰ Acil Eylem: Profilinle tam uyumlu en az 1 ilanın bitmesine 48 saatten az kaldı. Kariyer Kapısı son gün yoğunluktan yavaşlayabildiği için başvurunu bugün tamamlaman iyi olur.'
    );
  }
  if (profile.currentlyWorking4B) {
    strategicAdvice.push(
      '🛡️ 4/B Stratejin: Şu an 4/B sözleşmeli çalıştığın için önceliğini 4/A Kadrolu, 399 KİT veya belediye memur alımlarına ver; böylece 1 yıl bekleme cezasına takılmazsın.'
    );
  }
  const has6225Radar = radar.some((r) => r.reason.toLowerCase().includes('6225'));
  if (!profile.hasCert6225 && profile.hasTranscriptComputerCourse) {
    strategicAdvice.push(
      '📄 6225 Eşdeğerlik Avantajı: Transkriptindeki bilgisayar dersi seni 6225 isteyen ilanlarda öne çıkarıyor. e-Devlet barkodlu transkriptini PDF olarak hazır tut.'
    );
  } else if (has6225Radar && !profile.hasCert6225 && !profile.hasTranscriptComputerCourse) {
    strategicAdvice.push(
      profile.educationLevel === 'ortaogretim'
        ? '🚀 6225 Fırsatı: Halk Eğitim Merkezlerinden ücretsiz MEB onaylı 6225 Bilgisayar İşletmenliği sertifikası alırsan yeni büro/VHKİ ilanları açılır.'
        : '🚀 6225 Fırsatı: Üniversite transkriptinde bilgisayar dersi aldıysan Profilim > Belgeler kısmından aç; almadıysan Halk Eğitimden ücretsiz 6225 sertifikası alabilirsin.'
    );
  }
  if (perfect.some((a) => !a.interview)) {
    strategicAdvice.push(
      'Mülakatsız öncelik: Puanınla doğrudan sıralamaya girdiğin mülakatsız ilanlara başvurup yedek listelerini takibe al; feragatlerle yedekler sıkça çağrılır.'
    );
  }
  if (strategicAdvice.length === 0) {
    strategicAdvice.push(
      'Resmî ilanlar 10 dakikada bir otomatik taranır. Profilindeki belge, sertifika ve hedef şehir bilgilerini güncel tutarak yeni açılan kadroları kaçırmazsın.'
    );
  }

  const missingSkillSummary =
    radar.length > 0
      ? `Tek şartla kaçırdığın en büyük fırsat: ${radar[0].reason} (+${radar[0].unlockedCount} yeni ilan açılır). ${radar[0].recommendation}`
      : 'Profilinde tek şartla kaçırdığın belirgin bir belge veya sertifika eksiği görünmüyor.';

  const safeName = profile.fullName.trim();
  const topNames = topPicks.map((p) => `${p.institution} (${p.title})`).join(', ') || 'henüz tam uyumlu ilan yok';
  const prompt = `Sen deneyimli bir KPSS başvuru danışmanısın.
Aday: ${safeName || 'Aday'}, ${getPrimaryScoreLabel(profile)}, Bölüm: ${profile.departmentCode} (${profile.departmentName}), İkamet: ${profile.residenceCity}, 4/B Çalışıyor: ${profile.currentlyWorking4B ? 'Evet' : 'Hayır'}.
Açık ve tam uyumlu ilan sayısı: ${perfect.length}. Öne çıkanlar: ${topNames}.
Adayın sadece kendi eğitim düzeyine (${profile.educationLevel}) uygun 2 cümlelik net, doğal, samimi bir başvuru özeti yaz. Başka eğitim düzeylerinin puanlarını (örneğin lise mezununa P3) ASLA anma. Yapay zeka kalıbı, Gemini/Google adı ve ** işareti kullanma.`;

  const cloudHeadline = await callGeminiIfConfigured(prompt);
  const fallbackHeadline =
    perfect.length > 0
      ? `${safeName ? `${safeName}, p` : 'P'}rofilinle tam uyumlu ${perfect.length} güncel resmî ilan var. Önceliğini mülakatsız ve kapanmasına az kalan kadrolara vererek başla.`
      : `${safeName ? `${safeName}, ş` : 'Ş'}u an ${profile.departmentName} profiline %100 uyan açık ilan görünmüyor. Profilindeki belge/sertifikaları kontrol edebilir veya yeni ilan bildirimlerini açık tutabilirsin.`;

  return {
    provider: cloudHeadline ? 'baykus-ai-cloud' : 'baykus-ai-local',
    headline: cloudHeadline || fallbackHeadline,
    topPicks,
    strategicAdvice,
    missingSkillSummary,
  };
}

/**
 * 3) AI Mülakat Simülatörü — Adayın cevabını 3 kritere göre dürüstçe puanlayıp o soruya özel model cevap üretir
 */
export async function evaluateInterviewAnswer(
  institution: string,
  role: string,
  question: string,
  answer: string
): Promise<InterviewEvalResponse> {
  const prompt = `Sen Türkiye'de ${institution} sözlü mülakat komisyonu başkanısın.
Kadro: ${role}
Komisyon Sorusu: ${question}
Adayın Cevabı: ${answer}

Görevin:
1) Adayın cevabını GERÇEKÇİ ve DÜRÜST biçimde 0-100 arası puanla. Eğer cevap soruyla alakasız, anlamsız veya tek kelimelik geçiştirme ise düşük puan (5-35 arası) ver ve neden düşük olduğunu açıkça söyle; iyi ise hak ettiği puanı ver.
2) "modelAnswer" alanı mutlaka YUKARIDAKİ SORUYA ve ${institution} (${role}) kadrosuna birebir özel, 3-4 cümlelik gerçek bir komisyon cevabı olsun (genel kalıp yazma!).
3) Doğal Türkçe kullan, Gemini/Google adı veya ** işareti kullanma.
SADECE geçerli JSON döndür:
{"overallScore":0,"mevzuatDogrulugu":0,"yapiVeNetlik":0,"kurumsalYaklasim":0,"strengths":["..."],"improvements":["..."],"modelAnswer":"..."}`;

  const cloudRaw = await callGeminiIfConfigured(prompt);
  if (cloudRaw) {
    try {
      const jsonMatch = cloudRaw.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const parsed = JSON.parse(jsonMatch[0]);
        const clamp = (v: unknown, fb: number) => {
          const n = Number(v);
          return Number.isFinite(n) ? Math.min(100, Math.max(0, Math.round(n))) : fb;
        };
        return {
          provider: 'baykus-ai-cloud',
          overallScore: clamp(parsed.overallScore, 60),
          breakdown: {
            mevzuatDogrulugu: clamp(parsed.mevzuatDogrulugu, 60),
            yapiVeNetlik: clamp(parsed.yapiVeNetlik, 60),
            kurumsalYaklasim: clamp(parsed.kurumsalYaklasim, 60),
          },
          strengths: Array.isArray(parsed.strengths) && parsed.strengths.length > 0
            ? parsed.strengths.map(String)
            : ['Soru üzerine düşünmeye çalışmışsın.'],
          improvements: Array.isArray(parsed.improvements) && parsed.improvements.length > 0
            ? parsed.improvements.map(String)
            : ['Sorudaki temel mevzuat kavramına ve somut kurum örneğine doğrudan değin.'],
          modelAnswer: String(parsed.modelAnswer || ''),
        };
      }
    } catch {
      // Yerel dürüst değerlendiriciye düş
    }
  }

  const trimmed = answer.trim();
  const words = trimmed.split(/\s+/).filter(Boolean);
  const wordCount = words.length;
  const lower = trimmed.toLocaleLowerCase('tr-TR');

  // Sorudaki anahtar kelimelerle adayın cevabı gerçekten ilgili mi kontrol et!
  const stopWords = new Set(['nedir', 'nelerdir', 'nasıl', 'neden', 'göre', 'için', 'olarak', 'olan', 'ile', 'veya', 'hangi', 'kapsamında', 'çerçevesinde', 'arasındaki', 'temel', 'açıklayınız', 'hakkında']);
  const qWords = question
    .toLocaleLowerCase('tr-TR')
    .replace(/[^a-zçğıöşü0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 4 && !stopWords.has(w));
  const questionOverlap = qWords.filter((qw) => lower.includes(qw.slice(0, 5))).length;

  const keyTerms = [
    '657', '5393', '5018', '4857', '6331', '5188', '6698', '4982', '2547', '2559', '6413', '213', '3194', '4734', '2863', '3294',
    'kanun', 'anayasa', 'yönetmelik', 'kamu', 'tarafsız', 'yetki', 'şekil', 'sebep', 'konu', 'maksat', 'kvkk',
    'disiplin', 'mevzuat', 'güvenlik', 'vatandaş', 'etik', 'gizlilik', 'sorumluluk', 'denetim', 'koordinasyon', 'acil', 'emniyet',
  ];
  const hits = keyTerms.filter((t) => lower.includes(t)).length;
  const isWeakOrOffTopic = wordCount < 6 || (questionOverlap === 0 && hits === 0);

  const yapiVeNetlik = isWeakOrOffTopic
    ? Math.min(35, 15 + wordCount * 3)
    : Math.min(92, Math.max(42, 40 + Math.min(wordCount, 42)));
  const mevzuatDogrulugu = isWeakOrOffTopic
    ? Math.min(25, 10 + hits * 8)
    : Math.min(92, Math.max(35, 36 + hits * 10 + questionOverlap * 6));
  const kurumsalYaklasim = isWeakOrOffTopic
    ? Math.min(35, 18 + wordCount * 2)
    : Math.min(90, Math.max(42, 46 + (wordCount > 15 ? 16 : 6) + hits * 4 + questionOverlap * 4));
  const overallScore = Math.round(
    mevzuatDogrulugu * 0.45 + yapiVeNetlik * 0.3 + kurumsalYaklasim * 0.25
  );

  const strengths: string[] = [];
  const improvements: string[] = [];

  if (isWeakOrOffTopic) {
    strengths.push('Soruyu cevaplamaya başlamışsın, ancak içeriği doğrudan soruya bağlaman gerekiyor.');
    improvements.push('Cevabın sorudaki konuya ve mevzuat kavramlarına doğrudan değinmiyor; önce sorulan kavramı 1 cümleyle tanımla.');
    improvements.push(`${institution} (${role}) görev alanından en az 2 somut uygulama örneği ekle.`);
  } else {
    if (wordCount >= 18) {
      strengths.push('Cevabın yeterli uzunlukta ve düzenli bir anlatım akışına sahip.');
    } else {
      improvements.push('Cevabın biraz kısa kaldı; tanım + 2 somut mevzuat/görev noktası + kısa kapanış yap.');
    }
    if (questionOverlap >= 1 || hits >= 2) {
      strengths.push('Sorudaki temel kavramlara ve kamu mevzuatı terminolojisine yerinde değinmişsin.');
    } else {
      improvements.push('İlgili kanun/yönetmelik ilkesine ve kurumsal sorumluluğa doğrudan atıf ekle.');
    }
    improvements.push('Cevabını "Sayın Komisyon, özetle..." diyerek net bir kapanış cümlesiyle bitir.');
  }

  const modelAnswer =
    `Sayın Komisyon; "${question.slice(0, 95)}${question.length > 95 ? '...' : ''}" sorusunu ${institution} (${role}) görev çerçevesinde üç başlıkta yanıtlamak isterim: ` +
    `İlk olarak ilgili mevzuatın emrettiği hukuka bağlılık, tarafsızlık ve gizlilik esasları temel dayanağımdır. ` +
    `İkinci olarak sahada veya birimde karşılaşılan durumlarda hızlı koordinasyon, kayıt doğruluğu ve vatandaş/kurum güvenliğini önceliklendiririm. ` +
    `Son olarak kamu yararını gözeterek kurumsal disipline tam uyum içinde görevimi eksiksiz yerine getiririm.`;

  return {
    provider: 'baykus-ai-local',
    overallScore,
    breakdown: { mevzuatDogrulugu, yapiVeNetlik, kurumsalYaklasim },
    strengths,
    improvements,
    modelAnswer,
  };
}

/**
 * 4) AI İlan PDF / Metin Çözümleyici — Kullanıcı herhangi bir kurumun ilan metnini yapıştırdığında
 * şartları otomatik çıkarır ve anında profiliyle eşleştirir!
 */
export async function parseRawAnnouncementText(
  rawText: string,
  profile: UserProfile
): Promise<ParsedAnnouncementDraft> {
  const text = rawText.trim();
  const lower = text.toLocaleLowerCase('tr-TR');

  // Kurum tespiti
  const instMatch = text.match(/([A-ZÇĞİÖŞÜ][^\n,.]{3,60}(?:Bakanlığı|Üniversitesi|Belediyesi|Genel Müdürlüğü|Kurumu|Başkanlığı))/);
  const institution = instMatch ? instMatch[1].trim() : 'Kamu Kurumu (Metinden Çıkarıldı)';

  // Statü tespiti
  let statusType = '4/B Sözleşmeli';
  if (lower.includes('4/a') || lower.includes('kadrolu')) statusType = '4/A Kadrolu';
  else if (lower.includes('işkur') || lower.includes('sürekli işçi')) statusType = 'Kamu İşçisi (İŞKUR)';
  else if (lower.includes('uzman yardımcısı') || lower.includes('p48')) statusType = 'KPSS A Grubu';

  // Puan türü & taban puan tespiti (Lise -> P94, Önlisans -> P93, Lisans -> P3!)
  const scoreTypeMatch = text.match(/\b(P3|P93|P94|P48|P1|EKPSS)\b/i);
  const scoreType = scoreTypeMatch
    ? scoreTypeMatch[1].toUpperCase()
    : lower.includes('kpss şartı aranmaz') || lower.includes("kpss'siz")
      ? 'KPSS_SIZ'
      : /ortaöğretim|lise\s+mezun/.test(lower) && !/lisans\s+mezun/.test(lower)
        ? 'P94'
        : /ön\s*lisans/.test(lower) && !/(?<!ön\s*)lisans\s+mezun/.test(lower)
          ? 'P93'
          : 'P3';

  const minScoreMatch = text.match(/(?:en az|taban puan[ı]?|asgari)\s*[:\-]?\s*(\d{2}(?:[.,]\d{1,2})?)/i);
  const minScore = minScoreMatch ? parseFloat(minScoreMatch[1].replace(',', '.')) : scoreType === 'KPSS_SIZ' ? 0 : 70;

  // Yaş sınırı
  const ageMatch = text.match(/(\d{2})\s*yaşını\s*(?:doldurmamış|geçmemiş)/i);
  const maxAge = ageMatch ? parseInt(ageMatch[1], 10) : null;

  // Nitelik kodları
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
  const interview = (lower.includes('mülakat') || lower.includes('sözlü sınav')) && !hasNoInterviewPhrase;

  // Son tarih
  const dateMatch = text.match(/(\d{1,2}[./]\d{1,2}[./]202\d|\d{1,2}\s+(?:Ocak|Şubat|Mart|Nisan|Mayıs|Haziran|Temmuz|Ağustos|Eylül|Ekim|Kasım|Aralık)\s+202\d)/i);
  const deadlineHint = dateMatch ? dateMatch[1] : 'Metinde net tarih bulunamadı — resmi PDF kontrol edilmeli';

  // Belgeler
  const documents: string[] = ['Barkodlu Mezuniyet Belgesi (e-Devlet)'];
  if (needs6225) documents.push('6225 Bilgisayar Sertifikası veya Transkript');
  if (needsLicenseB) documents.push('B Sınıfı Sürücü Belgesi');
  if (lower.includes('adli sicil')) documents.push('Adli Sicil Kaydı (e-Devlet)');
  if (lower.includes('hizmet dökümü') || lower.includes('sgk')) documents.push('Barkodlu SGK Hizmet Dökümü');

  // Anlık profil uygunluk kararı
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
    title: lower.includes('büro') ? 'Sözleşmeli Büro Personeli' : lower.includes('mühendis') ? 'Mühendis' : lower.includes('vhki') ? 'VHKİ' : 'Kamu Personeli Alımı',
    statusType,
    scoreType,
    minScore,
    maxAge,
    qualCodes: codeMatches.length > 0 ? codeMatches : ['Metinden otomatik çıkarıldı'],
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
          : `⚠️ Yapıştırdığın ilanda profilinle ilgili ${warnings.length} dikkat edilmesi gereken nokta yakalandı.`,
      warnings,
    },
  };
}

/**
 * 5) AI Taslak Tercih Listesi Danışmanı (ÖSYM Merkezi Atama + Karma Strateji + Gemini Desteği)
 */
export async function generateAiDraftPreferences(
  profile: UserProfile,
  announcements: Announcement[],
  evaluations: Record<string, MatchEvaluation>,
  options: {
    strategy: PreferenceStrategy;
    scope: PreferenceScope;
    customInstruction?: string;
  }
): Promise<DraftPreferencePlan> {
  const basePlan = buildLocalDraftPreferencePlan(profile, announcements, evaluations, options);
  if (basePlan.slots.length === 0) return basePlan;

  const prompt = `Sen tecrübeli bir KPSS ve kamu başvuru rehberisin.
Aday: ${profile.fullName.trim() || 'Aday'}, ${getPrimaryScoreLabel(profile)}, Bölüm: ${profile.departmentCode} (${profile.departmentName}), İkamet: ${profile.residenceCity}, 4/B Çalışıyor: ${profile.currentlyWorking4B ? 'Evet' : 'Hayır'}.
Strateji: ${basePlan.strategyLabel}. Özel istek: ${options.customInstruction || 'Yok'}.
Hazırlanan Sıra: ${basePlan.slots.map((s) => `#${s.rank} ${s.institutionShort} (${s.recommendedCity}, ${s.lastCutoff ? `kapanış:${s.lastCutoff}` : s.statusType}, ${s.riskLabel})`).join(' | ')}.
Adaya sohbet eder gibi sade, doğal bir Türkçeyle 2-3 cümle yaz. Sadece adayın kendi eğitim düzeyinden (${profile.educationLevel}) bahset; yapay zeka kalıbı, Gemini/Google adı ve ** işareti kullanma.`;

  const cloudIntro = await callGeminiIfConfigured(prompt);
  if (cloudIntro) {
    return {
      ...basePlan,
      provider: 'baykus-ai-cloud',
      advisorIntro: cloudIntro.replace(/\*\*/g, ''),
    };
  }
  return basePlan;
}

export function auditAiPreferences(
  orderedIds: string[],
  profile: UserProfile,
  announcements: Announcement[],
  evaluations: Record<string, MatchEvaluation>
): PreferenceAuditReport {
  return auditUserPreferenceList(orderedIds, profile, announcements, evaluations);
}

/**
 * 6) Canlı Mülakat & KPSS Soru Üretici (Soruların sürekli taze ve farklı gelmesi için)
 */
export async function generateFreshInterviewQuestions(options: {
  category: string;
  mode: 'tf' | 'quiz';
  count?: number;
  excludePrompts?: string[];
}): Promise<{
  provider: 'baykus-ai-cloud' | 'baykus-ai-local';
  items: Array<Record<string, unknown>>;
}> {
  const count = Math.min(8, Math.max(3, Number(options.count) || 5));
  const catNames: Record<string, string> = {
    all: 'Anayasa Hukuku, 657 Sayılı DMK, İnkılap Tarihi, Güncel Genel Kültür ve Kamu Etiği karışık',
    anayasa: '1982 T.C. Anayasası ve İdare Hukuku',
    dmk657: '657 Sayılı Devlet Memurları Kanunu ve Kamu Personel Mevzuatı',
    inkilap: 'Atatürk İlkeleri ve İnkılap Tarihi',
    guncel: 'Türkiye ve Dünya Genel Kültürü, UNESCO, Coğrafya ve Güncel Bilgiler',
    etik: 'Kamu Görevlileri Etik İlkeleri, Adliye/Kurum Görevleri ve Mülakat Davranışı',
  };
  const topic = catNames[options.category] || catNames.all;
  const seed = Math.floor(Math.random() * 9000 + 1000);
  const excludeList = Array.isArray(options.excludePrompts)
    ? options.excludePrompts
        .map((s) => String(s || '').trim())
        .filter((s) => s.length > 8)
        .slice(0, 20)
    : [];
  const excludeBlock =
    excludeList.length > 0
      ? `\nASLA tekrar etme — aşağıdaki konular/ifadeler zaten soruldu, bunlardan tamamen farklı yeni konular seç:\n${excludeList
          .map((p, i) => `${i + 1}. ${p.slice(0, 95)}`)
          .join('\n')}`
      : '';

  const schemaHint =
    options.mode === 'tf'
      ? `[{"category":"dmk657","statement":"...","isTrue":true,"explanation":"...","sourceRef":"..."}]`
      : `[{"category":"anayasa","question":"...","options":["A şıkkı","B şıkkı","C şıkkı","D şıkkı"],"correctIndex":0,"explanation":"...","sourceRef":"..."}]`;

  const prompt = `Sen Türkiye'de KPSS ve kamu kurumları (Adalet Bakanlığı, Valilik, Belediye, Bakanlık) sözlü mülakat uzmanısın.
Konu: ${topic}. Rastgelelik kodu: #${seed}.${excludeBlock}
Tam olarak ${count} adet ÖZGÜN, daha önce sorulmamış, kesin hukuki/tarihi doğruluğu olan ${
    options.mode === 'tf' ? 'Doğru/Yanlış' : '4 şıklı çoktan seçmeli'
  } Türkçe mülakat sorusu üret.
SADECE geçerli bir JSON dizisi döndür (başına/sonuna markdown veya açıklama yazma). Şema:
${schemaHint}
category alanı sadece şu değerlerden biri olsun: "anayasa", "dmk657", "inkilap", "guncel", "etik".
explanation alanı net, öğretici 1-2 cümle Türkçe açıklama olsun.`;

  const validCats = new Set(['anayasa', 'dmk657', 'inkilap', 'guncel', 'etik']);
  const raw = await callGeminiIfConfigured(prompt);
  if (raw) {
    try {
      const cleaned = raw.replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
      const start = cleaned.indexOf('[');
      const end = cleaned.lastIndexOf(']');
      if (start !== -1 && end > start) {
        const parsed = JSON.parse(cleaned.slice(start, end + 1)) as Array<Record<string, unknown>>;
        const valid = parsed
          .filter((item) => {
            if (options.mode === 'tf') {
              return (
                typeof item.statement === 'string' &&
                typeof item.isTrue === 'boolean' &&
                typeof item.explanation === 'string'
              );
            }
            return (
              typeof item.question === 'string' &&
              Array.isArray(item.options) &&
              item.options.length === 4 &&
              typeof item.correctIndex === 'number' &&
              item.correctIndex >= 0 &&
              item.correctIndex <= 3 &&
              typeof item.explanation === 'string'
            );
          })
          .map((item, idx) => ({
            ...item,
            category:
              options.category !== 'all' && validCats.has(options.category)
                ? options.category
                : validCats.has(String(item.category))
                  ? String(item.category)
                  : 'dmk657',
            id: `ai-${options.mode}-${Date.now()}-${idx}`,
            sourceRef: typeof item.sourceRef === 'string' ? item.sourceRef : 'Baykuş AI Mevzuat',
          }));
        if (valid.length > 0) {
          return { provider: 'baykus-ai-cloud', items: valid };
        }
      }
    } catch {
      // JSON parse hatasında yerel yedek dönülür
    }
  }

  return { provider: 'baykus-ai-local', items: [] };
}

export interface BranchRankAiResponse {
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

const BRANCH_BENCHMARKS: Record<
  string,
  { central: number; open4B: number; expectedQuota: number; note: string }
> = {
  // Ortaöğretim (Lise P94)
  '2001': {
    central: 420,
    open4B: 3800,
    expectedQuota: 2800,
    note: '2001 Lise kadrolarında merkezi atama sınırlı olup asıl alım Adalet, KYK, Sağlık, Orman ve Üniversite 4/B açıktan alımlarından gelir.',
  },
  // Önlisans (P93)
  '3001': {
    central: 650,
    open4B: 2600,
    expectedQuota: 2200,
    note: '3001 genel önlisans kadrolarında hem ÖSYM merkezi hem de 4/B sözleşmeli alımlarda ön sıralardan düzenli düşüş olur.',
  },
  '3179': {
    central: 480,
    open4B: 1450,
    expectedQuota: 1200,
    note: 'Büro Yönetimi (3179) hem merkezi atamalarda hem bakanlık/üniversite 4/B büro personeli alımlarında güçlü kontenjan alır.',
  },
  '3003': {
    central: 220,
    open4B: 3400,
    expectedQuota: 2900,
    note: 'Adalet (3003) mezunlarında asıl yoğunluk Adalet Bakanlığı Zabıt Kâtibi, Mübaşir ve İKM alımlarındadır.',
  },
  '3047': {
    central: 350,
    open4B: 4500,
    expectedQuota: 3500,
    note: 'Tıbbi Dokümantasyon ve Sekreterlik (3047) Sağlık Bakanlığı ve üniversite hastanelerinde en yüksek kontenjan açılan bölümlerdendir.',
  },
  '3249': {
    central: 240,
    open4B: 620,
    expectedQuota: 550,
    note: 'Bilgisayar Programcılığı (3249) tekniker ve VHKİ kadrolarında az ama nitelikli rekabete sahiptir.',
  },
  // Lisans (P3)
  '4001': {
    central: 950,
    open4B: 4200,
    expectedQuota: 3200,
    note: '4001 herhangi bir lisans kodunda merkezi atama puanları yüksek kapatır; 4/B bakanlık, üniversite ve belediye alımları büyük fırsat sunar.',
  },
  '4431': {
    central: 620,
    open4B: 1850,
    expectedQuota: 1450,
    note: 'İşletme / İİBF (4431) hem merkezi VHKİ/memur hem 4/B büro personeli hem de KPSS A Grubu alımlarında geniş yelpazeye sahiptir.',
  },
  '4421': {
    central: 440,
    open4B: 1250,
    expectedQuota: 980,
    note: 'İktisat (4421) kadrolarında İİBF ortak alımları ve A Grubu uzman yardımcılıkları ön sıraları hızla boşaltır.',
  },
  '4429': {
    central: 410,
    open4B: 1300,
    expectedQuota: 1050,
    note: 'Kamu Yönetimi (4429) belediye, bakanlık ve merkezi İİBF kadrolarında dengeli atama akışına sahiptir.',
  },
  '4459': {
    central: 490,
    open4B: 1350,
    expectedQuota: 1100,
    note: 'Maliye (4459) Hazine/Gelir Uzman Yardımcılığı ve merkezi muhasebe kadrolarıyla ön sıralarda hızlı erime gösterir.',
  },
  '4419': {
    central: 280,
    open4B: 950,
    expectedQuota: 800,
    note: 'Hukuk (4419) mezunlarında hâkimlik/savcılık, kurum avukatlığı ve A Grubu alımları nedeniyle KPSS B sıralaması hızla düşer.',
  },
  '4531': {
    central: 310,
    open4B: 1100,
    expectedQuota: 950,
    note: 'Bilgisayar/Yazılım Mühendisliği (4531) sözleşmeli bilişim personeli ve KİT mühendis kadrolarında yüksek atama oranına sahiptir.',
  },
  '4611': {
    central: 290,
    open4B: 820,
    expectedQuota: 720,
    note: 'Elektrik-Elektronik Mühendisliği (4611) TEİAŞ, EÜAŞ, TCDD ve bakanlık alımlarında istikrarlı kontenjan alır.',
  },
  '4605': {
    central: 520,
    open4B: 8500,
    expectedQuota: 6500,
    note: 'Hemşirelik (4605) Sağlık Bakanlığı ve üniversite hastaneleri alımlarıyla en yüksek düzenli alım yapılan branşlardandır.',
  },
};

export async function estimateBranchRankWithAi(input: {
  profile: UserProfile;
  osymRank: number;
  liveOpenQuota: number;
  liveMatchingJobsCount: number;
}): Promise<BranchRankAiResponse> {
  const rank = Math.max(1, Math.round(Number(input.osymRank) || 1));
  const edu = input.profile.educationLevel;
  const code = (input.profile.departmentCode || '').trim();
  const deptName = input.profile.departmentName || 'Genel Bölüm';
  const scoreKey = edu === 'lisans' ? 'P3' : edu === 'onlisans' ? 'P93' : 'P94';
  const userScore = input.profile.scores[scoreKey] || 0;

  const fallbackBench =
    BRANCH_BENCHMARKS[code] ||
    (edu === 'ortaogretim'
      ? BRANCH_BENCHMARKS['2001']
      : edu === 'onlisans'
        ? BRANCH_BENCHMARKS['3001']
        : BRANCH_BENCHMARKS['4001']);

  // Adayın sırasından fazla kişi önünden düşmüş gibi abartılı sayı çıkmaması için gerçekçi üst sınır
  const maxAheadCentral = Math.min(fallbackBench.central, Math.round(rank * 0.42));
  const maxAheadOpen4B = Math.min(fallbackBench.open4B, Math.round(rank * 0.48));
  let estimatedPlacedCentral = Math.max(0, maxAheadCentral);
  let estimatedPlacedOpen4B = Math.max(0, maxAheadOpen4B);
  let expectedNewQuota = Math.max(fallbackBench.expectedQuota, input.liveOpenQuota);
  let aiCommentary = fallbackBench.note;
  let provider: 'baykus-ai-cloud' | 'baykus-ai-local' = 'baykus-ai-local';

  const prompt = `Sen Türkiye KPSS atama ve branş sıralaması uzmanısın (Kadro Baykuşu — Baykuş AI). Asla Google veya Gemini adı geçirme.
Aday bilgileri:
- Eğitim düzeyi: ${edu === 'lisans' ? 'Lisans (P3)' : edu === 'onlisans' ? 'Önlisans (P93)' : 'Ortaöğretim / Lise (P94)'}
- Bölüm kodu & adı: ${code} — ${deptName}
- KPSS ${scoreKey} puanı: ${userScore.toFixed(2)}
- ÖSYM ilk branş sırası: ${rank}
- Şu an açık olan profiline uygun gerçek ilan sayısı: ${input.liveMatchingJobsCount} (toplam ${input.liveOpenQuota} kadro)

2024-2026 Türkiye KPSS merkezi atama (ÖSYM) ve açıktan 4/B alım eğilimlerine göre bu adayın önünden tahmini kaç kişinin atanmış olabileceğini ve yeni dönemde bu bölüm için beklenen kontenjanı hesapla.
SADECE şu JSON nesnesini döndür (markdown/ek açıklama yok):
{"estimatedPlacedCentral":123,"estimatedPlacedOpen4B":456,"expectedNewQuota":789,"commentary":"2-3 cümle doğal, net, umut veren ama gerçekçi Türkçe strateji yorumu"}
Kısıtlar: estimatedPlacedCentral + estimatedPlacedOpen4B toplamı ${Math.round(rank * 0.85)} sayısını geçmesin.`;

  const raw = await callGeminiIfConfigured(prompt);
  if (raw) {
    try {
      const cleaned = raw.replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
      const s = cleaned.indexOf('{');
      const e = cleaned.lastIndexOf('}');
      if (s !== -1 && e > s) {
        const parsed = JSON.parse(cleaned.slice(s, e + 1)) as Record<string, unknown>;
        const cNum = Number(parsed.estimatedPlacedCentral);
        const oNum = Number(parsed.estimatedPlacedOpen4B);
        const qNum = Number(parsed.expectedNewQuota);
        const comm = typeof parsed.commentary === 'string' ? parsed.commentary.trim() : '';
        if (
          Number.isFinite(cNum) &&
          Number.isFinite(oNum) &&
          Number.isFinite(qNum) &&
          cNum >= 0 &&
          oNum >= 0 &&
          qNum >= 10
        ) {
          estimatedPlacedCentral = Math.min(Math.round(cNum), Math.round(rank * 0.5));
          estimatedPlacedOpen4B = Math.min(Math.round(oNum), Math.round(rank * 0.6));
          expectedNewQuota = Math.max(Math.round(qNum), input.liveOpenQuota);
          if (comm.length >= 25 && !/gemini|google/i.test(comm)) {
            aiCommentary = comm;
          }
          provider = 'baykus-ai-cloud';
        }
      }
    } catch {
      // JSON ayrıştırılamazsa yerel ÖSYM kıyas tablosuyla devam edilir
    }
  }

  // Çifte atama / tercih yapmayan aday payı (%12 düzeltme)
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
    provider,
    osymRank: rank,
    estimatedPlacedCentral,
    estimatedPlacedOpen4B,
    expectedNewQuota,
    liveOpenQuota: input.liveOpenQuota,
    liveMatchingJobsCount: input.liveMatchingJobsCount,
    netDropped,
    currentEffectiveRank,
    status,
    badge,
    aiCommentary,
    methodologyNote:
      'ÖSYM önceki atama trendleri, bölüm kodun ve şu an yayındaki gerçek açık kadrolar birlikte hesaplandı (yaklaşık tahmin).',
  };
}
