import AsyncStorage from '@react-native-async-storage/async-storage';
import { Announcement, MatchEvaluation, TrackedApplication, UserProfile } from '../types';
import { UPCOMING_MILESTONES } from '../data/announcements';
import { calculateDaysLeft } from '../engine/matchingEngine';

const WIDGET_SNAPSHOT_KEY = '@kadrobaykusu/widget_snapshot_v1';
const WIDGET_CONFIG_KEY = '@kadrobaykusu/widget_config_v1';

export type WidgetVisualTheme = 'navy' | 'glass_dark' | 'clean_light';

export interface WidgetConfig {
  enabledWidgets: {
    lockCountdown: boolean;
    lockReserveInline: boolean;
    homeRadarMedium: boolean;
    homeScoreSmall: boolean;
  };
  visualTheme: WidgetVisualTheme;
  pinnedAnnouncementId: string | null;
}

export interface WidgetLiveSnapshot {
  updatedAt: string;
  userName: string;
  primaryScoreLabel: string;
  matchingCount: number;
  microQuotaCount: number;
  urgentJob: {
    id: string;
    institutionShort: string;
    title: string;
    daysLeft: number;
    quota: number;
    deadlineDate: string;
  } | null;
  topMatching: Array<{
    id: string;
    institutionShort: string;
    title: string;
    daysLeft: number;
    quota: number;
  }>;
  nearestMilestone: {
    title: string;
    daysLeft: number;
    date: string;
  };
  trackedSummary: {
    activeCount: number;
    hasReserveAlert: boolean;
    headline: string;
  };
}

export const DEFAULT_WIDGET_CONFIG: WidgetConfig = {
  enabledWidgets: {
    lockCountdown: true,
    lockReserveInline: true,
    homeRadarMedium: true,
    homeScoreSmall: true,
  },
  visualTheme: 'navy',
  pinnedAnnouncementId: null,
};

export function buildWidgetSnapshot(
  profile: UserProfile,
  announcements: Announcement[],
  evaluations: Record<string, MatchEvaluation>,
  trackedApps: TrackedApplication[],
  pinnedAnnouncementId: string | null
): WidgetLiveSnapshot {
  const matching = announcements
    .filter((a) => evaluations[a.id]?.tier === 'perfect')
    .sort((a, b) => (evaluations[a.id]?.daysLeft ?? 99) - (evaluations[b.id]?.daysLeft ?? 99));

  const microQuotaCount = matching.filter((a) => a.quota <= 5).length;

  const pinned = pinnedAnnouncementId
    ? announcements.find((a) => a.id === pinnedAnnouncementId)
    : null;
  const urgentSource = pinned || matching[0] || announcements[0] || null;

  const primaryScoreLabel =
    profile.educationLevel === 'lisans'
      ? `P3 ${profile.scores.P3.toFixed(1)}`
      : profile.educationLevel === 'onlisans'
        ? `P93 ${profile.scores.P93.toFixed(1)}`
        : `P94 ${profile.scores.P94.toFixed(1)}`;

  const nextMs = [...UPCOMING_MILESTONES].sort(
    (a, b) => calculateDaysLeft(a.date) - calculateDaysLeft(b.date)
  )[0];

  const criticalTracked = trackedApps.find((t) => t.latestNotice?.isCritical);
  const firstTrackedAnn = trackedApps[0]
    ? announcements.find((a) => a.id === trackedApps[0].announcementId)
    : null;

  return {
    updatedAt: new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }),
    userName: profile.fullName.trim() || 'KPSS Adayı',
    primaryScoreLabel,
    matchingCount: matching.length,
    microQuotaCount,
    urgentJob: urgentSource
      ? {
          id: urgentSource.id,
          institutionShort: urgentSource.institutionShort,
          title: urgentSource.title,
          daysLeft: evaluations[urgentSource.id]?.daysLeft ?? calculateDaysLeft(urgentSource.deadlineDate),
          quota: urgentSource.quota,
          deadlineDate: urgentSource.deadlineDate,
        }
      : null,
    topMatching: matching.slice(0, 3).map((a) => ({
      id: a.id,
      institutionShort: a.institutionShort,
      title: a.title,
      daysLeft: evaluations[a.id]?.daysLeft ?? calculateDaysLeft(a.deadlineDate),
      quota: a.quota,
    })),
    nearestMilestone: {
      title: nextMs.title,
      daysLeft: calculateDaysLeft(nextMs.date),
      date: nextMs.date,
    },
    trackedSummary: {
      activeCount: trackedApps.length,
      hasReserveAlert: Boolean(criticalTracked),
      headline: criticalTracked
        ? `🚨 YEDEK ÇAĞRISI! ${criticalTracked.latestNotice?.institution}`
        : firstTrackedAnn
          ? `${firstTrackedAnn.institutionShort} • Aşama ${trackedApps[0].stage}/5`
          : 'Aktif başvuru takibi bekleniyor',
    },
  };
}

export async function syncWidgetSnapshotStorage(snapshot: WidgetLiveSnapshot): Promise<void> {
  try {
    await AsyncStorage.setItem(WIDGET_SNAPSHOT_KEY, JSON.stringify(snapshot));
  } catch {}
}

export async function loadWidgetConfig(): Promise<WidgetConfig> {
  try {
    const raw = await AsyncStorage.getItem(WIDGET_CONFIG_KEY);
    if (!raw) return DEFAULT_WIDGET_CONFIG;
    return { ...DEFAULT_WIDGET_CONFIG, ...(JSON.parse(raw) as Partial<WidgetConfig>) };
  } catch {
    return DEFAULT_WIDGET_CONFIG;
  }
}

export async function saveWidgetConfig(cfg: WidgetConfig): Promise<void> {
  try {
    await AsyncStorage.setItem(WIDGET_CONFIG_KEY, JSON.stringify(cfg));
  } catch {}
}
