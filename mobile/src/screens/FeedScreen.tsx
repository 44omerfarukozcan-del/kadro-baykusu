import React, { useMemo, useState } from 'react';
import {
  Image,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Announcement, MatchEvaluation, UserProfile } from '../types';
import { ThemePalette } from '../theme';
import { inferInstitutionCategory } from '../data/announcements';
import { isProfileBlank } from '../engine/matchingEngine';
import { PRIVACY_POLICY_URL } from '../config';
import { AnnouncementCard } from '../components/AnnouncementCard';

type StatusChip =
  | 'all'
  | 'memur'
  | 'sozlesmeli'
  | 'belediye'
  | 'iskur'
  | 'valilik'
  | 'adliye'
  | 'bakanlik'
  | 'universite'
  | 'micro';

type ScoreChip = 'all' | 'p94' | 'p93' | 'p3' | 'kpsssiz' | 'city' | 'saved';
type SortMode = 'deadline' | 'match' | 'quota' | 'newest';

interface FeedScreenProps {
  profile: UserProfile;
  announcements: Announcement[];
  evaluations: Record<string, MatchEvaluation>;
  savedIds: string[];
  trackedIds: string[];
  compareIds: string[];
  theme: ThemePalette;
  backendConnected: boolean;
  lastSyncedAt: string;
  onSelectAnnouncement: (id: string) => void;
  onToggleSave: (id: string) => void;
  onToggleCompare: (id: string) => void;
  onAddToCalendar: (announcement: Announcement) => void;
  onOpenCompare: () => void;
  onClearCompare: () => void;
  onSyncNow: () => void;
  onOpenLiveRadar: () => void;
  onOpenMatched: () => void;
  onOpenAiCoach: () => void;
  onOpenProfile: () => void;
  onOpenTool?: (tool: 'keyboard' | 'interview_prep' | 'ai_pref') => void;
}

function matchesStatusChip(a: Announcement, chip: StatusChip): boolean {
  if (chip === 'all') return true;
  const cat = inferInstitutionCategory(a);
  if (chip === 'memur') return a.statusCode === '4a' || a.statusCode === 'a_grubu';
  if (chip === 'sozlesmeli') return a.statusCode === '4b';
  if (chip === 'belediye') return cat === 'belediye';
  if (chip === 'iskur') return a.statusCode === 'iskur' || a.scoreType === 'KPSS_SIZ';
  if (chip === 'valilik') return cat === 'valilik' || cat === 'il_ozel_idare';
  if (chip === 'adliye') return cat === 'adliye';
  if (chip === 'bakanlik') return cat === 'bakanlik';
  if (chip === 'universite') return cat === 'universite';
  if (chip === 'micro') return a.quota <= 5;
  return true;
}

function matchesScoreChip(
  a: Announcement,
  chip: ScoreChip,
  residenceCity: string,
  savedIds: string[]
): boolean {
  if (chip === 'all') return true;
  const hasEduCodes = a.qualCodes.some((c) => c === '2001' || c === '3001' || c === '4001');
  if (chip === 'p94') {
    if (a.scoreType === 'KPSS_SIZ' || a.statusCode === 'iskur') return false;
    return hasEduCodes ? a.qualCodes.includes('2001') : a.eduReq === 'ortaogretim';
  }
  if (chip === 'p93') {
    if (a.scoreType === 'KPSS_SIZ' || a.statusCode === 'iskur') return false;
    return hasEduCodes ? a.qualCodes.includes('3001') : a.eduReq === 'onlisans';
  }
  if (chip === 'p3') {
    if (a.scoreType === 'KPSS_SIZ' || a.statusCode === 'iskur') return false;
    return hasEduCodes ? a.qualCodes.includes('4001') : a.eduReq === 'lisans';
  }
  if (chip === 'kpsssiz') return a.scoreType === 'KPSS_SIZ' || a.statusCode === 'iskur';
  if (chip === 'city') {
    if (!residenceCity.trim()) return false;
    return (
      a.cities.includes(residenceCity) ||
      a.cities.includes('Tüm Türkiye') ||
      a.cities.includes('81 İl') ||
      a.cities.includes('Türkiye Geneli')
    );
  }
  if (chip === 'saved') return savedIds.includes(a.id);
  return true;
}

export const FeedScreen: React.FC<FeedScreenProps> = ({
  profile,
  announcements,
  evaluations,
  savedIds,
  trackedIds,
  compareIds,
  theme,
  backendConnected,
  lastSyncedAt,
  onSelectAnnouncement,
  onToggleSave,
  onToggleCompare,
  onAddToCalendar,
  onOpenCompare,
  onClearCompare,
  onSyncNow,
  onOpenLiveRadar,
  onOpenMatched,
  onOpenAiCoach,
  onOpenProfile,
  onOpenTool,
}) => {
  const [statusChip, setStatusChip] = useState<StatusChip>('all');
  const [scoreChip, setScoreChip] = useState<ScoreChip>('all');
  const [onlyMatching, setOnlyMatching] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [sortMode, setSortMode] = useState<SortMode>('deadline');
  const [query, setQuery] = useState('');
  const { width: windowWidth } = useWindowDimensions();
  const isDesktop = Platform.OS === 'web' && windowWidth >= 960;

  const activeAdvancedFilterCount =
    (statusChip !== 'all' ? 1 : 0) +
    (scoreChip !== 'all' ? 1 : 0) +
    (sortMode !== 'deadline' ? 1 : 0);

  const resetAllFilters = () => {
    setStatusChip('all');
    setScoreChip('all');
    setOnlyMatching(false);
    setSortMode('deadline');
    setQuery('');
  };

  const counts = useMemo(() => {
    let matching = 0;
    let almost = 0;
    for (const a of announcements) {
      const ev = evaluations[a.id];
      if (!ev) continue;
      if (ev.tier === 'perfect') matching += 1;
      else if (ev.tier === 'almost') almost += 1;
    }
    return { matching, almost, all: announcements.length, saved: savedIds.length };
  }, [announcements, evaluations, savedIds]);

  const statusChips: Array<{ key: StatusChip; label: string; count: number }> = useMemo(() => {
    const items: Array<{ key: StatusChip; label: string }> = [
      { key: 'all', label: 'Tümü' },
      { key: 'memur', label: 'Memur' },
      { key: 'sozlesmeli', label: 'Sözleşmeli' },
      { key: 'belediye', label: 'Belediye' },
      { key: 'iskur', label: 'İŞKUR' },
      { key: 'valilik', label: 'Valilik & SYDV' },
      { key: 'adliye', label: 'Adliye' },
      { key: 'bakanlik', label: 'Bakanlık' },
      { key: 'universite', label: 'Üniversite' },
      { key: 'micro', label: '1–5 Kontenjan' },
    ];
    return items.map((it) => ({
      ...it,
      count: announcements.filter((a) => matchesStatusChip(a, it.key)).length,
    }));
  }, [announcements]);

  const scoreChips: Array<{ key: ScoreChip; label: string; count?: number }> = useMemo(
    () => [
      { key: 'all', label: 'Tüm puanlar' },
      {
        key: 'p94',
        label: 'Lise P94',
        count: announcements.filter((a) => matchesScoreChip(a, 'p94', profile.residenceCity, savedIds)).length,
      },
      {
        key: 'p93',
        label: 'Ön lisans P93',
        count: announcements.filter((a) => matchesScoreChip(a, 'p93', profile.residenceCity, savedIds)).length,
      },
      {
        key: 'p3',
        label: 'Lisans P3',
        count: announcements.filter((a) => matchesScoreChip(a, 'p3', profile.residenceCity, savedIds)).length,
      },
      {
        key: 'kpsssiz',
        label: "KPSS'siz",
        count: announcements.filter((a) => matchesScoreChip(a, 'kpsssiz', profile.residenceCity, savedIds)).length,
      },
      ...(profile.residenceCity.trim()
        ? [
            {
              key: 'city' as ScoreChip,
              label: profile.residenceCity,
              count: announcements.filter((a) =>
                matchesScoreChip(a, 'city', profile.residenceCity, savedIds)
              ).length,
            },
          ]
        : []),
      {
        key: 'saved',
        label: 'Kayıtlı',
        count: savedIds.length,
      },
    ],
    [announcements, profile.residenceCity, savedIds]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLocaleLowerCase('tr-TR');
    return announcements
      .filter((a) => {
        if (!evaluations[a.id]) return false;
        if (onlyMatching && evaluations[a.id].tier !== 'perfect') return false;
        if (!matchesStatusChip(a, statusChip)) return false;
        if (!matchesScoreChip(a, scoreChip, profile.residenceCity, savedIds)) return false;
        if (q) {
          const hay = [
            a.institution,
            a.title,
            a.statusType,
            a.qualCodes.join(' '),
            a.cities.join(' '),
            a.summary,
          ]
            .join(' ')
            .toLocaleLowerCase('tr-TR');
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        const evA = evaluations[a.id];
        const evB = evaluations[b.id];
        if (sortMode === 'match') {
          if (evB.matchPercentage !== evA.matchPercentage) {
            return evB.matchPercentage - evA.matchPercentage;
          }
          return evA.daysLeft - evB.daysLeft;
        }
        if (sortMode === 'quota') {
          if (b.quota !== a.quota) return b.quota - a.quota;
          return evA.daysLeft - evB.daysLeft;
        }
        if (sortMode === 'newest') {
          if (b.publishDate !== a.publishDate) return b.publishDate.localeCompare(a.publishDate);
          return evA.daysLeft - evB.daysLeft;
        }
        // Varsayılan: Son başvuru tarihi yaklaşanlar önce ("Bu hafta kapanıyor" akışı)
        if (evA.daysLeft !== evB.daysLeft) return evA.daysLeft - evB.daysLeft;
        return evB.matchPercentage - evA.matchPercentage;
      });
  }, [announcements, evaluations, statusChip, scoreChip, onlyMatching, sortMode, query, savedIds, profile.residenceCity]);

  const closingThisWeek = useMemo(
    () => filtered.filter((a) => (evaluations[a.id]?.daysLeft ?? 99) <= 7),
    [filtered, evaluations]
  );

  const otherOpen = useMemo(
    () => filtered.filter((a) => (evaluations[a.id]?.daysLeft ?? 99) > 7),
    [filtered, evaluations]
  );

  const renderCardList = (list: Announcement[]) => {
    if (isDesktop) {
      return (
        <View style={styles.cardsGridDesktop}>
          {list.map((ann) => (
            <View key={ann.id} style={styles.cardGridCol}>
              <AnnouncementCard
                announcement={ann}
                evaluation={evaluations[ann.id]}
                theme={theme}
                variant="calendar"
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
        variant="calendar"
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

  return (
    <View style={styles.root}>
      <ScrollView
        contentContainerStyle={[styles.scrollContent, isDesktop && styles.scrollContentDesktop]}
        showsVerticalScrollIndicator={false}
      >
        {/* Özgün Kadro Baykuşu Sade Başlığı */}
        <View style={[styles.editorialTop, isDesktop && styles.editorialTopDesktop]}>
          <View style={{ gap: 4, flex: isDesktop ? 1 : undefined }}>
            <Text style={[styles.bigHeadline, isDesktop && styles.bigHeadlineDesktop, { color: theme.text }]}>
              <Text style={{ color: theme.success }}>{announcements.length}</Text> güncel kamu ilanı
            </Text>
            <View style={styles.liveSubRow}>
              <View
                style={[
                  styles.livePulseOuter,
                  { backgroundColor: backendConnected ? theme.successSoft : theme.warningSoft },
                ]}
              >
                <View
                  style={[
                    styles.livePulseInner,
                    { backgroundColor: backendConnected ? theme.success : theme.warning },
                  ]}
                />
              </View>
              <Text style={[styles.liveSubText, { color: theme.textMuted }]} numberOfLines={1}>
                Canlı güncel ({lastSyncedAt}) · 81 İl
              </Text>
              {!isDesktop && (
                <View style={styles.topUtilityBtns}>
                  <Pressable
                    onPress={onOpenLiveRadar}
                    style={[styles.utilityChip, { backgroundColor: theme.surface, borderColor: theme.border }]}
                  >
                    <Ionicons name="add-outline" size={14} color={theme.success} />
                    <Text style={[styles.utilityChipText, { color: theme.text }]}>İlan Ekle</Text>
                  </Pressable>
                  <Pressable
                    onPress={onSyncNow}
                    style={[styles.utilityChip, { backgroundColor: theme.surface, borderColor: theme.border, paddingHorizontal: 8 }]}
                    accessibilityLabel="Yenile"
                  >
                    <Ionicons name="refresh-outline" size={14} color={theme.primary} />
                  </Pressable>
                </View>
              )}
            </View>
          </View>

          {isDesktop && (
            <View style={styles.topUtilityBtns}>
              <Pressable
                onPress={onOpenLiveRadar}
                style={[styles.utilityChip, { backgroundColor: theme.surface, borderColor: theme.border }]}
              >
                <Ionicons name="add-outline" size={14} color={theme.success} />
                <Text style={[styles.utilityChipText, { color: theme.text }]}>İlan Ekle</Text>
              </Pressable>
              <Pressable
                onPress={onSyncNow}
                style={[styles.utilityChip, { backgroundColor: theme.surface, borderColor: theme.border }]}
              >
                <Ionicons name="refresh-outline" size={14} color={theme.primary} />
                <Text style={[styles.utilityChipText, { color: theme.text }]}>Yenile</Text>
              </Pressable>
            </View>
          )}
        </View>

        {/* Sade & Kompakt Kadro Baykuşu Eşleşme Kartı */}
        {isProfileBlank(profile) ? (
          <Pressable
            onPress={onOpenProfile}
            style={[
              styles.spotlightHero,
              isDesktop && styles.spotlightHeroDesktop,
              { backgroundColor: theme.navy, borderWidth: 1, borderColor: 'rgba(245, 183, 0, 0.45)' },
            ]}
          >
            <View style={styles.spotlightLeft}>
              <Text style={[styles.spotlightEyebrow, { color: '#FFD966' }]}>
                PROFİLİN HENÜZ BOŞ
              </Text>
              <Text style={styles.spotlightHeading}>
                Bilgilerini gir, sana uyan ilanları gör
              </Text>
              <Text style={styles.spotlightDesc} numberOfLines={3}>
                Eğitim düzeyin, bölümün ve KPSS puanın henüz girilmedi. Bilgilerini 30 saniyede eklediğinde tüm güncel kamu ilanları sana özel eşleştirilir.
              </Text>

              <View style={styles.spotlightActions}>
                <View style={[styles.spotlightWhiteBtn, { backgroundColor: '#FFD966' }]}>
                  <Text style={[styles.spotlightWhiteBtnText, { color: '#0B2545' }]}>
                    Bilgilerimi Gir
                  </Text>
                  <Ionicons name="arrow-forward" size={14} color="#0B2545" />
                </View>
              </View>
            </View>

            <View style={[styles.spotlightCircle, { borderColor: 'rgba(245, 183, 0, 0.55)' }]}>
              <Image
                source={require('../../assets/owl-mascot.png')}
                style={styles.spotlightOwlImg}
              />
            </View>
          </Pressable>
        ) : (
          <Pressable
            onPress={onOpenMatched}
            style={[
              styles.spotlightHero,
              isDesktop && styles.spotlightHeroDesktop,
              { backgroundColor: theme.navy, borderWidth: 1, borderColor: 'rgba(245, 183, 0, 0.3)' },
            ]}
          >
            <View style={styles.spotlightLeft}>
              <View style={styles.spotlightNumberRow}>
                <Text style={[styles.spotlightBigNum, { color: '#FFD966' }]}>{counts.matching}</Text>
                <View style={{ flex: 1 }}>
                  <Text style={styles.spotlightHeading}>ilan profilinle uyumlu</Text>
                  <Text style={styles.spotlightDesc} numberOfLines={2}>
                    {counts.matching > 0
                      ? 'Temel şartlar uyuyor; başvuru öncesi PDF özel şartlarını kontrol et.'
                      : counts.almost > 0
                        ? `${counts.almost} ilanda sadece 1 şartı tamamlaman yeterli.`
                        : 'Profilinden puan ve bölümünü güncelleyip anında eşleştir.'}
                  </Text>
                </View>
              </View>

              <View style={styles.spotlightActions}>
                <View style={[styles.spotlightWhiteBtn, { backgroundColor: '#FFD966' }]}>
                  <Text style={[styles.spotlightWhiteBtnText, { color: '#0B2545' }]}>
                    Eşleşenleri gör
                  </Text>
                  <Ionicons name="arrow-forward" size={14} color="#0B2545" />
                </View>
              </View>
            </View>

            <View style={[styles.spotlightCircle, { borderColor: 'rgba(245, 183, 0, 0.55)' }]}>
              <Image
                source={require('../../assets/owl-mascot.png')}
                style={styles.spotlightOwlImg}
              />
            </View>
          </Pressable>
        )}

        {/* Tek Satır Arama + Filtrele Butonu */}
        <View style={styles.searchFilterRow}>
          <View style={[styles.searchBox, { flex: 1, backgroundColor: theme.surface, borderColor: theme.border }]}>
            <Ionicons name="search-outline" size={18} color={theme.textMuted} />
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder="Kurum, unvan veya şehir ara..."
              placeholderTextColor={theme.textMuted}
              style={[styles.searchInput, { color: theme.text }]}
            />
            {query.length > 0 && (
              <Pressable onPress={() => setQuery('')}>
                <Ionicons name="close-circle" size={18} color={theme.textMuted} />
              </Pressable>
            )}
          </View>

          <Pressable
            onPress={() => setFiltersOpen((prev) => !prev)}
            style={[
              styles.filterToggleBtn,
              {
                backgroundColor:
                  filtersOpen || activeAdvancedFilterCount > 0 ? theme.primary : theme.surface,
                borderColor:
                  filtersOpen || activeAdvancedFilterCount > 0 ? theme.primary : theme.border,
              },
            ]}
          >
            <Ionicons
              name="options-outline"
              size={17}
              color={filtersOpen || activeAdvancedFilterCount > 0 ? '#FFFFFF' : theme.text}
            />
            <Text
              style={{
                fontSize: 13,
                fontWeight: '800',
                color: filtersOpen || activeAdvancedFilterCount > 0 ? '#FFFFFF' : theme.text,
              }}
            >
              Filtrele
            </Text>
            {activeAdvancedFilterCount > 0 && (
              <View style={styles.filterCountBadge}>
                <Text style={{ fontSize: 11, fontWeight: '900', color: '#0B2545' }}>
                  {activeAdvancedFilterCount}
                </Text>
              </View>
            )}
          </Pressable>
        </View>

        {/* Tek Sade Hızlı Sekme Satırı (21 hap yerine sadece 6 temel seçim!) */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.pillsScroll}
        >
          {[
            {
              key: 'all',
              label: 'Tümü',
              count: announcements.length,
              active: !onlyMatching && statusChip === 'all' && scoreChip === 'all',
              onPress: () => {
                setOnlyMatching(false);
                setStatusChip('all');
                setScoreChip('all');
              },
            },
            {
              key: 'matching',
              label: 'Bana Uygun',
              count: isProfileBlank(profile) ? 0 : counts.matching,
              active: onlyMatching,
              onPress: () => {
                if (isProfileBlank(profile)) {
                  onOpenProfile();
                } else {
                  setOnlyMatching((prev) => !prev);
                }
              },
            },
            {
              key: 'sozlesmeli',
              label: 'Sözleşmeli',
              count: statusChips.find((s) => s.key === 'sozlesmeli')?.count ?? 0,
              active: statusChip === 'sozlesmeli',
              onPress: () => setStatusChip((prev) => (prev === 'sozlesmeli' ? 'all' : 'sozlesmeli')),
            },
            {
              key: 'memur',
              label: 'Memur',
              count: statusChips.find((s) => s.key === 'memur')?.count ?? 0,
              active: statusChip === 'memur',
              onPress: () => setStatusChip((prev) => (prev === 'memur' ? 'all' : 'memur')),
            },
            {
              key: 'belediye',
              label: 'Belediye',
              count: statusChips.find((s) => s.key === 'belediye')?.count ?? 0,
              active: statusChip === 'belediye',
              onPress: () => setStatusChip((prev) => (prev === 'belediye' ? 'all' : 'belediye')),
            },
            {
              key: 'iskur',
              label: 'İŞKUR',
              count: statusChips.find((s) => s.key === 'iskur')?.count ?? 0,
              active: statusChip === 'iskur',
              onPress: () => setStatusChip((prev) => (prev === 'iskur' ? 'all' : 'iskur')),
            },
          ].map((item) => (
            <Pressable
              key={item.key}
              onPress={item.onPress}
              style={[
                styles.filterPill,
                {
                  backgroundColor: item.active ? theme.primary : theme.surface,
                  borderColor: item.active ? theme.primary : theme.border,
                },
              ]}
            >
              <Text
                style={[
                  styles.filterPillText,
                  { color: item.active ? '#FFFFFF' : theme.text },
                ]}
              >
                {item.label}
              </Text>
              <Text
                style={[
                  styles.filterPillCount,
                  { color: item.active ? 'rgba(255,255,255,0.78)' : theme.textMuted },
                ]}
              >
                {item.count}
              </Text>
            </Pressable>
          ))}
        </ScrollView>

        {/* Detaylı Filtreleme & Sıralama Paneli (Yalnızca "Filtrele"ye basınca açılır) */}
        {filtersOpen && (
          <View
            style={[
              styles.filterDrawer,
              { backgroundColor: theme.surface, borderColor: theme.border },
            ]}
          >
            <View style={styles.filterDrawerHeader}>
              <Text style={[styles.filterDrawerTitle, { color: theme.text }]}>
                Detaylı Filtre & Sıralama
              </Text>
              <Pressable onPress={resetAllFilters}>
                <Text style={{ fontSize: 12.5, fontWeight: '700', color: theme.primary }}>
                  Sıfırla
                </Text>
              </Pressable>
            </View>

            <View style={{ gap: 6 }}>
              <Text style={[styles.filterGroupLbl, { color: theme.textMuted }]}>Kurum & Statü</Text>
              <View style={styles.filterWrap}>
                {statusChips.map((c) => {
                  const active = statusChip === c.key;
                  return (
                    <Pressable
                      key={c.key}
                      onPress={() => setStatusChip(c.key)}
                      style={[
                        styles.drawerChip,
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
                          color: active ? '#FFFFFF' : theme.text,
                        }}
                      >
                        {c.label} ({c.count})
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            <View style={{ gap: 6 }}>
              <Text style={[styles.filterGroupLbl, { color: theme.textMuted }]}>
                Puan Türü & Konum
              </Text>
              <View style={styles.filterWrap}>
                {scoreChips.map((c) => {
                  const active = scoreChip === c.key;
                  return (
                    <Pressable
                      key={c.key}
                      onPress={() => setScoreChip(c.key)}
                      style={[
                        styles.drawerChip,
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
                          color: active ? '#FFFFFF' : theme.text,
                        }}
                      >
                        {c.label}
                        {typeof c.count === 'number' ? ` (${c.count})` : ''}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            <View style={{ gap: 6 }}>
              <Text style={[styles.filterGroupLbl, { color: theme.textMuted }]}>Sıralama</Text>
              <View style={styles.filterWrap}>
                {(
                  [
                    ['deadline', 'Son gün yaklaşan'],
                    ['match', 'En uyumlu'],
                    ['quota', 'En çok kadro'],
                    ['newest', 'En yeni'],
                  ] as Array<[SortMode, string]>
                ).map(([mode, lbl]) => {
                  const active = sortMode === mode;
                  return (
                    <Pressable
                      key={mode}
                      onPress={() => setSortMode(mode)}
                      style={[
                        styles.drawerChip,
                        {
                          backgroundColor: active ? theme.primarySoft : theme.surfaceAlt,
                          borderColor: active ? theme.primary : theme.border,
                        },
                      ]}
                    >
                      <Text
                        style={{
                          fontSize: 12,
                          fontWeight: active ? '800' : '700',
                          color: active ? theme.primary : theme.text,
                        }}
                      >
                        {lbl}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            <Pressable
              onPress={() => setFiltersOpen(false)}
              style={[styles.drawerApplyBtn, { backgroundColor: theme.navy }]}
            >
              <Text style={{ color: '#FFD966', fontSize: 13, fontWeight: '800' }}>
                {filtered.length} İlanı Göster
              </Text>
            </Pressable>
          </View>
        )}

        {/* Panel kapalıyken seçili gelişmiş filtre varsa tek satır özet göster */}
        {!filtersOpen &&
          (scoreChip !== 'all' ||
            sortMode !== 'deadline' ||
            ['valilik', 'adliye', 'bakanlik', 'universite', 'micro'].includes(statusChip)) && (
            <View style={styles.activeSummaryRow}>
              {statusChip !== 'all' &&
                ['valilik', 'adliye', 'bakanlik', 'universite', 'micro'].includes(statusChip) && (
                  <Pressable
                    onPress={() => setStatusChip('all')}
                    style={[styles.activeTagChip, { backgroundColor: theme.primarySoft }]}
                  >
                    <Text style={{ fontSize: 11.5, fontWeight: '800', color: theme.primary }}>
                      {statusChips.find((s) => s.key === statusChip)?.label} ✕
                    </Text>
                  </Pressable>
                )}
              {scoreChip !== 'all' && (
                <Pressable
                  onPress={() => setScoreChip('all')}
                  style={[styles.activeTagChip, { backgroundColor: theme.primarySoft }]}
                >
                  <Text style={{ fontSize: 11.5, fontWeight: '800', color: theme.primary }}>
                    {scoreChips.find((s) => s.key === scoreChip)?.label} ✕
                  </Text>
                </Pressable>
              )}
              {sortMode !== 'deadline' && (
                <Pressable
                  onPress={() => setSortMode('deadline')}
                  style={[styles.activeTagChip, { backgroundColor: theme.surfaceAlt }]}
                >
                  <Text style={{ fontSize: 11.5, fontWeight: '700', color: theme.textMuted }}>
                    Sıra: {sortMode === 'match' ? 'En uyumlu' : sortMode === 'quota' ? 'En çok kadro' : 'En yeni'} ✕
                  </Text>
                </Pressable>
              )}
            </View>
          )}

        {/* İŞKUR veya Valilik & SYDV seçildiğinde tek tık e-Devlet kısayolu */}
        {(statusChip === 'iskur' || statusChip === 'valilik' || scoreChip === 'kpsssiz') && (
          <View
            style={[
              styles.portalQuickBox,
              { backgroundColor: theme.surface, borderColor: theme.border },
            ]}
          >
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={[styles.portalQuickTitle, { color: theme.text }]}>
                {statusChip === 'valilik'
                  ? '81 İl Valiliği + e-Devlet SYDV Portalı'
                  : 'İŞKUR e-Şube Canlı Kamu İşçi İlanları'}
              </Text>
              <Text style={[styles.portalQuickSub, { color: theme.textMuted }]}>
                {statusChip === 'valilik'
                  ? 'Açık Valilik/SYDV duyuruları aşağıda. e-Devlet girişli vakıf ilanları için resmi sayfayı aç:'
                  : 'SBB ve Valiliklerden gelen sürekli işçi & İUP ilanları aşağıda. Tüm e-Şube ilanları için:'}
              </Text>
            </View>
            <Pressable
              onPress={() =>
                Linking.openURL(
                  statusChip === 'valilik'
                    ? 'https://vakifilan.aile.gov.tr'
                    : 'https://esube.iskur.gov.tr/Istihdam/AcikIsIlanAra.aspx'
                )
              }
              style={[styles.portalBtnPrimary, { backgroundColor: theme.heroBlue }]}
            >
              <Text style={styles.portalBtnPrimaryText}>
                {statusChip === 'valilik' ? 'SYDV Aç' : 'İŞKUR Aç'}
              </Text>
              <Ionicons name="open-outline" size={14} color="#FFFFFF" />
            </Pressable>
          </View>
        )}

        {/* İlan Listesi — "Bu hafta kapanıyor" + "Diğer açık ilanlar" */}
        {announcements.length === 0 ? (
          <View style={[styles.emptyCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <Ionicons name="cloud-download-outline" size={32} color={theme.heroBlue} />
            <Text style={[styles.emptyTitle, { color: theme.text }]}>
              Resmî kamu ilanları yükleniyor…
            </Text>
            <Text style={[styles.emptySub, { color: theme.textMuted }]}>
              SBB Kamu İlan, 81 Valilik, Belediyeler, Adalet ve Resmî Gazete’den güncel açık ilanlar getiriliyor.
            </Text>
          </View>
        ) : filtered.length === 0 ? (
          <View style={[styles.emptyCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <Ionicons name="search-outline" size={32} color={theme.textMuted} />
            <Text style={[styles.emptyTitle, { color: theme.text }]}>
              Bu filtrede ilan bulunamadı
            </Text>
            <Text style={[styles.emptySub, { color: theme.textMuted }]}>
              Filtreleri sıfırlayarak aktif {announcements.length} resmi ilanın tamamını görebilirsin.
            </Text>
            <Pressable
              onPress={resetAllFilters}
              style={[styles.emptyBtn, { backgroundColor: theme.primary }]}
            >
              <Text style={{ color: '#FFFFFF', fontWeight: '800', fontSize: 13 }}>
                Tüm İlanları Göster
              </Text>
            </Pressable>
          </View>
        ) : (
          <View style={{ gap: 16 }}>
            {closingThisWeek.length > 0 && (
              <View style={{ gap: 10 }}>
                <View style={styles.groupHeaderRow}>
                  <Text style={[styles.groupTitle, { color: theme.text }]}>
                    Bu hafta kapanıyor
                  </Text>
                  <View style={[styles.groupBadge, { backgroundColor: theme.surfaceAlt }]}>
                    <Text style={[styles.groupBadgeText, { color: theme.textMuted }]}>
                      {closingThisWeek.length}
                    </Text>
                  </View>
                </View>
                {renderCardList(closingThisWeek)}
              </View>
            )}

            {otherOpen.length > 0 && (
              <View style={{ gap: 10 }}>
                <View style={styles.groupHeaderRow}>
                  <Text style={[styles.groupTitle, { color: theme.text }]}>
                    {closingThisWeek.length > 0 ? 'Diğer açık ilanlar' : 'Güncel açık ilanlar'}
                  </Text>
                  <View style={[styles.groupBadge, { backgroundColor: theme.surfaceAlt }]}>
                    <Text style={[styles.groupBadgeText, { color: theme.textMuted }]}>
                      {otherOpen.length}
                    </Text>
                  </View>
                </View>
                {renderCardList(otherOpen)}
              </View>
            )}
          </View>
        )}

        {/* Sınava ve Mülakata Hazırlık Araçları Vitrini */}
        {onOpenTool && (
          <View style={{ gap: 10, marginTop: 12 }}>
            <Text style={[styles.groupTitle, { color: theme.text }]}>
              Sınav ve mülakat hazırlık araçları
            </Text>
            <View style={isDesktop ? styles.toolsStripDesktop : { gap: 10 }}>
              <Pressable
                onPress={() => onOpenTool('keyboard')}
                style={[
                  styles.toolCard,
                  isDesktop && { flex: 1 },
                  { backgroundColor: theme.surface, borderColor: theme.border },
                ]}
              >
                <View style={[styles.toolIconBox, { backgroundColor: theme.primarySoft }]}>
                  <Ionicons name="keypad-outline" size={20} color={theme.primary} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.toolCardTitle, { color: theme.text }]}>
                    Zabıt Kâtibi Klavye Testi
                  </Text>
                  <Text style={[styles.toolCardSub, { color: theme.textMuted }]}>
                    3 dakikada 90 kelime hedefi, F/Q klavye ve resmi mevzuat metinleri.
                  </Text>
                </View>
                <Ionicons name="chevron-forward" size={16} color={theme.textMuted} />
              </Pressable>

              <Pressable
                onPress={() => onOpenTool('interview_prep')}
                style={[
                  styles.toolCard,
                  isDesktop && { flex: 1 },
                  { backgroundColor: theme.surface, borderColor: theme.border },
                ]}
              >
                <View style={[styles.toolIconBox, { backgroundColor: theme.successSoft }]}>
                  <Ionicons name="school-outline" size={20} color={theme.success} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.toolCardTitle, { color: theme.text }]}>
                    Kamu Mülakatı Denemeleri
                  </Text>
                  <Text style={[styles.toolCardSub, { color: theme.textMuted }]}>
                    Süreli toplu sınavlar, açıklamalı çözümler ve hata defteri.
                  </Text>
                </View>
                <Ionicons name="chevron-forward" size={16} color={theme.textMuted} />
              </Pressable>

              <Pressable
                onPress={() => onOpenTool('ai_pref')}
                style={[
                  styles.toolCard,
                  isDesktop && { flex: 1 },
                  { backgroundColor: theme.surface, borderColor: theme.border },
                ]}
              >
                <View style={[styles.toolIconBox, { backgroundColor: theme.goldSoft }]}>
                  <Ionicons name="compass-outline" size={20} color={theme.goldText} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.toolCardTitle, { color: theme.text }]}>
                    Baykuş AI Tercih Danışmanı
                  </Text>
                  <Text style={[styles.toolCardSub, { color: theme.textMuted }]}>
                    Puanına ve iline göre akıllı tercih sırası ve ölü tercih denetimi.
                  </Text>
                </View>
                <Ionicons name="chevron-forward" size={16} color={theme.textMuted} />
              </Pressable>
            </View>
          </View>
        )}

        {/* Resmî Devlet Portalları */}
        <View
          style={[
            styles.officialPortalsStrip,
            { backgroundColor: theme.surface, borderColor: theme.border },
          ]}
        >
          <View style={{ gap: 2 }}>
            <Text style={[styles.portalQuickTitle, { color: theme.text }]}>
              Doğrudan resmî başvuru portalları
            </Text>
            <Text style={[styles.portalQuickSub, { color: theme.textMuted }]}>
              e-Devlet girişi gerektiren devlet portallarına tek tıkla ulaş:
            </Text>
          </View>
          <View style={styles.officialPortalRow}>
            {[
              { label: 'İŞKUR e-Şube', url: 'https://esube.iskur.gov.tr/Istihdam/AcikIsIlanAra.aspx', icon: 'briefcase-outline' as const },
              { label: 'SYDV Vakıf İlan', url: 'https://vakifilan.aile.gov.tr', icon: 'business-outline' as const },
              { label: 'Kariyer Kapısı', url: 'https://kariyerkapisi.gov.tr', icon: 'shield-checkmark-outline' as const },
              { label: 'SBB Kamu İlan', url: 'https://kamuilan.sbb.gov.tr', icon: 'document-text-outline' as const },
            ].map((p) => (
              <Pressable
                key={p.label}
                onPress={() => Linking.openURL(p.url)}
                style={[
                  styles.officialPortalChip,
                  { backgroundColor: theme.surfaceAlt, borderColor: theme.border },
                ]}
              >
                <Ionicons name={p.icon} size={14} color={theme.primary} />
                <Text style={[styles.officialPortalChipText, { color: theme.text }]}>{p.label}</Text>
                <Ionicons name="open-outline" size={12} color={theme.textMuted} />
              </Pressable>
            ))}
          </View>
        </View>

        {/* Web Alt Bilgisi */}
        {Platform.OS === 'web' && (
          <View style={[styles.webFooter, { borderTopColor: theme.border }]}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Image
                source={require('../../assets/owl-mascot.png')}
                style={{ width: 24, height: 24, borderRadius: 12 }}
              />
              <Text style={{ fontSize: 13, fontWeight: '800', color: theme.text }}>
                Kadro Baykuşu
              </Text>
              <Text style={{ fontSize: 12, color: theme.textMuted }}>
                · 81 İl KPSS ve Kamu İlanları
              </Text>
            </View>
            <View style={styles.footerLinks}>
              <Pressable onPress={() => Linking.openURL(PRIVACY_POLICY_URL)}>
                <Text style={[styles.footerLinkText, { color: theme.primary }]}>
                  Gizlilik & KVKK
                </Text>
              </Pressable>
              <Text style={{ color: theme.textMuted }}>·</Text>
              <Pressable onPress={() => Linking.openURL('mailto:kadrobaykusu@gmail.com')}>
                <Text style={[styles.footerLinkText, { color: theme.textMuted }]}>
                  kadrobaykusu@gmail.com
                </Text>
              </Pressable>
              <Text style={{ color: theme.textMuted }}>·</Text>
              <Pressable onPress={() => Linking.openURL('https://instagram.com/kadrobaykusu')}>
                <Text style={[styles.footerLinkText, { color: theme.textMuted }]}>
                  @kadrobaykusu
                </Text>
              </Pressable>
              <Text style={{ fontSize: 11.5, color: theme.textMuted }}>© 2026</Text>
            </View>
          </View>
        )}
      </ScrollView>

      {/* İlan Karşılaştırma Alt Çubuğu */}
      {compareIds.length > 0 && (
        <View style={[styles.compareBar, { backgroundColor: theme.navy }]}>
          <Text style={styles.compareBarText}>
            {compareIds.length} ilan karşılaştırmaya seçildi
          </Text>
          <View style={styles.compareBarActions}>
            <Pressable onPress={onClearCompare} style={styles.compareClear}>
              <Text style={{ color: '#CBD5E1', fontSize: 12, fontWeight: '700' }}>Temizle</Text>
            </Pressable>
            <Pressable
              onPress={onOpenCompare}
              style={[styles.compareGoBtn, { backgroundColor: '#FFD966' }]}
            >
              <Text style={{ color: '#0B2545', fontSize: 12, fontWeight: '900' }}>
                Karşılaştır →
              </Text>
            </Pressable>
          </View>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 96,
    gap: 14,
  },
  scrollContentDesktop: {
    paddingHorizontal: 24,
    paddingTop: 20,
    gap: 18,
  },
  editorialTop: {
    flexDirection: 'column',
    gap: 8,
  },
  editorialTopDesktop: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: 12,
  },
  bigHeadline: {
    fontSize: 24,
    fontWeight: '900',
    lineHeight: 30,
    letterSpacing: -0.6,
  },
  bigHeadlineDesktop: {
    fontSize: 30,
    lineHeight: 36,
  },
  liveSubRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  livePulseOuter: {
    width: 14,
    height: 14,
    borderRadius: 7,
    alignItems: 'center',
    justifyContent: 'center',
  },
  livePulseInner: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  liveSubText: {
    fontSize: 12.5,
    fontWeight: '500',
    flex: 1,
  },
  topUtilityBtns: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  utilityChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
  },
  utilityChipText: {
    fontSize: 12,
    fontWeight: '700',
  },
  spotlightHero: {
    borderRadius: 22,
    paddingHorizontal: 16,
    paddingVertical: 15,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    overflow: 'hidden',
  },
  spotlightHeroDesktop: {
    paddingHorizontal: 24,
    paddingVertical: 18,
  },
  spotlightLeft: {
    flex: 1,
    gap: 8,
  },
  spotlightEyebrow: {
    color: 'rgba(255,255,255,0.78)',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.2,
  },
  spotlightNumberRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  spotlightBigNum: {
    color: '#FFFFFF',
    fontSize: 36,
    fontWeight: '900',
    lineHeight: 40,
    letterSpacing: -1.2,
  },
  spotlightHeading: {
    color: '#FFFFFF',
    fontSize: 16.5,
    fontWeight: '800',
    lineHeight: 20,
    letterSpacing: -0.2,
  },
  spotlightDesc: {
    color: 'rgba(255,255,255,0.82)',
    fontSize: 12.5,
    marginTop: 2,
    lineHeight: 17,
  },
  spotlightActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 8,
    marginTop: 2,
  },
  spotlightWhiteBtn: {
    backgroundColor: '#FFFFFF',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 12,
  },
  spotlightWhiteBtnText: {
    fontSize: 13,
    fontWeight: '800',
  },
  spotlightGhostBtn: {
    backgroundColor: 'rgba(255,255,255,0.16)',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 14,
  },
  spotlightGhostBtnText: {
    color: '#FFFFFF',
    fontSize: 12.5,
    fontWeight: '700',
  },
  spotlightArtwork: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  spotlightCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: 'rgba(255,255,255,0.14)',
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.28)',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  spotlightOwlImg: {
    width: 54,
    height: 54,
    borderRadius: 27,
  },
  spotlightTagPill: {
    backgroundColor: '#F5C451',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 7,
    transform: [{ rotate: '-4deg' }],
  },
  spotlightTagText: {
    color: '#0B2545',
    fontSize: 9.5,
    fontWeight: '900',
    letterSpacing: 0.6,
  },
  searchFilterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    borderRadius: 15,
    borderWidth: 1,
    paddingHorizontal: 13,
    paddingVertical: 10,
  },
  filterToggleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: 15,
    borderWidth: 1,
    paddingHorizontal: 13,
    paddingVertical: 10,
  },
  filterCountBadge: {
    backgroundColor: '#FFD966',
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  filterDrawer: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 14,
    gap: 12,
  },
  filterDrawerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  filterDrawerTitle: {
    fontSize: 14,
    fontWeight: '800',
  },
  filterGroupLbl: {
    fontSize: 11.5,
    fontWeight: '700',
  },
  filterWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
  },
  drawerChip: {
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 10,
    borderWidth: 1,
  },
  drawerApplyBtn: {
    paddingVertical: 11,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 2,
  },
  activeSummaryRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  activeTagChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    fontWeight: '500',
    paddingVertical: 0,
  },
  pillsScroll: {
    gap: 8,
    paddingVertical: 1,
  },
  filterPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 999,
    borderWidth: 1,
  },
  filterPillText: {
    fontSize: 13,
    fontWeight: '700',
  },
  filterPillCount: {
    fontSize: 12.5,
    fontWeight: '600',
  },
  sortRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 6,
  },
  sortLabel: {
    fontSize: 12,
    fontWeight: '700',
    marginRight: 2,
  },
  sortChip: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
  },
  groupHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  groupTitle: {
    fontSize: 18.5,
    fontWeight: '900',
    letterSpacing: -0.4,
  },
  groupBadge: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999,
  },
  groupBadgeText: {
    fontSize: 12.5,
    fontWeight: '800',
  },
  cardsGridDesktop: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginHorizontal: -6,
  },
  cardGridCol: {
    width: '50%',
    paddingHorizontal: 6,
  },
  portalQuickBox: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 15,
    gap: 10,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  portalQuickTitle: {
    fontSize: 14,
    fontWeight: '800',
  },
  portalQuickSub: {
    fontSize: 12.5,
    lineHeight: 18,
  },
  portalBtnPrimary: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 12,
  },
  portalBtnPrimaryText: {
    color: '#FFFFFF',
    fontSize: 12.5,
    fontWeight: '800',
  },
  toolsStripDesktop: {
    flexDirection: 'row',
    gap: 12,
  },
  toolCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: 20,
    borderWidth: 1,
    padding: 14,
  },
  toolIconBox: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  toolCardTitle: {
    fontSize: 14,
    fontWeight: '800',
  },
  toolCardSub: {
    fontSize: 12,
    lineHeight: 17,
    marginTop: 2,
  },
  officialPortalsStrip: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 16,
    gap: 12,
    marginTop: 4,
  },
  officialPortalRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  officialPortalChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 12,
    borderWidth: 1,
  },
  officialPortalChipText: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  webFooter: {
    marginTop: 12,
    paddingTop: 18,
    paddingBottom: 12,
    borderTopWidth: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  footerLinks: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 8,
  },
  footerLinkText: {
    fontSize: 12,
    fontWeight: '700',
  },
  emptyCard: {
    borderRadius: 22,
    borderWidth: 1,
    padding: 28,
    alignItems: 'center',
    gap: 10,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '800',
  },
  emptySub: {
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 19,
  },
  emptyBtn: {
    marginTop: 4,
    paddingHorizontal: 18,
    paddingVertical: 11,
    borderRadius: 14,
  },
  compareBar: {
    position: 'absolute',
    left: 16,
    right: 16,
    bottom: 14,
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  compareBarText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  compareBarActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  compareClear: {
    paddingHorizontal: 6,
    paddingVertical: 4,
  },
  compareGoBtn: {
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: 10,
  },
});
