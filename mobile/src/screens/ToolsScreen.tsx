import React, { useMemo, useState } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import {
  Announcement,
  EducationLevel,
  MatchEvaluation,
  PreferenceAuditReport,
  PreferenceItem,
  UserProfile,
} from '../types';
import { ThemePalette } from '../theme';
import {
  OFFICIAL_PORTALS,
  QUALIFICATION_CODES,
  SALARY_BENCHMARKS,
  UPCOMING_MILESTONES,
} from '../data/announcements';
import { calculateDaysLeft, estimateKpssScore } from '../engine/matchingEngine';
import { auditKadroAiPreferences } from '../engine/aiEngine';
import {
  addEventToCalendar,
  addMilestoneToCalendar,
  exportBulkDeadlinesToCalendar,
} from '../services/calendarService';
import { WidgetConfig, WidgetLiveSnapshot } from '../services/widgetBridge';
import { BranchRankPanel } from '../components/BranchRankPanel';
import { KeyboardTestPanel } from '../components/KeyboardTestPanel';
import { WidgetStudioPanel } from '../components/WidgetStudioPanel';
import { InterviewPrepPanel } from '../components/InterviewPrepPanel';

export type ToolTab =
  | 'interview_prep'
  | 'keyboard'
  | 'widgets'
  | 'calculator'
  | 'branch'
  | 'tercih'
  | 'codes'
  | 'salary'
  | 'portals';

interface ToolsScreenProps {
  profile: UserProfile;
  announcements: Announcement[];
  evaluations: Record<string, MatchEvaluation>;
  preferences: PreferenceItem[];
  widgetSnapshot: WidgetLiveSnapshot;
  widgetConfig: WidgetConfig;
  theme: ThemePalette;
  isPro: boolean;
  initialTab?: ToolTab | null;
  launchTick?: number;
  onOpenPaywall: (featureLabel?: string) => void;
  onApplyCalculatedScore: (level: EducationLevel, score: number) => void;
  onMovePreference: (idx: number, dir: -1 | 1) => void;
  onRemovePreference: (announcementId: string) => void;
  onAddPreference: (announcementId: string) => void;
  onOpenAnnouncement: (id: string) => void;
  onOpenAiPreferenceBuilder: () => void;
  onOpenAiInterviewSim?: () => void;
  onReorderPreferencesByIds: (orderedIds: string[]) => void;
  onUpdateWidgetConfig: (next: WidgetConfig) => void;
  onSyncWidgetNow: () => void;
  onQuickAddAnnouncementCalendar: (ann: Announcement) => void;
  onCalendarToast: (msg: string) => void;
}

export const ToolsScreen: React.FC<ToolsScreenProps> = ({
  profile,
  announcements,
  evaluations,
  preferences,
  widgetSnapshot,
  widgetConfig,
  theme,
  isPro,
  initialTab = null,
  launchTick = 0,
  onOpenPaywall,
  onApplyCalculatedScore,
  onMovePreference,
  onRemovePreference,
  onAddPreference,
  onOpenAnnouncement,
  onOpenAiPreferenceBuilder,
  onOpenAiInterviewSim,
  onReorderPreferencesByIds,
  onUpdateWidgetConfig,
  onSyncWidgetNow,
  onQuickAddAnnouncementCalendar,
  onCalendarToast,
}) => {
  const [toolTab, setToolTab] = useState<ToolTab | null>(initialTab ?? null);
  const [customTitle, setCustomTitle] = useState('');
  const [customDate, setCustomDate] = useState(new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10));
  const [customTime, setCustomTime] = useState('10:00');
  React.useEffect(() => {
    setToolTab(initialTab ?? null);
  }, [initialTab, launchTick]);
  const [auditReport, setAuditReport] = useState<PreferenceAuditReport | null>(null);
  const [auditLoading, setAuditLoading] = useState(false);

  const handleAuditList = async () => {
    setAuditLoading(true);
    const res = await auditKadroAiPreferences(
      preferences.map((p) => p.announcementId),
      profile,
      announcements,
      evaluations
    );
    setAuditReport(res);
    setAuditLoading(false);
  };

  // 1) KPSS Puan Hesaplayıcı State
  const [calcEdu, setCalcEdu] = useState<EducationLevel>(profile.educationLevel);
  const [gyCorrect, setGyCorrect] = useState('44');
  const [gyWrong, setGyWrong] = useState('8');
  const [gkCorrect, setGkCorrect] = useState('42');
  const [gkWrong, setGkWrong] = useState('10');
  const [appliedMsg, setAppliedMsg] = useState(false);

  // 2) Nitelik Kodu Sözlüğü Arama
  const [codeQuery, setCodeQuery] = useState('');

  // 3) Maaş Hesaplama Ekstra (Evli/Çocuk)
  const [isMarriedNonWorking, setIsMarriedNonWorking] = useState(false);
  const [childCount, setChildCount] = useState(0);

  const calcResult = useMemo(() => {
    const gyC = Math.min(60, Math.max(0, Number(gyCorrect) || 0));
    const gyW = Math.min(60 - gyC, Math.max(0, Number(gyWrong) || 0));
    const gkC = Math.min(60, Math.max(0, Number(gkCorrect) || 0));
    const gkW = Math.min(60 - gkC, Math.max(0, Number(gkWrong) || 0));
    return estimateKpssScore(calcEdu, gyC, gyW, gkC, gkW);
  }, [calcEdu, gyCorrect, gyWrong, gkCorrect, gkWrong]);

  const filteredCodes = useMemo(() => {
    const q = codeQuery.trim().toLocaleLowerCase('tr-TR');
    if (!q) return QUALIFICATION_CODES;
    return QUALIFICATION_CODES.filter(
      (c) =>
        c.code.includes(q) ||
        c.title.toLocaleLowerCase('tr-TR').includes(q) ||
        c.description.toLocaleLowerCase('tr-TR').includes(q)
    );
  }, [codeQuery]);

  const centralAnnouncements = useMemo(
    () => announcements.filter((a) => a.isCentralAtama),
    [announcements]
  );
  // Açıktan KPSS ilanları (4/B & Kurum 4/A) — İŞKUR / KPSS'siz kamu işçisi ilanları ÖSYM 30'lu tercihine ASLA karıştırılmaz!
  const openKpssAnnouncements = useMemo(
    () =>
      [...announcements]
        .filter(
          (a) =>
            !a.isCentralAtama &&
            a.statusCode !== 'iskur' &&
            a.scoreType !== 'KPSS_SIZ' &&
            evaluations[a.id]?.tier !== 'ineligible'
        )
        .sort((a, b) => {
          const mA = evaluations[a.id]?.matchPercentage ?? 0;
          const mB = evaluations[b.id]?.matchPercentage ?? 0;
          if (mB !== mA) return mB - mA;
          return b.quota - a.quota;
        })
        .slice(0, 20),
    [announcements, evaluations]
  );

  const toolCatalog: Array<{
    section: string;
    items: Array<{
      key: ToolTab;
      title: string;
      subtitle: string;
      icon: keyof typeof Ionicons.glyphMap;
      tint: 'primary' | 'success' | 'gold' | 'purple';
      badge?: string;
    }>;
  }> = [
    {
      section: 'SINAV & MÜLAKAT HAZIRLIK',
      items: [
        {
          key: 'interview_prep',
          title: 'Mülakat Hazırlık',
          subtitle: 'Doğru/Yanlış, 4 şıklı test, süreli deneme ve hata defteri',
          icon: 'school-outline',
          tint: 'success',
        },
        {
          key: 'keyboard',
          title: 'Katiplik Pro',
          subtitle: '3 dk 90 kelime resmi klavye sınavı (F & Q klavye)',
          icon: 'keypad-outline',
          tint: 'primary',
        },
      ],
    },
    {
      section: 'PUAN, SIRA & TERCİH',
      items: [
        {
          key: 'calculator',
          title: 'Puan Hesapla',
          subtitle: 'GY/GK netlerinle P3, P93 ve P94 tahmini',
          icon: 'calculator-outline',
          tint: 'primary',
        },
        {
          key: 'branch',
          title: 'Branş Sırası',
          subtitle: 'ÖSYM sıranı gir, Baykuş AI güncel sıranı hesaplasın',
          icon: 'bar-chart-outline',
          tint: 'gold',
        },
        {
          key: 'tercih',
          title: "30'lu Tercih Listesi",
          subtitle: 'Tercih sıranı kur, ölü tercih denetimi yaptır',
          icon: 'list-outline',
          tint: 'purple',
          badge: preferences.length > 0 ? `${preferences.length}` : undefined,
        },
      ],
    },
    {
      section: 'REHBER, MAAŞ & TAKVİM',
      items: [
        {
          key: 'codes',
          title: 'Nitelik Kodları',
          subtitle: '2001, 3001, 4001, 6225 ve tüm özel şartlar',
          icon: 'book-outline',
          tint: 'primary',
        },
        {
          key: 'salary',
          title: '2026 Maaş Rehberi',
          subtitle: 'Unvana ve statüye göre tahmini net kamu maaşları',
          icon: 'wallet-outline',
          tint: 'success',
        },
        {
          key: 'portals',
          title: 'Takvim & Resmî',
          subtitle: 'Sınav tarihleri, hatırlatıcı ve devlet portalları',
          icon: 'calendar-outline',
          tint: 'gold',
        },
        {
          key: 'widgets',
          title: "Widget'lar",
          subtitle: 'Ana ekran ve kilit ekranı geri sayım kartı ayarı',
          icon: 'phone-portrait-outline',
          tint: 'purple',
        },
      ],
    },
  ];

  const allToolMeta = toolCatalog.flatMap((g) => g.items);
  const activeToolMeta = allToolMeta.find((t) => t.key === toolTab) || null;

  const getTintColors = (tint: 'primary' | 'success' | 'gold' | 'purple') => {
    if (tint === 'success') return { bg: theme.successSoft, fg: theme.success };
    if (tint === 'gold') return { bg: theme.goldSoft, fg: theme.goldText };
    if (tint === 'purple') return { bg: theme.purpleSoft, fg: theme.purple };
    return { bg: theme.primarySoft, fg: theme.primary };
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: theme.bg }}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      {/* Sade Araçlar Ana Menüsü (Hub) */}
      {toolTab === null ? (
        <View style={{ gap: 16 }}>
          <View style={{ gap: 4, paddingTop: 2 }}>
            <Text style={[styles.hubTitle, { color: theme.text }]}>Araçlar</Text>
            <Text style={[styles.sub, { color: theme.textMuted }]}>
              İhtiyacın olan aracı seç — her araç tek ve sade bir ekranda açılır.
            </Text>
          </View>

          {toolCatalog.map((group) => (
            <View key={group.section} style={{ gap: 8 }}>
              <Text style={[styles.hubSectionLabel, { color: theme.textMuted }]}>
                {group.section}
              </Text>
              <View style={styles.hubGrid}>
                {group.items.map((item) => {
                  const tc = getTintColors(item.tint);
                  return (
                    <Pressable
                      key={item.key}
                      onPress={() => setToolTab(item.key)}
                      style={({ pressed }) => [
                        styles.hubCard,
                        {
                          backgroundColor: theme.surface,
                          borderColor: theme.border,
                          opacity: pressed ? 0.92 : 1,
                        },
                      ]}
                    >
                      <View style={styles.hubCardTop}>
                        <View style={[styles.hubIconBox, { backgroundColor: tc.bg }]}>
                          <Ionicons name={item.icon} size={20} color={tc.fg} />
                        </View>
                        {item.badge ? (
                          <View style={[styles.hubBadge, { backgroundColor: theme.primarySoft }]}>
                            <Text style={{ fontSize: 11, fontWeight: '800', color: theme.primary }}>
                              {item.badge}
                            </Text>
                          </View>
                        ) : (
                          <Ionicons name="chevron-forward" size={16} color={theme.textMuted} />
                        )}
                      </View>
                      <Text style={[styles.hubCardTitle, { color: theme.text }]} numberOfLines={1}>
                        {item.title}
                      </Text>
                      <Text style={[styles.hubCardSub, { color: theme.textMuted }]} numberOfLines={2}>
                        {item.subtitle}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          ))}
        </View>
      ) : (
        /* Aktif Araç Üst Geri Barı */
        <View
          style={[
            styles.activeToolBar,
            { backgroundColor: theme.surface, borderColor: theme.border },
          ]}
        >
          <Pressable
            onPress={() => setToolTab(null)}
            style={[styles.backToHubBtn, { backgroundColor: theme.surfaceAlt }]}
          >
            <Ionicons name="arrow-back" size={16} color={theme.text} />
            <Text style={{ fontSize: 12.5, fontWeight: '800', color: theme.text }}>
              Tüm Araçlar
            </Text>
          </Pressable>
          {activeToolMeta && (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flex: 1, justifyContent: 'flex-end' }}>
              <Ionicons
                name={activeToolMeta.icon}
                size={16}
                color={getTintColors(activeToolMeta.tint).fg}
              />
              <Text
                style={{ fontSize: 13.5, fontWeight: '800', color: theme.text }}
                numberOfLines={1}
              >
                {activeToolMeta.title}
              </Text>
            </View>
          )}
        </View>
      )}

      {/* --- 0A. GENEL KAMU MÜLAKATI HAZIRLIK (D/Y, TEST, TOPLU SINAV, HATA DEFTERİ) --- */}
      {toolTab === 'interview_prep' && (
        <InterviewPrepPanel
          theme={theme}
          isPro={isPro}
          onOpenPaywall={onOpenPaywall}
          onLaunchAiInterviewSim={onOpenAiInterviewSim}
        />
      )}

      {/* --- 0. ANA EKRAN & KİLİT EKRANI WİDGET STÜDYOSU --- */}
      {toolTab === 'widgets' && (
        <WidgetStudioPanel
          snapshot={widgetSnapshot}
          config={widgetConfig}
          announcements={announcements}
          theme={theme}
          onUpdateConfig={onUpdateWidgetConfig}
          onSyncWidgetNow={onSyncWidgetNow}
          onOpenAnnouncement={onOpenAnnouncement}
          onQuickAddCalendar={onQuickAddAnnouncementCalendar}
        />
      )}

      {/* --- 1. KPSS PUAN & NET HESAPLAYICI --- */}
      {toolTab === 'calculator' && (
        <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <Text style={[styles.title, { color: theme.text }]}>
            KPSS Puan & Net Hesaplayıcı (P3 / P93 / P94)
          </Text>
          <Text style={[styles.sub, { color: theme.textMuted }]}>
            GY ve GK doğru/yanlışlarını gir, tahmini KPSS puanını gör ve tek dokunuşla profiline uygulayıp bu puanla hangi kadrolara yettiğini incele!
          </Text>

          <View style={styles.eduRow}>
            {(
              [
                ['lisans', 'Lisans (P3)'],
                ['onlisans', 'Önlisans (P93)'],
                ['ortaogretim', 'Lise (P94)'],
              ] as Array<[EducationLevel, string]>
            ).map(([k, lbl]) => (
              <Pressable
                key={k}
                onPress={() => setCalcEdu(k)}
                style={[
                  styles.eduBtn,
                  {
                    backgroundColor: calcEdu === k ? theme.primary : theme.surfaceAlt,
                  },
                ]}
              >
                <Text
                  style={{
                    fontSize: 12,
                    fontWeight: '800',
                    color: calcEdu === k ? '#FFFFFF' : theme.textMuted,
                  }}
                >
                  {lbl}
                </Text>
              </Pressable>
            ))}
          </View>

          <View style={styles.grid2}>
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={[styles.inputLabel, { color: theme.textMuted }]}>Genel Yetenek Doğru (max 60)</Text>
              <TextInput
                keyboardType="numeric"
                value={gyCorrect}
                onChangeText={setGyCorrect}
                style={[styles.input, { backgroundColor: theme.bg, borderColor: theme.border, color: theme.text }]}
              />
            </View>
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={[styles.inputLabel, { color: theme.textMuted }]}>Genel Yetenek Yanlış</Text>
              <TextInput
                keyboardType="numeric"
                value={gyWrong}
                onChangeText={setGyWrong}
                style={[styles.input, { backgroundColor: theme.bg, borderColor: theme.border, color: theme.text }]}
              />
            </View>
          </View>

          <View style={styles.grid2}>
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={[styles.inputLabel, { color: theme.textMuted }]}>Genel Kültür Doğru (max 60)</Text>
              <TextInput
                keyboardType="numeric"
                value={gkCorrect}
                onChangeText={setGkCorrect}
                style={[styles.input, { backgroundColor: theme.bg, borderColor: theme.border, color: theme.text }]}
              />
            </View>
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={[styles.inputLabel, { color: theme.textMuted }]}>Genel Kültür Yanlış</Text>
              <TextInput
                keyboardType="numeric"
                value={gkWrong}
                onChangeText={setGkWrong}
                style={[styles.input, { backgroundColor: theme.bg, borderColor: theme.border, color: theme.text }]}
              />
            </View>
          </View>

          <View style={[styles.resultBox, { backgroundColor: theme.primarySoft, borderColor: theme.primary }]}>
            <View>
              <Text style={{ fontSize: 12, fontWeight: '700', color: theme.primary }}>
                Tahmini {calcEdu === 'lisans' ? 'P3' : calcEdu === 'onlisans' ? 'P93' : 'P94'} Puanı
              </Text>
              <Text style={{ fontSize: 30, fontWeight: '900', color: theme.primary }}>
                {calcResult.estimatedScore.toFixed(2)}
              </Text>
            </View>
            <View style={{ alignItems: 'flex-end', gap: 2 }}>
              <Text style={{ fontSize: 12, fontWeight: '700', color: theme.text }}>
                GY Net: {calcResult.gyNet}
              </Text>
              <Text style={{ fontSize: 12, fontWeight: '700', color: theme.text }}>
                GK Net: {calcResult.gkNet}
              </Text>
              <Text style={{ fontSize: 12, fontWeight: '800', color: theme.accent }}>
                Toplam: {calcResult.totalNet} Net
              </Text>
            </View>
          </View>

          <Pressable
            onPress={() => {
              onApplyCalculatedScore(calcEdu, calcResult.estimatedScore);
              setAppliedMsg(true);
              setTimeout(() => setAppliedMsg(false), 2600);
            }}
            style={[styles.applyBtn, { backgroundColor: theme.success }]}
          >
            <Ionicons name="checkmark-circle" size={17} color="#FFFFFF" />
            <Text style={{ color: '#FFFFFF', fontSize: 13.5, fontWeight: '800' }}>
              {appliedMsg
                ? '✓ Profilin Güncellendi! İlanlar Yeniden Eşleştirildi'
                : 'Bu Puanı Profilime Uygula & Uygun İlanları Gör'}
            </Text>
          </Pressable>
        </View>
      )}

      {/* --- 1B. BRANŞ SIRALAMASI ANALİZÖRÜ --- */}
      {toolTab === 'branch' && (
        <BranchRankPanel
          profile={profile}
          announcements={announcements}
          evaluations={evaluations}
          theme={theme}
        />
      )}

      {/* --- 1C. ADLİYE ZABIT KATİBİ 3 DK KLAVYE HIZ TESTİ --- */}
      {toolTab === 'keyboard' && (
        <KeyboardTestPanel
          theme={theme}
          isPro={isPro}
          onOpenPaywall={onOpenPaywall}
        />
      )}

      {/* --- 2. ÖSYM 30'LU MERKEZİ TERCİH SİMÜLATÖRÜ --- */}
      {toolTab === 'tercih' && (
        <View style={{ gap: 12 }}>
          <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <Text style={[styles.title, { color: theme.text }]}>
              ÖSYM 30'lu Tercih & Başvuru Öncelik Listesi ({preferences.length}/30)
            </Text>
            <Text style={[styles.sub, { color: theme.textMuted }]}>
              Ayrım statüye göre değil, ilan türüne göre yapılır: ÖSYM merkezi yerleştirmesinde (4/A kadrolu, 399 KİT ve kılavuzdaki 4/B sözleşmeli pozisyonlar) tek 30’lu tercih yapılır; kurumların kendi açıktan alımlarına ise ayrı portallardan başvurulur.
            </Text>

            {/* Baykuş AI Tercih Aksiyon Butonları */}
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <Pressable
                onPress={onOpenAiPreferenceBuilder}
                style={[styles.aiActionBtn, { backgroundColor: theme.purple }]}
              >
                <Ionicons name="sparkles" size={15} color="#FFFFFF" />
                <Text style={{ color: '#FFFFFF', fontSize: 12, fontWeight: '800' }}>
                  AI Taslak Oluştur
                </Text>
              </Pressable>
              <Pressable
                onPress={handleAuditList}
                style={[styles.aiActionBtn, { backgroundColor: theme.primary }]}
              >
                <Ionicons name="shield-checkmark-outline" size={15} color="#FFFFFF" />
                <Text style={{ color: '#FFFFFF', fontSize: 12, fontWeight: '800' }}>
                  {auditLoading ? 'Denetleniyor...' : 'Ölü Tercih Denetle'}
                </Text>
              </Pressable>
            </View>

            {/* AI Denetim Raporu */}
            {auditReport && (
              <View
                style={[
                  styles.auditCard,
                  {
                    backgroundColor:
                      auditReport.issues.length === 0 ? theme.successSoft : theme.warningSoft,
                    borderColor:
                      auditReport.issues.length === 0 ? theme.success : theme.warning,
                  },
                ]}
              >
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Text style={{ fontSize: 13, fontWeight: '900', color: theme.text }}>
                    🦉 Baykuş AI Tercih Denetimi
                  </Text>
                  <Text style={{ fontSize: 13, fontWeight: '900', color: theme.primary }}>
                    Sağlık: {auditReport.score}/100
                  </Text>
                </View>
                <Text style={{ fontSize: 12, color: theme.text, marginTop: 4, lineHeight: 17 }}>
                  {auditReport.summary}
                </Text>
                {auditReport.issues.map((iss, idx) => (
                  <View
                    key={idx}
                    style={{
                      marginTop: 6,
                      padding: 8,
                      borderRadius: 9,
                      backgroundColor: theme.surface,
                    }}
                  >
                    <Text
                      style={{
                        fontSize: 12,
                        fontWeight: '800',
                        color:
                          iss.severity === 'error'
                            ? theme.danger
                            : iss.severity === 'warning'
                              ? theme.warning
                              : theme.primary,
                      }}
                    >
                      {iss.severity === 'error' ? '🔴' : iss.severity === 'warning' ? '🟠' : '💡'} {iss.title}
                    </Text>
                    <Text style={{ fontSize: 11.5, color: theme.textMuted, marginTop: 2, lineHeight: 16 }}>
                      {iss.detail}
                    </Text>
                    <Text style={{ fontSize: 11.5, fontWeight: '700', color: theme.text, marginTop: 2 }}>
                      Öneri: {iss.suggestedAction}
                    </Text>
                  </View>
                ))}
                {auditReport.recommendedOrderIds.length > 0 && auditReport.issues.length > 0 && (
                  <Pressable
                    onPress={() => {
                      onReorderPreferencesByIds(auditReport.recommendedOrderIds);
                      setAuditReport(null);
                    }}
                    style={[styles.applyBtn, { backgroundColor: theme.success, marginTop: 8, paddingVertical: 10 }]}
                  >
                    <Text style={{ color: '#FFFFFF', fontSize: 12.5, fontWeight: '800' }}>
                      ⚡ AI Önerisine Göre Otomatik Sırala
                    </Text>
                  </Pressable>
                )}
              </View>
            )}

            {preferences.length === 0 ? (
              <Text style={[styles.sub, { color: theme.textMuted, fontStyle: 'italic' }]}>
                Henüz tercih listene kadro eklemedin. "AI Taslak Oluştur" butonuna basabilir veya aşağıdan ekleyebilirsin.
              </Text>
            ) : (
              preferences.map((pref, idx) => {
                const ann = announcements.find((a) => a.id === pref.announcementId);
                if (!ann) return null;
                const ev = evaluations[ann.id];
                const risk =
                  ev?.chance.level === 'high'
                    ? { lbl: '🟢 Güvenli', bg: theme.successSoft, fg: theme.success }
                    : ev?.chance.level === 'medium'
                      ? { lbl: '🟡 Dengeli', bg: theme.warningSoft, fg: theme.warning }
                      : { lbl: '🔴 Sürpriz', bg: theme.dangerSoft, fg: theme.danger };
                return (
                  <View
                    key={pref.announcementId}
                    style={[styles.prefRow, { backgroundColor: theme.surfaceAlt, borderColor: theme.border }]}
                  >
                    <Text style={{ fontWeight: '900', color: theme.primary, width: 24 }}>
                      {idx + 1}.
                    </Text>
                    <Pressable style={{ flex: 1 }} onPress={() => onOpenAnnouncement(ann.id)}>
                      <Text style={{ fontSize: 13, fontWeight: '700', color: theme.text }}>
                        {ann.institutionShort} ({pref.city}) — {ann.title}
                      </Text>
                      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 3 }}>
                        <Text
                          style={{
                            fontSize: 10.5,
                            fontWeight: '800',
                            color: ann.isCentralAtama ? theme.primary : theme.warning,
                          }}
                        >
                          {ann.isCentralAtama
                            ? 'ÖSYM Merkezi Yerleştirme'
                            : ann.statusCode === 'iskur'
                              ? 'İŞKUR (Kura / Tercih Dışı)'
                              : 'Kurum Açıktan Alımı'}
                        </Text>
                        <Text style={{ fontSize: 11.5, color: theme.textMuted }}>
                          • Kapanış: {ev?.chance.lastNormalCutoff || 'Veri yok'}
                        </Text>
                        <Text style={{ fontSize: 11.5, fontWeight: '800', color: risk.fg }}>
                          {risk.lbl}
                        </Text>
                      </View>
                      {pref.advisorNote && (
                        <Text style={{ fontSize: 11.5, color: theme.textMuted, marginTop: 3 }} numberOfLines={2}>
                          🤖 {pref.advisorNote}
                        </Text>
                      )}
                    </Pressable>
                    <View style={{ flexDirection: 'row', gap: 4 }}>
                      <Pressable onPress={() => onMovePreference(idx, -1)} style={styles.miniIcon}>
                        <Ionicons name="arrow-up" size={15} color={theme.textMuted} />
                      </Pressable>
                      <Pressable onPress={() => onMovePreference(idx, 1)} style={styles.miniIcon}>
                        <Ionicons name="arrow-down" size={15} color={theme.textMuted} />
                      </Pressable>
                      <Pressable onPress={() => onRemovePreference(pref.announcementId)} style={styles.miniIcon}>
                        <Ionicons name="close" size={16} color={theme.danger} />
                      </Pressable>
                    </View>
                  </View>
                );
              })
            )}
          </View>

          {/* Bölüm 1: Yalnızca ÖSYM Merkezi Yerleştirme İlanları (4/A, 399 KİT ve ÖSYM Kılavuzundaki 4/B Sözleşmeli) */}
          <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
              <Text style={[styles.title, { color: theme.text, flex: 1 }]}>
                1. ÖSYM Merkezi Yerleştirme İlanları (30’lu Tercih)
              </Text>
              <View style={{ backgroundColor: theme.primarySoft, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999 }}>
                <Text style={{ fontSize: 11, fontWeight: '800', color: theme.primary }}>
                  {centralAnnouncements.length} İlan
                </Text>
              </View>
            </View>
            {centralAnnouncements.length === 0 ? (
              <View
                style={{
                  backgroundColor: theme.surfaceAlt,
                  borderRadius: 12,
                  padding: 12,
                  gap: 4,
                  borderWidth: 1,
                  borderColor: theme.border,
                }}
              >
                <Text style={{ fontSize: 12.5, fontWeight: '800', color: theme.text }}>
                  Şu an aktif ÖSYM merkezi yerleştirme dönemi açık değil
                </Text>
                <Text style={{ fontSize: 12, color: theme.textMuted, lineHeight: 17 }}>
                  ÖSYM AİS 30’lu merkezi yerleştirme kılavuzu (2027/1 vb.) yayımlandığında kılavuzda yer alan 4/A kadrolu, 399 KİT ve 4/B sözleşmeli pozisyonların tamamı otomatik burada listelenir. Kurumların kendi açtığı açıktan alımlar ve İŞKUR ilanları bu gruba dahil değildir.
                </Text>
              </View>
            ) : (
              centralAnnouncements.map((ca) => {
                const added = preferences.some((p) => p.announcementId === ca.id);
                return (
                  <View key={ca.id} style={[styles.prefRow, { backgroundColor: theme.surfaceAlt, borderColor: theme.border }]}>
                    <View style={{ flex: 1 }}>
                      <Text style={{ fontSize: 13, fontWeight: '700', color: theme.text }}>
                        {ca.institutionShort} • {ca.title}
                      </Text>
                      <Text style={{ fontSize: 11.5, color: theme.textMuted }}>
                        ÖSYM Merkezi Yerleştirme • {ca.statusType} • {ca.quota} Kadro
                      </Text>
                    </View>
                    <Pressable
                      onPress={() =>
                        added ? onRemovePreference(ca.id) : onAddPreference(ca.id)
                      }
                      style={[
                        styles.addPrefBtn,
                        { backgroundColor: added ? theme.dangerSoft : theme.primary },
                      ]}
                    >
                      <Text style={{ fontSize: 12, fontWeight: '800', color: added ? theme.danger : '#FFFFFF' }}>
                        {added ? 'Çıkar' : '+ Ekle'}
                      </Text>
                    </Pressable>
                  </View>
                );
              })
            )}
          </View>

          {/* Bölüm 2: Kurumların Açıktan KPSS Alım İlanları (ÖSYM Merkezi Tercih Dışı — İŞKUR Kamu İşçisi Hariç) */}
          <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
              <Text style={[styles.title, { color: theme.text, flex: 1 }]}>
                2. Kurumların Açıktan KPSS İlanları (Tercih Dışı)
              </Text>
              <View style={{ backgroundColor: theme.warningSoft, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999 }}>
                <Text style={{ fontSize: 11, fontWeight: '800', color: theme.warning }}>
                  {openKpssAnnouncements.length} İlan
                </Text>
              </View>
            </View>
            <Text style={[styles.sub, { color: theme.textMuted }]}>
              Bu ilanlar kurumların kendi açtığı açıktan alımlardır (açıktan 4/B sözleşmeli veya açıktan 4/A memur). ÖSYM 30’lu merkezi tercih sistemine dahil değildir; Kariyer Kapısı veya kurum portalından ayrı başvurulur. İŞKUR kamu işçisi kuraları bu listeye karıştırılmaz.
            </Text>
            {openKpssAnnouncements.length === 0 ? (
              <Text style={[styles.sub, { color: theme.textMuted, fontStyle: 'italic' }]}>
                Profiline uygun açıktan KPSS ilanı bulunamadı.
              </Text>
            ) : (
              openKpssAnnouncements.map((ca) => {
                const added = preferences.some((p) => p.announcementId === ca.id);
                return (
                  <View key={ca.id} style={[styles.prefRow, { backgroundColor: theme.surfaceAlt, borderColor: theme.border }]}>
                    <View style={{ flex: 1 }}>
                      <Text style={{ fontSize: 13, fontWeight: '700', color: theme.text }}>
                        {ca.institutionShort} • {ca.title}
                      </Text>
                      <Text style={{ fontSize: 11.5, color: theme.textMuted }}>
                        Açıktan Başvuru • {ca.statusType} • {ca.quota} Kadro
                      </Text>
                    </View>
                    <Pressable
                      onPress={() =>
                        added ? onRemovePreference(ca.id) : onAddPreference(ca.id)
                      }
                      style={[
                        styles.addPrefBtn,
                        { backgroundColor: added ? theme.dangerSoft : theme.primary },
                      ]}
                    >
                      <Text style={{ fontSize: 12, fontWeight: '800', color: added ? theme.danger : '#FFFFFF' }}>
                        {added ? 'Çıkar' : '+ Listele'}
                      </Text>
                    </Pressable>
                  </View>
                );
              })
            )}
          </View>
        </View>
      )}

      {/* --- 3. ÖSYM NİTELİK KODU SÖZLÜĞÜ --- */}
      {toolTab === 'codes' && (
        <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <Text style={[styles.title, { color: theme.text }]}>
            ÖSYM Nitelik Kodu Sözlüğü & Eşdeğerlik Rehberi
          </Text>
          <Text style={[styles.sub, { color: theme.textMuted }]}>
            ÖSYM KPSS Tercih Kılavuzu mezuniyet ve özel koşul tablolarına göre hazırlanmıştır. Tercih öncesi ilgili dönemin güncel ÖSYM kılavuzunu da kontrol ediniz.
          </Text>
          <TextInput
            value={codeQuery}
            onChangeText={setCodeQuery}
            placeholder="Kod veya bölüm ara (örn: 6225, 4001, 3001, işletme, ehliyet)..."
            placeholderTextColor={theme.textMuted}
            style={[styles.input, { backgroundColor: theme.bg, borderColor: theme.border, color: theme.text }]}
          />
          {filteredCodes.map((item) => (
            <View
              key={item.code}
              style={[styles.codeCard, { backgroundColor: theme.surfaceAlt, borderColor: theme.border }]}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                <Text style={{ fontSize: 14, fontWeight: '900', color: theme.primary }}>
                  {item.code} — {item.title}
                </Text>
                <Text style={{ fontSize: 11, fontWeight: '700', color: theme.textMuted }}>
                  {item.level}
                </Text>
              </View>
              <Text style={{ fontSize: 12.5, color: theme.text, marginTop: 3, lineHeight: 18 }}>
                {item.description}
              </Text>
              {item.tip && (
                <Text style={{ fontSize: 12, color: theme.success, fontWeight: '700', marginTop: 4 }}>
                  💡 {item.tip}
                </Text>
              )}
            </View>
          ))}
        </View>
      )}

      {/* --- 4. 2026 KAMU MAAŞ & TEDİYE KARŞILAŞTIRICI --- */}
      {toolTab === 'salary' && (
        <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <Text style={[styles.title, { color: theme.text }]}>
            2026 Kamu Unvanları Tahmini Net Maaş Karşılaştırması
          </Text>

          <View style={styles.salaryToggles}>
            <Pressable
              onPress={() => setIsMarriedNonWorking((v) => !v)}
              style={[
                styles.chipBtn,
                {
                  backgroundColor: isMarriedNonWorking ? theme.primary : theme.surfaceAlt,
                },
              ]}
            >
              <Text style={{ fontSize: 12, fontWeight: '700', color: isMarriedNonWorking ? '#FFFFFF' : theme.textMuted }}>
                {isMarriedNonWorking ? '✓ Eş Yardımı (+2.450 ₺)' : '+ Çalışmayan Eş Yardımı'}
              </Text>
            </Pressable>
            <Pressable
              onPress={() => setChildCount((c) => (c + 1) % 4)}
              style={[styles.chipBtn, { backgroundColor: theme.surfaceAlt }]}
            >
              <Text style={{ fontSize: 12, fontWeight: '700', color: theme.text }}>
                Çocuk Sayısı: {childCount} (+{(childCount * 580).toLocaleString('tr-TR')} ₺)
              </Text>
            </Pressable>
          </View>

          {SALARY_BENCHMARKS.map((s) => {
            const total =
              s.baseNet + (isMarriedNonWorking ? 2450 : 0) + childCount * 580;
            return (
              <View
                key={s.role}
                style={[styles.codeCard, { backgroundColor: theme.surfaceAlt, borderColor: theme.border }]}
              >
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
                  <Text style={{ fontSize: 13, fontWeight: '800', color: theme.text, flex: 1 }}>
                    {s.role}
                  </Text>
                  <Text style={{ fontSize: 14, fontWeight: '900', color: theme.success }}>
                    ~{total.toLocaleString('tr-TR')} ₺
                  </Text>
                </View>
                <Text style={{ fontSize: 11.5, color: theme.textMuted, marginTop: 3 }}>
                  {s.extras}
                </Text>
              </View>
            );
          })}
        </View>
      )}

      {/* --- 5. SINAV TAKVİMİ & DOĞRULANMIŞ RESMİ PORTALLAR --- */}
      {toolTab === 'portals' && (
        <View style={{ gap: 12 }}>
          <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <Text style={[styles.title, { color: theme.text }]}>
              📅 KPSS & Atama Geri Sayım Takvimi (Tek Tıkla Ekle)
            </Text>
            <Pressable
              onPress={async () => {
                const matching = announcements.filter((a) => evaluations[a.id]?.tier === 'perfect');
                const msg = await exportBulkDeadlinesToCalendar(matching, UPCOMING_MILESTONES);
                onCalendarToast(msg);
              }}
              style={[styles.applyBtn, { backgroundColor: theme.primary }]}
            >
              <Ionicons name="calendar" size={16} color="#FFFFFF" />
              <Text style={{ color: '#FFFFFF', fontSize: 12.5, fontWeight: '800' }}>
                Tüm Uygun İlan & Sınavları Toplu Takvime Aktar (.ics)
              </Text>
            </Pressable>

            {UPCOMING_MILESTONES.map((m) => {
              const days = calculateDaysLeft(m.date);
              return (
                <View
                  key={m.title}
                  style={[styles.prefRow, { backgroundColor: theme.surfaceAlt, borderColor: theme.border }]}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 13, fontWeight: '800', color: theme.text }}>{m.title}</Text>
                    <Text style={{ fontSize: 11.5, color: theme.textMuted }}>
                      Tarih: {m.date} • {m.tag}
                    </Text>
                  </View>
                  <View style={[styles.daysPill, { backgroundColor: days <= 5 ? theme.dangerSoft : theme.primarySoft }]}>
                    <Text style={{ fontSize: 11.5, fontWeight: '900', color: days <= 5 ? theme.danger : theme.primary }}>
                      {days}g
                    </Text>
                  </View>
                  <Pressable
                    onPress={async () => {
                      const msg = await addMilestoneToCalendar(m);
                      onCalendarToast(msg);
                    }}
                    style={[styles.addPrefBtn, { backgroundColor: theme.accent }]}
                  >
                    <Text style={{ color: '#FFFFFF', fontSize: 11.5, fontWeight: '800' }}>
                      + Takvim
                    </Text>
                  </Pressable>
                </View>
              );
            })}
          </View>

          {/* Özel KPSS Hatırlatıcısı Oluştur & Otomatik Takvime Ekle */}
          <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <Text style={[styles.title, { color: theme.text }]}>
              ➕ Özel Hatırlatıcı Oluştur & Takvime Ekle
            </Text>
            <Text style={[styles.sub, { color: theme.textMuted }]}>
              Mülakat saatin, evrak teslim günün veya KPSS deneme planını tek dokunuşla telefon takvimine ekle!
            </Text>
            <TextInput
              value={customTitle}
              onChangeText={setCustomTitle}
              placeholder="Örn: Tarım Bakanlığı Sözlü Mülakatı / Evrak Teslimi"
              placeholderTextColor={theme.textMuted}
              style={[styles.input, { backgroundColor: theme.bg, borderColor: theme.border, color: theme.text }]}
            />
            <View style={styles.grid2}>
              <TextInput
                value={customDate}
                onChangeText={setCustomDate}
                placeholder="YYYY-AA-GG"
                placeholderTextColor={theme.textMuted}
                style={[styles.input, { flex: 1, backgroundColor: theme.bg, borderColor: theme.border, color: theme.text }]}
              />
              <TextInput
                value={customTime}
                onChangeText={setCustomTime}
                placeholder="HH:mm"
                placeholderTextColor={theme.textMuted}
                style={[styles.input, { flex: 0.7, backgroundColor: theme.bg, borderColor: theme.border, color: theme.text }]}
              />
            </View>
            <Pressable
              onPress={async () => {
                if (customTitle.trim().length < 3) return;
                const msg = await addEventToCalendar({
                  uid: `ozel-${Date.now()}`,
                  title: customTitle.trim(),
                  dateIso: customDate.trim() || '2026-12-28',
                  startTime: customTime.trim() || '10:00',
                  endTime: '11:00',
                  description: 'Kadro Baykuşu Özel KPSS Hatırlatıcısı',
                  alarmMinutesBefore: [1440, 120],
                });
                setCustomTitle('');
                onCalendarToast(msg);
              }}
              style={[styles.applyBtn, { backgroundColor: theme.success }]}
            >
              <Ionicons name="add-circle-outline" size={16} color="#FFFFFF" />
              <Text style={{ color: '#FFFFFF', fontSize: 13, fontWeight: '800' }}>
                Otomatik Takvime Ekle (1 Gün & 2 Saat Alarmlı)
              </Text>
            </Pressable>
          </View>

          <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <Text style={[styles.title, { color: theme.text }]}>
              Tek Tık Doğrulanmış Resmi Devlet Portalları
            </Text>
            <Text style={[styles.sub, { color: theme.textMuted }]}>
              Sahte sitelerden korunmak için başvurularınızı yalnızca aşağıdaki resmi .gov.tr adreslerinden yapın.
            </Text>
            {OFFICIAL_PORTALS.map((p) => (
              <Pressable
                key={p.domain}
                onPress={() => Linking.openURL(p.url)}
                style={[styles.prefRow, { backgroundColor: theme.surfaceAlt, borderColor: theme.border }]}
              >
                <Ionicons name="shield-checkmark" size={18} color={theme.success} />
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 13, fontWeight: '800', color: theme.text }}>{p.name}</Text>
                  <Text style={{ fontSize: 11.5, color: theme.primary, fontWeight: '700' }}>{p.domain}</Text>
                  <Text style={{ fontSize: 11.5, color: theme.textMuted, marginTop: 1 }}>{p.scope}</Text>
                </View>
                <Ionicons name="open-outline" size={17} color={theme.primary} />
              </Pressable>
            ))}
          </View>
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
  tabPill: {
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
  },
  hubTitle: {
    fontSize: 23,
    fontWeight: '900',
    letterSpacing: -0.5,
  },
  hubSectionLabel: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.9,
    marginTop: 2,
  },
  hubGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  hubCard: {
    width: '48.3%',
    borderRadius: 18,
    borderWidth: 1,
    padding: 13,
    gap: 7,
  },
  hubCardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  hubIconBox: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hubBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  hubCardTitle: {
    fontSize: 14,
    fontWeight: '800',
  },
  hubCardSub: {
    fontSize: 11.5,
    lineHeight: 16,
  },
  activeToolBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  backToHubBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
  },
  card: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
    gap: 10,
  },
  title: {
    fontSize: 15,
    fontWeight: '800',
  },
  sub: {
    fontSize: 12.5,
    lineHeight: 18,
  },
  eduRow: {
    flexDirection: 'row',
    gap: 7,
  },
  eduBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 10,
    alignItems: 'center',
  },
  grid2: {
    flexDirection: 'row',
    gap: 10,
  },
  inputLabel: {
    fontSize: 11.5,
    fontWeight: '700',
  },
  input: {
    borderWidth: 1,
    borderRadius: 11,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 13.5,
    fontWeight: '700',
  },
  resultBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
  },
  applyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingVertical: 13,
    borderRadius: 13,
  },
  prefRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 11,
    borderRadius: 12,
    borderWidth: 1,
  },
  miniIcon: {
    padding: 5,
  },
  addPrefBtn: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 9,
  },
  codeCard: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 11,
  },
  salaryToggles: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chipBtn: {
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 10,
  },
  daysPill: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 9,
  },
  aiActionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 11,
  },
  auditCard: {
    borderRadius: 13,
    borderWidth: 1,
    padding: 11,
  },
});
