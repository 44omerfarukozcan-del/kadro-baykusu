import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import { Ionicons } from '@expo/vector-icons';
import {
  Announcement,
  CareerCoachReport,
  InterviewEvalResponse,
  MatchEvaluation,
  ParsedAnnouncementDraft,
  PreferenceItem,
  UserProfile,
} from '../types';
import { ThemePalette } from '../theme';
import {
  evaluateKadroAiInterview,
  getKadroAiCareerCoach,
  parseAnnouncementFileWithAi,
  parseRawAnnouncementWithAi,
} from '../engine/aiEngine';
import {
  getCommissionQuestionsForAnnouncement,
  getCompactRoleLabel,
} from '../engine/interviewQuestions';
import { PreferenceAdvisorPanel } from '../components/PreferenceAdvisorPanel';

type AiSubTab = 'draft_pref' | 'coach' | 'interview' | 'parser';

interface KadroAiScreenProps {
  profile: UserProfile;
  announcements: Announcement[];
  evaluations: Record<string, MatchEvaluation>;
  theme: ThemePalette;
  initialMode?: AiSubTab;
  initialAnnouncementId?: string | null;
  aiModeLabel: 'baykus-ai-cloud' | 'baykus-ai-local';
  onOpenAnnouncement: (id: string) => void;
  onApplyDraftToPreferences: (items: PreferenceItem[]) => void;
}

const SAMPLE_MUNICIPALITY_TEXT = `Samsun Büyükşehir Belediyesi Başkanlığı 4/B Sözleşmeli Büro Personeli Alım İlanı:
2026 KPSS P3 puan türünden en az 72 puan almış, 4001 herhangi bir lisans mezunu, 35 yaşını doldurmamış, MEB onaylı 6225 bilgisayar işletmeni sertifikası veya transkriptte bilgisayar dersi bulunan, en az B sınıfı sürücü belgesine sahip adaylar arasından sözlü mülakat yapılmaksızın alım yapılacaktır. Son başvuru tarihi 15.01.2027 olup adli sicil ve SGK hizmet dökümü istenecektir.`;

export const KadroAiScreen: React.FC<KadroAiScreenProps> = ({
  profile,
  announcements,
  evaluations,
  theme,
  initialMode = 'draft_pref',
  initialAnnouncementId = null,
  aiModeLabel,
  onOpenAnnouncement,
  onApplyDraftToPreferences,
}) => {
  const [subTab, setSubTab] = useState<AiSubTab>(initialMode);

  // 1) Kariyer Koçu
  const [coachLoading, setCoachLoading] = useState(false);
  const [coachReport, setCoachReport] = useState<CareerCoachReport | null>(null);

  // 2) Mülakat Simülatörü (Seçilen hedef şehirlere ve profil uyumuna göre akıllı filtreleme!)
  const [cityFilterOnly, setCityFilterOnly] = useState(true);

  const targetCities = useMemo(() => {
    const set = new Set<string>();
    if (profile.residenceCity) set.add(profile.residenceCity);
    for (const c of profile.preferredCities || []) {
      if (c && c !== 'Tüm Türkiye') set.add(c);
    }
    return set;
  }, [profile.residenceCity, profile.preferredCities]);

  const hasSpecificCityPrefs =
    !(profile.preferredCities || []).includes('Tüm Türkiye') && targetCities.size > 0;

  const isJobInSelectedCities = (ann: Announcement): boolean => {
    if (!hasSpecificCityPrefs) return true;
    return ann.cities.some(
      (c) =>
        c === '81 İl' ||
        c === 'Türkiye Geneli' ||
        c === 'Tüm Türkiye' ||
        targetCities.has(c)
    );
  };

  const allInterviewJobs = useMemo(() => {
    const base = announcements.filter((a) => a.interview);
    const list = base.length > 0 ? base : announcements;
    return [...list].sort((a, b) => {
      const aCity = isJobInSelectedCities(a) ? 1 : 0;
      const bCity = isJobInSelectedCities(b) ? 1 : 0;
      if (bCity !== aCity) return bCity - aCity;
      const aScore = evaluations[a.id]?.matchPercentage ?? 0;
      const bScore = evaluations[b.id]?.matchPercentage ?? 0;
      return bScore - aScore;
    });
  }, [announcements, evaluations, targetCities, hasSpecificCityPrefs]);

  const cityMatchedInterviewJobs = useMemo(
    () => allInterviewJobs.filter(isJobInSelectedCities),
    [allInterviewJobs, targetCities, hasSpecificCityPrefs]
  );

  const visibleInterviewJobs = useMemo(() => {
    if (cityFilterOnly && hasSpecificCityPrefs && cityMatchedInterviewJobs.length > 0) {
      return cityMatchedInterviewJobs;
    }
    return allInterviewJobs;
  }, [cityFilterOnly, hasSpecificCityPrefs, cityMatchedInterviewJobs, allInterviewJobs]);

  const [selectedJobId, setSelectedJobId] = useState<string>(
    initialAnnouncementId && allInterviewJobs.some((j) => j.id === initialAnnouncementId)
      ? initialAnnouncementId
      : visibleInterviewJobs[0]?.id || announcements[0]?.id || ''
  );
  const [questionIdx, setQuestionIdx] = useState(0);
  const [candidateAnswer, setCandidateAnswer] = useState('');
  const [evalLoading, setEvalLoading] = useState(false);
  const [evalResult, setEvalResult] = useState<InterviewEvalResponse | null>(null);

  // 3) İlan Metni / PDF Çözümleyici
  const [rawText, setRawText] = useState('');
  const [parseLoading, setParseLoading] = useState(false);
  const [parsedDraft, setParsedDraft] = useState<ParsedAnnouncementDraft | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [uploadedFileName, setUploadedFileName] = useState<string | null>(null);

  const handlePickDocument = async () => {
    setFileError(null);
    try {
      const picked = await DocumentPicker.getDocumentAsync({
        type: ['application/pdf', 'text/plain'],
        copyToCacheDirectory: true,
      });
      if (picked.canceled || !picked.assets?.[0]) return;
      const asset = picked.assets[0];
      setUploadedFileName(asset.name);
      setParseLoading(true);

      const resp = await fetch(asset.uri);
      const isText = asset.name.toLocaleLowerCase('tr-TR').endsWith('.txt');
      let result;
      if (isText) {
        const plain = await resp.text();
        setRawText(plain);
        result = await parseAnnouncementFileWithAi(asset.name, { plainText: plain }, profile);
      } else {
        const buf = await resp.arrayBuffer();
        const bytes = new Uint8Array(buf);
        let binary = '';
        for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
        const b64 = typeof btoa === 'function' ? btoa(binary) : '';
        result = await parseAnnouncementFileWithAi(asset.name, { contentBase64: b64 }, profile);
      }
      setParseLoading(false);
      if (result.error || !result.draft) {
        setFileError(result.error || 'Dosya okunamadı.');
        return;
      }
      if (result.extractedPreview) setRawText(result.extractedPreview);
      setParsedDraft(result.draft);
    } catch {
      setParseLoading(false);
      setFileError('Dosya seçici açılamadı; metni kopyalayıp yapıştırarak analiz edebilirsin.');
    }
  };

  useEffect(() => {
    setSubTab(initialMode);
  }, [initialMode]);

  useEffect(() => {
    if (initialAnnouncementId && allInterviewJobs.some((j) => j.id === initialAnnouncementId)) {
      if (!visibleInterviewJobs.some((j) => j.id === initialAnnouncementId)) {
        setCityFilterOnly(false);
      }
      setSelectedJobId(initialAnnouncementId);
      setQuestionIdx(0);
      setEvalResult(null);
    }
  }, [initialAnnouncementId, allInterviewJobs]);

  useEffect(() => {
    if (
      visibleInterviewJobs.length > 0 &&
      !visibleInterviewJobs.some((j) => j.id === selectedJobId)
    ) {
      setSelectedJobId(visibleInterviewJobs[0].id);
      setQuestionIdx(0);
      setEvalResult(null);
    }
  }, [visibleInterviewJobs, selectedJobId]);

  const loadCoach = async () => {
    setCoachLoading(true);
    const report = await getKadroAiCareerCoach(profile, announcements, evaluations);
    setCoachReport(report);
    setCoachLoading(false);
  };

  useEffect(() => {
    loadCoach();
  }, [profile, announcements]);

  const selectedInterviewJob =
    visibleInterviewJobs.find((j) => j.id === selectedJobId) ||
    visibleInterviewJobs[0] ||
    allInterviewJobs[0] ||
    announcements[0] ||
    null;

  const activeQuestions = useMemo(
    () => getCommissionQuestionsForAnnouncement(selectedInterviewJob),
    [selectedInterviewJob]
  );
  const safeQuestionNumber = (questionIdx % activeQuestions.length) + 1;
  const currentQuestion = activeQuestions[questionIdx % activeQuestions.length];

  const handleEvaluateAnswer = async () => {
    if (!selectedInterviewJob || candidateAnswer.trim().length < 10 || evalLoading) return;
    setEvalLoading(true);
    const res = await evaluateKadroAiInterview(
      selectedInterviewJob.institutionShort,
      selectedInterviewJob.title,
      currentQuestion,
      candidateAnswer
    );
    setEvalResult(res);
    setEvalLoading(false);
  };

  const handleParseText = async () => {
    if (rawText.trim().length < 20 || parseLoading) return;
    setParseLoading(true);
    const res = await parseRawAnnouncementWithAi(rawText, profile);
    setParsedDraft(res);
    setParseLoading(false);
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: theme.bg }}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      {/* Baykuş AI Üst Başlık — Bilge Baykuş Maskotu */}
      <View
        style={[
          styles.headerCard,
          {
            backgroundColor: theme.navy,
            borderWidth: 1.2,
            borderColor: 'rgba(245, 183, 0, 0.45)',
          },
        ]}
      >
        <View style={styles.headerRow}>
          <Image
            source={require('../../assets/owl-mascot.png')}
            style={{
              width: 54,
              height: 54,
              borderRadius: 27,
              borderWidth: 2,
              borderColor: '#F5B700',
            }}
          />
          <View style={{ flex: 1 }}>
            <Text style={[styles.headerTitle, { color: '#FFD966' }]}>
              Baykuş AI — Tercih ve İlan Yardımcın
            </Text>
            <Text style={styles.headerSub}>
              {aiModeLabel === 'baykus-ai-cloud'
                ? 'Baykuş AI canlı aktif • İlan ve tercih desteği'
                : 'Baykuş AI hazır • İlan maddelerine göre yanıtlar'}
            </Text>
          </View>
        </View>
      </View>

      {/* 4 AI Modülü Sekmeleri */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 7 }}>
        {(
          [
            ['draft_pref', '📋 Tercih Taslağı AI'],
            ['coach', '🎯 Strateji Koçu'],
            ['interview', '🎤 Mülakat Prova'],
            ['parser', '📄 İlan Çözümle'],
          ] as Array<[AiSubTab, string]>
        ).map(([k, lbl]) => {
          const active = subTab === k;
          return (
            <Pressable
              key={k}
              onPress={() => setSubTab(k)}
              style={[
                styles.chip,
                {
                  backgroundColor: active ? theme.primary : theme.surface,
                  borderColor: active ? theme.primary : theme.border,
                },
              ]}
            >
              <Text
                style={{
                  fontSize: 12.5,
                  color: active ? '#FFFFFF' : theme.textMuted,
                  fontWeight: active ? '800' : '600',
                }}
              >
                {lbl}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {/* --- MODÜL 0: AI TASLAK TERCİH LİSTESİ DANIŞMANI --- */}
      {subTab === 'draft_pref' && (
        <PreferenceAdvisorPanel
          profile={profile}
          announcements={announcements}
          evaluations={evaluations}
          theme={theme}
          onApplyDraftToPreferences={onApplyDraftToPreferences}
          onOpenAnnouncement={onOpenAnnouncement}
        />
      )}

      {/* --- MODÜL 1: AI KARİYER & ATAMA STRATEJİ KOÇU --- */}
      {subTab === 'coach' && (
        <View style={{ gap: 12 }}>
          <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <View style={styles.cardHead}>
              <Text style={[styles.cardTitle, { color: theme.text }]}>
                Sana Özel Başvuru Özeti
              </Text>
              <Pressable onPress={loadCoach}>
                <Ionicons name="refresh" size={18} color={theme.primary} />
              </Pressable>
            </View>

            {coachLoading || !coachReport ? (
              <ActivityIndicator color={theme.primary} style={{ marginVertical: 16 }} />
            ) : (
              <View style={{ gap: 12 }}>
                <View style={[styles.highlightBox, { backgroundColor: theme.primarySoft }]}>
                  <Text style={[styles.highlightText, { color: theme.text }]}>
                    {coachReport.headline}
                  </Text>
                </View>

                {/* En Mantıklı İlk 3 İlan Önerisi */}
                <Text style={[styles.subTitle, { color: theme.textMuted }]}>
                  Senin İçin En Yüksek Öncelikli Kadrolar
                </Text>
                {coachReport.topPicks.length === 0 ? (
                  <Text style={[styles.bodyText, { color: theme.textMuted }]}>
                    Profilinle tam uyumlu ilan bulunamadı — Profilim sekmesinden puan/eğitim bilgini kontrol et.
                  </Text>
                ) : (
                  coachReport.topPicks.map((pick, idx) => (
                    <Pressable
                      key={pick.id}
                      onPress={() => onOpenAnnouncement(pick.id)}
                      style={[
                        styles.pickCard,
                        { backgroundColor: theme.surfaceAlt, borderColor: theme.border },
                      ]}
                    >
                      <View style={[styles.rankNum, { backgroundColor: theme.primary }]}>
                        <Text style={{ color: '#FFFFFF', fontWeight: '800', fontSize: 12 }}>
                          #{idx + 1}
                        </Text>
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.pickTitle, { color: theme.text }]}>
                          {pick.institution} — {pick.title}
                        </Text>
                        <Text style={[styles.pickMeta, { color: theme.textMuted }]}>
                          {pick.reason} • {pick.urgency}
                        </Text>
                      </View>
                      <Ionicons name="chevron-forward" size={18} color={theme.textMuted} />
                    </Pressable>
                  ))
                )}

                {/* Stratejik Tavsiyeler */}
                <Text style={[styles.subTitle, { color: theme.textMuted }]}>
                  Baykuş AI Mevzuat & Strateji Tavsiyeleri
                </Text>
                {coachReport.strategicAdvice.map((adv, i) => (
                  <View
                    key={i}
                    style={[styles.adviceRow, { backgroundColor: theme.surfaceAlt }]}
                  >
                    <Text style={[styles.bodyText, { color: theme.text }]}>{adv}</Text>
                  </View>
                ))}

                {/* Eksik Tamamlama Özeti */}
                <View style={[styles.radarNote, { backgroundColor: theme.warningSoft, borderColor: theme.warning }]}>
                  <Text style={[styles.bodyText, { color: theme.text, fontWeight: '600' }]}>
                    💡 {coachReport.missingSkillSummary}
                  </Text>
                </View>
              </View>
            )}
          </View>
        </View>
      )}

      {/* --- MODÜL 2: AI MÜLAKAT SİMÜLATÖRÜ --- */}
      {subTab === 'interview' && (
        <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <Text style={[styles.cardTitle, { color: theme.text }]}>
            Komisyon Mülakat Simülatörü (0–100 Puanlama)
          </Text>
          <Text style={[styles.bodyText, { color: theme.textMuted }]}>
            Hedef kurumu seç, komisyon sorusuna cevabını yaz; Baykuş AI mevzuat doğruluğu, yapı ve kurumsal üslubunu puanlayıp model cevap versin.
          </Text>

          {/* Şehir Filtresi (Hedef Şehirlerin vs Tüm Türkiye) */}
          {hasSpecificCityPrefs && (
            <View style={{ flexDirection: 'row', gap: 7, flexWrap: 'wrap' }}>
              <Pressable
                onPress={() => setCityFilterOnly(true)}
                style={[
                  styles.chip,
                  {
                    backgroundColor: cityFilterOnly ? theme.primary : theme.surfaceAlt,
                    borderColor: cityFilterOnly ? theme.primary : theme.border,
                  },
                ]}
              >
                <Text
                  style={{
                    fontSize: 11.5,
                    fontWeight: '800',
                    color: cityFilterOnly ? '#FFFFFF' : theme.textMuted,
                  }}
                >
                  📍 Hedef Şehirlerim ({cityMatchedInterviewJobs.length})
                </Text>
              </Pressable>
              <Pressable
                onPress={() => setCityFilterOnly(false)}
                style={[
                  styles.chip,
                  {
                    backgroundColor: !cityFilterOnly ? theme.primary : theme.surfaceAlt,
                    borderColor: !cityFilterOnly ? theme.primary : theme.border,
                  },
                ]}
              >
                <Text
                  style={{
                    fontSize: 11.5,
                    fontWeight: '800',
                    color: !cityFilterOnly ? '#FFFFFF' : theme.textMuted,
                  }}
                >
                  🇹🇷 Tüm Mülakatlı İlanlar ({allInterviewJobs.length})
                </Text>
              </Pressable>
            </View>
          )}

          {/* Kurum & Kadro Seçici */}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 7 }}>
            {visibleInterviewJobs.map((j) => {
              const active = selectedInterviewJob ? j.id === selectedInterviewJob.id : false;
              const roleTag = getCompactRoleLabel(j.title);
              return (
                <Pressable
                  key={j.id}
                  onPress={() => {
                    setSelectedJobId(j.id);
                    setQuestionIdx(0);
                    setEvalResult(null);
                  }}
                  style={[
                    styles.chip,
                    {
                      backgroundColor: active ? theme.purple : theme.surfaceAlt,
                      borderColor: active ? theme.purple : theme.border,
                    },
                  ]}
                >
                  <Text
                    style={{
                      fontSize: 12,
                      fontWeight: '700',
                      color: active ? '#FFFFFF' : theme.textMuted,
                    }}
                  >
                    {j.institutionShort} · {roleTag}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>

          {selectedInterviewJob && (
            <View
              style={{
                backgroundColor: theme.surfaceAlt,
                borderRadius: 10,
                paddingHorizontal: 10,
                paddingVertical: 7,
                borderWidth: 1,
                borderColor: theme.border,
              }}
            >
              <Text style={{ fontSize: 11.5, color: theme.text, fontWeight: '800' }}>
                🏛️ {selectedInterviewJob.institution}
              </Text>
              <Text style={{ fontSize: 11, color: theme.textMuted, fontWeight: '600', marginTop: 1 }}>
                Kadro: {selectedInterviewJob.title} • {selectedInterviewJob.cities.join(', ')}
              </Text>
            </View>
          )}

          {/* Aktif Komisyon Sorusu */}
          <View style={[styles.questionBox, { backgroundColor: theme.purpleSoft, borderColor: theme.purple }]}>
            <View style={styles.cardHead}>
              <Text style={{ fontSize: 11.5, fontWeight: '800', color: theme.purple }}>
                KOMİSYON SORUSU #{safeQuestionNumber} / {activeQuestions.length}
              </Text>
              <Pressable
                onPress={() => {
                  setQuestionIdx((prev) => prev + 1);
                  setEvalResult(null);
                }}
              >
                <Text style={{ fontSize: 12, fontWeight: '800', color: theme.primary }}>
                  Farklı Soru ↻
                </Text>
              </Pressable>
            </View>
            <Text style={[styles.questionText, { color: theme.text }]}>{currentQuestion}</Text>
          </View>

          {/* Cevap Alanı */}
          <TextInput
            value={candidateAnswer}
            onChangeText={setCandidateAnswer}
            placeholder="Komisyon karşısındaymış gibi cevabını yaz (en az 1-2 cümle)..."
            placeholderTextColor={theme.textMuted}
            multiline
            style={[
              styles.textArea,
              { backgroundColor: theme.bg, borderColor: theme.border, color: theme.text },
            ]}
          />

          <Pressable
            onPress={handleEvaluateAnswer}
            style={[styles.actionBtn, { backgroundColor: theme.purple }]}
          >
            {evalLoading ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <>
                <Ionicons name="sparkles" size={16} color="#FFFFFF" />
                <Text style={styles.actionBtnText}>Cevabımı Puanla & Model Cevap Göster</Text>
              </>
            )}
          </Pressable>

          {/* Değerlendirme Sonucu */}
          {evalResult && (
            <View style={{ gap: 10, marginTop: 4 }}>
              {(() => {
                const scoreColor =
                  evalResult.overallScore >= 75
                    ? theme.success
                    : evalResult.overallScore >= 45
                      ? theme.warning
                      : theme.danger;
                const scoreBg =
                  evalResult.overallScore >= 75
                    ? theme.successSoft
                    : evalResult.overallScore >= 45
                      ? theme.warningSoft
                      : theme.dangerSoft;
                return (
                  <View style={[styles.scoreBanner, { backgroundColor: scoreBg, borderColor: scoreColor }]}>
                    <Text style={{ fontSize: 28, fontWeight: '900', color: scoreColor }}>
                      {evalResult.overallScore}
                    </Text>
                    <View style={{ flex: 1 }}>
                      <Text style={{ fontSize: 13.5, fontWeight: '800', color: theme.text }}>
                        Komisyon Değerlendirme Puanın (100 üzerinden)
                      </Text>
                      <Text style={{ fontSize: 12, color: theme.textMuted, marginTop: 2 }}>
                        Mevzuat: {evalResult.breakdown.mevzuatDogrulugu} • Netlik:{' '}
                        {evalResult.breakdown.yapiVeNetlik} • Üslup:{' '}
                        {evalResult.breakdown.kurumsalYaklasim}
                      </Text>
                    </View>
                  </View>
                );
              })()}

              {evalResult.strengths.length > 0 && (
                <View style={[styles.adviceRow, { backgroundColor: theme.surfaceAlt }]}>
                  <Text style={{ fontWeight: '800', color: theme.success, fontSize: 12.5 }}>
                    ✓ Güçlü Yönlerin
                  </Text>
                  {evalResult.strengths.map((s, i) => (
                    <Text key={i} style={[styles.bodyText, { color: theme.text }]}>
                      • {s}
                    </Text>
                  ))}
                </View>
              )}

              <View style={[styles.adviceRow, { backgroundColor: theme.warningSoft }]}>
                <Text style={{ fontWeight: '800', color: theme.warning, fontSize: 12.5 }}>
                  ⚡ Geliştirebileceğin Noktalar
                </Text>
                {evalResult.improvements.map((im, i) => (
                  <Text key={i} style={[styles.bodyText, { color: theme.text }]}>
                    • {im}
                  </Text>
                ))}
              </View>

              <View style={[styles.adviceRow, { backgroundColor: theme.primarySoft }]}>
                <Text style={{ fontWeight: '800', color: theme.primary, fontSize: 12.5 }}>
                  🏆 Örnek Yüksek Puanlı Model Cevap
                </Text>
                <Text style={[styles.bodyText, { color: theme.text, marginTop: 3 }]}>
                  {evalResult.modelAnswer}
                </Text>
              </View>
            </View>
          )}
        </View>
      )}

      {/* --- MODÜL 3: AI İLAN METNİ / PDF ÇÖZÜMLEYİCİ --- */}
      {subTab === 'parser' && (
        <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <Text style={[styles.cardTitle, { color: theme.text }]}>
            Herhangi Bir İlan Metnini Yapıştır → AI Analiz Etsin!
          </Text>
          <Text style={[styles.bodyText, { color: theme.textMuted }]}>
            Küçük bir belediye veya üniversite sitesinde gördüğün karmaşık ilan metnini buraya yapıştır; Baykuş AI tüm şartları çıkarıp profilinle anında karşılaştırsın.
          </Text>

          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Pressable
              onPress={handlePickDocument}
              style={[styles.demoBtn, { flex: 1, backgroundColor: theme.primarySoft, borderColor: theme.primary }]}
            >
              <Ionicons name="document-attach-outline" size={15} color={theme.primary} />
              <Text style={{ fontSize: 12, fontWeight: '800', color: theme.primary }}>
                PDF / TXT Dosya Seç
              </Text>
            </Pressable>
            <Pressable
              onPress={() => {
                setRawText(SAMPLE_MUNICIPALITY_TEXT);
                setUploadedFileName(null);
                setFileError(null);
              }}
              style={[styles.demoBtn, { flex: 1, backgroundColor: theme.accentSoft, borderColor: theme.accent }]}
            >
              <Ionicons name="clipboard-outline" size={15} color={theme.accent} />
              <Text style={{ fontSize: 12, fontWeight: '800', color: theme.accent }}>
                Örnek Belediye İlanı
              </Text>
            </Pressable>
          </View>

          {uploadedFileName && (
            <Text style={{ fontSize: 12, fontWeight: '700', color: theme.primary }}>
              📎 Seçilen dosya: {uploadedFileName}
            </Text>
          )}
          {fileError && (
            <Text style={{ fontSize: 12, fontWeight: '700', color: theme.danger }}>
              ⚠️ {fileError}
            </Text>
          )}

          <TextInput
            value={rawText}
            onChangeText={setRawText}
            placeholder="Resmi ilan PDF veya duyuru metnini buraya yapıştır..."
            placeholderTextColor={theme.textMuted}
            multiline
            style={[
              styles.textArea,
              { minHeight: 115, backgroundColor: theme.bg, borderColor: theme.border, color: theme.text },
            ]}
          />

          <Pressable
            onPress={handleParseText}
            style={[styles.actionBtn, { backgroundColor: theme.primary }]}
          >
            {parseLoading ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <>
                <Ionicons name="scan-outline" size={17} color="#FFFFFF" />
                <Text style={styles.actionBtnText}>İlanı Çözümle & Profilimle Eşleştir</Text>
              </>
            )}
          </Pressable>

          {parsedDraft && (
            <View style={{ gap: 10, marginTop: 6 }}>
              <View
                style={[
                  styles.radarNote,
                  {
                    backgroundColor: parsedDraft.profileVerdict.compatible
                      ? theme.successSoft
                      : theme.warningSoft,
                    borderColor: parsedDraft.profileVerdict.compatible
                      ? theme.success
                      : theme.warning,
                  },
                ]}
              >
                <Text style={{ fontSize: 13, fontWeight: '800', color: theme.text }}>
                  {parsedDraft.profileVerdict.summary}
                </Text>
                {parsedDraft.profileVerdict.warnings.map((w, i) => (
                  <Text key={i} style={{ fontSize: 12, color: theme.danger, fontWeight: '700', marginTop: 3 }}>
                    • {w}
                  </Text>
                ))}
              </View>

              <View style={[styles.adviceRow, { backgroundColor: theme.surfaceAlt }]}>
                <Text style={[styles.bodyText, { color: theme.text }]}>
                  <Text style={{ fontWeight: '800' }}>Kurum:</Text> {parsedDraft.institution}{'\n'}
                  <Text style={{ fontWeight: '800' }}>Statü / Pozisyon:</Text> {parsedDraft.statusType} • {parsedDraft.title}{'\n'}
                  <Text style={{ fontWeight: '800' }}>KPSS & Taban:</Text> {parsedDraft.scoreType} ≥ {parsedDraft.minScore}{'\n'}
                  <Text style={{ fontWeight: '800' }}>Yaş Sınırı:</Text> {parsedDraft.maxAge ? `${parsedDraft.maxAge} yaş` : 'Belirtilmemiş'}{'\n'}
                  <Text style={{ fontWeight: '800' }}>Mülakat:</Text> {parsedDraft.interview ? 'Var' : 'Mülakatsız'}{'\n'}
                  <Text style={{ fontWeight: '800' }}>Nitelik Kodları:</Text> {parsedDraft.qualCodes.join(', ')}{'\n'}
                  <Text style={{ fontWeight: '800' }}>Son Tarih:</Text> {parsedDraft.deadlineHint}{'\n'}
                  <Text style={{ fontWeight: '800' }}>İstenen Belgeler:</Text> {parsedDraft.documents.join(' • ')}
                </Text>
              </View>
            </View>
          )}
        </View>
      )}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  content: {
    padding: 14,
    paddingBottom: 40,
    gap: 12,
  },
  headerCard: {
    borderRadius: 18,
    padding: 15,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  aiIconCircle: {
    width: 42,
    height: 42,
    borderRadius: 13,
    backgroundColor: 'rgba(139, 92, 246, 0.35)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '800',
  },
  headerSub: {
    color: '#CBD5E1',
    fontSize: 12,
    marginTop: 2,
    fontWeight: '600',
  },
  segWrap: {
    flexDirection: 'row',
    borderRadius: 12,
    borderWidth: 1,
    padding: 3,
    gap: 3,
  },
  segBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 9,
    alignItems: 'center',
  },
  segText: {
    fontSize: 12,
  },
  card: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
    gap: 10,
  },
  cardHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: '800',
  },
  subTitle: {
    fontSize: 12,
    fontWeight: '800',
    textTransform: 'uppercase',
    marginTop: 4,
  },
  highlightBox: {
    borderRadius: 12,
    padding: 12,
  },
  highlightText: {
    fontSize: 13,
    fontWeight: '700',
    lineHeight: 19,
  },
  pickCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 11,
    borderRadius: 12,
    borderWidth: 1,
  },
  rankNum: {
    width: 30,
    height: 30,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pickTitle: {
    fontSize: 13,
    fontWeight: '700',
  },
  pickMeta: {
    fontSize: 11.5,
    marginTop: 2,
  },
  adviceRow: {
    borderRadius: 12,
    padding: 11,
    gap: 4,
  },
  radarNote: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 11,
  },
  bodyText: {
    fontSize: 12.5,
    lineHeight: 19,
  },
  chip: {
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
  },
  questionBox: {
    borderRadius: 13,
    borderWidth: 1,
    padding: 12,
    gap: 6,
  },
  questionText: {
    fontSize: 13.5,
    fontWeight: '700',
    lineHeight: 20,
  },
  textArea: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 11,
    minHeight: 92,
    fontSize: 13,
    textAlignVertical: 'top',
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingVertical: 13,
    borderRadius: 13,
  },
  actionBtnText: {
    color: '#FFFFFF',
    fontSize: 13.5,
    fontWeight: '800',
  },
  scoreBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 13,
    borderRadius: 14,
    borderWidth: 1,
  },
  demoBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 9,
    borderRadius: 10,
    borderWidth: 1,
  },
});
