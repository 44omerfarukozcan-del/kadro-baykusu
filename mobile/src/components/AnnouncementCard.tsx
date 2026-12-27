import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Announcement, MatchEvaluation } from '../types';
import { ThemePalette } from '../theme';
import { INSTITUTION_CATEGORY_LABELS, inferInstitutionCategory } from '../data/announcements';

const TR_MONTH_SHORT = ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'];

function formatShortDate(isoDate: string): string {
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  const d = Number(parts[2]);
  const m = TR_MONTH_SHORT[Math.max(0, Math.min(11, Number(parts[1]) - 1))] || '';
  return `${d} ${m}`;
}

interface AnnouncementCardProps {
  announcement: Announcement;
  evaluation: MatchEvaluation;
  theme: ThemePalette;
  isSaved: boolean;
  isTracked: boolean;
  isSelectedForCompare: boolean;
  variant?: 'calendar' | 'matched';
  onPress: () => void;
  onToggleSave: () => void;
  onToggleCompare: () => void;
  onAddToCalendar: () => void;
}

export const AnnouncementCard: React.FC<AnnouncementCardProps> = ({
  announcement,
  evaluation,
  theme,
  isSaved,
  isTracked,
  isSelectedForCompare,
  variant = 'calendar',
  onPress,
  onToggleSave,
  onToggleCompare,
  onAddToCalendar,
}) => {
  const isProfileMissing = evaluation.chance.label === 'Profil Gerekli';
  const isPerfect = !isProfileMissing && evaluation.tier === 'perfect';
  const hasUnverifiedWarnings = isPerfect && evaluation.warnCount > 0;
  const isAlmost = !isProfileMissing && evaluation.tier === 'almost';
  const isClosingSoon = evaluation.daysLeft >= 0 && evaluation.daysLeft <= 5;
  const catLabel = INSTITUTION_CATEGORY_LABELS[inferInstitutionCategory(announcement)];

  const citySummary = announcement.cities[0] || 'Türkiye Geneli';
  const quotaText =
    announcement.quota > 0 ? `${announcement.quota.toLocaleString('tr-TR')} kadro` : '';
  const metaLine = [quotaText, citySummary, announcement.statusType].filter(Boolean).join(' · ');

  const daysLabel =
    evaluation.daysLeft === 0
      ? 'Bugün son'
      : evaluation.daysLeft === 1
        ? 'Yarın son'
        : `${evaluation.daysLeft} gün kaldı`;

  // --- VARYANT 2: "Eşleşenler" Sürekli Uyum Çubuklu & Kalkan Rozetli Özgün Kart ---
  if (variant === 'matched') {
    const pct = Math.max(10, Math.min(100, evaluation.matchPercentage));
    return (
      <Pressable
        onPress={onPress}
        style={({ pressed }) => [
          styles.matchedCard,
          {
            backgroundColor: isPerfect ? theme.mintCard : theme.surface,
            borderColor: isSelectedForCompare
              ? theme.navy
              : isPerfect
                ? theme.mintBorder
                : theme.border,
            borderWidth: isSelectedForCompare ? 2 : 1,
            opacity: pressed ? 0.97 : 1,
          },
        ]}
      >
        <View style={styles.topBetween}>
          <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 6, flex: 1, minWidth: 0 }}>
            <View
              style={[
                styles.catDot,
                { marginTop: 5, backgroundColor: isPerfect ? (hasUnverifiedWarnings ? theme.gold : theme.success) : theme.gold },
              ]}
            />
            <Text style={[styles.instLabel, { color: theme.textMuted }]} numberOfLines={2}>
              {announcement.institution}
            </Text>
          </View>
          <View
            style={[
              styles.matchBadgePill,
              {
                backgroundColor: isPerfect
                  ? hasUnverifiedWarnings
                    ? theme.warningSoft
                    : theme.success
                  : theme.warningSoft,
              },
            ]}
          >
            <Ionicons
              name={
                isPerfect
                  ? hasUnverifiedWarnings
                    ? 'alert-circle-outline'
                    : 'shield-checkmark'
                  : 'alert-circle-outline'
              }
              size={12}
              color={isPerfect && !hasUnverifiedWarnings ? '#FFFFFF' : theme.warning}
            />
            <Text
              style={[
                styles.matchBadgeText,
                { color: isPerfect && !hasUnverifiedWarnings ? '#FFFFFF' : theme.warning },
              ]}
            >
              {isPerfect
                ? hasUnverifiedWarnings
                  ? `%${pct} Ön Uyum`
                  : `%${pct} Uyumlu`
                : '1 Şart Eksik'}
            </Text>
          </View>
        </View>

        <Text style={[styles.cardTitle, { color: theme.text }]} numberOfLines={2}>
          {announcement.title}
        </Text>

        {/* Özgün Kadro Baykuşu Sürekli Uyum Barı */}
        <View style={styles.barWrap}>
          <View style={[styles.barTrack, { backgroundColor: theme.border }]}>
            <View
              style={[
                styles.barFill,
                {
                  width: `${pct}%`,
                  backgroundColor: isPerfect && !hasUnverifiedWarnings ? theme.success : theme.gold,
                },
              ]}
            />
          </View>
          <Text
            style={[
              styles.barCaption,
              { color: isPerfect && !hasUnverifiedWarnings ? theme.success : theme.warning },
            ]}
            numberOfLines={2}
          >
            {isPerfect
              ? hasUnverifiedWarnings
                ? `Temel şartlar uyuyor · ${evaluation.warnCount} maddeyi PDF'ten doğrula`
                : 'Doğrulanan tüm şartların karşılanıyor'
              : evaluation.missingSingleReason
                ? `Kontrol et: ${evaluation.missingSingleReason}`
                : `%${pct} kriter eşleşmesi`}
          </Text>
        </View>

        {evaluation.penalty4BWarning && (
          <View style={[styles.warnStrip, { backgroundColor: theme.dangerSoft }]}>
            <Ionicons name="warning-outline" size={13} color={theme.danger} />
            <Text style={[styles.warnStripText, { color: theme.danger }]} numberOfLines={1}>
              4/B 1 yıl bekleme cezası riskini incele
            </Text>
          </View>
        )}

        <View style={[styles.footerRow, { borderTopColor: isPerfect ? theme.mintBorder : theme.border }]}>
          <Text style={[styles.metaText, { color: theme.textMuted }]} numberOfLines={1}>
            {metaLine}
          </Text>
          <View style={styles.footerRight}>
            <View
              style={[
                styles.deadlineChip,
                { backgroundColor: isClosingSoon ? theme.dangerSoft : theme.surfaceAlt },
              ]}
            >
              <Text
                style={{
                  fontSize: 11,
                  fontWeight: '800',
                  color: isClosingSoon ? theme.danger : theme.textMuted,
                }}
              >
                {formatShortDate(announcement.deadlineDate)} · {daysLabel}
              </Text>
            </View>
            <Pressable
              onPress={(e) => {
                e.stopPropagation();
                onToggleSave();
              }}
              style={styles.iconHit}
              accessibilityLabel="Kaydet"
            >
              <Ionicons
                name={isSaved ? 'bookmark' : 'bookmark-outline'}
                size={16}
                color={isSaved ? theme.navy : theme.textMuted}
              />
            </Pressable>
          </View>
        </View>
      </Pressable>
    );
  }

  // --- VARYANT 1: "İlanlar" Özgün Kadro Baykuşu Sol Altın/Zümrüt Vurgulu Ferah Kart ---
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.feedCard,
        {
          backgroundColor: isPerfect ? theme.mintCard : theme.surface,
          borderColor: isSelectedForCompare
            ? theme.navy
            : isPerfect
              ? theme.mintBorder
              : theme.border,
          borderWidth: isSelectedForCompare ? 2 : 1,
          opacity: pressed ? 0.97 : 1,
        },
      ]}
    >
      {/* Sol Özgün Dikey Vurgu Çubuğu (Uyumlu: Zümrüt, Acil: Altın-Kehribar, Normal: Lacivert) */}
      <View
        style={[
          styles.leftAccentBar,
          {
            backgroundColor: isPerfect
              ? theme.success
              : isClosingSoon
                ? theme.gold
                : theme.border,
          },
        ]}
      />

      <View style={styles.cardBody}>
        {/* Üst Satır: Kurum + Kategori & Uyum Rozeti */}
        <View style={styles.topBetween}>
          <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 6, flex: 1, minWidth: 0 }}>
            <Text style={[styles.instLabel, { color: theme.textMuted }]} numberOfLines={2}>
              {announcement.institution}
            </Text>
          </View>
          {isPerfect ? (
            hasUnverifiedWarnings ? (
              <View style={[styles.matchBadgePill, { backgroundColor: theme.warningSoft }]}>
                <Ionicons name="alert-circle-outline" size={12} color={theme.warning} />
                <Text style={[styles.matchBadgeText, { color: theme.warning }]}>Ön Uyumlu</Text>
              </View>
            ) : (
              <View style={[styles.matchBadgePill, { backgroundColor: theme.successSoft }]}>
                <Ionicons name="checkmark-circle" size={12} color={theme.success} />
                <Text style={[styles.matchBadgeText, { color: theme.success }]}>Uyumlu</Text>
              </View>
            )
          ) : isAlmost ? (
            <View style={[styles.matchBadgePill, { backgroundColor: theme.warningSoft }]}>
              <Text style={[styles.matchBadgeText, { color: theme.warning }]}>1 Şart</Text>
            </View>
          ) : (
            <View style={[styles.matchBadgePill, { backgroundColor: theme.surfaceAlt }]}>
              <Text style={[styles.matchBadgeText, { color: theme.textMuted }]}>{catLabel}</Text>
            </View>
          )}
        </View>

        {/* Başlık */}
        <Text style={[styles.cardTitle, { color: theme.text }]} numberOfLines={2}>
          {announcement.title}
        </Text>

        {/* Temiz Tek Satır Meta */}
        <Text style={[styles.metaText, { color: theme.textMuted }]} numberOfLines={1}>
          {metaLine}
        </Text>

        {isAlmost && evaluation.missingSingleReason && (
          <Text style={[styles.hintLine, { color: theme.warning }]} numberOfLines={1}>
            Eksik şart: {evaluation.missingSingleReason}
          </Text>
        )}

        {/* Alt Satır: Son Tarih Hapı + Hızlı Aksiyonlar */}
        <View style={styles.bottomRow}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flex: 1 }}>
            <View
              style={[
                styles.deadlineChip,
                { backgroundColor: isClosingSoon ? theme.dangerSoft : theme.surfaceAlt },
              ]}
            >
              <Ionicons
                name="time-outline"
                size={12}
                color={isClosingSoon ? theme.danger : theme.textMuted}
              />
              <Text
                style={{
                  fontSize: 11.5,
                  fontWeight: '800',
                  color: isClosingSoon ? theme.danger : theme.text,
                }}
              >
                {formatShortDate(announcement.deadlineDate)} · {daysLabel}
              </Text>
            </View>

            {isTracked && (
              <View style={[styles.trackedTag, { backgroundColor: theme.goldSoft }]}>
                <Ionicons name="checkmark-done" size={11} color={theme.goldText} />
                <Text style={{ fontSize: 10.5, fontWeight: '800', color: theme.goldText }}>
                  Takipte
                </Text>
              </View>
            )}
          </View>

          <View style={styles.actionBtns}>
            <Pressable
              onPress={(e) => {
                e.stopPropagation();
                onAddToCalendar();
              }}
              style={[styles.miniBtn, { backgroundColor: theme.surfaceAlt }]}
              accessibilityLabel="Takvime Ekle"
            >
              <Ionicons name="calendar-outline" size={14} color={theme.textMuted} />
            </Pressable>
            <Pressable
              onPress={(e) => {
                e.stopPropagation();
                onToggleCompare();
              }}
              style={[
                styles.miniBtn,
                { backgroundColor: isSelectedForCompare ? theme.navy : theme.surfaceAlt },
              ]}
              accessibilityLabel="Karşılaştır"
            >
              <Ionicons
                name="git-compare-outline"
                size={14}
                color={isSelectedForCompare ? '#FFD966' : theme.textMuted}
              />
            </Pressable>
            <Pressable
              onPress={(e) => {
                e.stopPropagation();
                onToggleSave();
              }}
              style={[styles.miniBtn, { backgroundColor: theme.surfaceAlt }]}
              accessibilityLabel="Kaydet"
            >
              <Ionicons
                name={isSaved ? 'bookmark' : 'bookmark-outline'}
                size={14}
                color={isSaved ? theme.navy : theme.textMuted}
              />
            </Pressable>
          </View>
        </View>
      </View>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  feedCard: {
    flexDirection: 'row',
    borderRadius: 18,
    marginBottom: 11,
    overflow: 'hidden',
  },
  leftAccentBar: {
    width: 4,
  },
  cardBody: {
    flex: 1,
    paddingVertical: 14,
    paddingHorizontal: 14,
    gap: 5,
  },
  topBetween: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
  },
  catDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  instLabel: {
    fontSize: 12,
    fontWeight: '700',
    lineHeight: 16.5,
    flex: 1,
  },
  matchBadgePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 3.5,
    borderRadius: 999,
    flexShrink: 0,
  },
  matchBadgeText: {
    fontSize: 11,
    fontWeight: '800',
  },
  cardTitle: {
    fontSize: 15.5,
    fontWeight: '800',
    lineHeight: 21,
    letterSpacing: -0.2,
  },
  metaText: {
    fontSize: 12.5,
    fontWeight: '500',
    flex: 1,
  },
  hintLine: {
    fontSize: 11.5,
    fontWeight: '700',
  },
  bottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 5,
    gap: 8,
  },
  deadlineChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 9,
  },
  trackedTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 8,
  },
  actionBtns: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  miniBtn: {
    width: 28,
    height: 28,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  // --- Matched Variant ---
  matchedCard: {
    borderRadius: 18,
    padding: 15,
    marginBottom: 11,
    gap: 10,
  },
  barWrap: {
    gap: 5,
  },
  barTrack: {
    height: 6,
    borderRadius: 999,
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
    borderRadius: 999,
  },
  barCaption: {
    fontSize: 12,
    fontWeight: '700',
  },
  warnStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
  },
  warnStripText: {
    fontSize: 11.5,
    fontWeight: '700',
    flex: 1,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 10,
    borderTopWidth: 1,
    gap: 8,
  },
  footerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  iconHit: {
    padding: 4,
  },
});
