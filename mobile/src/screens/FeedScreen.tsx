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
import { buildMissingSkillRadar } from '../engine/matchingEngine';
import { inferInstitutionCategory } from '../data/announcements';
import { PRIVACY_POLICY_URL } from '../config';
import { AnnouncementCard } from '../components/AnnouncementCard';

type FeedTab = 'matching' | 'almost' | 'all' | 'saved';
type SortMode = 'match' | 'deadline' | 'quota' | 'newest';
type ChipFilter =
  | 'all'
  | 'urgent'
  | 'micro'
  | 'valilik'
  | 'adliye'
  | 'belediye'
  | 'il_ozel_idare'
  | 'bakanlik'
  | 'universite'
  | 'mulakatsiz'
  | '4a'
  | '4b'
  | 'iskur'
  | 'merkezi'
  | 'ekpss'
  | 'city';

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
  onOpenAiCoach: () => void;
  onOpenProfile: () => void;
  onOpenTool?: (tool: 'keyboard' | 'interview_prep' | 'ai_pref') => void;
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
  onOpenAiCoach,
  onOpenProfile,
  onOpenTool,
}) => {
  const [feedTab, setFeedTab] = useState<FeedTab>('matching');
  const [chip, setChip] = useState<ChipFilter>('all');
  const [sortMode, setSortMode] = useState<SortMode>('match');
  const [query, setQuery] = useState('');
  const { width: windowWidth } = useWindowDimensions();
  const isDesktop = Platform.OS === 'web' && windowWidth >= 960;

  const primaryScoreLabel =
    profile.educationLevel === 'lisans'
      ? `P3: ${profile.scores.P3.toFixed(1)}`
      : profile.educationLevel === 'onlisans'
        ? `P93: ${profile.scores.P93.toFixed(1)}`
        : `P94: ${profile.scores.P94.toFixed(1)}`;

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

  const missingRadar = useMemo(
    () => buildMissingSkillRadar(announcements, evaluations),
    [announcements, evaluations]
  );

  const urgentAnnouncements = useMemo(() => {
    return announcements
      .filter((a) => {
        const ev = evaluations[a.id];
        return ev && ev.daysLeft >= 0 && ev.daysLeft <= 5;
      })
      .sort((a, b) => {
        const dA = evaluations[a.id]?.daysLeft ?? 99;
        const dB = evaluations[b.id]?.daysLeft ?? 99;
        if (dA !== dB) return dA - dB;
        return b.quota - a.quota;
      });
  }, [announcements, evaluations]);

  const filtered = useMemo(() => {
    const q = query.trim().toLocaleLowerCase('tr-TR');
    return announcements
      .filter((a) => {
        const ev = evaluations[a.id];
        if (!ev) return false;
        if (feedTab === 'matching' && ev.tier !== 'perfect') return false;
        if (feedTab === 'almost' && ev.tier !== 'almost') return false;
        if (feedTab === 'saved' && !savedIds.includes(a.id)) return false;

        const cat = inferInstitutionCategory(a);
        if (chip === 'urgent' && (ev.daysLeft < 0 || ev.daysLeft > 5)) return false;
        if (chip === 'micro' && a.quota > 5) return false;
        if (chip === 'valilik' && cat !== 'valilik') return false;
        if (chip === 'adliye' && cat !== 'adliye') return false;
        if (chip === 'belediye' && cat !== 'belediye') return false;
        if (chip === 'il_ozel_idare' && cat !== 'il_ozel_idare') return false;
        if (chip === 'bakanlik' && cat !== 'bakanlik') return false;
        if (chip === 'universite' && cat !== 'universite') return false;
        if (chip === 'mulakatsiz' && a.interview) return false;
        if (chip === '4a' && a.statusCode !== '4a' && a.statusCode !== 'a_grubu') return false;
        if (chip === '4b' && a.statusCode !== '4b') return false;
        if (chip === 'iskur' && a.statusCode !== 'iskur' && a.scoreType !== 'KPSS_SIZ') return false;
        if (chip === 'merkezi' && !a.isCentralAtama) return false;
        if (chip === 'ekpss' && !a.isEkpss) return false;
        if (
          chip === 'city' &&
          !a.cities.includes(profile.residenceCity) &&
          !a.cities.includes('Tüm Türkiye') &&
          !a.cities.includes('81 İl') &&
          !a.cities.includes('Türkiye Geneli')
        ) {
          return false;
        }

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
        if (sortMode === 'deadline') {
          if (evA.daysLeft !== evB.daysLeft) return evA.daysLeft - evB.daysLeft;
          return b.quota - a.quota;
        }
        if (sortMode === 'quota') {
          if (b.quota !== a.quota) return b.quota - a.quota;
          return evA.daysLeft - evB.daysLeft;
        }
        if (sortMode === 'newest') {
          if (b.publishDate !== a.publishDate) return b.publishDate.localeCompare(a.publishDate);
          return evB.matchPercentage - evA.matchPercentage;
        }
        if (evB.matchPercentage !== evA.matchPercentage) {
          return evB.matchPercentage - evA.matchPercentage;
        }
        return evA.daysLeft - evB.daysLeft;
      });
  }, [announcements, evaluations, feedTab, chip, sortMode, query, savedIds, profile.residenceCity]);

  const chips: Array<{ key: ChipFilter; label: string }> = [
    { key: 'all', label: 'Tümü' },
    {
      key: 'urgent',
      label: urgentAnnouncements.length > 0 ? `⏰ Son 5 Gün (${urgentAnnouncements.length})` : '⏰ Son 5 Gün',
    },
    { key: 'micro', label: '💎 1–5 Kontenjan' },
    { key: 'valilik', label: '🏛️ Valilik & SYDV' },
    { key: 'adliye', label: '⚖️ Adliye' },
    { key: 'belediye', label: '🏙️ Belediye' },
    { key: 'il_ozel_idare', label: '🏗️ İl Özel İd.' },
    { key: 'bakanlik', label: '🏢 Bakanlık' },
    { key: 'universite', label: '🎓 Üniversite' },
    { key: 'mulakatsiz', label: 'Mülakatsız' },
    { key: '4a', label: '4/A Kadrolu' },
    { key: '4b', label: '4/B Sözleşmeli' },
    { key: 'merkezi', label: 'Merkezi (ÖSYM)' },
    { key: 'iskur', label: "İŞKUR / KPSS'siz" },
    { key: 'city', label: `Şehrim (${profile.residenceCity})` },
    { key: 'ekpss', label: 'EKPSS' },
  ];

  return (
    <View style={styles.root}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Profil & Baykuş AI Hızlı Banner */}
        <View style={[styles.heroCard, isDesktop && styles.heroCardDesktop, { backgroundColor: theme.navy }]}>
          <View style={[styles.heroTop, isDesktop && { flex: 1 }]}>
            <Image
              source={require('../../assets/owl-mascot.png')}
              style={styles.heroOwlAvatar}
            />
            <View style={{ flex: 1 }}>
              <Text style={styles.heroGreeting}>
                {profile.fullName.trim() ? `Hoş geldin, ${profile.fullName.trim()}` : 'Hoş geldin'}
              </Text>
              <Text style={styles.heroSub}>
                {profile.departmentCode} • {primaryScoreLabel} • {profile.residenceCity}
              </Text>
            </View>
            <Pressable onPress={onOpenProfile} style={styles.heroProfileBtn}>
              <Ionicons name="options-outline" size={14} color="#FFD966" />
              <Text style={styles.heroProfileBtnText}>Profil</Text>
            </Pressable>
          </View>

          <View style={[styles.heroStats, isDesktop && styles.heroStatsDesktop]}>
            <View style={styles.heroStatItem}>
              <Text style={[styles.heroStatNum, { color: '#FFD966' }]}>{counts.matching}</Text>
              <Text style={styles.heroStatLbl}>Tam Uygun</Text>
            </View>
            <View style={styles.heroStatDivider} />
            <View style={styles.heroStatItem}>
              <Text style={[styles.heroStatNum, { color: '#6EE7B7' }]}>{counts.almost}</Text>
              <Text style={styles.heroStatLbl}>1 Eksik Şart</Text>
            </View>
            <View style={styles.heroStatDivider} />
            <Pressable onPress={onOpenAiCoach} style={styles.heroAiCta}>
              <Text style={styles.heroAiCtaText}>Baykuş AI</Text>
            </Pressable>
          </View>
        </View>

        {/* Resmi Kaynak Doğrulama & 81 İl Radar Şeridi */}
        <View style={[styles.syncRow, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <Pressable onPress={onOpenLiveRadar} style={styles.syncLeft}>
            <View
              style={[
                styles.syncDot,
                { backgroundColor: backendConnected ? theme.success : theme.accent },
              ]}
            />
            <Text style={[styles.syncText, { color: theme.textMuted }]} numberOfLines={1}>
              {backendConnected
                ? 'SBB • 81 Valilik • Belediye • Adalet • İŞKUR • Resmî Gazete'
                : 'Resmî ilanlar hazır'}{' '}
              • {lastSyncedAt}
            </Text>
          </Pressable>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <Pressable onPress={onOpenLiveRadar} style={styles.syncBtn}>
              <Ionicons name="radio" size={14} color={theme.accent} />
              <Text style={[styles.syncBtnText, { color: theme.accent }]}>İlan Ekle</Text>
            </Pressable>
            <Pressable onPress={onSyncNow} style={styles.syncBtn}>
              <Ionicons name="refresh" size={14} color={theme.primary} />
              <Text style={[styles.syncBtnText, { color: theme.primary }]}>Yenile</Text>
            </Pressable>
          </View>
        </View>

        {/* Akıllı Arama Kutusu */}
        <View style={[styles.searchBox, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <Ionicons name="search" size={17} color={theme.textMuted} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Kurum, kadro, şehir veya kod ara (örn: VHKİ, 6225)..."
            placeholderTextColor={theme.textMuted}
            style={[styles.searchInput, { color: theme.text }]}
          />
          {query.length > 0 && (
            <Pressable onPress={() => setQuery('')}>
              <Ionicons name="close-circle" size={17} color={theme.textMuted} />
            </Pressable>
          )}
        </View>

        {/* 4 Ana Sekme */}
        <View style={[styles.segWrap, { backgroundColor: theme.surfaceAlt, borderColor: theme.border }]}>
          {(
            [
              ['matching', `Uygun (${counts.matching})`],
              ['almost', `1 Şart (${counts.almost})`],
              ['all', `Tümü (${counts.all})`],
              ['saved', `Kayıtlı (${counts.saved})`],
            ] as Array<[FeedTab, string]>
          ).map(([key, label]) => {
            const active = feedTab === key;
            return (
              <Pressable
                key={key}
                onPress={() => setFeedTab(key)}
                style={[
                  styles.segBtn,
                  active && { backgroundColor: theme.surface },
                ]}
              >
                <Text
                  style={[
                    styles.segText,
                    { color: active ? theme.primary : theme.textMuted, fontWeight: active ? '800' : '600' },
                  ]}
                  numberOfLines={1}
                >
                  {label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {/* Hızlı Filtre Çipleri (Masaüstünde kesilmeden sarar, mobilde yatay kayar) */}
        {isDesktop ? (
          <View style={styles.chipsWrapDesktop}>
            {chips.map((c) => {
              const active = chip === c.key;
              return (
                <Pressable
                  key={c.key}
                  onPress={() => setChip(c.key)}
                  style={[
                    styles.chip,
                    {
                      backgroundColor: active ? theme.primary : theme.surface,
                      borderColor: active ? theme.primary : theme.border,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.chipText,
                      { color: active ? theme.primaryText : theme.textMuted },
                    ]}
                  >
                    {c.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        ) : (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.chipsScroll}
          >
            {chips.map((c) => {
              const active = chip === c.key;
              return (
                <Pressable
                  key={c.key}
                  onPress={() => setChip(c.key)}
                  style={[
                    styles.chip,
                    {
                      backgroundColor: active ? theme.primary : theme.surface,
                      borderColor: active ? theme.primary : theme.border,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.chipText,
                      { color: active ? theme.primaryText : theme.textMuted },
                    ]}
                  >
                    {c.label}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        )}

        {/* Akıllı Sıralama Çubuğu (En Uygun • Son Gün • En Çok Kadro • En Yeni) */}
        <View style={styles.sortRow}>
          <Text style={[styles.sortLabel, { color: theme.textMuted }]}>Sırala:</Text>
          {(
            [
              ['match', '🎯 En Uygun'],
              ['deadline', '⏰ Son Gün'],
              ['quota', '👥 En Çok Kadro'],
              ['newest', '🆕 En Yeni'],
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
                    backgroundColor: active ? theme.navy : theme.surface,
                    borderColor: active ? theme.navy : theme.border,
                  },
                ]}
              >
                <Text
                  style={{
                    fontSize: 11.5,
                    fontWeight: '700',
                    color: active ? '#FFD966' : theme.textMuted,
                  }}
                >
                  {lbl}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {/* Acil Başvuru Alarmı (Son 5 Gün Kapanan Gerçek Fırsatlar) */}
        {urgentAnnouncements.length > 0 && query.trim().length === 0 && chip === 'all' && (
          <View
            style={[
              styles.urgentStripCard,
              { backgroundColor: theme.dangerSoft, borderColor: theme.danger },
            ]}
          >
            <View style={styles.urgentStripHeader}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flex: 1 }}>
                <Ionicons name="alarm-outline" size={16} color={theme.danger} />
                <Text style={[styles.urgentStripTitle, { color: theme.danger }]}>
                  Son 5 Gün — Başvurusu Kapanmak Üzere ({urgentAnnouncements.length} İlan)
                </Text>
              </View>
              <Pressable
                onPress={() => {
                  setFeedTab('all');
                  setChip('urgent');
                  setSortMode('deadline');
                }}
              >
                <Text style={{ fontSize: 12, fontWeight: '800', color: theme.danger }}>
                  Tümünü Gör →
                </Text>
              </Pressable>
            </View>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ gap: 8 }}
            >
              {urgentAnnouncements.slice(0, 8).map((ua) => {
                const ev = evaluations[ua.id];
                const d = ev?.daysLeft ?? 0;
                const badge = d === 0 ? 'BUGÜN SON!' : d === 1 ? 'YARIN SON!' : `Son ${d} gün`;
                return (
                  <Pressable
                    key={ua.id}
                    onPress={() => onSelectAnnouncement(ua.id)}
                    style={[
                      styles.urgentMiniCard,
                      { backgroundColor: theme.surface, borderColor: theme.border },
                    ]}
                  >
                    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
                      <Text style={{ fontSize: 11, fontWeight: '900', color: theme.danger }}>
                        {badge}
                      </Text>
                      <Text style={{ fontSize: 11, fontWeight: '800', color: theme.primary }}>
                        {ua.quota.toLocaleString('tr-TR')} Kadro
                      </Text>
                    </View>
                    <Text
                      style={{ fontSize: 12.5, fontWeight: '800', color: theme.text }}
                      numberOfLines={1}
                    >
                      {ua.institutionShort}
                    </Text>
                    <Text
                      style={{ fontSize: 11.5, color: theme.textMuted }}
                      numberOfLines={1}
                    >
                      {ua.title}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>
        )}

        {/* "1 Şartla Kaçanlar" Sekmesinde Eksik Tamamlama Radarı */}
        {feedTab === 'almost' && missingRadar.length > 0 && (
          <View style={[styles.radarBox, { backgroundColor: theme.warningSoft, borderColor: theme.warning }]}>
            <View style={styles.radarHeader}>
              <Ionicons name="rocket-outline" size={16} color={theme.warning} />
              <Text style={[styles.radarTitle, { color: theme.warning }]}>
                Eksik Tamamlama Radarı (Kariyer Fırsatı)
              </Text>
            </View>
            {missingRadar.slice(0, 2).map((item) => (
              <View key={item.reason} style={{ marginTop: 4 }}>
                <Text style={[styles.radarItemTitle, { color: theme.text }]}>
                  • {item.reason} → +{item.unlockedCount} yeni kadro açılır!
                </Text>
                <Text style={[styles.radarItemDesc, { color: theme.textMuted }]}>
                  {item.recommendation}
                </Text>
              </View>
            ))}
          </View>
        )}

        {/* İŞKUR veya Valilik & SYDV seçildiğinde e-Devlet kapılı portallara tek tıkla doğrudan erişim */}
        {(chip === 'iskur' || chip === 'valilik') && (
          <View
            style={[
              styles.portalQuickBox,
              { backgroundColor: theme.surface, borderColor: theme.border },
            ]}
          >
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={[styles.portalQuickTitle, { color: theme.text }]}>
                {chip === 'iskur'
                  ? 'İŞKUR e-Şube Canlı Kamu İşçi & İUP İlanları'
                  : '81 İl Valiliği + e-Devlet SYDV Vakıf İlanları'}
              </Text>
              <Text style={[styles.portalQuickSub, { color: theme.textMuted }]}>
                {chip === 'iskur'
                  ? 'SBB ve 81 Valilikten gelen sürekli işçi / İUP ilanları aşağıda. Tüm e-Şube kamu ilanlarına tek tıkla ulaş:'
                  : '81 Valiliğin herkese açık SYDV/personel duyuruları otomatik taranır. e-Devlet girişli SYDV portalı için:'}
              </Text>
            </View>
            <View style={styles.portalQuickBtns}>
              <Pressable
                onPress={() =>
                  Linking.openURL(
                    chip === 'iskur'
                      ? 'https://esube.iskur.gov.tr/Istihdam/AcikIsIlanAra.aspx'
                      : 'https://vakifilan.aile.gov.tr'
                  )
                }
                style={[styles.portalBtnPrimary, { backgroundColor: theme.primary }]}
              >
                <Ionicons name="open-outline" size={14} color={theme.primaryText} />
                <Text style={[styles.portalBtnPrimaryText, { color: theme.primaryText }]}>
                  {chip === 'iskur' ? 'İŞKUR e-Şube Aç' : 'SYDV (e-Devlet) Aç'}
                </Text>
              </Pressable>
            </View>
          </View>
        )}

        {/* İlan Kartları Listesi */}
        {announcements.length === 0 ? (
          <View style={[styles.emptyCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <Ionicons name="cloud-download-outline" size={32} color={theme.primary} />
            <Text style={[styles.emptyTitle, { color: theme.text }]}>
              Resmî kamu ilanları yükleniyor…
            </Text>
            <Text style={[styles.emptySub, { color: theme.textMuted }]}>
              T.C. SBB Kamu İlan Portalı ve Resmî Gazete’den güncel açık ilanlar getiriliyor.
            </Text>
          </View>
        ) : filtered.length === 0 ? (
          <View style={[styles.emptyCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <Ionicons name="search-outline" size={32} color={theme.textMuted} />
            <Text style={[styles.emptyTitle, { color: theme.text }]}>
              Bu kriterlerde ilan bulunamadı
            </Text>
            <Text style={[styles.emptySub, { color: theme.textMuted }]}>
              Filtreleri temizleyebilir, "Tümü" sekmesine geçebilir veya Profilim sekmesinden eğitim/puan bilgilerini güncelleyebilirsin.
            </Text>
            <Pressable
              onPress={() => {
                setFeedTab('all');
                setChip('all');
                setQuery('');
              }}
              style={[styles.emptyBtn, { backgroundColor: theme.primary }]}
            >
              <Text style={{ color: theme.primaryText, fontWeight: '700', fontSize: 13 }}>
                Tüm İlanları Göster
              </Text>
            </Pressable>
          </View>
        ) : isDesktop ? (
          <View style={styles.cardsGridDesktop}>
            {filtered.map((ann) => (
              <View key={ann.id} style={styles.cardGridCol}>
                <AnnouncementCard
                  announcement={ann}
                  evaluation={evaluations[ann.id]}
                  theme={theme}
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
        ) : (
          filtered.map((ann) => (
            <AnnouncementCard
              key={ann.id}
              announcement={ann}
              evaluation={evaluations[ann.id]}
              theme={theme}
              isSaved={savedIds.includes(ann.id)}
              isTracked={trackedIds.includes(ann.id)}
              isSelectedForCompare={compareIds.includes(ann.id)}
              onPress={() => onSelectAnnouncement(ann.id)}
              onToggleSave={() => onToggleSave(ann.id)}
              onToggleCompare={() => onToggleCompare(ann.id)}
              onAddToCalendar={() => onAddToCalendar(ann)}
            />
          ))
        )}

        {/* Az eşleşme olduğunda alt boşluk kalmaması için diğer güncel kamu ilanları vitrini */}
        {feedTab === 'matching' && filtered.length < 4 && announcements.length > filtered.length && (
          <View style={{ gap: 10, marginTop: 10 }}>
            <View style={styles.sectionDividerRow}>
              <View style={{ flex: 1 }}>
                <Text style={[styles.sectionTitle, { color: theme.text }]}>
                  Diğer Güncel Kamu İlanları
                </Text>
                <Text style={[styles.sectionSub, { color: theme.textMuted }]}>
                  1 şartla kaçırdığın fırsatlar ve tüm eğitim düzeylerinden açık alımlar
                </Text>
              </View>
              <Pressable
                onPress={() => {
                  setFeedTab('all');
                  setChip('all');
                }}
                style={[styles.seeAllBtn, { backgroundColor: theme.primarySoft, borderColor: theme.primary }]}
              >
                <Text style={{ fontSize: 12, fontWeight: '800', color: theme.primary }}>
                  Tüm {announcements.length} İlanı Gör →
                </Text>
              </Pressable>
            </View>

            <View style={isDesktop ? styles.cardsGridDesktop : { gap: 10 }}>
              {announcements
                .filter((a) => !filtered.some((f) => f.id === a.id))
                .sort((a, b) => {
                  const ea = evaluations[a.id];
                  const eb = evaluations[b.id];
                  return (eb?.matchPercentage || 0) - (ea?.matchPercentage || 0);
                })
                .slice(0, isDesktop ? 4 : 2)
                .map((ann) => (
                  <View key={ann.id} style={isDesktop ? styles.cardGridCol : undefined}>
                    <AnnouncementCard
                      announcement={ann}
                      evaluation={evaluations[ann.id]}
                      theme={theme}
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
          </View>
        )}

        {/* Hızlı Hazırlık & Araçlar Vitrini */}
        {onOpenTool && (
          <View style={{ gap: 10, marginTop: 14 }}>
            <Text style={[styles.sectionTitle, { color: theme.text }]}>
              Sınava ve Mülakata Hazırlık Araçları
            </Text>
            <View style={isDesktop ? styles.toolsStripDesktop : { gap: 8 }}>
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
                    Zabıt Katibi Klavye Testi
                  </Text>
                  <Text style={[styles.toolCardSub, { color: theme.textMuted }]}>
                    3 dakikada 90 kelime hedefi, F/Q klavye ve resmi mevzuat metinleriyle hız ölç.
                  </Text>
                </View>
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
                    Doğru/Yanlış, süreli toplu sınavlar, açıklamalı çözümler ve hata defteri.
                  </Text>
                </View>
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
                    Puanına ve şehir tercihine göre Hayal → Hedef → Garanti taslak liste hazırla.
                  </Text>
                </View>
              </Pressable>
            </View>
          </View>
        )}

        {/* Resmî Devlet Portallarına Tek Tıkla Doğrudan Erişim */}
        <View
          style={[
            styles.officialPortalsStrip,
            { backgroundColor: theme.surface, borderColor: theme.border },
          ]}
        >
          <View style={{ gap: 2 }}>
            <Text style={[styles.portalQuickTitle, { color: theme.text }]}>
              Resmî Başvuru & Canlı İlan Portalları
            </Text>
            <Text style={[styles.portalQuickSub, { color: theme.textMuted }]}>
              Otomatik taranan ilanlara ek olarak e-Devlet girişi gerektiren resmi devlet portallarına tek tıkla geç:
            </Text>
          </View>
          <View style={styles.officialPortalRow}>
            {[
              { label: 'İŞKUR e-Şube (Kamu)', url: 'https://esube.iskur.gov.tr/Istihdam/AcikIsIlanAra.aspx', icon: 'briefcase-outline' as const },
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

        {/* Profesyonel Web Alt Bilgisi (Footer) */}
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
                • 81 İl KPSS ve Kamu İlan Takibi
              </Text>
            </View>
            <View style={styles.footerLinks}>
              <Pressable onPress={() => Linking.openURL(PRIVACY_POLICY_URL)}>
                <Text style={[styles.footerLinkText, { color: theme.primary }]}>
                  Gizlilik & KVKK
                </Text>
              </Pressable>
              <Text style={{ color: theme.textMuted }}>•</Text>
              <Pressable onPress={() => Linking.openURL('mailto:kadrobaykusu@gmail.com')}>
                <Text style={[styles.footerLinkText, { color: theme.textMuted }]}>
                  kadrobaykusu@gmail.com
                </Text>
              </Pressable>
              <Text style={{ color: theme.textMuted }}>•</Text>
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

      {/* Yan Yana Karşılaştırma Yüzen Barı */}
      {compareIds.length > 0 && (
        <View style={[styles.compareBar, { backgroundColor: theme.navy }]}>
          <Text style={styles.compareBarText}>
            Karşılaştırma: {compareIds.length}/2 ilan seçildi
          </Text>
          <View style={styles.compareBarActions}>
            <Pressable onPress={onClearCompare} style={styles.compareClear}>
              <Text style={{ color: '#CBD5E1', fontSize: 12, fontWeight: '700' }}>Temizle</Text>
            </Pressable>
            <Pressable
              disabled={compareIds.length < 2}
              onPress={onOpenCompare}
              style={[
                styles.compareGoBtn,
                { backgroundColor: compareIds.length === 2 ? theme.accent : '#334155' },
              ]}
            >
              <Text style={{ color: '#FFFFFF', fontSize: 12.5, fontWeight: '800' }}>
                Kıyasla →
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
    padding: 14,
    paddingBottom: 90,
    gap: 10,
  },
  heroCard: {
    borderRadius: 18,
    padding: 15,
    gap: 12,
    borderWidth: 1.2,
    borderColor: 'rgba(245, 183, 0, 0.35)',
  },
  heroCardDesktop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    gap: 20,
  },
  heroStatsDesktop: {
    minWidth: 360,
  },
  chipsWrapDesktop: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
    paddingVertical: 2,
  },
  cardsGridDesktop: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    alignItems: 'stretch',
  },
  cardGridCol: {
    width: '49.2%',
  },
  sectionDividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    flexWrap: 'wrap',
  },
  sectionTitle: {
    fontSize: 15.5,
    fontWeight: '900',
  },
  sectionSub: {
    fontSize: 12,
    marginTop: 2,
  },
  seeAllBtn: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
    borderWidth: 1,
  },
  toolsStripDesktop: {
    flexDirection: 'row',
    gap: 12,
  },
  toolCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderRadius: 15,
    borderWidth: 1,
  },
  toolIconBox: {
    width: 42,
    height: 42,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  toolCardTitle: {
    fontSize: 13.5,
    fontWeight: '800',
  },
  toolCardSub: {
    fontSize: 11.5,
    lineHeight: 16,
    marginTop: 2,
  },
  webFooter: {
    marginTop: 18,
    paddingTop: 16,
    paddingBottom: 10,
    borderTopWidth: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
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
  heroOwlAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1.8,
    borderColor: '#F5B700',
  },
  heroTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  heroGreeting: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '800',
  },
  heroSub: {
    color: '#CBD5E1',
    fontSize: 12,
    marginTop: 2,
    fontWeight: '600',
  },
  heroProfileBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    backgroundColor: 'rgba(245, 183, 0, 0.16)',
    borderWidth: 1,
    borderColor: 'rgba(245, 183, 0, 0.35)',
  },
  heroProfileBtnText: {
    color: '#FFE082',
    fontSize: 12,
    fontWeight: '700',
  },
  heroStats: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(255,255,255,0.07)',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderWidth: 1,
    borderColor: 'rgba(245, 183, 0, 0.18)',
  },
  heroStatItem: {
    alignItems: 'center',
    flex: 1,
  },
  heroStatNum: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '800',
  },
  heroStatLbl: {
    color: '#CBD5E1',
    fontSize: 11,
    fontWeight: '600',
  },
  heroStatDivider: {
    width: 1,
    height: 26,
    backgroundColor: 'rgba(245, 183, 0, 0.25)',
  },
  heroAiCta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#F5B700',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    marginLeft: 8,
  },
  heroAiCtaText: {
    color: '#0B2545',
    fontSize: 12,
    fontWeight: '900',
  },
  syncRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
  },
  syncLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    flex: 1,
  },
  syncDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  syncText: {
    fontSize: 11.5,
    fontWeight: '600',
    flex: 1,
  },
  syncBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingLeft: 8,
  },
  syncBtnText: {
    fontSize: 12,
    fontWeight: '800',
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 13,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    padding: 0,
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
    paddingVertical: 8,
    borderRadius: 9,
    alignItems: 'center',
  },
  segText: {
    fontSize: 12,
  },
  chipsScroll: {
    gap: 7,
    paddingVertical: 2,
  },
  chip: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
  },
  chipText: {
    fontSize: 12,
    fontWeight: '700',
  },
  radarBox: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 12,
    gap: 4,
  },
  radarHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  radarTitle: {
    fontSize: 13,
    fontWeight: '800',
  },
  radarItemTitle: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  radarItemDesc: {
    fontSize: 12,
    lineHeight: 17,
  },
  emptyCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 24,
    alignItems: 'center',
    gap: 8,
    marginTop: 8,
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: '800',
  },
  emptySub: {
    fontSize: 12.5,
    textAlign: 'center',
    lineHeight: 18,
  },
  emptyBtn: {
    marginTop: 6,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
  },
  compareBar: {
    position: 'absolute',
    left: 14,
    right: 14,
    bottom: 14,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 11,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    elevation: 5,
  },
  compareBarText: {
    color: '#FFFFFF',
    fontSize: 12.5,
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
  sortRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 6,
  },
  sortLabel: {
    fontSize: 11.5,
    fontWeight: '700',
    marginRight: 2,
  },
  sortChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
  },
  urgentStripCard: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 12,
    gap: 9,
  },
  urgentStripHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  urgentStripTitle: {
    fontSize: 12.5,
    fontWeight: '800',
  },
  urgentMiniCard: {
    width: 215,
    borderRadius: 12,
    borderWidth: 1,
    padding: 10,
    gap: 3,
  },
  portalQuickBox: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 13,
    gap: 10,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  portalQuickTitle: {
    fontSize: 13.5,
    fontWeight: '800',
  },
  portalQuickSub: {
    fontSize: 12,
    lineHeight: 17,
  },
  portalQuickBtns: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  portalBtnPrimary: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
  },
  portalBtnPrimaryText: {
    fontSize: 12.5,
    fontWeight: '800',
  },
  officialPortalsStrip: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 14,
    gap: 10,
    marginTop: 10,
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
    paddingHorizontal: 11,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
  },
  officialPortalChipText: {
    fontSize: 12,
    fontWeight: '700',
  },
  compareGoBtn: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 9,
  },
});
