/**
 * Kadro Baykuşu Merkezi Sunucu Yapılandırması.
 * - Yerel Expo Web (localhost:8081) -> http://localhost:4000
 * - Canlı Web Sitesi (kendi alan adınız veya Render) -> aynı alan adı (window.location.origin)
 * - Mobil Uygulama (iOS / Android) -> EXPO_PUBLIC_API_URL veya https://kadro-baykusu.onrender.com
 */
function resolveApiBaseUrl(): string {
  const fromEnv = (process.env.EXPO_PUBLIC_API_URL || '').trim().replace(/\/$/, '');
  if (fromEnv) return fromEnv;

  if (typeof window !== 'undefined' && window.location) {
    const { hostname, port, origin } = window.location;
    if ((hostname === 'localhost' || hostname === '127.0.0.1') && port === '8081') {
      return 'http://localhost:4000';
    }
    if (origin && origin.startsWith('http')) {
      return origin.replace(/\/$/, '');
    }
  }

  return 'https://kadrobaykusu.com';
}

export const API_BASE_URL = resolveApiBaseUrl();
export const PRIVACY_POLICY_URL = `${API_BASE_URL}/privacy`;
export const TERMS_OF_USE_URL = `${API_BASE_URL}/terms`;

// RevenueCat (Apple App Store & Google Play Abonelik SDK) genel istemci anahtarları
export const REVENUECAT_IOS_KEY = (process.env.EXPO_PUBLIC_REVENUECAT_IOS_KEY || '').trim();
export const REVENUECAT_ANDROID_KEY = (process.env.EXPO_PUBLIC_REVENUECAT_ANDROID_KEY || '').trim();
