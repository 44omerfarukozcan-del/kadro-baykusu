import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Announcement, MatchEvaluation } from '../types';
import { ThemePalette } from '../theme';
import { INSTITUTION_CATEGORY_LABELS, inferInstitutionCategory } from '../data/announcements';

interface AnnouncementCardProps {
  announcement: Announcement;
  evaluation: MatchEvaluation;
  theme: ThemePalette;
  isSaved: boolean;
  isTracked: boolean;
  isSelectedForCompare: boolean;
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
  onPress,
  onToggleSave,
  onToggleCompare,
  onAddToCalendar,
}) => {
  const matchColors =
    evaluation.tier === 'perfect'
      ? evaluation.warnCount > 0
        ? { bg: theme.warningSoft, fg: theme.warning, label: `%${evaluation.matchPercentage} Uygun (Notlu)` }
        : { bg: theme.successSoft, fg: theme.success, label: `%${evaluation.matchPercentage} Tam Uygun` }
      : evaluation.tier === 'almost'
        ? { bg: theme.warningSoft, fg: theme.warning, label: '1 Şartla Kaçıyor' }
        : { bg: theme.dangerSoft, fg: theme.danger, label: `${evaluation.failCount} Şart Eksik` };

  const chanceColors =
    evaluation.chance.level === 'high'
      ? { bg: theme.successSoft, fg: theme.success }
      : evaluation.chance.level === 'medium' || evaluation.chance.level === 'lottery'
        ? { bg: theme.warningSoft, fg: theme.warning }
        : { bg: theme.dangerSoft, fg: theme.danger };

  const categoryLabel = INSTITUTION_CATEGORY_LABELS[inferInstitutionCategory(announcement)];
  const isMicroQuota = announcement.quota <= 5;

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        {
          backgroundColor: theme.surface,
          borderColor: isSelectedForCompare ? theme.primary : theme.border,
          borderWidth: isSelectedForCompare ? 2 : 1,
          opacity: pressed ? 0.96 : 1,
        },
      ]}
    >
      {/* Üst Kurum & Eşleşme Rozeti */}
      <View style={styles.topRow}>
        <View style={styles.instWrap}>
          <Ionicons name="shield-checkmark" size={14} color={theme.success} />
          <Text style={[styles.instText, { color: theme.textMuted }]} numberOfLines={1}>
            {announcement.institution}
          </Text>
        </View>
        <View style={[styles.badge, { backgroundColor: matchColors.bg }]}>
          <Text style={[styles.badgeText, { color: matchColors.fg }]}>{matchColors.label}</Text>
        </View>
      </View>

      {/* Başlık */}
      <Text style={[styles.title, { color: theme.text }]} numberOfLines={2}>
        {announcement.title}
      </Text>

      {/* 30 Sn Özet */}
      <Text style={[styles.summary, { color: theme.textMuted }]} numberOfLines={2}>
        {announcement.summary}
      </Text>

      {/* Meta Rozetler */}
      <View style={styles.pillsRow}>
        <View style={[styles.pill, { backgroundColor: theme.accentSoft }]}>
          <Text style={[styles.pillText, { color: theme.accent }]}>{categoryLabel}</Text>
        </View>
        {isMicroQuota ? (
          <View style={[styles.pill, { backgroundColor: theme.purpleSoft }]}>
            <Text style={[styles.pillText, { color: theme.purple }]}>
              💎 {announcement.quota} Kontenjan (Az Rekabet)
            </Text>
          </View>
        ) : (
          <View style={[styles.pill, { backgroundColor: theme.surfaceAlt }]}>
            <Text style={[styles.pillText, { color: theme.text }]}>{announcement.quota} Kadro</Text>
          </View>
        )}
        <View style={[styles.pill, { backgroundColor: theme.surfaceAlt }]}>
          <Text style={[styles.pillText, { color: theme.text }]}>{announcement.statusType}</Text>
        </View>
        <View style={[styles.pill, { backgroundColor: theme.surfaceAlt }]}>
          <Text style={[styles.pillText, { color: theme.text }]}>
            {announcement.interview
              ? `Mülakat (${announcement.interviewMultiplier}x)`
              : 'Mülakatsız'}
          </Text>
        </View>
        <View style={[styles.pill, { backgroundColor: theme.primarySoft }]}>
          <Text style={[styles.pillText, { color: theme.primary }]}>
            {announcement.scoreType === 'KPSS_SIZ'
              ? "KPSS'siz"
              : announcement.minScore > 0
                ? `${announcement.scoreType} ≥ ${announcement.minScore}`
                : `${announcement.scoreType} (Baraj Yok)`}
          </Text>
        </View>
        {announcement.hasTekzip && (
          <View style={[styles.pill, { backgroundColor: theme.purpleSoft }]}>
            <Text style={[styles.pillText, { color: theme.purple }]}>Tekzip Güncel</Text>
          </View>
        )}
      </View>

      {/* 4/B Ceza Kalkanı veya Tek Eksik Sebebi */}
      {evaluation.penalty4BWarning && (
        <View style={[styles.alertStrip, { backgroundColor: theme.dangerSoft }]}>
          <Ionicons name="warning" size={14} color={theme.danger} />
          <Text style={[styles.alertStripText, { color: theme.danger }]} numberOfLines={1}>
            4/B 1 Yıl Ceza Kalkanı: İstifa cezası riskini kontrol et!
          </Text>
        </View>
      )}
      {evaluation.tier === 'almost' && evaluation.missingSingleReason && (
        <View style={[styles.alertStrip, { backgroundColor: theme.warningSoft }]}>
          <Ionicons name="bulb" size={14} color={theme.warning} />
          <Text style={[styles.alertStripText, { color: theme.warning }]} numberOfLines={1}>
            Tek eksik şart: {evaluation.missingSingleReason}
          </Text>
        </View>
      )}

      {/* Alt Çubuk: Son Tarih, Şans, Aksiyonlar */}
      <View style={[styles.footer, { borderTopColor: theme.border }]}>
        <View style={styles.footerLeft}>
          <Ionicons
            name="time-outline"
            size={14}
            color={evaluation.isUrgent48h ? theme.danger : theme.textMuted}
          />
          <Text
            style={[
              styles.deadlineText,
              {
                color: evaluation.isUrgent48h ? theme.danger : theme.textMuted,
                fontWeight: evaluation.isUrgent48h ? '700' : '600',
              },
            ]}
          >
            {evaluation.daysLeft === 0
              ? 'BUGÜN SON GÜN!'
              : evaluation.isUrgent48h
                ? `Son ${evaluation.daysLeft} gün!`
                : `Son ${evaluation.daysLeft} gün`}
          </Text>
          <View style={[styles.chanceBadge, { backgroundColor: chanceColors.bg }]}>
            <Text style={[styles.chanceText, { color: chanceColors.fg }]}>
              {evaluation.chance.label}
            </Text>
          </View>
        </View>

        <View style={styles.footerActions}>
          {isTracked && (
            <View style={[styles.trackedDot, { backgroundColor: theme.primarySoft }]}>
              <Ionicons name="checkmark-done" size={13} color={theme.primary} />
            </View>
          )}
          <Pressable
            onPress={(e) => {
              e.stopPropagation();
              onAddToCalendar();
            }}
            style={[styles.iconBtn, { backgroundColor: theme.primarySoft }]}
            accessibilityLabel="Takvime Ekle"
          >
            <Ionicons name="calendar-outline" size={15} color={theme.primary} />
          </Pressable>
          <Pressable
            onPress={(e) => {
              e.stopPropagation();
              onToggleCompare();
            }}
            style={[
              styles.iconBtn,
              {
                backgroundColor: isSelectedForCompare ? theme.primary : theme.surfaceAlt,
              },
            ]}
            accessibilityLabel="Karşılaştır"
          >
            <Ionicons
              name="git-compare-outline"
              size={15}
              color={isSelectedForCompare ? theme.primaryText : theme.textMuted}
            />
          </Pressable>
          <Pressable
            onPress={(e) => {
              e.stopPropagation();
              onToggleSave();
            }}
            style={[styles.iconBtn, { backgroundColor: theme.surfaceAlt }]}
            accessibilityLabel="Kaydet"
          >
            <Ionicons
              name={isSaved ? 'bookmark' : 'bookmark-outline'}
              size={15}
              color={isSaved ? theme.primary : theme.textMuted}
            />
          </Pressable>
        </View>
      </View>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: 16,
    padding: 14,
    marginBottom: 12,
    gap: 8,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  instWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    flex: 1,
  },
  instText: {
    fontSize: 12,
    fontWeight: '600',
    flex: 1,
  },
  badge: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  title: {
    fontSize: 15,
    fontWeight: '700',
    lineHeight: 21,
  },
  summary: {
    fontSize: 12.5,
    lineHeight: 18,
  },
  pillsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  pill: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  pillText: {
    fontSize: 11.5,
    fontWeight: '600',
  },
  alertStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 9,
  },
  alertStripText: {
    fontSize: 11.5,
    fontWeight: '700',
    flex: 1,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 10,
    marginTop: 2,
    borderTopWidth: 1,
    gap: 8,
  },
  footerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flex: 1,
    flexWrap: 'wrap',
  },
  deadlineText: {
    fontSize: 12,
  },
  chanceBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  chanceText: {
    fontSize: 11,
    fontWeight: '700',
  },
  footerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  trackedDot: {
    width: 28,
    height: 28,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconBtn: {
    width: 30,
    height: 30,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
