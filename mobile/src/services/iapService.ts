import { Platform } from 'react-native';
import { REVENUECAT_ANDROID_KEY, REVENUECAT_IOS_KEY } from '../config';
import type { PlanOption, SubscriptionPlanId, SubscriptionState } from '../components/PaywallModal';

// Web paketinde native StoreKit / Google Play modülünü asla yükleme!
let PurchasesMod: typeof import('react-native-purchases').default | null = null;
let configured = false;

function getNativeApiKey(): string {
  if (Platform.OS === 'ios') return REVENUECAT_IOS_KEY;
  if (Platform.OS === 'android') return REVENUECAT_ANDROID_KEY;
  return '';
}

export function isNativeIapConfigured(): boolean {
  return Platform.OS !== 'web' && getNativeApiKey().length > 8;
}

async function loadPurchasesSdk() {
  if (Platform.OS === 'web') return null;
  if (PurchasesMod) return PurchasesMod;
  try {
    const mod = await import('react-native-purchases');
    PurchasesMod = mod.default || (mod as unknown as typeof import('react-native-purchases').default);
    return PurchasesMod;
  } catch {
    return null;
  }
}

export async function initNativeBilling(appUserId?: string): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  const apiKey = getNativeApiKey();
  if (!apiKey) return false;
  const Purchases = await loadPurchasesSdk();
  if (!Purchases) return false;
  try {
    if (!configured) {
      Purchases.configure({
        apiKey,
        appUserID: appUserId || undefined,
      });
      configured = true;
    } else if (appUserId) {
      await Purchases.logIn(appUserId);
    }
    return true;
  } catch {
    return false;
  }
}

export async function syncBillingUserIdentity(
  userId?: string | null,
  email?: string | null
): Promise<void> {
  if (Platform.OS === 'web' || !isNativeIapConfigured()) return;
  const ok = await initNativeBilling(userId || undefined);
  if (!ok || !PurchasesMod) return;
  try {
    if (userId) {
      await PurchasesMod.logIn(userId);
      if (email && typeof PurchasesMod.setEmail === 'function') {
        await PurchasesMod.setEmail(email);
      }
    } else {
      const isAnon =
        typeof PurchasesMod.isAnonymous === 'function' ? await PurchasesMod.isAnonymous() : true;
      if (!isAnon) {
        await PurchasesMod.logOut();
      }
    }
  } catch {
    // Sessiz geç — offline ortamda uygulama akışını kesme
  }
}

function mapProductIdToPlanId(productId: string): SubscriptionPlanId {
  const low = (productId || '').toLowerCase();
  if (low.includes('yearly') || low.includes('annual')) return 'yearly';
  if (low.includes('semiannual') || low.includes('6month')) return 'semiannual';
  if (low.includes('quarterly') || low.includes('3month')) return 'quarterly';
  if (low.includes('monthly') || low.includes('1month')) return 'monthly';
  return 'monthly';
}

function extractSubscriptionFromCustomerInfo(info: unknown): SubscriptionState | null {
  const ci = info as {
    entitlements?: {
      active?: Record<
        string,
        {
          productIdentifier?: string;
          latestPurchaseDate?: string;
          expirationDate?: string | null;
        }
      >;
    };
    activeSubscriptions?: string[];
  } | null;

  if (!ci) return null;
  const activeEntitlements = ci.entitlements?.active || {};
  const firstEnt = Object.values(activeEntitlements)[0];
  if (firstEnt) {
    return {
      planId: mapProductIdToPlanId(firstEnt.productIdentifier || ''),
      active: true,
      activatedAt: firstEnt.latestPurchaseDate || new Date().toISOString(),
      expiresAt: firstEnt.expirationDate || undefined,
    };
  }
  const activeSubs = ci.activeSubscriptions || [];
  if (activeSubs.length > 0) {
    return {
      planId: mapProductIdToPlanId(activeSubs[0]),
      active: true,
      activatedAt: new Date().toISOString(),
    };
  }
  return null;
}

export async function fetchLiveStorePrices(): Promise<Partial<Record<PlanOption['id'], string>>> {
  if (Platform.OS === 'web' || !isNativeIapConfigured()) return {};
  const ok = await initNativeBilling();
  if (!ok || !PurchasesMod) return {};
  try {
    const offerings = await PurchasesMod.getOfferings();
    const packages = offerings?.current?.availablePackages || [];
    const prices: Partial<Record<PlanOption['id'], string>> = {};
    for (const pkg of packages) {
      const sku = pkg.product?.identifier || '';
      const planId = mapProductIdToPlanId(sku);
      if (planId !== 'free' && pkg.product?.priceString) {
        prices[planId] = pkg.product.priceString;
      }
    }
    return prices;
  } catch {
    return {};
  }
}

export interface NativePurchaseResult {
  ok: boolean;
  cancelled?: boolean;
  notConfigured?: boolean;
  subscription?: SubscriptionState;
  message: string;
}

export async function purchaseNativeStorePlan(
  plan: PlanOption,
  userId?: string | null
): Promise<NativePurchaseResult> {
  if (Platform.OS === 'web') {
    return { ok: false, message: 'Web üzerinden kartla ödeme akışını kullanın.' };
  }
  if (!isNativeIapConfigured()) {
    return {
      ok: false,
      notConfigured: true,
      message:
        Platform.OS === 'ios'
          ? 'App Store abonelik ürünleri henüz mağaza onay aşamasında. Dilersen kadrobaykusu.com üzerinden hesabına Baykuş Pro tanımlayıp burada da kullanabilirsin.'
          : 'Google Play abonelik ürünleri henüz mağaza onay aşamasında. Dilersen kadrobaykusu.com üzerinden hesabına Baykuş Pro tanımlayıp burada da kullanabilirsin.',
    };
  }

  const ok = await initNativeBilling(userId || undefined);
  if (!ok || !PurchasesMod) {
    return {
      ok: false,
      message: 'Mağaza ödeme servisi başlatılamadı. Lütfen internet bağlantını kontrol edip tekrar dene.',
    };
  }

  try {
    const offerings = await PurchasesMod.getOfferings();
    const packages = offerings?.current?.availablePackages || [];
    const matchedPkg = packages.find(
      (p) =>
        p.product?.identifier === plan.sku ||
        mapProductIdToPlanId(p.product?.identifier || '') === plan.id
    );

    let purchaseRes;
    if (matchedPkg) {
      purchaseRes = await PurchasesMod.purchasePackage(matchedPkg);
    } else {
      const products = await PurchasesMod.getProducts([plan.sku]);
      if (!products || products.length === 0) {
        return {
          ok: false,
          message: `Mağazada "${plan.title}" (${plan.sku}) ürünü henüz aktif değil.`,
        };
      }
      purchaseRes = await PurchasesMod.purchaseStoreProduct(products[0]);
    }

    const sub = extractSubscriptionFromCustomerInfo(purchaseRes?.customerInfo);
    if (sub?.active) {
      return {
        ok: true,
        subscription: sub,
        message: `${plan.title} mağaza üzerinden onaylandı ve Baykuş Pro açıldı!`,
      };
    }
    return {
      ok: false,
      message: 'Ödeme mağazada işleniyor; birkaç saniye içinde Satın Alımları Geri Yükle ile kontrol edebilirsin.',
    };
  } catch (err) {
    const e = err as { userCancelled?: boolean; message?: string };
    if (e?.userCancelled) {
      return {
        ok: false,
        cancelled: true,
        message: 'Satın alma işlemi iptal edildi.',
      };
    }
    return {
      ok: false,
      message: e?.message || 'Mağaza ödemesi tamamlanamadı. Lütfen tekrar dene.',
    };
  }
}

export async function restoreNativeStorePurchases(): Promise<{
  ok: boolean;
  subscription?: SubscriptionState;
  message: string;
}> {
  if (Platform.OS === 'web' || !isNativeIapConfigured()) {
    return { ok: false, message: 'Mağaza aboneliği bulunamadı.' };
  }
  const ok = await initNativeBilling();
  if (!ok || !PurchasesMod) {
    return { ok: false, message: 'Mağaza servisine ulaşılamadı.' };
  }
  try {
    const info = await PurchasesMod.restorePurchases();
    const sub = extractSubscriptionFromCustomerInfo(info);
    if (sub?.active) {
      return {
        ok: true,
        subscription: sub,
        message: 'Mağaza aboneliğin başarıyla geri yüklendi!',
      };
    }
    return {
      ok: false,
      message: 'Bu Apple / Google hesabında aktif bir Baykuş Pro aboneliği bulunamadı.',
    };
  } catch (err) {
    return {
      ok: false,
      message: (err as Error).message || 'Satın alımlar geri yüklenemedi.',
    };
  }
}
