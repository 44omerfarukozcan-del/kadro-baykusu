import React, { useEffect, useMemo, useRef, useState } from 'react';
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
import { Ionicons } from '@expo/vector-icons';
import {
  Announcement,
  DraftPreferencePlan,
  DraftPreferenceSlot,
  MatchEvaluation,
  PreferenceItem,
  PreferenceScope,
  PreferenceStrategy,
  UserProfile,
} from '../types';
import { ThemePalette } from '../theme';
import { generateKadroAiDraftPreferences } from '../engine/aiEngine';
import { addMilestoneToCalendar } from '../services/calendarService';

interface PreferenceAdvisorPanelProps {
  profile: UserProfile;
  announcements: Announcement[];
  evaluations: Record<string, MatchEvaluation>;
  theme: ThemePalette;
  onApplyDraftToPreferences: (items: PreferenceItem[]) => void;
  onOpenAnnouncement: (id: string) => void;
}

export const PreferenceAdvisorPanel: React.FC<PreferenceAdvisorPanelProps> = ({
  profile,
  announcements,
  evaluations,
  theme,
  onApplyDraftToPreferences,
  onOpenAnnouncement,
}) => {
  const hasLiveCentralMatch = useMemo(
    () =>
      announcements.some(
        (a) => a.isCentralAtama && !a.isEkpss && evaluations[a.id]?.tier === 'perfect'
      ),
    [announcements, evaluations]
  );
  const userPickedScopeRef = useRef(false);
  const [scope, setScope] = useState<PreferenceScope>(
    hasLiveCentralMatch ? 'central_osym' : 'all_eligible'
  );
  const [strategy, setStrategy] = useState<PreferenceStrategy>('balanced');
  const [instruction, setInstruction] = useState('');
  const [loading, setLoading] = useState(false);
  const [plan, setPlan] = useState<DraftPreferencePlan | null>(null);
  const [editableSlots, setEditableSlots] = useState<DraftPreferenceSlot[]>([]);
  const [appliedBanner, setAppliedBanner] = useState(false);

  const quickDirectives = useMemo(() => {
    const home = (profile.residenceCity || '').trim();
    const excludeAlt = home.toLocaleLowerCase('tr-TR') === 'istanbul' ? 'Ankara olmasın' : 'İstanbul olmasın';
    return [
      ...(home ? [`${home} öne al`] : []),
      'Sadece mülakatsız',
      'Sürprizleri azalt',
      excludeAlt,
      '4/B olmasın',
    ];
  }, [profile.residenceCity]);

  useEffect(() => {
    if (!userPickedScopeRef.current && announcements.length > 0) {
      const autoScope: PreferenceScope = hasLiveCentralMatch ? 'central_osym' : 'all_eligible';
      if (scope !== autoScope) {
        setScope(autoScope);
      }
    }
  }, [announcements.length, hasLiveCentralMatch]);

  const buildPlan = async (
    nextScope = scope,
    nextStrategy = strategy,
    nextInstruction = instruction
  ) => {
    setLoading(true);
    const res = await generateKadroAiDraftPreferences(profile, announcements, evaluations, {
      scope: nextScope,
      strategy: nextStrategy,
      customInstruction: nextInstruction,
    });
    setPlan(res);
    setEditableSlots(res.slots);
    setLoading(false);
  };

  useEffect(() => {
    buildPlan(scope, strategy, instruction);
  }, [profile, announcements, scope, strategy]);

  const moveSlot = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= editableSlots.length) return;
    const copy = [...editableSlots];
    const tmp = copy[idx];
    copy[idx] = copy[target];
    copy[target] = tmp;
    setEditableSlots(copy.map((s, i) => ({ ...s, rank: i + 1 })));
  };

  const removeSlot = (announcementId: string) => {
    setEditableSlots((prev) =>
      prev
        .filter((s) => s.announcementId !== announcementId)
        .map((s, i) => ({ ...s, rank: i + 1 }))
    );
  };

  const handleApplyToTercih = () => {
    if (editableSlots.length === 0) return;
    const todayIso = new Date().toISOString().slice(0, 10);
    const mapped: PreferenceItem[] = editableSlots.map((s) => ({
      announcementId: s.announcementId,
      city: s.recommendedCity,
      addedAt: todayIso,
      advisorNote: s.advisorReason,
      riskBand: s.riskBand,
    }));
    onApplyDraftToPreferences(mapped);
    setAppliedBanner(true);
    setTimeout(() => setAppliedBanner(false), 3200);
  };

  const earliestDeadline = useMemo(() => {
    const dates = editableSlots
      .map((s) => announcements.find((a) => a.id === s.announcementId)?.deadlineDate)
      .filter((d): d is string => Boolean(d && /^\d{4}-\d{2}-\d{2}$/.test(d)))
      .sort();
    return dates[0] || new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10);
  }, [editableSlots, announcements]);

  const riskColors = (band: DraftPreferenceSlot['riskBand']) => {
    if (band === 'dream') return { bg: theme.purpleSoft, fg: theme.purple };
    if (band === 'target') return { bg: theme.warningSoft, fg: theme.warning };
    return { bg: theme.successSoft, fg: theme.success };
  };

  return (
    <View style={{ gap: 12 }}>
      {/* Strateji & Kapsam Kontrol Kartı */}
      <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
        <View style={styles.headRow}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 9, flex: 1 }}>
            <Image
              source={require('../../assets/owl-mascot.png')}
              style={{
                width: 34,
                height: 34,
                borderRadius: 17,
                borderWidth: 1.5,
                borderColor: '#F5B700',
              }}
            />
            <Text style={[styles.title, { color: theme.text, flex: 1 }]}>
              Taslak Tercih Listesi Hazırla
            </Text>
          </View>
          <View style={[styles.pillBadge, { backgroundColor: theme.goldSoft }]}>
            <Text style={{ fontSize: 11, fontWeight: '800', color: theme.goldText }}>
              ÖSYM Sıralaması
            </Text>
          </View>
        </View>
        <Text style={[styles.sub, { color: theme.textMuted }]}>
          Puanına, bölümüne ve istediğin şehirlere göre hangi kadroyu üste, hangisini alta yazman gerektiğini tek tek açıklar.
        </Text>

        {/* Kapsam Seçimi */}
        <Text style={[styles.lbl, { color: theme.textMuted }]}>Tercih Kapsamı</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
          {(
            [
              ['central_osym', '🏛️ ÖSYM Merkezi (4/A, KİT, 4/B)'],
              ['all_eligible', '🌐 Tüm Uygun İlanlar (Karma)'],
              ['ekpss', '♿ EKPSS Merkezi'],
            ] as Array<[PreferenceScope, string]>
          ).map(([k, lbl]) => {
            const active = scope === k;
            return (
              <Pressable
                key={k}
                onPress={() => {
                  userPickedScopeRef.current = true;
                  setScope(k);
                }}
                style={[
                  styles.chip,
                  {
                    backgroundColor: active ? theme.primary : theme.surfaceAlt,
                    borderColor: active ? theme.primary : theme.border,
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
                  {lbl}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {/* Sıralama Stratejisi */}
        <Text style={[styles.lbl, { color: theme.textMuted }]}>Sıralama Stratejisi</Text>
        <View style={styles.stratGrid}>
          {(
            [
              ['balanced', '⚖️ Dengeli ÖSYM'],
              ['city_first', `📍 Şehir (${profile.residenceCity})`],
              ['salary_kit_first', '💰 Maaş & 399 KİT'],
              ['safe_first', '🛡️ Garanti Atanma'],
            ] as Array<[PreferenceStrategy, string]>
          ).map(([k, lbl]) => {
            const active = strategy === k;
            return (
              <Pressable
                key={k}
                onPress={() => setStrategy(k)}
                style={[
                  styles.stratBtn,
                  {
                    backgroundColor: active ? theme.primarySoft : theme.surfaceAlt,
                    borderColor: active ? theme.primary : theme.border,
                  },
                ]}
              >
                <Text
                  style={{
                    fontSize: 12,
                    fontWeight: '800',
                    color: active ? theme.primary : theme.textMuted,
                  }}
                >
                  {lbl}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {/* Danışmana Özel Komut Kutusu */}
        <Text style={[styles.lbl, { color: theme.textMuted }]}>
          AI Danışmana Özel İsteğini Söyle (Opsiyonel)
        </Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
          {quickDirectives.map((q) => (
            <Pressable
              key={q}
              onPress={() => {
                setInstruction(q);
                buildPlan(scope, strategy, q);
              }}
              style={[styles.quickChip, { backgroundColor: theme.surfaceAlt, borderColor: theme.border }]}
            >
              <Text style={{ fontSize: 11.5, fontWeight: '700', color: theme.primary }}>+ {q}</Text>
            </Pressable>
          ))}
        </ScrollView>

        <View style={styles.inputRow}>
          <TextInput
            value={instruction}
            onChangeText={setInstruction}
            placeholder={`Örn: ${profile.residenceCity || 'Ankara'} öne al, sadece mülakatsız, sürprizleri azalt...`}
            placeholderTextColor={theme.textMuted}
            style={[
              styles.input,
              { backgroundColor: theme.bg, borderColor: theme.border, color: theme.text },
            ]}
            onSubmitEditing={() => buildPlan(scope, strategy, instruction)}
          />
          <Pressable
            onPress={() => buildPlan(scope, strategy, instruction)}
            style={[styles.goBtn, { backgroundColor: theme.primary }]}
          >
            {loading ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <Text style={{ color: '#FFFFFF', fontSize: 12.5, fontWeight: '800' }}>Oluştur</Text>
            )}
          </Pressable>
        </View>
      </View>

      {/* AI Danışman Raporu ve Taslak Liste */}
      {plan && (
        <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <View
            style={[
              styles.introBox,
              { backgroundColor: theme.goldSoft, borderWidth: 1, borderColor: theme.gold },
            ]}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Image
                source={require('../../assets/owl-mascot.png')}
                style={{ width: 24, height: 24, borderRadius: 12, borderWidth: 1, borderColor: '#F5B700' }}
              />
              <Text style={{ fontSize: 12.5, fontWeight: '800', color: theme.goldText, flex: 1 }}>
                Baykuş AI Önerisi
              </Text>
            </View>
            <Text style={{ fontSize: 12.5, color: theme.text, marginTop: 4, lineHeight: 19 }}>
              {plan.advisorIntro}
            </Text>
            {plan.appliedInstructionNote && (
              <Text style={{ fontSize: 12, fontWeight: '700', color: theme.accent, marginTop: 5 }}>
                ✓ {plan.appliedInstructionNote}
              </Text>
            )}
          </View>

          {/* Portföy Risk Dağılımı */}
          {editableSlots.length > 0 && (
            <View style={styles.statsRow}>
              <View style={[styles.statBox, { backgroundColor: theme.purpleSoft }]}>
                <Text style={{ fontSize: 16, fontWeight: '900', color: theme.purple }}>
                  {editableSlots.filter((s) => s.riskBand === 'dream').length}
                </Text>
                <Text style={{ fontSize: 11, fontWeight: '700', color: theme.purple }}>
                  🚀 Hayal/Sürpriz
                </Text>
              </View>
              <View style={[styles.statBox, { backgroundColor: theme.warningSoft }]}>
                <Text style={{ fontSize: 16, fontWeight: '900', color: theme.warning }}>
                  {editableSlots.filter((s) => s.riskBand === 'target').length}
                </Text>
                <Text style={{ fontSize: 11, fontWeight: '700', color: theme.warning }}>
                  ⚖️ Dengeli Hedef
                </Text>
              </View>
              <View style={[styles.statBox, { backgroundColor: theme.successSoft }]}>
                <Text style={{ fontSize: 16, fontWeight: '900', color: theme.success }}>
                  {editableSlots.filter((s) => s.riskBand === 'safety').length}
                </Text>
                <Text style={{ fontSize: 11, fontWeight: '700', color: theme.success }}>
                  🛡️ Emniyet Kemeri
                </Text>
              </View>
            </View>
          )}

          {/* Sıralı Taslak Tercih Satırları */}
          {editableSlots.length === 0 ? (
            <Text style={[styles.sub, { color: theme.textMuted }]}>
              Bu filtreyle eşleşen kadro kalmadı. Özel komutu temizleyip tekrar oluşturabilirsin.
            </Text>
          ) : (
            <View style={{ gap: 10 }}>
              {editableSlots.map((slot, idx) => {
                const rc = riskColors(slot.riskBand);
                return (
                  <View
                    key={slot.announcementId}
                    style={[
                      styles.slotCard,
                      { backgroundColor: theme.surfaceAlt, borderColor: theme.border },
                    ]}
                  >
                    <View style={styles.slotTop}>
                      <View style={[styles.rankCircle, { backgroundColor: theme.primary }]}>
                        <Text style={{ color: '#FFFFFF', fontWeight: '900', fontSize: 13 }}>
                          {slot.rank}
                        </Text>
                      </View>
                      <Pressable
                        style={{ flex: 1 }}
                        onPress={() => onOpenAnnouncement(slot.announcementId)}
                      >
                        <Text style={{ fontSize: 13.5, fontWeight: '800', color: theme.text }}>
                          {slot.institutionShort} • {slot.recommendedCity}
                        </Text>
                        <Text style={{ fontSize: 12, color: theme.textMuted }} numberOfLines={1}>
                          {slot.title}
                        </Text>
                      </Pressable>
                      <View style={[styles.pillBadge, { backgroundColor: rc.bg }]}>
                        <Text style={{ fontSize: 11, fontWeight: '800', color: rc.fg }}>
                          {slot.riskLabel}
                        </Text>
                      </View>
                    </View>

                    {/* Meta Bilgiler */}
                    <View style={styles.slotMetaRow}>
                      <Text style={{ fontSize: 11.5, fontWeight: '700', color: theme.textMuted }}>
                        {slot.statusType}
                      </Text>
                      <Text style={{ fontSize: 11.5, fontWeight: '700', color: theme.success }}>
                        {slot.salaryRange}
                      </Text>
                      {(() => {
                        const matchedAnn = announcements.find((a) => a.id === slot.announcementId);
                        const scoreInfo =
                          slot.lastCutoff !== null
                            ? `Geçmiş Kapanış: ${slot.lastCutoff}`
                            : matchedAnn?.scoreType === 'KPSS_SIZ'
                              ? 'KPSS Şartsız / Kura'
                              : matchedAnn && matchedAnn.minScore > 0
                                ? `Taban: ${matchedAnn.scoreType} ≥ ${matchedAnn.minScore}`
                                : 'KPSS Sıralaması';
                        return (
                          <Text style={{ fontSize: 11.5, fontWeight: '700', color: theme.primary }}>
                            {scoreInfo}
                          </Text>
                        );
                      })()}
                    </View>

                    {/* Danışman Gerekçesi */}
                    <View style={[styles.reasonBox, { backgroundColor: theme.surface }]}>
                      <Text style={{ fontSize: 12, color: theme.text, lineHeight: 18 }}>
                        💬 {slot.advisorReason}
                      </Text>
                    </View>

                    {slot.warningNote && (
                      <Text style={{ fontSize: 11.5, fontWeight: '700', color: theme.warning }}>
                        {slot.warningNote}
                      </Text>
                    )}

                    {/* Sıra Düzenleme */}
                    <View style={styles.slotActions}>
                      <Pressable
                        onPress={() => onOpenAnnouncement(slot.announcementId)}
                        style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}
                      >
                        <Text style={{ fontSize: 12, fontWeight: '800', color: theme.primary }}>
                          İlanı İncele →
                        </Text>
                      </Pressable>
                      <View style={{ flexDirection: 'row', gap: 6 }}>
                        <Pressable
                          onPress={() => moveSlot(idx, -1)}
                          style={[styles.miniBtn, { backgroundColor: theme.surface }]}
                        >
                          <Ionicons name="arrow-up" size={14} color={theme.text} />
                        </Pressable>
                        <Pressable
                          onPress={() => moveSlot(idx, 1)}
                          style={[styles.miniBtn, { backgroundColor: theme.surface }]}
                        >
                          <Ionicons name="arrow-down" size={14} color={theme.text} />
                        </Pressable>
                        <Pressable
                          onPress={() => removeSlot(slot.announcementId)}
                          style={[styles.miniBtn, { backgroundColor: theme.dangerSoft }]}
                        >
                          <Ionicons name="close" size={14} color={theme.danger} />
                        </Pressable>
                      </View>
                    </View>
                  </View>
                );
              })}
            </View>
          )}

          {/* Tek Tıkla 30'lu Tercih Listesine Aktar & Son Günü Takvime Ekle */}
          {editableSlots.length > 0 && (
            <View style={{ gap: 8, marginTop: 4 }}>
              <Pressable
                onPress={handleApplyToTercih}
                style={[styles.applyDraftBtn, { backgroundColor: theme.success, marginTop: 0 }]}
              >
                <Ionicons name="checkmark-done-circle" size={18} color="#FFFFFF" />
                <Text style={{ color: '#FFFFFF', fontSize: 13.5, fontWeight: '800' }}>
                  {appliedBanner
                    ? '✓ 30’lu Tercih Listene Aktarıldı!'
                    : `Bu ${editableSlots.length} Sıralık AI Taslağını Tercih Listeme Aktar`}
                </Text>
              </Pressable>
              <Pressable
                onPress={() =>
                  addMilestoneToCalendar({
                    title: 'Baykuş AI Tercih / Başvuru Takip Hatırlatması',
                    date: earliestDeadline,
                    tag: 'Tercih',
                  })
                }
                style={[
                  styles.applyDraftBtn,
                  { backgroundColor: theme.primarySoft, marginTop: 0, paddingVertical: 10 },
                ]}
              >
                <Ionicons name="calendar-outline" size={16} color={theme.primary} />
                <Text style={{ color: theme.primary, fontSize: 12.5, fontWeight: '800' }}>
                  📅 En Yakın Son Günü Takvime Ekle ({earliestDeadline} • Alarmlı)
                </Text>
              </Pressable>
            </View>
          )}

          {/* Altın Kurallar */}
          <View style={[styles.rulesBox, { backgroundColor: theme.surfaceAlt }]}>
            <Text style={{ fontSize: 12.5, fontWeight: '800', color: theme.text }}>
              📌 Baykuş AI Tercih ve Başvuru Kuralları
            </Text>
            {plan.keyRules.map((r, i) => (
              <Text key={i} style={{ fontSize: 12, color: theme.textMuted, lineHeight: 17 }}>
                • {r}
              </Text>
            ))}
          </View>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
    gap: 10,
  },
  headRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  title: {
    fontSize: 15,
    fontWeight: '800',
    flex: 1,
  },
  sub: {
    fontSize: 12.5,
    lineHeight: 18,
  },
  pillBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
  },
  lbl: {
    fontSize: 11.5,
    fontWeight: '700',
    marginTop: 2,
  },
  chip: {
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
  },
  stratGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
  },
  stratBtn: {
    width: '48.5%',
    paddingVertical: 9,
    paddingHorizontal: 10,
    borderRadius: 11,
    borderWidth: 1,
    alignItems: 'center',
  },
  quickChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 9,
    borderWidth: 1,
  },
  inputRow: {
    flexDirection: 'row',
    gap: 8,
  },
  input: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 11,
    paddingHorizontal: 11,
    paddingVertical: 9,
    fontSize: 12.5,
  },
  goBtn: {
    paddingHorizontal: 14,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  introBox: {
    borderRadius: 12,
    padding: 12,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  statBox: {
    flex: 1,
    borderRadius: 11,
    paddingVertical: 8,
    alignItems: 'center',
  },
  slotCard: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 12,
    gap: 8,
  },
  slotTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },
  rankCircle: {
    width: 28,
    height: 28,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  slotMetaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 6,
  },
  reasonBox: {
    borderRadius: 10,
    padding: 9,
  },
  slotActions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 2,
  },
  miniBtn: {
    width: 28,
    height: 28,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  applyDraftBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 13,
    borderRadius: 13,
    marginTop: 4,
  },
  rulesBox: {
    borderRadius: 12,
    padding: 11,
    gap: 5,
  },
});
