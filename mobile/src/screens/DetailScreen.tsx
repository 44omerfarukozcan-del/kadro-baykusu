import React, { useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import {
  AiAnswerResponse,
  Announcement,
  MatchEvaluation,
  TrackedApplication,
  UserProfile,
} from '../types';
import { ThemePalette } from '../theme';
import { askKadroAiAboutJob } from '../engine/aiEngine';
import { getCommissionQuestionsForAnnouncement } from '../engine/interviewQuestions';
import { getUserScoreForAnnouncement, isProfileBlank } from '../engine/matchingEngine';
import { addAnnouncementToCalendar } from '../services/calendarService';
import { ApplySheetModal } from '../components/ApplySheetModal';

type DetailTab = 'uygunluk' | 'sartlar' | 'belgeler' | 'ai' | 'topluluk';

const TR_MONTHS_SHORT = ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'];

function formatVerifiedAtTr(iso?: string): string {
  if (!iso) return 'Bilinmiyor';
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return iso;
  // Türkiye saati (UTC+3)
  const tr = new Date(dt.getTime() + 3 * 60 * 60 * 1000);
  const day = tr.getUTCDate();
  const mon = TR_MONTHS_SHORT[tr.getUTCMonth()] || '';
  const year = tr.getUTCFullYear();
  const hh = String(tr.getUTCHours()).padStart(2, '0');
  const mm = String(tr.getUTCMinutes()).padStart(2, '0');
  return `${day} ${mon} ${year}, ${hh}:${mm}`;
}

interface DetailScreenProps {
  announcement: Announcement;
  evaluation: MatchEvaluation;
  profile: UserProfile;
  trackedApp?: TrackedApplication;
  isSaved: boolean;
  isInPreferences: boolean;
  theme: ThemePalette;
  onBack: () => void;
  onToggleSave: () => void;
  onTogglePreference: () => void;
  onToggleDocCheck: (docId: string) => void;
  onMarkApplied: () => void;
  onContributePoolScore: (score: number) => void;
  onAddCommunityNote: (text: string, category: 'mulakat' | 'kurum' | 'evrak') => void;
  onLaunchInterviewSim: (announcementId: string) => void;
  onOpenKeyboardTest?: () => void;
  onOpenProfile?: () => void;
}

export const DetailScreen: React.FC<DetailScreenProps> = ({
  announcement,
  evaluation,
  profile,
  trackedApp,
  isSaved,
  isInPreferences,
  theme,
  onBack,
  onToggleSave,
  onTogglePreference,
  onToggleDocCheck,
  onMarkApplied,
  onContributePoolScore,
  onAddCommunityNote,
  onLaunchInterviewSim,
  onOpenKeyboardTest,
  onOpenProfile,
}) => {
  const [subTab, setSubTab] = useState<DetailTab>('uygunluk');
  const [applyModalVisible, setApplyModalVisible] = useState(false);
  const [calendarFeedback, setCalendarFeedback] = useState<string | null>(null);

  // AI Soru-Cevap durumu
  const [aiInput, setAiInput] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiMessages, setAiMessages] = useState<Array<{ q: string; res: AiAnswerResponse }>>([]);

  // Puan havuzuna katkı durumu
  const [poolContributed, setPoolContributed] = useState(false);

  // Topluluk not ekleme durumu
  const [noteInput, setNoteInput] = useState('');
  const [noteCategory, setNoteCategory] = useState<'mulakat' | 'kurum' | 'evrak'>('kurum');

  const checkedDocIds = trackedApp?.checkedDocIds || [];
  const readyDocCount = announcement.documents.filter((d) => checkedDocIds.includes(d.id)).length;
  const userScore = getUserScoreForAnnouncement(profile, announcement);

  const handleAskAi = async (questionText: string) => {
    const clean = questionText.trim();
    if (!clean || aiLoading) return;
    setAiLoading(true);
    setAiInput('');
    const res = await askKadroAiAboutJob(announcement, profile, evaluation, clean);
    setAiMessages((prev) => [{ q: clean, res }, ...prev]);
    setAiLoading(false);
  };

  const quickQuestions = [
    'Bu ilana başvurabilir miyim, eksik şartım var mı?',
    ...(announcement.needs6225 ? ['Transkriptteki bilgisayar dersi 6225 yerine geçer mi?'] : []),
    announcement.interview
      ? 'Mülakat süreci ve çağrı sayısı nasıl?'
      : 'Bu alımda mülakat var mı, sıralama nasıl yapılır?',
    ...(announcement.statusCode === '4b'
      ? ['4/B 1 yıl bekleme cezası burada geçerli mi?']
      : ['Maaş, özlük hakları ve çalışma şartları nasıl?']),
    'Hangi belgeleri e-Devlet üzerinden hazırlamalıyım?',
  ];

  const handlePostNote = () => {
    if (noteInput.trim().length < 8) return;
    onAddCommunityNote(noteInput.trim(), noteCategory);
    setNoteInput('');
  };

  const tabItems: Array<{ key: DetailTab; label: string }> = [
    { key: 'uygunluk', label: 'Uygunluk & Şans' },
    { key: 'sartlar', label: 'Tüm Şartlar' },
    { key: 'belgeler', label: `Belgeler (${readyDocCount}/${announcement.documents.length})` },
    { key: 'ai', label: '✨ AI Sor' },
    { key: 'topluluk', label: `Mülakat/Kurum (${announcement.communityNotes.length})` },
  ];

  return (
    <View style={[styles.root, { backgroundColor: theme.bg }]}>
      {/* Sabit Üst Başlık Barı */}
      <View style={[styles.topBar, { backgroundColor: theme.surface, borderBottomColor: theme.border }]}>
        <Pressable onPress={onBack} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={20} color={theme.text} />
          <Text style={[styles.backText, { color: theme.text }]}>İlanlar</Text>
        </Pressable>
        <View style={styles.topRight}>
          <View style={[styles.verifiedPill, { backgroundColor: theme.successSoft }]}>
            <Ionicons name="shield-checkmark" size={13} color={theme.success} />
            <Text style={[styles.verifiedText, { color: theme.success }]}>Resmi Kaynak</Text>
          </View>
          <Pressable
            onPress={onTogglePreference}
            style={[
              styles.iconAction,
              { backgroundColor: isInPreferences ? theme.accentSoft : theme.surfaceAlt },
            ]}
            accessibilityLabel="Hedef / Tercih Listesine Ekle"
          >
            <Ionicons
              name={isInPreferences ? 'list-circle' : 'list-circle-outline'}
              size={19}
              color={isInPreferences ? theme.accent : theme.textMuted}
            />
          </Pressable>
          <Pressable
            onPress={onToggleSave}
            style={[styles.iconAction, { backgroundColor: theme.surfaceAlt }]}
          >
            <Ionicons
              name={isSaved ? 'bookmark' : 'bookmark-outline'}
              size={18}
              color={isSaved ? theme.primary : theme.textMuted}
            />
          </Pressable>
        </View>
      </View>

      {/* Kaydırılabilir Detay İçeriği */}
      <ScrollView contentContainerStyle={styles.scrollBody} showsVerticalScrollIndicator={false}>
        {/* İlan Kimlik Başlığı */}
        <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <Text style={[styles.instLabel, { color: theme.primary }]}>
            {announcement.institution} • {announcement.positionCode}
          </Text>
          <Text style={[styles.jobTitle, { color: theme.text }]}>{announcement.title}</Text>

          {/* Resmî Kaynak & Son Doğrulama Şeridi */}
          <View
            style={[
              styles.sourceVerifyBox,
              { backgroundColor: theme.surfaceAlt, borderColor: theme.border },
            ]}
          >
            <View style={styles.sourceVerifyRow}>
              <Ionicons name="shield-checkmark" size={14} color={theme.success} />
              <Text style={[styles.sourceVerifyText, { color: theme.text }]}>
                <Text style={{ fontWeight: '800' }}>Resmî Kaynak: </Text>
                {announcement.sourceLabel} ({announcement.sourceDomain})
              </Text>
            </View>
            <View style={styles.sourceVerifyRow}>
              <Ionicons name="time-outline" size={14} color={theme.primary} />
              <Text style={[styles.sourceVerifyText, { color: theme.textMuted }]}>
                <Text style={{ fontWeight: '700', color: theme.text }}>Son Doğrulama: </Text>
                {formatVerifiedAtTr(announcement.verifiedAtIso)}
              </Text>
            </View>
            {Boolean(announcement.amendmentNote) && (
              <Text style={[styles.sourceMeta, { color: theme.textMuted }]}>
                {announcement.amendmentNote}
              </Text>
            )}
          </View>

          {/* 30 Saniyelik Özet Kutuları */}
          <View style={styles.summaryGrid}>
            <View style={[styles.metricBox, { backgroundColor: theme.surfaceAlt }]}>
              <Text style={[styles.metricLabel, { color: theme.textMuted }]}>Son Başvuru</Text>
              <Text
                style={[
                  styles.metricVal,
                  { color: evaluation.isUrgent48h ? theme.danger : theme.text },
                ]}
              >
                {announcement.deadlineDate} ({evaluation.daysLeft}g)
              </Text>
            </View>
            <View style={[styles.metricBox, { backgroundColor: theme.surfaceAlt }]}>
              <Text style={[styles.metricLabel, { color: theme.textMuted }]}>Tahmini Net Maaş</Text>
              <Text style={[styles.metricVal, { color: theme.text }]}>
                {announcement.salaryMinNet.toLocaleString('tr-TR')}–
                {announcement.salaryMaxNet.toLocaleString('tr-TR')} ₺
              </Text>
            </View>
            <View style={[styles.metricBox, { backgroundColor: theme.surfaceAlt }]}>
              <Text style={[styles.metricLabel, { color: theme.textMuted }]}>Kadro & Mülakat</Text>
              <Text style={[styles.metricVal, { color: theme.text }]}>
                {announcement.quota} Kişi •{' '}
                {announcement.interview
                  ? `${announcement.interviewMultiplier}x Mülakat`
                  : 'Mülakatsız'}
              </Text>
            </View>
            <View style={[styles.metricBox, { backgroundColor: theme.surfaceAlt }]}>
              <Text style={[styles.metricLabel, { color: theme.textMuted }]}>Statü & Şehir</Text>
              <Text style={[styles.metricVal, { color: theme.text }]} numberOfLines={1}>
                {announcement.statusType} • {announcement.cities[0]}
                {announcement.cities.length > 1 ? ` +${announcement.cities.length - 1}` : ''}
              </Text>
            </View>
          </View>

          {/* Tek Tık Takvime Ekle & Adliye Klavye Testi Kısayolu */}
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 4 }}>
            <Pressable
              onPress={async () => {
                const msg = await addAnnouncementToCalendar(announcement);
                setCalendarFeedback(msg);
                setTimeout(() => setCalendarFeedback(null), 3200);
              }}
              style={[
                styles.smallTag,
                {
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 5,
                  paddingHorizontal: 11,
                  paddingVertical: 7,
                  backgroundColor: theme.primarySoft,
                },
              ]}
            >
              <Ionicons name="calendar-outline" size={14} color={theme.primary} />
              <Text style={{ fontSize: 12, fontWeight: '800', color: theme.primary }}>
                {calendarFeedback || 'Takvime Ekle (48s Alarmlı)'}
              </Text>
            </Pressable>

            {/* Doğrudan Resmî PDF / İlan Sayfası */}
            {Boolean(announcement.officialPdfUrl) && (
              <Pressable
                onPress={() => Linking.openURL(announcement.officialPdfUrl)}
                style={[
                  styles.smallTag,
                  {
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 5,
                    paddingHorizontal: 11,
                    paddingVertical: 7,
                    backgroundColor: theme.successSoft,
                  },
                ]}
              >
                <Ionicons name="document-text-outline" size={14} color={theme.success} />
                <Text style={{ fontSize: 12, fontWeight: '800', color: theme.success }}>
                  Resmî İlan Metni (PDF)
                </Text>
              </Pressable>
            )}

            {/* Mülakatlı Alımlarda Tek Tıkla Mülakat Simülasyonu */}
            {announcement.interview && (
              <Pressable
                onPress={() => onLaunchInterviewSim(announcement.id)}
                style={[
                  styles.smallTag,
                  {
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 5,
                    paddingHorizontal: 11,
                    paddingVertical: 7,
                    backgroundColor: theme.goldSoft,
                  },
                ]}
              >
                <Ionicons name="mic-outline" size={14} color={theme.goldText} />
                <Text style={{ fontSize: 12, fontWeight: '800', color: theme.goldText }}>
                  Mülakata Hazırlan
                </Text>
              </Pressable>
            )}

            {(announcement.title.toLocaleLowerCase('tr-TR').includes('zabıt katib') ||
              announcement.institutionCategory === 'adliye' ||
              announcement.title.toLocaleLowerCase('tr-TR').includes('büro') ||
              announcement.title.toLocaleLowerCase('tr-TR').includes('veri hazırlama')) &&
              onOpenKeyboardTest && (
                <Pressable
                  onPress={onOpenKeyboardTest}
                  style={[
                    styles.smallTag,
                    {
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 5,
                      paddingHorizontal: 11,
                      paddingVertical: 7,
                      backgroundColor: theme.purpleSoft,
                    },
                  ]}
                >
                  <Ionicons name="keypad-outline" size={14} color={theme.purple} />
                  <Text style={{ fontSize: 12, fontWeight: '800', color: theme.purple }}>
                    ⌨️ 3 Dk Klavye Testi
                  </Text>
                </Pressable>
              )}
          </View>
        </View>

        {/* Mevzuat Kalkanı Uyarıları */}
        {evaluation.penalty4BWarning && (
          <View style={[styles.shieldBox, { backgroundColor: theme.dangerSoft, borderColor: theme.danger }]}>
            <Ionicons name="shield-half" size={18} color={theme.danger} />
            <Text style={[styles.shieldText, { color: theme.danger }]}>
              {evaluation.penalty4BWarning}
            </Text>
          </View>
        )}
        {evaluation.centralAtamaWarning && (
          <View style={[styles.shieldBox, { backgroundColor: theme.dangerSoft, borderColor: theme.danger }]}>
            <Ionicons name="alert-circle" size={18} color={theme.danger} />
            <Text style={[styles.shieldText, { color: theme.danger }]}>
              {evaluation.centralAtamaWarning}
            </Text>
          </View>
        )}

        {/* Detay Alt Sekmeleri */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.subTabsRow}
        >
          {tabItems.map((t) => {
            const active = subTab === t.key;
            return (
              <Pressable
                key={t.key}
                onPress={() => setSubTab(t.key)}
                style={[
                  styles.subTabBtn,
                  {
                    backgroundColor: active ? theme.primary : theme.surface,
                    borderColor: active ? theme.primary : theme.border,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.subTabText,
                    { color: active ? theme.primaryText : theme.textMuted },
                  ]}
                >
                  {t.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {/* --- ALT SEKME 1: UYGUNLUK MATRİSİ & ATANMA ŞANSI --- */}
        {subTab === 'uygunluk' && (
          <View style={{ gap: 12 }}>
            {isProfileBlank(profile) && (
              <View
                style={[
                  styles.shieldBox,
                  {
                    backgroundColor: theme.navy,
                    borderColor: 'rgba(245, 183, 0, 0.45)',
                    flexDirection: 'column',
                    gap: 8,
                  },
                ]}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7 }}>
                  <Ionicons name="person-add-outline" size={18} color="#FFD966" />
                  <Text style={{ fontSize: 13.5, fontWeight: '800', color: '#FFFFFF', flex: 1 }}>
                    Profil bilgilerin henüz boş
                  </Text>
                </View>
                <Text style={{ fontSize: 12, color: 'rgba(255,255,255,0.85)', lineHeight: 17 }}>
                  Bu ilana başvurup başvuramayacağını milimetrik hesaplayabilmemiz için eğitim düzeyini, bölümünü, KPSS puanını ve doğum tarihini gir.
                </Text>
                {onOpenProfile && (
                  <Pressable
                    onPress={onOpenProfile}
                    style={{
                      alignSelf: 'flex-start',
                      backgroundColor: '#FFD966',
                      paddingHorizontal: 13,
                      paddingVertical: 8,
                      borderRadius: 999,
                    }}
                  >
                    <Text style={{ color: '#0B2545', fontSize: 12.5, fontWeight: '900' }}>
                      Bilgilerimi Gir →
                    </Text>
                  </Pressable>
                )}
              </View>
            )}

            <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
              <View style={styles.sectionHead}>
                <Text style={[styles.sectionTitle, { color: theme.text, flex: 1 }]}>
                  3 Renkli Şart Uygunluk Matrisi
                </Text>
                <Text
                  style={[
                    styles.matchScoreText,
                    {
                      color: isProfileBlank(profile)
                        ? theme.textMuted
                        : evaluation.failCount > 0
                          ? theme.danger
                          : evaluation.warnCount > 0
                            ? theme.warning
                            : theme.success,
                    },
                  ]}
                >
                  {isProfileBlank(profile)
                    ? 'Profil Gerekli'
                    : evaluation.failCount === 0 && evaluation.warnCount > 0
                      ? `Ön Uyum: %${evaluation.matchPercentage} (${evaluation.warnCount} kontrol)`
                      : `Uyum: %${evaluation.matchPercentage}`}
                </Text>
              </View>

              <View style={{ gap: 8 }}>
                {evaluation.checks.map((c) => {
                  const tone =
                    c.status === 'pass'
                      ? { bg: theme.successSoft, fg: theme.success, icon: 'checkmark-circle' as const }
                      : c.status === 'warn'
                        ? { bg: theme.warningSoft, fg: theme.warning, icon: 'alert-circle' as const }
                        : { bg: theme.dangerSoft, fg: theme.danger, icon: 'close-circle' as const };
                  return (
                    <View
                      key={c.id}
                      style={[styles.checkCard, { backgroundColor: tone.bg, borderColor: tone.fg }]}
                    >
                      <View style={styles.checkHead}>
                        <Ionicons name={tone.icon} size={16} color={tone.fg} />
                        <Text style={[styles.checkLabel, { color: tone.fg }]}>{c.label}</Text>
                      </View>
                      <Text style={[styles.checkDetail, { color: theme.text }]}>{c.detail}</Text>
                      {c.actionTip && (
                        <Text style={[styles.checkTip, { color: theme.textMuted }]}>
                          💡 İpucu: {c.actionTip}
                        </Text>
                      )}
                    </View>
                  );
                })}
              </View>
            </View>

            {/* Atanma Şansı, Geçmiş Kapanışlar & Anonim Puan Havuzu */}
            <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
              <View style={styles.sectionHead}>
                <Text style={[styles.sectionTitle, { color: theme.text }]}>
                  Atanma Şansı & Puan Havuzu Radarı
                </Text>
                <View style={[styles.smallTag, { backgroundColor: theme.primarySoft }]}>
                  <Text style={{ color: theme.primary, fontSize: 11, fontWeight: '800' }}>
                    {announcement.isEkpss ? 'Sadece EKPSS' : 'Normal KPSS'}
                  </Text>
                </View>
              </View>

              <Text style={[styles.bodyText, { color: theme.text }]}>
                {evaluation.chance.explanation}
              </Text>

              {/* Geçmiş Dönem Taban Puanları */}
              {announcement.historicalCutoffs.length > 0 && (
                <View style={{ gap: 6, marginTop: 6 }}>
                  <Text style={[styles.subHeading, { color: theme.textMuted }]}>
                    Geçmiş Dönem Kapanış Puanları (Normal / EKPSS Ayrı)
                  </Text>
                  {announcement.historicalCutoffs.map((h) => {
                    const widthPct = Math.min(100, Math.max(20, ((h.minScore - 50) / 50) * 100));
                    return (
                      <View key={h.term} style={styles.barRow}>
                        <Text style={[styles.barLabel, { color: theme.text }]}>{h.term}</Text>
                        <View style={[styles.barTrack, { backgroundColor: theme.surfaceAlt }]}>
                          <View
                            style={[
                              styles.barFill,
                              { width: `${widthPct}%`, backgroundColor: theme.primary },
                            ]}
                          />
                        </View>
                        <Text style={[styles.barNum, { color: theme.text }]}>
                          {h.minScore.toFixed(1)}
                        </Text>
                      </View>
                    );
                  })}
                </View>
              )}

              {/* Canlı Anonim Puan Havuzuna Katıl */}
              {announcement.scoreType !== 'KPSS_SIZ' && userScore > 0 && (
                <View style={[styles.poolBox, { backgroundColor: theme.surfaceAlt }]}>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.poolTitle, { color: theme.text }]}>
                      {announcement.poolScores.length < 3
                        ? `Anonim Aday Havuzu (Yeterli veri yok: ${announcement.poolScores.length}/3)`
                        : `Anonim Aday Havuzu (${announcement.poolScores.length} aday)`}
                    </Text>
                    <Text style={[styles.poolSub, { color: theme.textMuted }]}>
                      Puanını ({announcement.scoreType}: {userScore.toFixed(2)}) anonim ekleyerek rekabet sıralamasının oluşmasına katkı sağla.
                    </Text>
                  </View>
                  <Pressable
                    disabled={poolContributed}
                    onPress={() => {
                      onContributePoolScore(userScore);
                      setPoolContributed(true);
                    }}
                    style={[
                      styles.poolBtn,
                      { backgroundColor: poolContributed ? theme.success : theme.primary },
                    ]}
                  >
                    <Text style={{ color: '#FFFFFF', fontSize: 12, fontWeight: '800' }}>
                      {poolContributed ? '✓ Eklendi' : 'Puanımı Ekle'}
                    </Text>
                  </Pressable>
                </View>
              )}
            </View>
          </View>
        )}

        {/* --- ALT SEKME 2: TÜM İLAN AÇIKLAMALARI & ŞARTLAR --- */}
        {subTab === 'sartlar' && (
          <View style={{ gap: 12 }}>
            <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
              <Text style={[styles.sectionTitle, { color: theme.text }]}>İlan Açıklaması</Text>
              <Text style={[styles.bodyText, { color: theme.text }]}>
                {announcement.fullDescription}
              </Text>
              <View style={[styles.metaStrip, { backgroundColor: theme.surfaceAlt }]}>
                <Text style={[styles.metaStripText, { color: theme.textMuted }]}>
                  Çalışma Düzeni: {announcement.workMode}
                </Text>
                <Text style={[styles.metaStripText, { color: theme.textMuted }]}>
                  Şehirler: {announcement.cities.join(', ')}
                </Text>
                <Text style={[styles.metaStripText, { color: theme.textMuted }]}>
                  Nitelik Kodları: {announcement.qualCodes.join(' • ')}
                </Text>
                <Text style={[styles.metaStripText, { color: theme.textMuted }]}>
                  Maaş Notu: {announcement.salaryNote}
                </Text>
              </View>
            </View>

            <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
              <Text style={[styles.sectionTitle, { color: theme.text }]}>Genel Şartlar (657 DMK)</Text>
              {announcement.generalConditions.map((g, idx) => (
                <View key={idx} style={styles.bulletRow}>
                  <Text style={{ color: theme.primary, fontWeight: '800' }}>•</Text>
                  <Text style={[styles.bodyText, { color: theme.text, flex: 1 }]}>{g}</Text>
                </View>
              ))}
            </View>

            <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
              <Text style={[styles.sectionTitle, { color: theme.text }]}>
                Özel Şartlar & Nitelikler
              </Text>
              {announcement.specialConditions.map((s, idx) => (
                <View key={idx} style={styles.bulletRow}>
                  <Text style={{ color: theme.accent, fontWeight: '800' }}>•</Text>
                  <Text style={[styles.bodyText, { color: theme.text, flex: 1 }]}>{s}</Text>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* --- ALT SEKME 3: BELGE CHECKLIST & KARİYER KAPISI HATA ÇÖZÜCÜ --- */}
        {subTab === 'belgeler' && (
          <View style={{ gap: 12 }}>
            <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
              <View style={styles.sectionHead}>
                <Text style={[styles.sectionTitle, { color: theme.text }]}>
                  İstenen Belgeler & e-Devlet Yol Tarifi
                </Text>
                <Text style={{ color: theme.success, fontWeight: '800', fontSize: 12.5 }}>
                  {readyDocCount}/{announcement.documents.length} Hazır
                </Text>
              </View>

              <View style={[styles.progressTrack, { backgroundColor: theme.surfaceAlt }]}>
                <View
                  style={[
                    styles.progressFill,
                    {
                      backgroundColor: theme.success,
                      width: `${Math.round((readyDocCount / Math.max(1, announcement.documents.length)) * 100)}%`,
                    },
                  ]}
                />
              </View>

              {announcement.documents.map((doc) => {
                const checked = checkedDocIds.includes(doc.id);
                return (
                  <Pressable
                    key={doc.id}
                    onPress={() => onToggleDocCheck(doc.id)}
                    style={[
                      styles.docCheckRow,
                      {
                        backgroundColor: checked ? theme.successSoft : theme.surfaceAlt,
                        borderColor: checked ? theme.success : theme.border,
                      },
                    ]}
                  >
                    <Ionicons
                      name={checked ? 'checkbox' : 'square-outline'}
                      size={20}
                      color={checked ? theme.success : theme.textMuted}
                    />
                    <View style={{ flex: 1 }}>
                      <Text
                        style={[
                          styles.docName,
                          {
                            color: theme.text,
                            textDecorationLine: checked ? 'line-through' : 'none',
                          },
                        ]}
                      >
                        {doc.name}
                      </Text>
                      <Text style={[styles.docPath, { color: theme.textMuted }]}>
                        📍 {doc.edevletPath}
                      </Text>
                    </View>
                  </Pressable>
                );
              })}
            </View>

            {/* Kariyer Kapısı Hata Çözücü */}
            <View style={[styles.card, { backgroundColor: theme.primarySoft, borderColor: theme.primary }]}>
              <Text style={[styles.sectionTitle, { color: theme.primary }]}>
                🛠️ Kariyer Kapısı / ÖSYM Hata Çözücü
              </Text>
              <Text style={[styles.bodyText, { color: theme.text }]}>
                • <Text style={{ fontWeight: '700' }}>"KPSS puanınız bulunamadı" hatası:</Text> Kariyer Kapısı &gt; Bilgilerim &gt; Sınav Bilgileri sekmesinden <Text style={{ fontWeight: '700' }}>ÖSYM'den Yenile</Text> butonuna basın.{'\n'}
                • <Text style={{ fontWeight: '700' }}>Mezuniyet / Öğrencilik çakışması:</Text> YÖKSİS verisi güncel değilse e-Devlet barkodlu mezuniyet belgesini PDF olarak manuel yükleyin.{'\n'}
                • <Text style={{ fontWeight: '700' }}>Son gün donması:</Text> Başvurular son gün 18:00'den sonra yoğunluktan kilitlenebilir; en geç 48 saat önce tamamlayın.
              </Text>
            </View>
          </View>
        )}

        {/* --- ALT SEKME 4: AI "BU İLANA SOR" ASİSTANI --- */}
        {subTab === 'ai' && (
          <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <View style={styles.sectionHead}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Image
                  source={require('../../assets/owl-mascot.png')}
                  style={{ width: 28, height: 28, borderRadius: 14, borderWidth: 1.5, borderColor: '#F5B700' }}
                />
                <Text style={[styles.sectionTitle, { color: theme.text }]}>
                  Baykuş AI — Bu İlana Sor
                </Text>
              </View>
              <Text style={{ fontSize: 11, fontWeight: '800', color: theme.goldText }}>
                İlan maddesine göre
              </Text>
            </View>
            <Text style={[styles.bodyText, { color: theme.textMuted }]}>
              Uzun kılavuzu tek tek okumakla uğraşma; merak ettiğini sor, ilanın ilgili maddesine bakıp kısa ve net cevaplayalım.
            </Text>

            {/* Hızlı Sorular */}
            <View style={{ gap: 6, marginTop: 4 }}>
              {quickQuestions.map((q) => (
                <Pressable
                  key={q}
                  onPress={() => handleAskAi(q)}
                  style={[styles.quickQBtn, { backgroundColor: theme.surfaceAlt, borderColor: theme.border }]}
                >
                  <Ionicons name="chatbubble-ellipses-outline" size={14} color={theme.primary} />
                  <Text style={[styles.quickQText, { color: theme.text }]}>{q}</Text>
                </Pressable>
              ))}
            </View>

            {/* Özel Soru Girişi */}
            <View style={styles.aiInputRow}>
              <TextInput
                value={aiInput}
                onChangeText={setAiInput}
                placeholder="Örn: AÖF işletme başvurabilir mi? Maaş ne kadar?"
                placeholderTextColor={theme.textMuted}
                style={[
                  styles.aiInput,
                  { backgroundColor: theme.bg, borderColor: theme.border, color: theme.text },
                ]}
                onSubmitEditing={() => handleAskAi(aiInput)}
              />
              <Pressable
                onPress={() => handleAskAi(aiInput)}
                style={[styles.aiSendBtn, { backgroundColor: theme.primary }]}
              >
                {aiLoading ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Ionicons name="send" size={16} color="#FFFFFF" />
                )}
              </Pressable>
            </View>

            {/* AI Yanıt Geçmişi */}
            {aiMessages.map((m, idx) => (
              <View
                key={idx}
                style={[
                  styles.aiBubble,
                  { backgroundColor: theme.goldSoft, borderColor: theme.gold },
                ]}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 4 }}>
                  <Image
                    source={require('../../assets/owl-mascot.png')}
                    style={{ width: 20, height: 20, borderRadius: 10 }}
                  />
                  <Text style={[styles.aiQuestion, { color: theme.goldText, marginBottom: 0 }]}>
                    Soru: {m.q}
                  </Text>
                </View>
                <Text style={[styles.aiAnswer, { color: theme.text }]}>{m.res.answer}</Text>
                {m.res.citations.length > 0 && (
                  <Text style={[styles.aiCitation, { color: theme.textMuted }]}>
                    Kaynak: {m.res.citations.join(' • ')}
                  </Text>
                )}
              </View>
            ))}
          </View>
        )}

        {/* --- ALT SEKME 5: KURUM & MÜLAKAT TECRÜBE ODASI --- */}
        {subTab === 'topluluk' && (
          <View style={{ gap: 12 }}>
            <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
              <View style={styles.sectionHead}>
                <Text style={[styles.sectionTitle, { color: theme.text }]}>
                  Kurum Yaşam & İmkan Kartı
                </Text>
                <Text style={{ fontWeight: '800', color: theme.warning }}>
                  ★ {announcement.institutionRating.toFixed(1)} / 5
                </Text>
              </View>
              <View style={styles.perksWrap}>
                {announcement.perks.map((p) => (
                  <View key={p} style={[styles.perkPill, { backgroundColor: theme.successSoft }]}>
                    <Text style={{ color: theme.success, fontSize: 12, fontWeight: '700' }}>
                      ✓ {p}
                    </Text>
                  </View>
                ))}
              </View>
            </View>

            {/* Örnek Mülakat Soruları & AI Simülatör Geçişi */}
            <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
              <Text style={[styles.sectionTitle, { color: theme.text }]}>
                Önceki Dönem Mülakat Soruları
              </Text>
              {getCommissionQuestionsForAnnouncement(announcement)
                .slice(0, 4)
                .map((sq, idx) => (
                  <Text key={idx} style={[styles.bodyText, { color: theme.text }]}>
                    {idx + 1}. {sq}
                  </Text>
                ))}
              {announcement.interview && (
                <Pressable
                  onPress={() => onLaunchInterviewSim(announcement.id)}
                  style={[styles.simCtaBtn, { backgroundColor: theme.purple }]}
                >
                  <Ionicons name="mic-outline" size={16} color="#FFFFFF" />
                  <Text style={{ color: '#FFFFFF', fontWeight: '800', fontSize: 13 }}>
                    Baykuş AI Mülakat Simülatöründe Prova Yap →
                  </Text>
                </Pressable>
              )}
            </View>

            {/* Aday Tecrübe Notları */}
            <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
              <Text style={[styles.sectionTitle, { color: theme.text }]}>
                Temiz Aday Odası (Reklamsız & Moderasyonlu)
              </Text>
              {announcement.communityNotes.map((n) => (
                <View
                  key={n.id}
                  style={[styles.noteCard, { backgroundColor: theme.surfaceAlt, borderColor: theme.border }]}
                >
                  <View style={styles.noteHeader}>
                    <Text style={[styles.noteAuthor, { color: theme.primary }]}>
                      {n.author} • {n.verifiedRole}
                    </Text>
                    <Text style={{ fontSize: 11, color: theme.textMuted }}>{n.date}</Text>
                  </View>
                  <Text style={[styles.bodyText, { color: theme.text }]}>{n.text}</Text>
                </View>
              ))}

              {/* Yeni Not Paylaş */}
              <View style={styles.addNoteWrap}>
                <View style={styles.catRow}>
                  {(['kurum', 'mulakat', 'evrak'] as const).map((cat) => (
                    <Pressable
                      key={cat}
                      onPress={() => setNoteCategory(cat)}
                      style={[
                        styles.catChip,
                        {
                          backgroundColor: noteCategory === cat ? theme.primary : theme.surfaceAlt,
                        },
                      ]}
                    >
                      <Text
                        style={{
                          fontSize: 11.5,
                          fontWeight: '700',
                          color: noteCategory === cat ? '#FFFFFF' : theme.textMuted,
                        }}
                      >
                        {cat === 'kurum' ? 'Kurum Notu' : cat === 'mulakat' ? 'Mülakat' : 'Evrak'}
                      </Text>
                    </Pressable>
                  ))}
                </View>
                <TextInput
                  value={noteInput}
                  onChangeText={setNoteInput}
                  placeholder="Diğer adaylara faydalı olacak tecrübeni veya sorunu paylaş..."
                  placeholderTextColor={theme.textMuted}
                  multiline
                  style={[
                    styles.noteInput,
                    { backgroundColor: theme.bg, borderColor: theme.border, color: theme.text },
                  ]}
                />
                <Pressable
                  onPress={handlePostNote}
                  style={[styles.postNoteBtn, { backgroundColor: theme.accent }]}
                >
                  <Text style={{ color: '#FFFFFF', fontWeight: '800', fontSize: 12.5 }}>
                    Tecrübe Paylaş
                  </Text>
                </Pressable>
              </View>
            </View>
          </View>
        )}
      </ScrollView>

      {/* SABİT ALT BAR: DOĞRUDAN RESMİ SAYFADA BAŞVUR */}
      <View style={[styles.stickyFooter, { backgroundColor: theme.surface, borderTopColor: theme.border }]}>
        <View style={{ flex: 1 }}>
          <Text style={[styles.stickyChannel, { color: theme.text }]} numberOfLines={1}>
            {announcement.sourceLabel}
          </Text>
          <Text style={[styles.stickySub, { color: theme.textMuted }]} numberOfLines={1}>
            {isProfileBlank(profile)
              ? 'Profilini girince uygunluk hesaplanır • Doğrudan resmî başvuru'
              : evaluation.failCount === 0
                ? evaluation.warnCount > 0
                  ? `Temel şartlar uyuyor • ${evaluation.warnCount} maddeyi PDF’ten doğrula`
                  : 'Profilinle uyumlu • Doğrudan resmî başvuru'
                : `${evaluation.failCount} şart eksik • Resmî metni kontrol et`}
          </Text>
        </View>
        <Pressable
          onPress={() => setApplyModalVisible(true)}
          style={[styles.applyBtn, { backgroundColor: theme.primary }]}
        >
          <Text style={[styles.applyBtnText, { color: theme.primaryText }]}>Başvur →</Text>
        </Pressable>
      </View>

      {/* Resmi Başvuru Ön Kontrol & Doğrudan Yönlendirme Modalı */}
      <ApplySheetModal
        visible={applyModalVisible}
        announcement={announcement}
        evaluation={evaluation}
        readyDocCount={readyDocCount}
        isAlreadyTracked={Boolean(trackedApp)}
        theme={theme}
        onClose={() => setApplyModalVisible(false)}
        onMarkApplied={() => {
          setApplyModalVisible(false);
          onMarkApplied();
        }}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  backText: {
    fontSize: 14,
    fontWeight: '700',
  },
  topRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  verifiedPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
  },
  verifiedText: {
    fontSize: 11.5,
    fontWeight: '800',
  },
  iconAction: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollBody: {
    padding: 14,
    paddingBottom: 28,
    gap: 12,
  },
  card: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
    gap: 10,
  },
  instLabel: {
    fontSize: 12,
    fontWeight: '800',
  },
  jobTitle: {
    fontSize: 18,
    fontWeight: '800',
    lineHeight: 24,
  },
  sourceMeta: {
    fontSize: 11.5,
    lineHeight: 16,
  },
  sourceVerifyBox: {
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 11,
    paddingVertical: 9,
    gap: 5,
  },
  sourceVerifyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  sourceVerifyText: {
    fontSize: 12,
    lineHeight: 17,
    flex: 1,
  },
  summaryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 4,
  },
  metricBox: {
    width: '48.5%',
    borderRadius: 12,
    padding: 10,
    gap: 3,
  },
  metricLabel: {
    fontSize: 11,
    fontWeight: '600',
  },
  metricVal: {
    fontSize: 12.5,
    fontWeight: '800',
  },
  shieldBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
  },
  shieldText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '700',
    lineHeight: 18,
  },
  subTabsRow: {
    gap: 7,
    paddingVertical: 2,
  },
  subTabBtn: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 11,
    borderWidth: 1,
  },
  subTabText: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  sectionHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  sectionTitle: {
    fontSize: 14.5,
    fontWeight: '800',
  },
  matchScoreText: {
    fontSize: 13.5,
    fontWeight: '800',
  },
  checkCard: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 10,
    gap: 4,
  },
  checkHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  checkLabel: {
    fontSize: 13,
    fontWeight: '800',
  },
  checkDetail: {
    fontSize: 12.5,
    lineHeight: 18,
  },
  checkTip: {
    fontSize: 11.5,
    lineHeight: 16,
    marginTop: 2,
  },
  smallTag: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  bodyText: {
    fontSize: 13,
    lineHeight: 19,
  },
  subHeading: {
    fontSize: 12,
    fontWeight: '700',
  },
  barRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  barLabel: {
    width: 68,
    fontSize: 12,
    fontWeight: '700',
  },
  barTrack: {
    flex: 1,
    height: 10,
    borderRadius: 6,
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
    borderRadius: 6,
  },
  barNum: {
    width: 38,
    textAlign: 'right',
    fontSize: 12,
    fontWeight: '800',
  },
  poolBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 11,
    borderRadius: 12,
    marginTop: 6,
  },
  poolTitle: {
    fontSize: 12.5,
    fontWeight: '800',
  },
  poolSub: {
    fontSize: 11.5,
    marginTop: 2,
    lineHeight: 16,
  },
  poolBtn: {
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 10,
  },
  metaStrip: {
    borderRadius: 11,
    padding: 10,
    gap: 4,
  },
  metaStripText: {
    fontSize: 12,
    fontWeight: '600',
  },
  bulletRow: {
    flexDirection: 'row',
    gap: 7,
    alignItems: 'flex-start',
  },
  progressTrack: {
    height: 8,
    borderRadius: 999,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 999,
  },
  docCheckRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    padding: 11,
    borderRadius: 12,
    borderWidth: 1,
  },
  docName: {
    fontSize: 13,
    fontWeight: '700',
  },
  docPath: {
    fontSize: 11.5,
    marginTop: 3,
    lineHeight: 16,
  },
  quickQBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    padding: 10,
    borderRadius: 11,
    borderWidth: 1,
  },
  quickQText: {
    fontSize: 12.5,
    fontWeight: '600',
    flex: 1,
  },
  aiInputRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 4,
  },
  aiInput: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13,
  },
  aiSendBtn: {
    width: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  aiBubble: {
    borderRadius: 13,
    borderWidth: 1,
    padding: 12,
    gap: 6,
  },
  aiQuestion: {
    fontSize: 12,
    fontWeight: '800',
  },
  aiAnswer: {
    fontSize: 13,
    lineHeight: 19,
  },
  aiCitation: {
    fontSize: 11,
    fontWeight: '600',
    marginTop: 2,
  },
  perksWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
  },
  perkPill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  simCtaBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingVertical: 12,
    borderRadius: 12,
    marginTop: 4,
  },
  noteCard: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 11,
    gap: 5,
  },
  noteHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
    flexWrap: 'wrap',
  },
  noteAuthor: {
    fontSize: 12,
    fontWeight: '800',
  },
  addNoteWrap: {
    gap: 8,
    marginTop: 6,
  },
  catRow: {
    flexDirection: 'row',
    gap: 6,
  },
  catChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  noteInput: {
    borderWidth: 1,
    borderRadius: 11,
    padding: 10,
    minHeight: 68,
    fontSize: 13,
    textAlignVertical: 'top',
  },
  postNoteBtn: {
    alignSelf: 'flex-end',
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 10,
  },
  stickyFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderTopWidth: 1,
  },
  stickyChannel: {
    fontSize: 13,
    fontWeight: '800',
  },
  stickySub: {
    fontSize: 11.5,
    marginTop: 1,
  },
  applyBtn: {
    paddingHorizontal: 22,
    paddingVertical: 13,
    borderRadius: 13,
  },
  applyBtnText: {
    fontSize: 14,
    fontWeight: '800',
  },
});
