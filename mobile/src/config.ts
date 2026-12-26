/**
 * Kadro Baykuşu Merkezi Sunucu Yapılandırması.
 * Tüm mobil derlemeler (Expo Go, Android APK/AAB, iOS IPA) varsayılan olarak
 * canlı HTTPS Render API sunucusuna bağlanır; yerel test için EXPO_PUBLIC_API_URL kullanılabilir.
 */
export const API_BASE_URL =
  (process.env.EXPO_PUBLIC_API_URL || '').trim().replace(/\/$/, '') ||
  'https://kadro-baykusu.onrender.com';

export const PRIVACY_POLICY_URL = `${API_BASE_URL}/privacy`;
