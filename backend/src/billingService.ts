import crypto from 'node:crypto';
import type { KadroDatabase, UserSubscriptionRecord } from './db.ts';

export type PlanId = 'monthly' | 'quarterly' | 'semiannual' | 'yearly';

export interface ServerPlanOption {
  id: PlanId;
  sku: string;
  title: string;
  priceTry: number;
  priceLabel: string;
  days: number;
  envUrlKey: string;
}

export const SERVER_PLANS: ServerPlanOption[] = [
  {
    id: 'monthly',
    sku: 'com.kadrobaykusu.pro.monthly',
    title: 'Aylık Paket',
    priceTry: 99.99,
    priceLabel: '₺99,99',
    days: 30,
    envUrlKey: 'WEB_PAY_URL_MONTHLY',
  },
  {
    id: 'quarterly',
    sku: 'com.kadrobaykusu.pro.quarterly',
    title: '3 Aylık Paket',
    priceTry: 249.99,
    priceLabel: '₺249,99',
    days: 90,
    envUrlKey: 'WEB_PAY_URL_QUARTERLY',
  },
  {
    id: 'semiannual',
    sku: 'com.kadrobaykusu.pro.semiannual',
    title: '6 Aylık Paket',
    priceTry: 449.99,
    priceLabel: '₺449,99',
    days: 180,
    envUrlKey: 'WEB_PAY_URL_SEMIANNUAL',
  },
  {
    id: 'yearly',
    sku: 'com.kadrobaykusu.pro.yearly',
    title: 'Yıllık Paket',
    priceTry: 749.99,
    priceLabel: '₺749,99',
    days: 365,
    envUrlKey: 'WEB_PAY_URL_YEARLY',
  },
];

export function getPlanById(planId: string): ServerPlanOption | null {
  return SERVER_PLANS.find((p) => p.id === planId) || null;
}

export function isWebGatewayConfigured(): boolean {
  return SERVER_PLANS.some((p) => Boolean(process.env[p.envUrlKey]?.trim()));
}

export function createWebCheckoutOrActivate(
  db: KadroDatabase,
  user: { id: string; email: string; fullName: string },
  planId: string
): {
  ok: boolean;
  mode: 'redirect' | 'sandbox-activated' | 'gateway-pending';
  checkoutUrl?: string;
  orderRef: string;
  subscription?: UserSubscriptionRecord;
  message: string;
} {
  const plan = getPlanById(planId);
  if (!plan) {
    throw new Error('Geçersiz abonelik paketi seçildi.');
  }

  const orderRef = `KB-${plan.id.toUpperCase()}-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
  const configuredUrl = process.env[plan.envUrlKey]?.trim();

  // 1) Gerçek web ödeme linki (iyzico Link / PayTR / Shopier / Stripe) tanımlıysa 3D Secure sayfasına yönlendir
  if (configuredUrl) {
    const sep = configuredUrl.includes('?') ? '&' : '?';
    const checkoutUrl = `${configuredUrl}${sep}email=${encodeURIComponent(user.email)}&ref=${encodeURIComponent(orderRef)}`;
    return {
      ok: true,
      mode: 'redirect',
      checkoutUrl,
      orderRef,
      message: `${plan.title} (${plan.priceLabel}) için güvenli 3D Secure kart ödeme sayfasına yönlendiriliyorsunuz.`,
    };
  }

  // 2) Geliştirme / Demo modu (üretimde gerçek ödeme kapısı bağlanana kadar güvenli önizleme)
  if (process.env.NODE_ENV !== 'production') {
    const sub = db.upsertUserSubscription(user.id, plan.id, 'web-sandbox', plan.days, orderRef);
    return {
      ok: true,
      mode: 'sandbox-activated',
      orderRef,
      subscription: sub,
      message: `${plan.title} test modunda hesabınıza (${user.email}) tanımlandı. Web ve mobilde ortak aktiftir.`,
    };
  }

  return {
    ok: false,
    mode: 'gateway-pending',
    orderRef,
    message:
      'Web kart ödeme bağlantısı (iyzico / PayTR / Shopier) yönetici tarafından henüz tanımlanmamış. Mobil uygulama üzerinden Google Play / App Store ile veya kadrobaykusu@gmail.com üzerinden destek alarak anında aktif edebilirsiniz.',
  };
}
