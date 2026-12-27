import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  AppNotification,
  AuthSession,
  NotificationPrefs,
  PreferenceItem,
  TrackedApplication,
  UserProfile,
} from '../types';
import { SubscriptionState } from '../components/PaywallModal';

const KEYS = {
  PROFILE: '@kadrobaykusu/profile_v1',
  TRACKED: '@kadrobaykusu/tracked_v1',
  SAVED: '@kadrobaykusu/saved_v1',
  NOTIFS: '@kadrobaykusu/notifs_v1',
  PREFS: '@kadrobaykusu/notif_prefs_v1',
  TERCIH: '@kadrobaykusu/tercih_v1',
  THEME: '@kadrobaykusu/theme_v1',
  AUTH_SESSION: '@kadrobaykusu/auth_session_v1',
  GUEST_ACK: '@kadrobaykusu/guest_ack_v1',
  SUBSCRIPTION: '@kadrobaykusu/subscription_v1',
  YDS_DEFAULT_ZERO_MIGRATED: '@kadrobaykusu/yds_zero_v1',
  FEATURE_TOUR_SEEN: '@kadrobaykusu/feature_tour_seen_v1',
};

export interface PersistedAppData {
  profile?: UserProfile;
  trackedApps?: TrackedApplication[];
  savedIds?: string[];
  notifications?: AppNotification[];
  notifPrefs?: NotificationPrefs;
  preferences?: PreferenceItem[];
  themeMode?: 'light' | 'dark';
  authSession?: AuthSession;
  guestAcknowledged?: boolean;
  subscription?: SubscriptionState;
  ydsZeroMigrated?: boolean;
  featureTourSeen?: boolean;
}

export async function loadPersistedData(): Promise<PersistedAppData> {
  try {
    const entries = await AsyncStorage.multiGet(Object.values(KEYS));
    const map = new Map(entries);
    const parse = <T,>(k: string): T | undefined => {
      const raw = map.get(k);
      if (!raw) return undefined;
      try {
        return JSON.parse(raw) as T;
      } catch {
        return undefined;
      }
    };
    return {
      profile: parse<UserProfile>(KEYS.PROFILE),
      trackedApps: parse<TrackedApplication[]>(KEYS.TRACKED),
      savedIds: parse<string[]>(KEYS.SAVED),
      notifications: parse<AppNotification[]>(KEYS.NOTIFS),
      notifPrefs: parse<NotificationPrefs>(KEYS.PREFS),
      preferences: parse<PreferenceItem[]>(KEYS.TERCIH),
      themeMode: parse<'light' | 'dark'>(KEYS.THEME),
      authSession: parse<AuthSession>(KEYS.AUTH_SESSION),
      guestAcknowledged: parse<boolean>(KEYS.GUEST_ACK),
      subscription: parse<SubscriptionState>(KEYS.SUBSCRIPTION),
      ydsZeroMigrated: parse<boolean>(KEYS.YDS_DEFAULT_ZERO_MIGRATED),
      featureTourSeen: parse<boolean>(KEYS.FEATURE_TOUR_SEEN),
    };
  } catch {
    return {};
  }
}

export async function saveProfile(profile: UserProfile): Promise<void> {
  try {
    await AsyncStorage.setItem(KEYS.PROFILE, JSON.stringify(profile));
  } catch {}
}

export async function clearStoredProfile(): Promise<void> {
  try {
    await AsyncStorage.removeItem(KEYS.PROFILE);
  } catch {}
}

export async function markYdsZeroMigrated(): Promise<void> {
  try {
    await AsyncStorage.setItem(KEYS.YDS_DEFAULT_ZERO_MIGRATED, JSON.stringify(true));
  } catch {}
}

function profileEmailKey(email: string): string {
  return `@kadrobaykusu/profile_email_${email.trim().toLowerCase()}`;
}

export async function saveProfileForEmail(email: string, profile: UserProfile): Promise<void> {
  if (!email?.trim()) return;
  try {
    await AsyncStorage.setItem(profileEmailKey(email), JSON.stringify(profile));
  } catch {}
}

export async function loadProfileForEmail(email: string): Promise<UserProfile | undefined> {
  if (!email?.trim()) return undefined;
  try {
    const raw = await AsyncStorage.getItem(profileEmailKey(email));
    if (!raw) return undefined;
    return JSON.parse(raw) as UserProfile;
  } catch {
    return undefined;
  }
}

export async function saveTrackedApps(apps: TrackedApplication[]): Promise<void> {
  try {
    await AsyncStorage.setItem(KEYS.TRACKED, JSON.stringify(apps));
  } catch {}
}

export async function saveSavedIds(ids: string[]): Promise<void> {
  try {
    await AsyncStorage.setItem(KEYS.SAVED, JSON.stringify(ids));
  } catch {}
}

export async function saveNotifications(notifs: AppNotification[]): Promise<void> {
  try {
    await AsyncStorage.setItem(KEYS.NOTIFS, JSON.stringify(notifs));
  } catch {}
}

export async function saveNotifPrefs(prefs: NotificationPrefs): Promise<void> {
  try {
    await AsyncStorage.setItem(KEYS.PREFS, JSON.stringify(prefs));
  } catch {}
}

export async function savePreferences(items: PreferenceItem[]): Promise<void> {
  try {
    await AsyncStorage.setItem(KEYS.TERCIH, JSON.stringify(items));
  } catch {}
}

export async function saveThemeMode(mode: 'light' | 'dark'): Promise<void> {
  try {
    await AsyncStorage.setItem(KEYS.THEME, JSON.stringify(mode));
  } catch {}
}

export async function saveAuthSession(session: AuthSession | null): Promise<void> {
  try {
    if (!session) {
      await AsyncStorage.removeItem(KEYS.AUTH_SESSION);
    } else {
      await AsyncStorage.setItem(KEYS.AUTH_SESSION, JSON.stringify(session));
    }
  } catch {}
}

export async function saveGuestAcknowledged(ack: boolean): Promise<void> {
  try {
    await AsyncStorage.setItem(KEYS.GUEST_ACK, JSON.stringify(ack));
  } catch {}
}

export async function saveSubscription(sub: SubscriptionState): Promise<void> {
  try {
    await AsyncStorage.setItem(KEYS.SUBSCRIPTION, JSON.stringify(sub));
  } catch {}
}

export async function saveFeatureTourSeen(seen: boolean): Promise<void> {
  try {
    await AsyncStorage.setItem(KEYS.FEATURE_TOUR_SEEN, JSON.stringify(seen));
  } catch {}
}
