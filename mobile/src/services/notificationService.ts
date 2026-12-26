import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';

const EAS_PROJECT_ID = 'bb1391f5-a089-413b-89b5-f67a5cd2e04c';
export const ANDROID_MATCH_CHANNEL_ID = 'kadro-matches';

if (Platform.OS !== 'web') {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowAlert: true,
      shouldPlaySound: true,
      shouldSetBadge: true,
      shouldShowBanner: true,
      shouldShowList: true,
    }),
  });
}

export interface PushRegistrationResult {
  token: string | null;
  granted: boolean;
  isRealDevicePush: boolean;
  reason?: string;
}

async function ensureAndroidChannel(): Promise<void> {
  if (Platform.OS !== 'android') return;
  try {
    await Notifications.setNotificationChannelAsync(ANDROID_MATCH_CHANNEL_ID, {
      name: 'Uygun Kamu İlanları',
      description: 'Profiline %100 uyan yeni KPSS ve kamu ilanları açıldığında anlık bildirim.',
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: [0, 220, 140, 220],
      lightColor: '#0B2545',
      sound: 'default',
      enableVibrate: true,
      showBadge: true,
    });
  } catch {
    // Eski Android cihazlarda sessizce devam et
  }
}

export async function requestNotificationPermission(): Promise<boolean> {
  if (Platform.OS === 'web') {
    if (typeof window === 'undefined' || !('Notification' in window)) return false;
    try {
      if (window.Notification.permission === 'granted') return true;
      if (window.Notification.permission === 'denied') return false;
      const perm = await window.Notification.requestPermission();
      return perm === 'granted';
    } catch {
      return false;
    }
  }
  try {
    await ensureAndroidChannel();
    const { status: existing } = await Notifications.getPermissionsAsync();
    if (existing === 'granted') return true;
    const { status } = await Notifications.requestPermissionsAsync();
    return status === 'granted';
  } catch {
    return false;
  }
}

export function getWebNotificationPermissionState(): 'granted' | 'denied' | 'default' | 'unsupported' {
  if (Platform.OS !== 'web' || typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  return window.Notification.permission;
}

/**
 * iOS (APNs) ve Android (FCM) için gerçek Expo Push Token üretir.
 * Böylece mobil uygulama tamamen kapalıyken bile sunucu yeni uygun ilan açıldığı an telefona bildirim atar.
 */
export async function registerForRealPushToken(): Promise<PushRegistrationResult> {
  if (Platform.OS === 'web') {
    const perm = getWebNotificationPermissionState();
    return {
      token: null,
      granted: perm === 'granted',
      isRealDevicePush: false,
      reason: 'Web tarayıcı ortamı',
    };
  }

  try {
    await ensureAndroidChannel();
    const granted = await requestNotificationPermission();
    if (!granted) {
      return {
        token: null,
        granted: false,
        isRealDevicePush: false,
        reason: 'Bildirim izni verilmedi. Telefon Ayarları > Kadro Baykuşu > Bildirimler kısmından açabilirsin.',
      };
    }

    const tokenRes = await Notifications.getExpoPushTokenAsync({
      projectId: EAS_PROJECT_ID,
    });
    const token = tokenRes?.data?.trim() || null;
    if (token && (token.startsWith('ExponentPushToken[') || token.startsWith('ExpoPushToken['))) {
      return {
        token,
        granted: true,
        isRealDevicePush: true,
      };
    }
    return {
      token,
      granted: true,
      isRealDevicePush: false,
      reason: 'Push anahtarı fiziksel cihazda (App Store / Google Play veya EAS derlemesinde) aktif olur.',
    };
  } catch (err) {
    return {
      token: null,
      granted: true,
      isRealDevicePush: false,
      reason: (err as Error)?.message || 'Push kaydı oluşturulamadı (simülatör veya ağ kısıtı).',
    };
  }
}

/**
 * Kullanıcı telefonun kilit ekranında veya üst çubukta gelen bildirime dokunduğunda ilgili ilanı doğrudan açar.
 */
export function subscribeToNotificationTap(
  onOpenAnnouncement: (announcementId: string) => void
): () => void {
  if (Platform.OS === 'web') return () => {};

  const handleResponse = (response: Notifications.NotificationResponse | null) => {
    const data = response?.notification?.request?.content?.data as
      | { announcementId?: unknown }
      | undefined;
    if (typeof data?.announcementId === 'string' && data.announcementId.trim().length > 0) {
      onOpenAnnouncement(data.announcementId.trim());
    }
  };

  // Uygulama kapalıyken bildirime basılarak açıldıysa son bildirimi yakala
  Notifications.getLastNotificationResponseAsync()
    .then(handleResponse)
    .catch(() => {});

  const sub = Notifications.addNotificationResponseReceivedListener(handleResponse);
  return () => {
    sub.remove();
  };
}

export async function sendLocalPushNotification(
  title: string,
  body: string,
  announcementId?: string
): Promise<void> {
  if (Platform.OS === 'web') {
    try {
      if (
        typeof window !== 'undefined' &&
        'Notification' in window &&
        window.Notification.permission === 'granted'
      ) {
        new window.Notification(title, {
          body,
          icon: '/icon-192.png',
          badge: '/favicon-64.png',
        });
      }
    } catch {
      // Tarayıcı bildirim kısıtlıysa uygulama içi banner zaten gösterilir
    }
    return;
  }
  try {
    await ensureAndroidChannel();
    const granted = await requestNotificationPermission();
    if (!granted) return;
    await Notifications.scheduleNotificationAsync({
      content: {
        title,
        body,
        sound: true,
        data: announcementId ? { announcementId } : {},
      },
      trigger: null,
    });
  } catch {
    // Native ortam kısıtlıysa sessizce uygulama içi bildirime düşer
  }
}
