import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Announcement, MatchEvaluation } from '../types';
import { ThemePalette } from '../theme';

const TR_SHORT_MONTHS = ['OCA', 'ŞUB', 'MAR', 'NİS', 'MAY', 'HAZ', 'TEM', 'AĞU', 'EYL', 'EKİ', 'KAS', 'ARA'];

function parseDeadlineParts(isoDate: string): { month: string; day: string } {
  const parts = isoDate.split('-');
  if (parts.length !== 3) return { month: 'TAR', day: '--' };
  const monthIdx = Math.max(0, Math.min(11, Number(parts[1]) - 1));
  return {
    month: TR_SHORT_MONTHS[monthIdx] || 'TAR',
    day: String(Number(parts[2]) || '--'),
  };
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
  const isPerfect = evaluation.tier === 'perfect';
  const isAlmost = evaluation.tier === 'almost';
  const isClosingSoon = evaluation.daysLeft >= 0 && evaluation.daysLeft <= 7;
  const { month, day } = parseDeadlineParts(announcement.deadlineDate);

  const citySummary = announcement.cities[0] || 'Türkiye Geneli';
  const quotaText =
    announcement.quota > 0 ? `${announcement.quota.toLocaleString('tr-TR')} kişi` : '';
  const metaLine = [quotaText, citySummary, announcement.statusType]
    .filter(Boolean)
    .join(' · ');

  const daysLabel =
    evaluation.daysLeft === 0
      ? 'Bugün son gün'
      : evaluation.daysLeft === 1
        ? 'Son 1 gün'
        : `Son ${evaluation.daysLeft} gün`;

  // 10 parçalı kriter uyum çubuğu (Sana Uygun görünümü için)
  const totalSegs = 10;
  const filledSegs = Math.max(
    1,
    Math.min(totalSegs, Math.round((evaluation.matchPercentage / 100) * totalSegs))
  );

  // --- VARYANT 2: "Sana uygun" 10 parçalı ilerleme çubuklu + damgalı kart ---
  if (variant === 'matched') {
    const cardBg = isPerfect
      ? theme.mintCard
      : isAlmost
        ? theme.surface
        : theme.surface;
    const cardBorder = isSelectedForCompare
      ? theme.primary
      : isPerfect
        ? theme.mintBorder
        : theme.border;

    return (
      <Pressable
        onPress={onPress}
        style={({ pressed }) => [
          styles.matchedCard,
          {
            backgroundColor: cardBg,
            borderColor: cardBorder,
            borderWidth: isSelectedForCompare ? 2 : 1,
            opacity: pressed ? 0.97 : 1,
          },
        ]}
      >
        <View style={styles.matchedTopRow}>
          <Text
            style={[styles.instUpper, { color: theme.textMuted, flex: 1 }]}
            numberOfLines={2}
          >
            {announcement.institution.toLocaleUpperCase('tr-TR')}
          </Text>
          {isPerfect ? (
            <View style={[styles.stampOuter, { borderColor: theme.success }]}>
              <View style={[styles.stampInner, { borderColor: theme.success }]}>
                <Text style={[styles.stampText, { color: theme.success }]}>UYGUN</Text>
              </View>
            </View>
          ) : isAlmost ? (
            <View style={[styles.stampOuter, { borderColor: theme.warning }]}>
              <View style={[styles.stampInner, { borderColor: theme.warning }]}>
                <Text style={[styles.stampText, { color: theme.warning }]}>1 ŞART</Text>
              </View>
            </View>
          ) : null}
        </View>

        <Text style={[styles.matchedTitle, { color: theme.text }]} numberOfLines={2}>
          {announcement.title}
        </Text>

        {/* 10 Parçalı Şart Uyum Çubuğu */}
        <View style={styles.segBarRow}>
          {Array.from({ length: totalSegs }).map((_, idx) => (
            <View
              key={idx}
              style={[
                styles.segBarItem,
                {
                  backgroundColor:
                    idx < filledSegs
                      ? isPerfect
                        ? theme.success
                        : theme.warning
                      : theme.border,
                },
              ]}
            />
          ))}
        </View>

        <Text
          style={[
            styles.segCaption,
            { color: isPerfect ? theme.success : theme.warning },
          ]}
          numberOfLines={2}
        >
          {isPerfect
            ? `${totalSegs} şartın ${filledSegs}'u sana uyuyor`
            : evaluation.missingSingleReason
              ? `Kontrol et: ${evaluation.missingSingleReason}`
              : `${totalSegs} şartın ${filledSegs}'i sana uyuyor`}
        </Text>

        {evaluation.penalty4BWarning && (
          <View style={[styles.warnPill, { backgroundColor: theme.dangerSoft }]}>
            <Ionicons name="warning-outline" size={13} color={theme.danger} />
            <Text style={[styles.warnPillText, { color: theme.danger }]} numberOfLines={1}>
              4/B 1 yıl bekleme cezası riskini kontrol et
            </Text>
          </View>
        )}

        <View style={[styles.matchedFooter, { borderTopColor: isPerfect ? theme.mintBorder : theme.border }]}>
          <Text style={[styles.matchedMeta, { color: theme.textMuted }]} numberOfLines={1}>
            {metaLine}
          </Text>
          <View style={styles.matchedFooterRight}>
            <Text
              style={[
                styles.daysDotText,
                { color: isClosingSoon ? theme.terracotta : theme.textMuted },
              ]}
            >
              • {daysLabel}
            </Text>
            <Pressable
              onPress={(e) => {
                e.stopPropagation();
                onToggleSave();
              }}
              style={styles.microIconBtn}
              accessibilityLabel="Kaydet"
            >
              <Ionicons
                name={isSaved ? 'bookmark' : 'bookmark-outline'}
                size={16}
                color={isSaved ? theme.primary : theme.textMuted}
              />
            </Pressable>
          </View>
        </View>
      </Pressable>
    );
  }

  // --- VARYANT 1: "İlanlar" Takvim Koparmalı + Damgalı Ferah Kart ---
  const cardBg = isPerfect ? theme.mintCard : theme.surface;
  const cardBorder = isSelectedForCompare
    ? theme.primary
    : isPerfect
      ? theme.mintBorder
      : theme.border;

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.calendarCard,
        {
          backgroundColor: cardBg,
          borderColor: cardBorder,
          borderWidth: isSelectedForCompare ? 2 : 1,
          opacity: pressed ? 0.97 : 1,
        },
      ]}
    >
      {/* Sol: Takvim Yaprağı Rozeti (ARA 27 / OCA 08) */}
      <View
        style={[
          styles.calBox,
          {
            backgroundColor: theme.surface,
            borderColor: theme.border,
          },
        ]}
      >
        <View
          style={[
            styles.calHeader,
            { backgroundColor: isClosingSoon ? theme.terracotta : theme.navy },
          ]}
        >
          <Text style={styles.calMonth}>{month}</Text>
        </View>
        <View style={styles.calBody}>
          <Text style={[styles.calDay, { color: theme.text }]}>{day}</Text>
        </View>
      </View>

      {/* Sağ: Kurum, Başlık, Temiz Meta & Alt Satır */}
      <View style={styles.calRight}>
        <Text style={[styles.instUpper, { color: theme.textMuted }]} numberOfLines={1}>
          {announcement.institution.toLocaleUpperCase('tr-TR')}
        </Text>

        <Text style={[styles.calTitle, { color: theme.text }]} numberOfLines={2}>
          {announcement.title}
        </Text>

        <Text style={[styles.calMeta, { color: theme.textMuted }]} numberOfLines={1}>
          {metaLine}
        </Text>

        {evaluation.tier === 'almost' && evaluation.missingSingleReason && (
          <Text style={[styles.almostHint, { color: theme.warning }]} numberOfLines={1}>
            1 şartı kontrol et: {evaluation.missingSingleReason}
          </Text>
        )}

        <View style={styles.calBottomRow}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 }}>
            <Text
              style={[
                styles.daysDotText,
                { color: isClosingSoon ? theme.terracotta : theme.textMuted },
              ]}
            >
              • {daysLabel}
            </Text>
            {isTracked && (
              <View style={[styles.trackedPill, { backgroundColor: theme.primarySoft }]}>
                <Ionicons name="checkmark-done" size={12} color={theme.primary} />
                <Text style={{ fontSize: 10.5, fontWeight: '800', color: theme.primary }}>
                  Takipte
                </Text>
              </View>
            )}
          </View>

          <View style={styles.calBottomActions}>
            {isPerfect && (
              <View style={[styles.stampOuter, { borderColor: theme.success }]}>
                <View style={[styles.stampInner, { borderColor: theme.success }]}>
                  <Text style={[styles.stampText, { color: theme.success }]}>UYGUN</Text>
                </View>
              </View>
            )}
            <Pressable
              onPress={(e) => {
                e.stopPropagation();
                onAddToCalendar();
              }}
              style={[styles.miniCircleBtn, { backgroundColor: theme.surfaceAlt }]}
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
                styles.miniCircleBtn,
                {
                  backgroundColor: isSelectedForCompare ? theme.primary : theme.surfaceAlt,
                },
              ]}
              accessibilityLabel="Karşılaştır"
            >
              <Ionicons
                name="git-compare-outline"
                size={14}
                color={isSelectedForCompare ? '#FFFFFF' : theme.textMuted}
              />
            </Pressable>
            <Pressable
              onPress={(e) => {
                e.stopPropagation();
                onToggleSave();
              }}
              style={[styles.miniCircleBtn, { backgroundColor: theme.surfaceAlt }]}
              accessibilityLabel="Kaydet"
            >
              <Ionicons
                name={isSaved ? 'bookmark' : 'bookmark-outline'}
                size={14}
                color={isSaved ? theme.primary : theme.textMuted}
              />
            </Pressable>
          </View>
        </View>
      </View>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  calendarCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 14,
    borderRadius: 22,
    padding: 15,
    marginBottom: 11,
  },
  calBox: {
    width: 54,
    borderRadius: 14,
    borderWidth: 1,
    overflow: 'hidden',
    alignItems: 'center',
  },
  calHeader: {
    width: '100%',
    paddingVertical: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  calMonth: {
    color: '#FFFFFF',
    fontSize: 10.5,
    fontWeight: '900',
    letterSpacing: 0.6,
  },
  calBody: {
    paddingVertical: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  calDay: {
    fontSize: 20,
    fontWeight: '900',
    letterSpacing: -0.5,
  },
  calRight: {
    flex: 1,
    gap: 4,
  },
  instUpper: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.45,
  },
  calTitle: {
    fontSize: 15.5,
    fontWeight: '800',
    lineHeight: 21,
    letterSpacing: -0.2,
  },
  calMeta: {
    fontSize: 12.5,
    fontWeight: '500',
  },
  almostHint: {
    fontSize: 11.5,
    fontWeight: '700',
    marginTop: 1,
  },
  calBottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 5,
    gap: 8,
  },
  calBottomActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  daysDotText: {
    fontSize: 12,
    fontWeight: '700',
  },
  trackedPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 999,
  },
  miniCircleBtn: {
    width: 28,
    height: 28,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stampOuter: {
    borderWidth: 1.5,
    borderRadius: 8,
    padding: 2,
    transform: [{ rotate: '-4deg' }],
  },
  stampInner: {
    borderWidth: 1,
    borderRadius: 5,
    paddingHorizontal: 7,
    paddingVertical: 1.5,
  },
  stampText: {
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 0.8,
  },
  // --- Matched ("Sana uygun") Variant ---
  matchedCard: {
    borderRadius: 22,
    padding: 16,
    marginBottom: 12,
    gap: 10,
  },
  matchedTopRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 10,
  },
  matchedTitle: {
    fontSize: 16.5,
    fontWeight: '800',
    lineHeight: 22,
    letterSpacing: -0.2,
  },
  segBarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 2,
  },
  segBarItem: {
    flex: 1,
    height: 5,
    borderRadius: 999,
  },
  segCaption: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  warnPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
  },
  warnPillText: {
    fontSize: 11.5,
    fontWeight: '700',
    flex: 1,
  },
  matchedFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 10,
    borderTopWidth: 1,
    gap: 8,
  },
  matchedMeta: {
    fontSize: 12,
    fontWeight: '500',
    flex: 1,
  },
  matchedFooterRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  microIconBtn: {
    padding: 4,
  },
});
