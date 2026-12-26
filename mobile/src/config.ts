/**
 * Kadro Baykuşu Merkezi Sunucu Yapılandırması.
 * Mağaza (EAS Build) derlemesi alırken eas.json veya .env üzerinden EXPO_PUBLIC_API_URL
 * değerini canlı HTTPS sunucu adresinizle (örn. https://kadrobaykusu-api.onrender.com) değiştirin.
 */
export const API_BASE_URL =
  (process.env.EXPO_PUBLIC_API_URL || '').trim().replace(/\/$/, '') || 'http://localhost:4000';

export const PRIVACY_POLICY_URL = `${API_BASE_URL}/privacy`;
