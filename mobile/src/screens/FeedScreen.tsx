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
  const [sortMode, setSortMode] = useState<SortMode>('deadline');
  const [query, setQuery] = useState('');
  const { width: windowWidth } = useWindowDimensions();
  const isDesktop = Platform.OS === 'web' && windowWidth >= 960;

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
      {
        key: 'city',
        label: profile.residenceCity,
        count: announcements.filter((a) => matchesScoreChip(a, 'city', profile.residenceCity, savedIds)).length,
      },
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
  }, [announcements, evaluations, statusChip, scoreChip, sortMode, query, savedIds, profile.residenceCity]);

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
        {/* Özgün Kadro Baykuşu Başlığı */}
        <View style={[styles.editorialTop, isDesktop && styles.editorialTopDesktop]}>
          <View style={{ gap: 6, flex: isDesktop ? 1 : undefined }}>
            <Text style={[styles.bigHeadline, isDesktop && styles.bigHeadlineDesktop, { color: theme.text }]}>
              <Text style={{ color: theme.success }}>{announcements.length}</Text> güncel kamu ilanı açık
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
                Son tarama {lastSyncedAt} · SBB, 81 Valilik, Belediye, Adalet, İŞKUR
              </Text>
              {!isDesktop && (
                <View style={styles.topUtilityBtns}>
                  <Pressable
                    onPress={onOpenLiveRadar}
                    style={[styles.utilityChip, { backgroundColor: theme.surface, borderColor: theme.border }]}
                  >
                    <Ionicons name="add-circle-outline" size={13} color={theme.success} />
                    <Text style={[styles.utilityChipText, { color: theme.text }]}>İlan Ekle</Text>
                  </Pressable>
                  <Pressable
                    onPress={onSyncNow}
                    style={[styles.utilityChip, { backgroundColor: theme.surface, borderColor: theme.border }]}
                  >
                    <Ionicons name="refresh-outline" size={13} color={theme.primary} />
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
                <Ionicons name="add-circle-outline" size={14} color={theme.success} />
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

        {/* Kadro Baykuşu Özgün Gece Laciverti & Altın Vitrin Kartı */}
        <View
          style={[
            styles.spotlightHero,
            isDesktop && styles.spotlightHeroDesktop,
            { backgroundColor: theme.navy, borderWidth: 1, borderColor: 'rgba(245, 183, 0, 0.32)' },
          ]}
        >
          <View style={styles.spotlightLeft}>
            <Text style={[styles.spotlightEyebrow, { color: '#FFD966' }]}>KADRO BAYKUŞU EŞLEŞMESİ</Text>
            <View style={styles.spotlightNumberRow}>
              <Text style={[styles.spotlightBigNum, { color: '#FFD966' }]}>{counts.matching}</Text>
              <View style={{ flex: 1 }}>
                <Text style={styles.spotlightHeading}>ilana hemen başvurabilirsin</Text>
                <Text style={styles.spotlightDesc}>
                  {counts.matching > 0
                    ? 'Eğitim, KPSS puanı ve yaş şartların eksiksiz uyuyor.'
                    : counts.almost > 0
                      ? `${counts.almost} ilanda sadece 1 şartı tamamlaman yeterli.`
                      : 'Profilinden puan ve bölümünü güncelleyip hemen eşleştir.'}
                </Text>
              </View>
            </View>

            <View style={styles.spotlightActions}>
              <Pressable onPress={onOpenMatched} style={[styles.spotlightWhiteBtn, { backgroundColor: '#FFD966' }]}>
                <Text style={[styles.spotlightWhiteBtnText, { color: '#0B2545' }]}>
                  Eşleşenleri gör
                </Text>
                <Ionicons name="arrow-forward" size={15} color="#0B2545" />
              </Pressable>

              <Pressable onPress={onOpenAiCoach} style={styles.spotlightGhostBtn}>
                <Ionicons name="sparkles-outline" size={14} color="#FFD966" />
                <Text style={styles.spotlightGhostBtnText}>Baykuş AI</Text>
              </Pressable>

              <Pressable onPress={onOpenProfile} style={styles.spotlightGhostBtn}>
                <Ionicons name="options-outline" size={14} color="#FFFFFF" />
                <Text style={styles.spotlightGhostBtnText}>Profil</Text>
              </Pressable>
            </View>
          </View>

          <View style={styles.spotlightArtwork}>
            <View style={[styles.spotlightCircle, { borderColor: 'rgba(245, 183, 0, 0.55)' }]}>
              <Image
                source={require('../../assets/owl-mascot.png')}
                style={styles.spotlightOwlImg}
              />
            </View>
            <View style={[styles.spotlightTagPill, { backgroundColor: 'rgba(245, 183, 0, 0.2)', borderWidth: 1, borderColor: 'rgba(245, 183, 0, 0.5)', transform: [] }]}>
              <Text style={[styles.spotlightTagText, { color: '#FFD966' }]}>BAYKUŞ RADARI</Text>
            </View>
          </View>
        </View>

        {/* Temiz Arama Kutusu */}
        <View style={[styles.searchBox, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <Ionicons name="search-outline" size={18} color={theme.textMuted} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Kurum, unvan veya şehir ara"
            placeholderTextColor={theme.textMuted}
            style={[styles.searchInput, { color: theme.text }]}
          />
          {query.length > 0 && (
            <Pressable onPress={() => setQuery('')}>
              <Ionicons name="close-circle" size={18} color={theme.textMuted} />
            </Pressable>
          )}
        </View>

        {/* Satır 1: Kurum / Statü Filtre Hapları (Canlı Sayılarla) */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.pillsScroll}
        >
          {statusChips.map((c) => {
            const active = statusChip === c.key;
            return (
              <Pressable
                key={c.key}
                onPress={() => setStatusChip(c.key)}
                style={[
                  styles.filterPill,
                  {
                    backgroundColor: active ? theme.primary : theme.surface,
                    borderColor: active ? theme.primary : theme.border,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.filterPillText,
                    { color: active ? '#FFFFFF' : theme.text },
                  ]}
                >
                  {c.label}
                </Text>
                <Text
                  style={[
                    styles.filterPillCount,
                    { color: active ? 'rgba(255,255,255,0.72)' : theme.textMuted },
                  ]}
                >
                  {c.count}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {/* Satır 2: Puan Türü / Mezuniyet Filtre Hapları */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.pillsScroll}
        >
          {scoreChips.map((c) => {
            const active = scoreChip === c.key;
            return (
              <Pressable
                key={c.key}
                onPress={() => setScoreChip(c.key)}
                style={[
                  styles.filterPill,
                  {
                    backgroundColor: active ? theme.primary : theme.surface,
                    borderColor: active ? theme.primary : theme.border,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.filterPillText,
                    { color: active ? '#FFFFFF' : theme.text },
                  ]}
                >
                  {c.label}
                </Text>
                {typeof c.count === 'number' && (
                  <Text
                    style={[
                      styles.filterPillCount,
                      { color: active ? 'rgba(255,255,255,0.72)' : theme.textMuted },
                    ]}
                  >
                    {c.count}
                  </Text>
                )}
              </Pressable>
            );
          })}
        </ScrollView>

        {/* Akıllı Sıralama Şeridi (Tek satır yatay kaydırılabilir) */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.sortRow}
        >
          <Text style={[styles.sortLabel, { color: theme.textMuted }]}>Sırala:</Text>
          {(
            [
              ['deadline', 'Son gün'],
              ['match', 'En uygun'],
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
                  styles.sortChip,
                  {
                    backgroundColor: active ? theme.primarySoft : 'transparent',
                    borderColor: active ? theme.primary : theme.border,
                  },
                ]}
              >
                <Text
                  style={{
                    fontSize: 12,
                    fontWeight: active ? '800' : '600',
                    color: active ? theme.primary : theme.textMuted,
                  }}
                >
                  {lbl}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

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
              onPress={() => {
                setStatusChip('all');
                setScoreChip('all');
                setQuery('');
              }}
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
    fontSize: 30,
    fontWeight: '900',
    lineHeight: 36,
    letterSpacing: -0.9,
  },
  bigHeadlineDesktop: {
    fontSize: 36,
    lineHeight: 42,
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
    borderRadius: 26,
    padding: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 14,
    overflow: 'hidden',
  },
  spotlightHeroDesktop: {
    paddingHorizontal: 28,
    paddingVertical: 24,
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
    gap: 12,
  },
  spotlightBigNum: {
    color: '#FFFFFF',
    fontSize: 44,
    fontWeight: '900',
    lineHeight: 48,
    letterSpacing: -1.5,
  },
  spotlightHeading: {
    color: '#FFFFFF',
    fontSize: 19,
    fontWeight: '800',
    lineHeight: 23,
    letterSpacing: -0.3,
  },
  spotlightDesc: {
    color: 'rgba(255,255,255,0.85)',
    fontSize: 13,
    marginTop: 2,
    lineHeight: 18,
  },
  spotlightActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 8,
    marginTop: 6,
  },
  spotlightWhiteBtn: {
    backgroundColor: '#FFFFFF',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 14,
  },
  spotlightWhiteBtnText: {
    fontSize: 13.5,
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
    width: 82,
    height: 82,
    borderRadius: 41,
    backgroundColor: 'rgba(255,255,255,0.16)',
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.28)',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  spotlightOwlImg: {
    width: 74,
    height: 74,
    borderRadius: 37,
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
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: 18,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 12,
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
