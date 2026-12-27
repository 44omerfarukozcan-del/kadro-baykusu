import crypto from 'node:crypto';
import type { BillingOrderRecord, KadroDatabase, UserSubscriptionRecord } from './db.ts';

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

export function getPlanBySkuOrId(raw: string): ServerPlanOption | null {
  const clean = String(raw || '').trim().toLowerCase();
  if (!clean) return null;
  const exact = SERVER_PLANS.find((p) => p.id === clean || p.sku.toLowerCase() === clean);
  if (exact) return exact;
  if (clean.includes('yearly') || clean.includes('annual')) return getPlanById('yearly');
  if (clean.includes('semiannual') || clean.includes('6month')) return getPlanById('semiannual');
  if (clean.includes('quarterly') || clean.includes('3month')) return getPlanById('quarterly');
  if (clean.includes('monthly') || clean.includes('1month')) return getPlanById('monthly');
  return null;
}

export function isProductionRuntime(): boolean {
  return (
    process.env.NODE_ENV === 'production' ||
    Boolean(process.env.RENDER) ||
    Boolean(process.env.RENDER_EXTERNAL_URL) ||
    Boolean(process.env.DATABASE_URL?.trim())
  );
}

export function isShopierConfigured(): boolean {
  return Boolean(process.env.SHOPIER_API_KEY?.trim() && process.env.SHOPIER_API_SECRET?.trim());
}

export function isShopierOsbConfigured(): boolean {
  return Boolean(
    process.env.SHOPIER_OSB_USERNAME?.trim() && process.env.SHOPIER_OSB_PASSWORD?.trim()
  );
}

export function isStaticWebLinkConfigured(): boolean {
  return SERVER_PLANS.some((p) => Boolean(process.env[p.envUrlKey]?.trim()));
}

export function isRevenueCatServerConfigured(): boolean {
  return Boolean(process.env.REVENUECAT_SECRET_KEY?.trim());
}

export function isWebGatewayConfigured(): boolean {
  return isShopierConfigured() || isStaticWebLinkConfigured();
}

export function getBillingGatewayStatus() {
  return {
    shopierApiReady: isShopierConfigured(),
    shopierOsbReady: isShopierOsbConfigured(),
    webLinksReady: isStaticWebLinkConfigured(),
    webReady: isWebGatewayConfigured(),
    revenueCatServerReady: isRevenueCatServerConfigured(),
    revenueCatWebhookReady: Boolean(process.env.REVENUECAT_WEBHOOK_SECRET?.trim()),
  };
}

function escapeHtmlAttr(val: string): string {
  return val
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function splitNameParts(fullName: string): { firstName: string; lastName: string } {
  const cleaned = (fullName || '').trim().replace(/\s+/g, ' ');
  if (!cleaned) return { firstName: 'Kadro', lastName: 'Aday' };
  const parts = cleaned.split(' ');
  if (parts.length === 1) return { firstName: parts[0], lastName: 'Üye' };
  return {
    firstName: parts.slice(0, -1).join(' ').slice(0, 40),
    lastName: parts[parts.length - 1].slice(0, 40),
  };
}

/**
 * Resmi Shopier API v4 (3D Secure) imzalı ödeme formunu üretir.
 * Bireysel geliştiriciler şirket/vergi levhası olmadan Shopier API Kullanıcı & Şifre ile kullanabilir.
 */
export function buildShopierPaymentHtml(order: BillingOrderRecord): string {
  const apiKey = process.env.SHOPIER_API_KEY?.trim();
  const apiSecret = process.env.SHOPIER_API_SECRET?.trim();
  const websiteIndex = process.env.SHOPIER_WEBSITE_INDEX?.trim() || '1';
  const plan = getPlanById(order.planId);

  if (!apiKey || !apiSecret || !plan) {
    throw new Error('Shopier API anahtarları (SHOPIER_API_KEY / SHOPIER_API_SECRET) tanımlı değil.');
  }

  const randomNr = String(crypto.randomInt(100000, 999999));
  const totalOrderValue = plan.priceTry.toFixed(2);
  const currency = '0'; // 0 = TRY
  const signaturePayload = `${randomNr}${order.orderRef}${totalOrderValue}${currency}`;
  const signature = crypto.createHmac('sha256', apiSecret).update(signaturePayload).digest('base64');

  const { firstName, lastName } = splitNameParts(order.fullName);

  const fields: Record<string, string> = {
    API_key: apiKey,
    website_index: websiteIndex,
    platform_order_id: order.orderRef,
    product_name: `Kadro Baykusu Pro - ${plan.title}`,
    product_type: '1', // 1 = Dijital ürün / hizmet (kargo gerektirmez)
    buyer_name: firstName,
    buyer_surname: lastName,
    buyer_email: order.email,
    buyer_account_age: '0',
    buyer_id_nr: order.userId.slice(0, 20),
    buyer_phone: '05000000000',
    billing_address: 'Dijital Uyelik - Turkiye',
    billing_city: 'Istanbul',
    billing_country: 'TR',
    billing_postcode: '34000',
    shipping_address: 'Dijital Uyelik - Turkiye',
    shipping_city: 'Istanbul',
    shipping_country: 'TR',
    shipping_postcode: '34000',
    total_order_value: totalOrderValue,
    currency,
    platform: '0',
    is_in_frame: '0',
    current_language: '0',
    modul_version: '1.0.4',
    random_nr: randomNr,
    signature,
  };

  const hiddenInputs = Object.entries(fields)
    .map(([k, v]) => `<input type="hidden" name="${escapeHtmlAttr(k)}" value="${escapeHtmlAttr(v)}" />`)
    .join('\n      ');

  return `<!DOCTYPE html>
<html lang="tr">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Kadro Baykuşu — Shopier Güvenli Ödeme</title>
  <style>
    body { margin: 0; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; background: #0B2545; color: #FFFFFF; display: flex; align-items: center; justify-content: center; min-height: 100vh; padding: 20px; }
    .box { max-width: 420px; width: 100%; background: rgba(255,255,255,0.07); border: 1.5px solid rgba(245,183,0,0.45); border-radius: 20px; padding: 28px 24px; text-align: center; }
    h1 { color: #FFD966; font-size: 20px; margin: 0 0 8px; }
    p { color: #CBD5E1; font-size: 14px; line-height: 1.55; margin: 0 0 18px; }
    .meta { background: rgba(0,0,0,0.22); border-radius: 12px; padding: 12px; font-size: 13px; color: #E2E8F0; margin-bottom: 18px; }
    button { background: #F5B700; color: #0B2545; border: none; border-radius: 12px; padding: 13px 20px; font-weight: 900; font-size: 14px; cursor: pointer; width: 100%; }
  </style>
</head>
<body>
  <div class="box">
    <h1>🦉 Shopier 3D Secure Ödeme</h1>
    <p>Güvenli kart ödeme ekranına yönlendiriliyorsunuz. Kart bilgileriniz yalnızca Shopier üzerinde işlenir.</p>
    <div class="meta">
      <strong>Kadro Baykuşu Pro — ${escapeHtmlAttr(plan.title)}</strong><br />
      Tutar: ${escapeHtmlAttr(plan.priceLabel)} • Sipariş: ${escapeHtmlAttr(order.orderRef)}
    </div>
    <form id="shopier_payment_form" method="post" action="https://www.shopier.com/ShowProduct/api_pay4.php">
      ${hiddenInputs}
      <button type="submit">Ödeme Sayfasına Devam Et →</button>
    </form>
  </div>
  <script>
    setTimeout(function () {
      var form = document.getElementById('shopier_payment_form');
      if (form) form.submit();
    }, 350);
  </script>
</body>
</html>`;
}

/**
 * Shopier geri dönüş (callback) HMAC-SHA256 imzasını zaman-sabit (timing-safe) doğrular.
 */
export function verifyShopierCallbackSignature(params: {
  randomNr: string;
  platformOrderId: string;
  signature: string;
}): boolean {
  const apiSecret = process.env.SHOPIER_API_SECRET?.trim();
  if (!apiSecret || !params.randomNr || !params.platformOrderId || !params.signature) {
    return false;
  }
  const expected = crypto
    .createHmac('sha256', apiSecret)
    .update(`${params.randomNr}${params.platformOrderId}`)
    .digest('base64');

  const a = Buffer.from(expected, 'utf8');
  const b = Buffer.from(params.signature.trim(), 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

/**
 * Shopier Otomatik Sipariş Bildirimi (OSB) HMAC-SHA256 imzasını doğrular.
 * Formül: hash_hmac('sha256', res + OSB_KULLANICI_ADI, OSB_SIFRESI) -> hex
 */
export function verifyShopierOsbSignature(resBase64: string, hashHex: string): boolean {
  const username = process.env.SHOPIER_OSB_USERNAME?.trim();
  const password = process.env.SHOPIER_OSB_PASSWORD?.trim();
  if (!username || !password || !resBase64 || !hashHex) {
    return false;
  }
  const expected = crypto
    .createHmac('sha256', password)
    .update(`${resBase64}${username}`)
    .digest('hex')
    .toLowerCase();

  const a = Buffer.from(expected, 'utf8');
  const b = Buffer.from(hashHex.trim().toLowerCase(), 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

function extractNumericIdsFromText(raw: string): string[] {
  const matches = raw.match(/\d{6,14}/g);
  return matches ? Array.from(new Set(matches)) : [];
}

function resolvePlanFromShopierOsb(payload: Record<string, unknown>): ServerPlanOption {
  // 1) Ürün kimliği eşleşmesi (SHOPIER_PRODUCT_* veya WEB_PAY_URL_* içindeki ürün ID'si)
  const productEnvKeys: Record<PlanId, string> = {
    monthly: 'SHOPIER_PRODUCT_MONTHLY',
    quarterly: 'SHOPIER_PRODUCT_QUARTERLY',
    semiannual: 'SHOPIER_PRODUCT_SEMIANNUAL',
    yearly: 'SHOPIER_PRODUCT_YEARLY',
  };

  const incomingIds = new Set<string>();
  const rawProductId = String(payload.productid ?? '').trim();
  if (rawProductId) incomingIds.add(rawProductId);
  const rawProductList =
    typeof payload.productlist === 'string'
      ? payload.productlist
      : JSON.stringify(payload.productlist ?? '');
  for (const id of extractNumericIdsFromText(rawProductList)) {
    incomingIds.add(id);
  }
  const rawChart = JSON.stringify(payload.chartdetails ?? '');
  for (const id of extractNumericIdsFromText(rawChart)) {
    incomingIds.add(id);
  }

  for (const plan of SERVER_PLANS) {
    const explicitId = process.env[productEnvKeys[plan.id]]?.trim();
    if (explicitId && incomingIds.has(explicitId)) {
      return plan;
    }
    const payUrl = process.env[plan.envUrlKey]?.trim() || '';
    if (payUrl) {
      const urlIds = extractNumericIdsFromText(payUrl);
      if (urlIds.some((id) => incomingIds.has(id))) {
        return plan;
      }
    }
  }

  // 2) Ürün başlığı / liste metni eşleşmesi
  const combinedText = `${rawProductList} ${rawChart} ${String(payload.productname ?? '')}`
    .toLocaleLowerCase('tr-TR');
  if (combinedText.includes('yıllık') || combinedText.includes('yillik') || combinedText.includes('12 ay')) {
    return getPlanById('yearly')!;
  }
  if (combinedText.includes('6 ay')) {
    return getPlanById('semiannual')!;
  }
  if (combinedText.includes('3 ay')) {
    return getPlanById('quarterly')!;
  }
  if (combinedText.includes('aylık') || combinedText.includes('aylik') || combinedText.includes('1 ay')) {
    return getPlanById('monthly')!;
  }

  // 3) Tutar (TRY) eşleşmesi (₺99,99 / ₺249,99 / ₺449,99 / ₺749,99)
  const priceStr = String(payload.price ?? '0').replace(',', '.').replace(/[^0-9.]/g, '');
  const price = Number.parseFloat(priceStr) || 0;
  if (price >= 600) return getPlanById('yearly')!;
  if (price >= 380) return getPlanById('semiannual')!;
  if (price >= 190) return getPlanById('quarterly')!;
  return getPlanById('monthly')!;
}

/**
 * Shopier Otomatik Sipariş Bildirimi (OSB) POST isteğini doğrular ve
 * gerçek ödemede kullanıcının Baykuş Pro üyeliğini (Web + iOS + Android) otomatik açar.
 */
export function handleShopierOsbNotification(
  db: KadroDatabase,
  resBase64: string,
  hashHex: string
): {
  ok: boolean;
  status: number;
  body: string;
  isTest?: boolean;
  alreadyProcessed?: boolean;
  userId?: string;
  email?: string;
  planId?: PlanId;
  orderRef?: string;
} {
  if (!isShopierOsbConfigured()) {
    return {
      ok: false,
      status: 503,
      body: 'OSB not configured',
    };
  }
  if (!resBase64 || !hashHex) {
    return {
      ok: false,
      status: 400,
      body: 'missing parameter',
    };
  }
  if (!verifyShopierOsbSignature(resBase64, hashHex)) {
    return {
      ok: false,
      status: 401,
      body: 'Unauthorized',
    };
  }

  let payload: Record<string, unknown>;
  try {
    const decoded = Buffer.from(resBase64, 'base64').toString('utf8');
    payload = JSON.parse(decoded) as Record<string, unknown>;
  } catch {
    return {
      ok: false,
      status: 400,
      body: 'invalid payload',
    };
  }

  const isTest =
    payload.istest === 1 ||
    payload.istest === '1' ||
    payload.istest === true ||
    String(payload.istest || '').toLowerCase() === 'true';

  if (isTest) {
    return {
      ok: true,
      status: 200,
      body: 'success',
      isTest: true,
    };
  }

  const shopierOrderId = String(payload.orderid ?? '').trim();
  const rawEmail = String(payload.email ?? '').trim().toLowerCase();
  const buyerName = [String(payload.buyername ?? '').trim(), String(payload.buyersurname ?? '').trim()]
    .filter(Boolean)
    .join(' ')
    .trim();
  const customerNote = String(payload.customernote ?? '').trim();
  const kbRefMatch = customerNote.match(/KB-[A-Z]+-[A-F0-9]{8}/i);
  const orderRef = kbRefMatch
    ? kbRefMatch[0].toUpperCase()
    : shopierOrderId
      ? `SHOPIER-OSB-${shopierOrderId}`
      : `SHOPIER-OSB-${crypto.randomBytes(5).toString('hex').toUpperCase()}`;

  // Tekrar gelen Shopier bildirimlerinde aynı siparişi iki kez ekleme (idempotent)
  const existingOrder = db.getBillingOrder(orderRef);
  if (existingOrder && existingOrder.status === 'paid') {
    return {
      ok: true,
      status: 200,
      body: 'success',
      alreadyProcessed: true,
      userId: existingOrder.userId,
      email: existingOrder.email,
      planId: existingOrder.planId,
      orderRef,
    };
  }

  let user = existingOrder ? db.findUserById(existingOrder.userId) : null;
  if (!user && rawEmail && rawEmail.includes('@')) {
    user = db.findUserByEmail(rawEmail);
  }
  if (!user && rawEmail && rawEmail.includes('@')) {
    user = db.upsertUser({
      id: `usr-${crypto.randomBytes(6).toString('hex')}`,
      email: rawEmail,
      fullName: buyerName || 'Baykuş Pro Üyesi',
      provider: 'email',
      providerSub: null,
      profile: null,
    });
  }
  if (!user) {
    // E-posta eksik olsa bile Shopier'ın sonsuz yeniden denemeye girmemesi için 200 success dön
    return {
      ok: true,
      status: 200,
      body: 'success',
      orderRef,
    };
  }

  const plan =
    (existingOrder ? getPlanById(existingOrder.planId) : null) ||
    resolvePlanFromShopierOsb(payload);

  if (!existingOrder) {
    db.createBillingOrder({
      orderRef,
      userId: user.id,
      email: user.email,
      fullName: user.fullName || buyerName || 'Baykuş Pro Üyesi',
      planId: plan.id,
      amountTry: plan.priceTry,
      provider: 'shopier-osb',
    });
  }
  db.markBillingOrderPaid(orderRef, shopierOrderId || undefined);
  db.upsertUserSubscription(user.id, plan.id, 'shopier-osb', plan.days, orderRef);

  return {
    ok: true,
    status: 200,
    body: 'success',
    userId: user.id,
    email: user.email,
    planId: plan.id,
    orderRef,
  };
}

/**
 * RevenueCat REST API v1 ile kullanıcının Apple App Store / Google Play aktif aboneliğini sunucuda doğrular.
 */
export async function verifyRevenueCatSubscriber(userId: string): Promise<{
  verified: boolean;
  active: boolean;
  planId?: PlanId;
  expiresAt?: string;
  provider?: string;
  error?: string;
}> {
  const secretKey = process.env.REVENUECAT_SECRET_KEY?.trim();
  if (!secretKey) {
    return { verified: false, active: false, error: 'REVENUECAT_SECRET_KEY tanımlı değil.' };
  }
  try {
    const res = await fetch(
      `https://api.revenuecat.com/v1/subscribers/${encodeURIComponent(userId)}`,
      {
        headers: {
          Authorization: `Bearer ${secretKey}`,
          Accept: 'application/json',
        },
        signal: AbortSignal.timeout(8000),
      }
    );
    if (!res.ok) {
      return { verified: false, active: false, error: `RevenueCat HTTP ${res.status}` };
    }
    const data = (await res.json()) as {
      subscriber?: {
        subscriptions?: Record<
          string,
          {
            expires_date?: string | null;
            store?: string;
          }
        >;
      };
    };
    const subs = data.subscriber?.subscriptions || {};
    let bestPlan: PlanId | undefined;
    let bestExpiresMs = 0;
    let bestStore = 'mobile-iap';

    for (const [productId, subInfo] of Object.entries(subs)) {
      const expMs = subInfo.expires_date ? Date.parse(subInfo.expires_date) : 0;
      if (expMs > Date.now() && expMs > bestExpiresMs) {
        const matched = getPlanBySkuOrId(productId);
        if (matched) {
          bestPlan = matched.id;
          bestExpiresMs = expMs;
          bestStore =
            subInfo.store === 'app_store'
              ? 'apple-iap'
              : subInfo.store === 'play_store'
                ? 'google-play'
                : 'mobile-iap';
        }
      }
    }

    if (bestPlan && bestExpiresMs > Date.now()) {
      return {
        verified: true,
        active: true,
        planId: bestPlan,
        expiresAt: new Date(bestExpiresMs).toISOString(),
        provider: bestStore,
      };
    }
    return { verified: true, active: false };
  } catch (err) {
    return { verified: false, active: false, error: (err as Error).message };
  }
}

export interface RevenueCatWebhookEvent {
  type?: string;
  app_user_id?: string;
  original_app_user_id?: string;
  aliases?: string[];
  product_id?: string;
  store?: string;
  expiration_at_ms?: number;
  transaction_id?: string;
  subscriber_attributes?: Record<string, { value?: string }>;
}

/**
 * RevenueCat webhook olaylarını işler:
 * iPhone App Store veya Google Play'den alınan / yenilenen / iptal edilen abonelikleri
 * otomatik olarak kullanıcının Kadro Baykuşu hesabına (Web + Mobil ortak) yazar.
 */
export function handleRevenueCatWebhookEvent(
  db: KadroDatabase,
  event: RevenueCatWebhookEvent
): {
  ok: boolean;
  action: 'activated' | 'deactivated' | 'ignored';
  userId?: string;
  subscription?: UserSubscriptionRecord;
  reason?: string;
} {
  const eventType = String(event.type || '').toUpperCase();
  const candidateIds = Array.from(
    new Set(
      [event.app_user_id, event.original_app_user_id, ...(event.aliases || [])]
        .map((v) => String(v || '').trim())
        .filter(Boolean)
    )
  );

  let user = null;
  for (const cid of candidateIds) {
    user = db.findUserById(cid) || (cid.includes('@') ? db.findUserByEmail(cid) : null);
    if (user) break;
  }
  if (!user && event.subscriber_attributes?.$email?.value) {
    user = db.findUserByEmail(event.subscriber_attributes.$email.value);
  }
  if (!user) {
    return { ok: false, action: 'ignored', reason: 'Eşleşen kullanıcı hesabı bulunamadı.' };
  }

  const activateTypes = new Set([
    'INITIAL_PURCHASE',
    'RENEWAL',
    'UNCANCELLATION',
    'PRODUCT_CHANGE',
    'NON_RENEWING_PURCHASE',
    'TEST',
  ]);
  const deactivateTypes = new Set(['EXPIRATION', 'REFUND']);

  if (activateTypes.has(eventType)) {
    const plan = getPlanBySkuOrId(event.product_id || '') || getPlanById('monthly')!;
    const provider =
      event.store === 'APP_STORE'
        ? 'apple-iap'
        : event.store === 'PLAY_STORE'
          ? 'google-play'
          : 'revenuecat';
    const customExpIso =
      typeof event.expiration_at_ms === 'number' && event.expiration_at_ms > Date.now()
        ? new Date(event.expiration_at_ms).toISOString()
        : undefined;
    const subscription = db.upsertUserSubscription(
      user.id,
      plan.id,
      provider,
      plan.days,
      event.transaction_id || `RC-${Date.now()}`,
      customExpIso
    );
    return { ok: true, action: 'activated', userId: user.id, subscription };
  }

  if (deactivateTypes.has(eventType)) {
    db.deactivateUserSubscription(user.id);
    return {
      ok: true,
      action: 'deactivated',
      userId: user.id,
      subscription: db.getUserSubscription(user.id),
    };
  }

  return { ok: true, action: 'ignored', userId: user.id, reason: `Olay izlendi (${eventType}).` };
}

function normalizeExternalPayUrl(raw: string): string {
  const trimmed = raw.trim().replace(/^["']|["']$/g, '').trim();
  if (!trimmed) return '';
  if (/^\d{5,14}$/.test(trimmed)) {
    return `https://www.shopier.com/${trimmed}`;
  }
  if (/^https?:\/\//i.test(trimmed)) {
    return trimmed;
  }
  if (trimmed.startsWith('//')) {
    return `https:${trimmed}`;
  }
  return `https://${trimmed.replace(/^\/+/, '')}`;
}

export function createWebCheckoutOrActivate(
  db: KadroDatabase,
  user: { id: string; email: string; fullName: string },
  planId: string,
  siteUrl = 'https://kadrobaykusu.com'
): {
  ok: boolean;
  mode: 'redirect' | 'sandbox-activated' | 'gateway-pending';
  checkoutUrl?: string;
  orderRef: string;
  provider?: string;
  subscription?: UserSubscriptionRecord;
  message: string;
} {
  const plan = getPlanById(planId);
  if (!plan) {
    throw new Error('Geçersiz abonelik paketi seçildi.');
  }

  const orderRef = `KB-${plan.id.toUpperCase()}-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
  const cleanSiteUrl = siteUrl.replace(/\/$/, '');

  // 1) Resmi Shopier 3D Secure API bağlıysa otomatik sipariş oluştur ve imzalı ödeme formuna yönlendir
  if (isShopierConfigured()) {
    db.createBillingOrder({
      orderRef,
      userId: user.id,
      email: user.email,
      fullName: user.fullName,
      planId: plan.id,
      amountTry: plan.priceTry,
      provider: 'shopier',
    });
    return {
      ok: true,
      mode: 'redirect',
      provider: 'shopier',
      checkoutUrl: `${cleanSiteUrl}/api/billing/shopier/pay/${encodeURIComponent(orderRef)}`,
      orderRef,
      message: `${plan.title} (${plan.priceLabel}) için Shopier 3D Secure kart ödeme sayfasına yönlendiriliyorsunuz...`,
    };
  }

  // 2) Alternatif: 4 paket için tanımlı doğrudan Shopier / iyzico Link adresi varsa yönlendir
  const rawConfiguredUrl = process.env[plan.envUrlKey]?.trim() || '';
  const configuredUrl = normalizeExternalPayUrl(rawConfiguredUrl);
  if (configuredUrl) {
    db.createBillingOrder({
      orderRef,
      userId: user.id,
      email: user.email,
      fullName: user.fullName,
      planId: plan.id,
      amountTry: plan.priceTry,
      provider: 'web-link',
    });
    const isShopierHost = /(^https?:\/\/)?(www\.)?shopier\.com\//i.test(configuredUrl);
    const sep = configuredUrl.includes('?') ? '&' : '?';
    const checkoutUrl = isShopierHost
      ? configuredUrl
      : `${configuredUrl}${sep}email=${encodeURIComponent(user.email)}&ref=${encodeURIComponent(orderRef)}`;
    return {
      ok: true,
      mode: 'redirect',
      provider: 'web-link',
      checkoutUrl,
      orderRef,
      message: `${plan.title} (${plan.priceLabel}) için Shopier güvenli ödeme sayfasına yönlendiriliyorsunuz. Ödemeyi ${user.email} adresinizle tamamladığınızda Baykuş Pro otomatik açılır.`,
    };
  }

  // 3) Yalnızca yerel geliştirme / birim test ortamı (üretimde, Render'da veya canlı domainde ASLA sahte Pro açmaz!)
  const isLiveDomain = cleanSiteUrl.toLowerCase().includes('kadrobaykusu.com');
  if (!isProductionRuntime() && !isLiveDomain) {
    const sub = db.upsertUserSubscription(user.id, plan.id, 'web-sandbox', plan.days, orderRef);
    return {
      ok: true,
      mode: 'sandbox-activated',
      provider: 'web-sandbox',
      orderRef,
      subscription: sub,
      message: `${plan.title} yerel test modunda hesabınıza (${user.email}) tanımlandı. Canlıda Shopier ödeme sayfası açılır.`,
    };
  }

  return {
    ok: false,
    mode: 'gateway-pending',
    orderRef,
    message:
      'Web kart ödemesi (Shopier) kurulum aşamasındadır. Çok yakında buradan kartla ödeme açılacak; dilerseniz kadrobaykusu@gmail.com üzerinden de destek alabilirsiniz.',
  };
}
