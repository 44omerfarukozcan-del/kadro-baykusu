import React, { useMemo } from 'react';
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Announcement, MatchEvaluation, UserProfile } from '../types';
import { ThemePalette } from '../theme';
import { buildMissingSkillRadar, isProfileBlank } from '../engine/matchingEngine';
import { AnnouncementCard } from '../components/AnnouncementCard';

interface MatchedScreenProps {
  profile: UserProfile;
  announcements: Announcement[];
  evaluations: Record<string, MatchEvaluation>;
  savedIds: string[];
  trackedIds: string[];
  compareIds: string[];
  theme: ThemePalette;
  isPro: boolean;
  onSelectAnnouncement: (id: string) => void;
  onToggleSave: (id: string) => void;
  onToggleCompare: (id: string) => void;
  onAddToCalendar: (announcement: Announcement) => void;
  onOpenProfile: () => void;
  onOpenPaywall: (featureLabel?: string) => void;
  onOpenFeed: () => void;
}

export const MatchedScreen: React.FC<MatchedScreenProps> = ({
  profile,
  announcements,
  evaluations,
  savedIds,
  trackedIds,
  compareIds,
  theme,
  isPro,
  onSelectAnnouncement,
  onToggleSave,
  onToggleCompare,
  onAddToCalendar,
  onOpenProfile,
  onOpenPaywall,
  onOpenFeed,
}) => {
  const { width: windowWidth } = useWindowDimensions();
  const isDesktop = Platform.OS === 'web' && windowWidth >= 960;

  const { perfectList, almostList, totalQuotas } = useMemo(() => {
    const perfect: Announcement[] = [];
    const almost: Announcement[] = [];
    let quotas = 0;

    for (const a of announcements) {
      quotas += Math.max(1, a.quota);
      const ev = evaluations[a.id];
      if (!ev) continue;
      if (ev.tier === 'perfect') perfect.push(a);
      else if (ev.tier === 'almost') almost.push(a);
    }

    const byDeadlineThenMatch = (a: Announcement, b: Announcement) => {
      const evA = evaluations[a.id];
      const evB = evaluations[b.id];
      if (evA.daysLeft !== evB.daysLeft) return evA.daysLeft - evB.daysLeft;
      return evB.matchPercentage - evA.matchPercentage;
    };

    return {
      perfectList: perfect.sort(byDeadlineThenMatch),
      almostList: almost.sort(byDeadlineThenMatch),
      totalQuotas: quotas,
    };
  }, [announcements, evaluations]);

  const missingRadar = useMemo(
    () => buildMissingSkillRadar(announcements, evaluations),
    [announcements, evaluations]
  );

  const renderGridOrStack = (list: Announcement[]) => {
    if (isDesktop) {
      return (
        <View style={styles.gridDesktop}>
          {list.map((ann) => (
            <View key={ann.id} style={styles.gridCol}>
              <AnnouncementCard
                announcement={ann}
                evaluation={evaluations[ann.id]}
                theme={theme}
                variant="matched"
                isSaved={savedIds.includes(ann.id)}
                isTracked={trackedIds.includes(ann.id)}
                isSelectedForCompare={compareIds.includes(ann.id)}
                onPress={() => onSelectAnnouncement(ann.id)}
                onToggleSave={() => onToggleSave(ann.id)}
                onToggleCompare={() => onToggleCompare(ann.id)}
                onAddToCalendar={() => onAddToCalendar(ann)}
              />
            </View>
          ))}
        </View>
      );
    }
    return list.map((ann) => (
      <AnnouncementCard
        key={ann.id}
        announcement={ann}
        evaluation={evaluations[ann.id]}
        theme={theme}
        variant="matched"
        isSaved={savedIds.includes(ann.id)}
        isTracked={trackedIds.includes(ann.id)}
        isSelectedForCompare={compareIds.includes(ann.id)}
        onPress={() => onSelectAnnouncement(ann.id)}
        onToggleSave={() => onToggleSave(ann.id)}
        onToggleCompare={() => onToggleCompare(ann.id)}
        onAddToCalendar={() => onAddToCalendar(ann)}
      />
    ));
  };

  const blankProfile = isProfileBlank(profile);

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: theme.bg }}
      contentContainerStyle={[styles.content, isDesktop && styles.contentDesktop]}
      showsVerticalScrollIndicator={false}
    >
      {/* Özgün Kadro Baykuşu Başlığı (Altın Vurgu Çizgili) */}
      <View style={styles.headerWrap}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <View style={{ width: 5, height: 28, borderRadius: 3, backgroundColor: theme.gold }} />
          <Text style={[styles.bigTitle, { color: theme.text }]}>Eşleşen İlanların</Text>
        </View>
        <Text style={[styles.subCaption, { color: theme.textMuted }]}>
          {blankProfile
            ? `${announcements.length} güncel resmî ilandaki ${totalQuotas.toLocaleString('tr-TR')} kadro profil bilgilerini bekliyor`
            : `${announcements.length} resmî ilandaki ${totalQuotas.toLocaleString('tr-TR')} kadro ${profile.departmentName || 'profilin'} ile tarandı`}
        </Text>
      </View>

      {blankProfile ? (
        <View
          style={[
            styles.emptyBox,
            { backgroundColor: theme.surface, borderColor: theme.border, paddingVertical: 28 },
          ]}
        >
          <Ionicons name="person-add-outline" size={34} color={theme.primary} />
          <Text style={[styles.emptyTitle, { color: theme.text }]}>
            Henüz profil bilgilerin girilmedi
          </Text>
          <Text style={[styles.emptyDesc, { color: theme.textMuted }]}>
            Eğitim düzeyini, bölümünü, KPSS puanını ve doğum tarihini girdiğinde tüm güncel kamu ilanlarını senin için anında eşleştiririz.
          </Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 10, marginTop: 6 }}>
            <Pressable
              onPress={onOpenProfile}
              style={[styles.pillBtnPrimary, { backgroundColor: theme.navy }]}
            >
              <Text style={{ color: '#FFD966', fontSize: 13, fontWeight: '800' }}>
                Profil Bilgilerimi Gir →
              </Text>
            </Pressable>
            <Pressable
              onPress={onOpenFeed}
              style={[styles.pillBtnOutline, { borderColor: theme.border, backgroundColor: theme.surface }]}
            >
              <Text style={{ color: theme.text, fontSize: 13, fontWeight: '700' }}>
                Tüm İlanlara Bak
              </Text>
            </Pressable>
          </View>
        </View>
      ) : (
        <>
          {/* Kadro Baykuşu Gece Laciverti + Altın 2'li Özet Kartı */}
          <View
            style={[
              styles.heroSummary,
              { backgroundColor: theme.navy, borderWidth: 1, borderColor: 'rgba(245, 183, 0, 0.3)' },
            ]}
          >
            <View style={[styles.summaryTile, { backgroundColor: 'rgba(20, 184, 166, 0.16)' }]}>
              <View style={styles.tileTopRow}>
                <Text style={styles.tileNumWhite}>{perfectList.length}</Text>
                <View style={{ backgroundColor: '#14B8A6', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999 }}>
                  <Text style={{ color: '#062624', fontSize: 10.5, fontWeight: '900' }}>UYUMLU</Text>
                </View>
              </View>
              <Text style={styles.tileLabel}>Başvurulabilir</Text>
              <Text style={styles.tileSub}>Temel şartlar uyuyor (PDF doğrulamalı)</Text>
            </View>

            <View style={[styles.summaryTile, { backgroundColor: 'rgba(245, 183, 0, 0.14)' }]}>
              <View style={styles.tileTopRow}>
                <Text style={styles.tileNumGold}>{almostList.length}</Text>
              </View>
              <Text style={styles.tileLabel}>1 Şartla Kaçan</Text>
              <Text style={styles.tileSub}>Eksik belge veya puan</Text>
            </View>
          </View>

          {/* Başvurabilirsin Bölümü */}
          <View style={{ gap: 10 }}>
            <View style={styles.sectionHeaderRow}>
              <Text style={[styles.sectionTitle, { color: theme.text }]}>Başvurabilirsin</Text>
              <View style={[styles.countPill, { backgroundColor: theme.surfaceAlt }]}>
                <Text style={[styles.countPillText, { color: theme.textMuted }]}>
                  {perfectList.length}
                </Text>
              </View>
            </View>
            <Text style={[styles.sectionSub, { color: theme.textMuted }]}>
              Temel eğitim, bölüm ve puan şartlarını karşılıyor — başvuru öncesi resmî PDF şartlarını doğrula.
            </Text>

        {perfectList.length === 0 ? (
          <View style={[styles.emptyBox, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <Ionicons name="options-outline" size={28} color={theme.heroBlue} />
            <Text style={[styles.emptyTitle, { color: theme.text }]}>
              Profiline %100 uyan ilan henüz yok
            </Text>
            <Text style={[styles.emptyDesc, { color: theme.textMuted }]}>
              Eğitim düzeyini, KPSS puanını veya 6225 bilgisayar dersi eşdeğerliğini kontrol ederek yeni ilanlar açabilirsin.
            </Text>
            <View style={{ flexDirection: 'row', gap: 10, marginTop: 4 }}>
              <Pressable
                onPress={onOpenProfile}
                style={[styles.pillBtnPrimary, { backgroundColor: theme.primary }]}
              >
                <Text style={{ color: '#FFFFFF', fontSize: 13, fontWeight: '800' }}>
                  Profili Düzenle
                </Text>
              </Pressable>
              <Pressable
                onPress={onOpenFeed}
                style={[styles.pillBtnOutline, { borderColor: theme.border, backgroundColor: theme.surface }]}
              >
                <Text style={{ color: theme.text, fontSize: 13, fontWeight: '700' }}>
                  Tüm İlanlar →
                </Text>
              </Pressable>
            </View>
          </View>
        ) : (
          renderGridOrStack(perfectList)
        )}
      </View>

      {/* Baykuş Pro Hazırlık Vitrini (Yalnızca Pro değilse) */}
      {!isPro && (
        <View
          style={[
            styles.proBanner,
            { backgroundColor: theme.navy, borderWidth: 1, borderColor: 'rgba(245, 183, 0, 0.35)' },
          ]}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <View style={styles.proIconCircle}>
              <Ionicons name="ribbon-outline" size={22} color="#FFD966" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.proTitle}>Mülakata ve katipliğe tam hazırlan</Text>
              <Text style={styles.proSub}>
                Süreli kamu mülakatı sınavları, hata defteri ve Katiplik Klavye Pro seni bekliyor.
              </Text>
            </View>
          </View>
          <Pressable
            onPress={() => onOpenPaywall('Süreli Mülakat & Katiplik Pro')}
            style={[styles.proWhiteBtn, { backgroundColor: '#FFD966' }]}
          >
            <Text style={[styles.proWhiteBtnText, { color: '#0B2545' }]}>
              Baykuş Pro’yu İncele (₺99,99’dan) →
            </Text>
          </Pressable>
        </View>
      )}

      {/* Uygun Olabilirsin (1 Eksik Şart + Eksik Tamamlama Radarı) */}
      {almostList.length > 0 && (
        <View style={{ gap: 10, marginTop: 6 }}>
          <View style={styles.sectionHeaderRow}>
            <Text style={[styles.sectionTitle, { color: theme.text }]}>Uygun olabilirsin</Text>
            <View style={[styles.countPill, { backgroundColor: theme.warningSoft }]}>
              <Text style={[styles.countPillText, { color: theme.warning }]}>
                {almostList.length}
              </Text>
            </View>
          </View>
          <Text style={[styles.sectionSub, { color: theme.textMuted }]}>
            Yalnızca 1 şartı kontrol ederek başvurabileceğin fırsatlar.
          </Text>

          {missingRadar.length > 0 && (
            <View
              style={[
                styles.radarCard,
                { backgroundColor: theme.warningSoft, borderColor: theme.warning },
              ]}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Ionicons name="bulb-outline" size={16} color={theme.warning} />
                <Text style={{ fontSize: 13, fontWeight: '800', color: theme.warning }}>
                  Eksik Tamamlama Önerisi
                </Text>
              </View>
              {missingRadar.slice(0, 2).map((r) => (
                <Text key={r.reason} style={{ fontSize: 12.5, color: theme.text, lineHeight: 18 }}>
                  • <Text style={{ fontWeight: '800' }}>{r.reason}</Text> → +{r.unlockedCount} yeni kadro açılır
                </Text>
              ))}
            </View>
          )}

          {renderGridOrStack(almostList)}
        </View>
      )}
        </>
      )}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 96,
    gap: 18,
  },
  contentDesktop: {
    paddingHorizontal: 24,
    paddingTop: 20,
  },
  headerWrap: {
    gap: 6,
  },
  titleUnderlineWrap: {
    alignSelf: 'flex-start',
  },
  bigTitle: {
    fontSize: 32,
    fontWeight: '900',
    letterSpacing: -0.9,
  },
  greenArcLine: {
    height: 3.5,
    width: '68%',
    borderRadius: 999,
    marginTop: 2,
    alignSelf: 'flex-end',
  },
  subCaption: {
    fontSize: 13.5,
    fontWeight: '500',
    lineHeight: 19,
  },
  heroSummary: {
    borderRadius: 26,
    padding: 16,
    flexDirection: 'row',
    gap: 12,
  },
  summaryTile: {
    flex: 1,
    borderRadius: 20,
    padding: 16,
    gap: 4,
  },
  tileTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  tileNumWhite: {
    color: '#FFFFFF',
    fontSize: 36,
    fontWeight: '900',
    letterSpacing: -1,
  },
  tileNumGold: {
    color: '#FBD38D',
    fontSize: 36,
    fontWeight: '900',
    letterSpacing: -1,
  },
  whiteStampOuter: {
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.85)',
    borderRadius: 8,
    padding: 2,
    transform: [{ rotate: '-5deg' }],
  },
  whiteStampInner: {
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.85)',
    borderRadius: 5,
    paddingHorizontal: 7,
    paddingVertical: 1.5,
  },
  whiteStampText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 0.7,
  },
  tileLabel: {
    color: '#FFFFFF',
    fontSize: 15.5,
    fontWeight: '800',
  },
  tileSub: {
    color: 'rgba(255,255,255,0.82)',
    fontSize: 12,
    fontWeight: '500',
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  sectionTitle: {
    fontSize: 19,
    fontWeight: '900',
    letterSpacing: -0.4,
  },
  sectionSub: {
    fontSize: 13,
    marginTop: -6,
  },
  countPill: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999,
  },
  countPillText: {
    fontSize: 12.5,
    fontWeight: '800',
  },
  gridDesktop: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginHorizontal: -6,
  },
  gridCol: {
    width: '50%',
    paddingHorizontal: 6,
  },
  emptyBox: {
    borderRadius: 22,
    borderWidth: 1,
    padding: 24,
    alignItems: 'center',
    gap: 8,
  },
  emptyTitle: {
    fontSize: 15.5,
    fontWeight: '800',
    textAlign: 'center',
  },
  emptyDesc: {
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 19,
  },
  pillBtnPrimary: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 13,
  },
  pillBtnOutline: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 13,
    borderWidth: 1,
  },
  proBanner: {
    borderRadius: 24,
    padding: 18,
    gap: 14,
  },
  proIconCircle: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  proTitle: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '900',
  },
  proSub: {
    color: 'rgba(255,255,255,0.86)',
    fontSize: 12.5,
    marginTop: 2,
    lineHeight: 17,
  },
  proWhiteBtn: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    paddingVertical: 13,
    alignItems: 'center',
  },
  proWhiteBtnText: {
    fontSize: 14,
    fontWeight: '800',
  },
  radarCard: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 14,
    gap: 6,
  },
});
