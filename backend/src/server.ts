import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import cors from 'cors';
import { OFFICIAL_PORTALS, QUALIFICATION_CODES } from './announcementsData.ts';
import {
  buildMissingSkillRadar,
  evaluateAnnouncementMatch,
} from './matchingEngine.ts';
import {
  askAboutAnnouncement,
  auditAiPreferences,
  estimateBranchRankWithAi,
  evaluateInterviewAnswer,
  generateAiDraftPreferences,
  generateCareerCoachReport,
  generateFreshInterviewQuestions,
  parseRawAnnouncementText,
} from './aiService.ts';
import {
  buildLiveAnnouncementFromOfficialText,
  getCrawlerSnapshot,
  isTrustedTurkishPublicDomain,
  runLiveOfficialChannelScan,
} from './officialCrawler.ts';
import { KadroDatabase } from './db.ts';
import { createAiRateLimiter } from './rateLimiter.ts';
import { dispatchMatchingPushNotifications, sendTestPushToDevice } from './pushDispatcher.ts';
import { runLiveHtmlScraperToQueue } from './liveScraper.ts';
import {
  fetchAllLiveOfficialAnnouncements,
  fetchSbbOfficialPdfBytes,
} from './realGovFeed.ts';
import {
  authenticateWithOAuth,
  extractBearerToken,
  getAuthenticatedUser,
  requestEmailOtp,
  verifyEmailOtp,
  warmAuthJwksCache,
} from './authService.ts';
import {
  buildShopierPaymentHtml,
  createWebCheckoutOrActivate,
  getBillingGatewayStatus,
  getPlanById,
  handleRevenueCatWebhookEvent,
  handleShopierOsbNotification,
  isProductionRuntime,
  isRevenueCatServerConfigured,
  isShopierConfigured,
  isShopierOsbConfigured,
  isWebGatewayConfigured,
  SERVER_PLANS,
  verifyRevenueCatSubscriber,
  verifyShopierCallbackSignature,
} from './billingService.ts';
import type { RevenueCatWebhookEvent } from './billingService.ts';
import type {
  InstitutionCategory,
  MatchEvaluation,
  NotificationPrefs,
  PreferenceScope,
  PreferenceStrategy,
  UserProfile,
} from './types.ts';

// Opsiyonel .env dosyasını yükle (GEMINI_API_KEY varsa canlı Gemini devreye girer)
const envPath = path.resolve(process.cwd(), '.env');
if (fs.existsSync(envPath) && typeof process.loadEnvFile === 'function') {
  try {
    process.loadEnvFile(envPath);
  } catch {
    // .env okunamazsa yerel Baykuş AI motoru ile devam et
  }
}

const db = new KadroDatabase();
const app = express();
app.use(cors());
app.use(express.json({ limit: '6mb' }));
app.use(express.urlencoded({ extended: true }));

// Admin Paneli, Gizlilik Politikası & Kullanım Koşulları Statik Sayfaları
const publicDir = path.resolve(process.cwd(), 'public');
app.get('/admin', (_req, res) => {
  res.sendFile(path.join(publicDir, 'admin.html'));
});
app.get('/privacy', (_req, res) => {
  res.sendFile(path.join(publicDir, 'privacy.html'));
});
app.get('/terms', (_req, res) => {
  res.sendFile(path.join(publicDir, 'terms.html'));
});
app.get('/preview-16pm', (_req, res) => {
  res.sendFile(path.join(publicDir, 'preview-16pm.html'));
});
app.get('/owl-icon.png', (_req, res) => {
  res.sendFile(path.join(publicDir, 'owl-icon.png'));
});
app.get(['/apple-touch-icon.png', '/apple-touch-icon-precomposed.png'], (_req, res) => {
  res.setHeader('Cache-Control', 'public, max-age=86400');
  res.sendFile(path.join(publicDir, 'apple-touch-icon.png'));
});
app.get('/icon-192.png', (_req, res) => {
  res.setHeader('Cache-Control', 'public, max-age=86400');
  res.sendFile(path.join(publicDir, 'icon-192.png'));
});
app.get('/icon-512.png', (_req, res) => {
  res.setHeader('Cache-Control', 'public, max-age=86400');
  res.sendFile(path.join(publicDir, 'icon-512.png'));
});
app.get('/favicon-64.png', (_req, res) => {
  res.setHeader('Cache-Control', 'public, max-age=86400');
  res.sendFile(path.join(publicDir, 'favicon-64.png'));
});
app.get('/google95c2aa29a42083d0.html', (_req, res) => {
  res.sendFile(path.join(publicDir, 'google95c2aa29a42083d0.html'));
});

// Google SEO: robots.txt ve dinamik sitemap.xml (Özel alan adınız bağlandığında otomatik algılar)
app.get('/robots.txt', (req, res) => {
  const siteUrl = (process.env.SITE_URL?.trim() || `${req.protocol}://${req.get('host')}`).replace(
    /\/$/,
    ''
  );
  res
    .type('text/plain')
    .send(
      `User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /api/admin/\nSitemap: ${siteUrl}/sitemap.xml\n`
    );
});

app.get('/sitemap.xml', (req, res) => {
  const siteUrl = (process.env.SITE_URL?.trim() || `${req.protocol}://${req.get('host')}`).replace(
    /\/$/,
    ''
  );
  const today = new Date().toISOString().slice(0, 10);
  res.type('application/xml').send(`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>${siteUrl}/</loc>
    <lastmod>${today}</lastmod>
    <changefreq>daily</changefreq>
    <priority>1.0</priority>
  </url>
  <url>
    <loc>${siteUrl}/privacy</loc>
    <lastmod>${today}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.5</priority>
  </url>
  <url>
    <loc>${siteUrl}/terms</loc>
    <lastmod>${today}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.5</priority>
  </url>
</urlset>`);
});

// Web Uygulaması Üretim Statik Dosyaları (backend/web-dist varsa tüm alan adında canlı web uygulaması çalışır)
const webDistDir = path.resolve(process.cwd(), 'web-dist');

// Eski tarayıcı önbelleğindeki /assets/node_modules/.../Ionicons*.ttf isteklerini de canlı /fonts/ dosyasına bağla
app.get(/^\/assets\/node_modules\/.*\/(Ionicons[^/]*\.ttf)$/i, (_req, res, next) => {
  const fontsDir = path.join(webDistDir, 'fonts');
  if (fs.existsSync(fontsDir)) {
    const ionFont = fs.readdirSync(fontsDir).find((f) => /^Ionicons.*\.ttf$/i.test(f));
    if (ionFont) {
      res.setHeader('Content-Type', 'font/ttf');
      res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
      res.setHeader('Access-Control-Allow-Origin', '*');
      res.sendFile(path.join(fontsDir, ionFont));
      return;
    }
  }
  next();
});

if (fs.existsSync(webDistDir)) {
  app.use(
    express.static(webDistDir, {
      index: 'index.html',
      setHeaders: (res, filePath) => {
        if (filePath.endsWith('.html')) {
          res.setHeader('Cache-Control', 'no-cache, must-revalidate');
        } else if (filePath.endsWith('.ttf') || filePath.includes(`${path.sep}_expo${path.sep}`)) {
          res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
          res.setHeader('Access-Control-Allow-Origin', '*');
        } else {
          res.setHeader('Cache-Control', 'public, max-age=3600');
        }
      },
    })
  );
}

// AI günlük kota koruyucu (maliyet & hız güvenliği)
const aiLimiter = createAiRateLimiter(db, Number(process.env.AI_DAILY_LIMIT) || 80);

// Canlı resmi kaynak durumu (SBB Kamu İlan + 81 Valilik + ÇŞİDB Yerel Yönetimler + Adalet PGM/CTE + Resmî Gazete)
const AUTO_SYNC_INTERVAL_MS = 10 * 60 * 1000; // 10 dakikada bir otomatik sürekli tarama

let realFeedStatus = {
  sbbCount: 0,
  valilikCount: 0,
  csbCount: 0,
  adaletCount: 0,
  rgCount: 0,
  iskurCount: 0,
  kariyerDirectLinkedCount: 0,
  lastSyncedAt: null as string | null,
  autoSyncIntervalMinutes: 10,
  lastNewAnnouncementsCount: 0,
  lastPushDeliveredCount: 0,
  errors: [] as string[],
};

interface SyncResult {
  sbbCount: number;
  valilikCount: number;
  csbCount: number;
  adaletCount: number;
  rgCount: number;
  iskurCount: number;
  totalActive: number;
  newlyAddedCount: number;
  pushDeliveredCount: number;
  skippedRecent?: boolean;
}

let syncInFlightPromise: Promise<SyncResult> | null = null;

async function syncRealGovernmentAnnouncements(): Promise<SyncResult> {
  if (syncInFlightPromise) {
    return syncInFlightPromise;
  }
  syncInFlightPromise = (async () => {
    const todayIso = new Date(Date.now() + 3 * 60 * 60 * 1000).toISOString().slice(0, 10);
    const cachedById = new Map(db.listAnnouncements().map((a) => [a.id, a]));
    const fetched = await fetchAllLiveOfficialAnnouncements(cachedById);
    if (fetched.announcements.length > 0) {
      const summary = await db.syncRealOfficialAnnouncements(fetched.announcements, todayIso);

      // Yalnızca yeni keşfedilen gerçek ilanlarda %100 uyumlu mobil cihazlara anında push gönder!
      let pushDeliveredCount = 0;
      let totalMatchedDevices = 0;
      if (!summary.wasColdStart && summary.addedAnnouncements.length > 0) {
        for (const newAnn of summary.addedAnnouncements) {
          const pushRes = await dispatchMatchingPushNotifications(db, newAnn);
          pushDeliveredCount += pushRes.expoDelivered;
          totalMatchedDevices += pushRes.matchedSubscribers;
        }
        await db.flushCloudWrites();
        console.log(
          `[Anlık Push Bildirimi] ${summary.addedAnnouncements.length} yeni ilan tarandı • ${totalMatchedDevices} uyumlu cihaz bulundu • ${pushDeliveredCount} mobil bildirim gönderildi`
        );
      }

      realFeedStatus = {
        sbbCount: fetched.sbbCount,
        valilikCount: fetched.valilikCount,
        csbCount: fetched.csbCount,
        adaletCount: fetched.adaletCount,
        rgCount: fetched.rgCount,
        iskurCount: fetched.iskurCount,
        kariyerDirectLinkedCount: fetched.kariyerDirectLinkedCount,
        lastSyncedAt: new Date().toISOString(),
        autoSyncIntervalMinutes: 10,
        lastNewAnnouncementsCount: summary.addedAnnouncements.length,
        lastPushDeliveredCount: pushDeliveredCount,
        errors: fetched.errors,
      };
      if (fetched.errors.length > 0) {
        console.warn(`[Canlı Kaynak Uyarıları] ${fetched.errors.join(' | ')}`);
      }
      console.log(
        `[Canlı Resmî İlanlar] SBB: ${fetched.sbbCount} • 81 Valilik/SYDV: ${fetched.valilikCount} • Yerel Yönetimler (Belediye): ${fetched.csbCount} • Adalet PGM/CTE: ${fetched.adaletCount} • Resmî Gazete: ${fetched.rgCount} • İŞKUR/İşçi: ${fetched.iskurCount} • Yeni: ${summary.addedAnnouncements.length} • Temizlenen eski/çift: ${summary.removedCount} • Toplam aktif gerçek ilan: ${summary.totalActive}`
      );
      return {
        sbbCount: fetched.sbbCount,
        valilikCount: fetched.valilikCount,
        csbCount: fetched.csbCount,
        adaletCount: fetched.adaletCount,
        rgCount: fetched.rgCount,
        iskurCount: fetched.iskurCount,
        totalActive: summary.totalActive,
        newlyAddedCount: summary.addedAnnouncements.length,
        pushDeliveredCount,
      };
    }
    return {
      sbbCount: realFeedStatus.sbbCount,
      valilikCount: realFeedStatus.valilikCount,
      csbCount: realFeedStatus.csbCount,
      adaletCount: realFeedStatus.adaletCount,
      rgCount: realFeedStatus.rgCount,
      iskurCount: realFeedStatus.iskurCount,
      totalActive: db.listAnnouncements().length,
      newlyAddedCount: 0,
      pushDeliveredCount: 0,
    };
  })().finally(() => {
    syncInFlightPromise = null;
  });

  return syncInFlightPromise;
}

function triggerBackgroundSyncIfStale(): void {
  const lastMs = realFeedStatus.lastSyncedAt ? Date.parse(realFeedStatus.lastSyncedAt) : 0;
  if (!lastMs || Date.now() - lastMs >= AUTO_SYNC_INTERVAL_MS) {
    syncRealGovernmentAnnouncements().catch(() => {});
  }
}

// SBB Resmî İlan PDF Aktarıcı (ASP.NET oturum çerezini otomatik alıp orijinal resmi PDF'i açar)
app.get('/api/official-pdf/sbb', async (req, res) => {
  const kod = String(req.query.kod || '').trim();
  if (!kod) {
    res.redirect('https://kamuilan.sbb.gov.tr/');
    return;
  }
  try {
    const pdf = await fetchSbbOfficialPdfBytes(encodeURIComponent(kod));
    if (!pdf) {
      res.redirect('https://kamuilan.sbb.gov.tr/');
      return;
    }
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'inline; filename="resmi-kamu-ilani.pdf"');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.send(pdf.buffer);
  } catch {
    res.redirect('https://kamuilan.sbb.gov.tr/');
  }
});

app.get('/api/health', (_req, res) => {
  const stats = db.getStats();
  const dbMode = db.getDbMode();
  res.json({
    ok: true,
    service:
      dbMode === 'postgres-cloud'
        ? 'Kadro Baykuşu API (PostgreSQL Bulut Kalıcı • %100 Gerçek İlanlar)'
        : 'Kadro Baykuşu API (SQLite Yerel • %100 Gerçek İlanlar)',
    dbMode,
    aiMode: process.env.GEMINI_API_KEY?.trim() ? 'baykus-ai-cloud' : 'baykus-ai-local',
    mailMode: process.env.RESEND_API_KEY?.trim()
      ? 'resend'
      : process.env.SMTP_USER?.trim() && process.env.SMTP_PASS?.trim()
        ? 'smtp'
        : 'dev-preview',
    realFeed: realFeedStatus,
    ...stats,
    timestamp: new Date().toISOString(),
  });
});

// --- KİMLİK DOĞRULAMA (APPLE • GOOGLE • E-POSTA 6 HANELİ OTP KODU) ---
app.get('/api/auth/providers', (_req, res) => {
  res.json({
    googleClientId: process.env.GOOGLE_CLIENT_ID?.trim() || null,
    appleServiceId: process.env.APPLE_SERVICE_ID?.trim() || null,
    appleNativeSupported: true,
    emailOtpEnabled: true,
  });
});

app.post('/api/auth/email/send-code', async (req, res) => {
  const { email, fullName } = (req.body || {}) as { email?: string; fullName?: string };
  try {
    const result = await requestEmailOtp(db, email || '', fullName);
    res.json(result);
  } catch (err) {
    res.status(400).json({ error: (err as Error).message || 'Doğrulama kodu gönderilemedi.' });
  }
});

app.post('/api/auth/email/verify-code', async (req, res) => {
  const { email, code, fullName } = (req.body || {}) as {
    email?: string;
    code?: string;
    fullName?: string;
  };
  try {
    const result = verifyEmailOtp(db, email || '', code || '', fullName);
    // SQLite'a anında yazıldı; PostgreSQL aynası yanıtı geciktirmeden arka planda işlenir
    void db.flushCloudWrites().catch(() => {});
    res.json(result);
  } catch (err) {
    res.status(400).json({ error: (err as Error).message || 'Kod doğrulanamadı.' });
  }
});

app.post('/api/auth/oauth', async (req, res) => {
  const body = (req.body || {}) as {
    provider?: 'apple' | 'google';
    idToken?: string;
    identityToken?: string;
    email?: string;
    fullName?: string;
    providerSub?: string;
  };
  try {
    const result = await authenticateWithOAuth(db, {
      provider: body.provider as 'apple' | 'google',
      idToken: body.idToken,
      identityToken: body.identityToken,
      email: body.email,
      fullName: body.fullName,
      providerSub: body.providerSub,
    });
    void db.flushCloudWrites().catch(() => {});
    res.json(result);
  } catch (err) {
    res.status(400).json({ error: (err as Error).message || 'Sosyal giriş başarısız.' });
  }
});

// Web "Apple ile Giriş Yap" form_post dönüş ucu (https://kadrobaykusu.com/api/auth/apple/callback)
app.post(
  '/api/auth/apple/callback',
  express.urlencoded({ extended: false }),
  async (req, res) => {
    try {
      const body = (req.body || {}) as {
        id_token?: string;
        user?: string;
        error?: string;
      };
      if (body.error || !body.id_token) {
        res.redirect(303, '/#auth_error=apple_cancelled');
        return;
      }
      let parsedName: string | undefined;
      let parsedEmail: string | undefined;
      if (body.user) {
        try {
          const u = JSON.parse(body.user) as {
            email?: string;
            name?: { firstName?: string; lastName?: string };
          };
          parsedEmail = u.email;
          const assembled = [u.name?.firstName, u.name?.lastName].filter(Boolean).join(' ').trim();
          if (assembled) parsedName = assembled;
        } catch {
          // Apple user JSON yalnızca ilk girişte gönderilir
        }
      }
      const result = await authenticateWithOAuth(db, {
        provider: 'apple',
        identityToken: body.id_token,
        email: parsedEmail,
        fullName: parsedName,
      });
      void db.flushCloudWrites().catch(() => {});
      const frag = new URLSearchParams({
        session_token: result.token,
        provider: 'apple',
        is_new: result.isNewUser ? '1' : '0',
      });
      res.redirect(303, `/#${frag.toString()}`);
    } catch (err) {
      const msg = encodeURIComponent((err as Error).message || 'Apple ile giriş başarısız.');
      res.redirect(303, `/#auth_error=${msg}`);
    }
  }
);

app.get('/api/auth/me', (req, res) => {
  const auth = getAuthenticatedUser(db, req.header('authorization'));
  if (!auth) {
    res.status(401).json({ error: 'Oturum geçersiz veya süresi dolmuş.' });
    return;
  }
  res.json({ ok: true, user: auth.user });
});

app.put('/api/auth/profile', async (req, res) => {
  const auth = getAuthenticatedUser(db, req.header('authorization'));
  if (!auth) {
    res.status(401).json({ error: 'Oturum geçersiz.' });
    return;
  }
  const { profile } = (req.body || {}) as { profile?: UserProfile };
  if (!profile) {
    res.status(400).json({ error: 'Profil verisi eksik.' });
    return;
  }
  const updated = db.updateUserProfile(auth.user.id, profile);
  void db.flushCloudWrites().catch(() => {});
  res.json({ ok: true, user: updated });
});

app.post('/api/auth/logout', (req, res) => {
  const token = extractBearerToken(req.header('authorization'));
  if (token) {
    db.deleteSession(token);
    void db.flushCloudWrites().catch(() => {});
  }
  res.json({ ok: true });
});

app.delete('/api/auth/account', async (req, res) => {
  const auth = getAuthenticatedUser(db, req.header('authorization'));
  if (!auth) {
    res.status(401).json({ error: 'Oturum geçersiz.' });
    return;
  }
  db.deleteUserAccount(auth.user.id);
  await db.flushCloudWrites();
  res.json({ ok: true, deleted: true });
});

// --- BAYKUŞ PRO ABONELİK & WEB ÖDEME UÇLARI (SHOPIER + APPLE/GOOGLE REVENUECAT ORTAK PRO) ---
app.get('/api/billing/plans', (_req, res) => {
  res.json({
    webGatewayConfigured: isWebGatewayConfigured(),
    gatewayStatus: getBillingGatewayStatus(),
    plans: SERVER_PLANS.map((p) => ({
      id: p.id,
      sku: p.sku,
      title: p.title,
      priceTry: p.priceTry,
      priceLabel: p.priceLabel,
      days: p.days,
    })),
  });
});

app.get('/api/billing/status', (req, res) => {
  const auth = getAuthenticatedUser(db, req.header('authorization'));
  if (!auth) {
    res.status(401).json({ error: 'Oturum gerekli.' });
    return;
  }
  res.json({ ok: true, subscription: db.getUserSubscription(auth.user.id) });
});

app.post('/api/billing/checkout', async (req, res) => {
  const auth = getAuthenticatedUser(db, req.header('authorization'));
  if (!auth) {
    res.status(401).json({
      error: 'Web üyeliği başlatmak için önce Apple, Google veya E-posta ile giriş yapmalısınız.',
    });
    return;
  }
  const { planId } = (req.body || {}) as { planId?: string };
  const siteUrl = (
    process.env.SITE_URL?.trim() || `${req.protocol}://${req.get('host')}`
  ).replace(/\/$/, '');
  try {
    const result = createWebCheckoutOrActivate(db, auth.user, planId || '', siteUrl);
    await db.flushCloudWrites();
    res.status(result.ok ? 200 : 400).json(result);
  } catch (err) {
    res.status(400).json({ error: (err as Error).message || 'Ödeme başlatılamadı.' });
  }
});

// Shopier 3D Secure İmzalı Ödeme Formu Sayfası
app.get('/api/billing/shopier/pay/:orderRef', (req, res) => {
  if (!isShopierConfigured()) {
    res.status(503).send('Shopier ödeme entegrasyonu henüz aktif değil.');
    return;
  }
  const orderRef = String(req.params.orderRef || '').trim();
  const order = db.getBillingOrder(orderRef);
  if (!order) {
    res.status(404).send('Sipariş kaydı bulunamadı veya süresi doldu.');
    return;
  }
  if (order.status === 'paid') {
    const siteUrl = (process.env.SITE_URL?.trim() || 'https://kadrobaykusu.com').replace(/\/$/, '');
    res.redirect(`${siteUrl}/?payment=success&plan=${encodeURIComponent(order.planId)}`);
    return;
  }
  try {
    const html = buildShopierPaymentHtml(order);
    res.type('text/html; charset=utf-8').send(html);
  } catch (err) {
    res.status(500).send((err as Error).message || 'Shopier formu hazırlanamadı.');
  }
});

// Shopier 3D Secure İmzalı Geri Dönüş (Callback URL: https://kadrobaykusu.com/api/billing/shopier/callback)
app.post('/api/billing/shopier/callback', async (req, res) => {
  const siteUrl = (
    process.env.SITE_URL?.trim() || `${req.protocol}://${req.get('host')}`
  ).replace(/\/$/, '');
  const body = (req.body || {}) as Record<string, unknown>;
  const platformOrderId = String(body.platform_order_id || '').trim();
  const status = String(body.status || '').trim().toLowerCase();
  const paymentId = String(body.payment_id || '').trim();
  const randomNr = String(body.random_nr || '').trim();
  const signature = String(body.signature || '').trim();

  const validSig = verifyShopierCallbackSignature({
    randomNr,
    platformOrderId,
    signature,
  });

  if (!validSig || !platformOrderId) {
    res.redirect(`${siteUrl}/?payment=invalid`);
    return;
  }

  const order = db.getBillingOrder(platformOrderId);
  if (!order) {
    res.redirect(`${siteUrl}/?payment=notfound`);
    return;
  }

  if (status === 'success') {
    const wasAlreadyPaid = order.status === 'paid';
    db.markBillingOrderPaid(order.orderRef, paymentId || undefined);
    const plan = getPlanById(order.planId);
    if (!wasAlreadyPaid && plan) {
      db.upsertUserSubscription(order.userId, plan.id, 'shopier', plan.days, order.orderRef);
    }
    await db.flushCloudWrites();
    res.redirect(
      `${siteUrl}/?payment=success&plan=${encodeURIComponent(order.planId)}&ref=${encodeURIComponent(order.orderRef)}`
    );
    return;
  }

  db.markBillingOrderFailed(order.orderRef);
  await db.flushCloudWrites();
  res.redirect(`${siteUrl}/?payment=failed&ref=${encodeURIComponent(order.orderRef)}`);
});

// Shopier Otomatik Sipariş Bildirimi (OSB — Ek Özellikler > Sipariş Bildirimi)
// Bildirim URL: https://kadrobaykusu.com/api/billing/shopier/osb
app.get('/api/billing/shopier/osb', (_req, res) => {
  res.json({
    ok: true,
    endpoint: 'shopier-osb',
    configured: isShopierOsbConfigured(),
  });
});

app.post('/api/billing/shopier/osb', async (req, res) => {
  const body = (req.body || {}) as Record<string, unknown>;
  const resPayload = String(body.res || '').trim();
  const hashHex = String(body.hash || '').trim();
  const result = handleShopierOsbNotification(db, resPayload, hashHex);
  if (result.ok && !result.isTest) {
    await db.flushCloudWrites();
  }
  res.status(result.status).type('text/plain; charset=utf-8').send(result.body);
});

// Mobil IAP (Apple App Store / Google Play) satın alma sonrası sunucu doğrulamalı senkronizasyon
app.post('/api/billing/sync-mobile', async (req, res) => {
  const auth = getAuthenticatedUser(db, req.header('authorization'));
  if (!auth) {
    res.status(401).json({ error: 'Oturum gerekli.' });
    return;
  }
  const { planId, provider, orderRef } = (req.body || {}) as {
    planId?: string;
    provider?: string;
    orderRef?: string;
  };

  // Üretimde RevenueCat Sunucu API'si ile Apple/Google makbuzunu kriptografik doğrula!
  if (isRevenueCatServerConfigured()) {
    const rc = await verifyRevenueCatSubscriber(auth.user.id);
    if (!rc.verified) {
      res.status(502).json({
        error: 'Mağaza aboneliği şu an doğrulanamadı; birazdan Satın Alımları Geri Yükle ile tekrar dene.',
      });
      return;
    }
    if (!rc.active || !rc.planId) {
      res.status(402).json({
        ok: false,
        error: 'Apple App Store / Google Play üzerinde bu hesap için aktif bir abonelik bulunamadı.',
        subscription: db.getUserSubscription(auth.user.id),
      });
      return;
    }
    const plan = getPlanById(rc.planId)!;
    const subscription = db.upsertUserSubscription(
      auth.user.id,
      plan.id,
      rc.provider || provider || 'mobile-iap',
      plan.days,
      orderRef || `RC-SYNC-${Date.now()}`,
      rc.expiresAt
    );
    await db.flushCloudWrites();
    res.json({ ok: true, verifiedByStore: true, subscription });
    return;
  }

  // Üretim ortamında RevenueCat sunucu anahtarı yoksa sahte istemci isteğiyle ücretsiz Pro açılmasını engelle!
  if (isProductionRuntime()) {
    res.status(503).json({
      error:
        'Mağaza abonelik doğrulama anahtarı (REVENUECAT_SECRET_KEY) sunucuda henüz tanımlanmamış.',
    });
    return;
  }

  // Yerel test ortamı (NODE_ENV !== 'production')
  const plan = getPlanById(planId || '');
  if (!plan) {
    res.status(400).json({ error: 'Geçersiz paket kimliği.' });
    return;
  }
  const subscription = db.upsertUserSubscription(
    auth.user.id,
    plan.id,
    provider || 'mobile-iap-dev',
    plan.days,
    orderRef
  );
  await db.flushCloudWrites();
  res.json({ ok: true, subscription });
});

// RevenueCat Webhook: Apple App Store & Google Play abonelik olaylarını (alım/yenileme/iade/bitiş) otomatik işler
app.post('/api/billing/revenuecat/webhook', async (req, res) => {
  const expectedSecret =
    process.env.REVENUECAT_WEBHOOK_SECRET?.trim() ||
    process.env.BILLING_WEBHOOK_SECRET?.trim();
  const authHeader = String(req.header('authorization') || '').trim();
  const provided = authHeader.replace(/^Bearer\s+/i, '').trim();
  if (!expectedSecret || provided !== expectedSecret) {
    res.status(401).json({ error: 'Geçersiz RevenueCat webhook yetkilendirmesi.' });
    return;
  }
  const payload = (req.body || {}) as { event?: RevenueCatWebhookEvent };
  const event = payload.event || (req.body as RevenueCatWebhookEvent);
  const result = handleRevenueCatWebhookEvent(db, event);
  await db.flushCloudWrites();
  res.status(result.ok ? 200 : 202).json(result);
});

// Genel Webhook (iyzico / PayTR / Shopier Link otomasyonları): Ödeme onaylandığında e-posta üzerinden Pro paketi açar
app.post('/api/billing/webhook', async (req, res) => {
  const expectedSecret =
    process.env.BILLING_WEBHOOK_SECRET?.trim() || process.env.ADMIN_SECRET?.trim();
  const provided = String(req.header('x-webhook-secret') || req.query.secret || '').trim();
  if (!expectedSecret || provided !== expectedSecret) {
    res.status(401).json({ error: 'Geçersiz webhook imzası.' });
    return;
  }
  const { email, planId, provider, orderRef } = (req.body || {}) as {
    email?: string;
    planId?: string;
    provider?: string;
    orderRef?: string;
  };
  const plan = getPlanById(planId || '');
  if (!email || !plan) {
    res.status(400).json({ error: 'email ve geçerli planId zorunludur.' });
    return;
  }
  const user = db.findUserByEmail(email);
  if (!user) {
    res.status(404).json({ error: 'Bu e-posta ile kayıtlı kullanıcı bulunamadı.' });
    return;
  }
  const subscription = db.upsertUserSubscription(
    user.id,
    plan.id,
    provider || 'web-card',
    plan.days,
    orderRef
  );
  await db.flushCloudWrites();
  res.json({ ok: true, email: user.email, subscription });
});

app.get('/api/announcements', (_req, res) => {
  // 10 dakikadan eski veri varsa kullanıcıyı bekletmeden arka planda otomatik tazele
  triggerBackgroundSyncIfStale();
  res.json({
    announcements: db.listAnnouncements(),
    syncedAt: realFeedStatus.lastSyncedAt || new Date().toISOString(),
    autoSyncIntervalMinutes: realFeedStatus.autoSyncIntervalMinutes,
    officialSources: OFFICIAL_PORTALS,
  });
});

// 7/24 Kesintisiz Otomatik Tarama & Anlık Push Ucu (Cron / UptimeRobot / Render Cron için)
const handleCronSync: express.RequestHandler = async (req, res) => {
  const secret = process.env.CRON_SECRET?.trim();
  if (secret) {
    const provided =
      (req.headers['x-cron-key'] as string | undefined)?.trim() ||
      (req.query.key as string | undefined)?.trim();
    if (provided !== secret) {
      res.status(401).json({ error: 'Yetkisiz cron isteği.' });
      return;
    }
  }
  const force = req.query.force === '1' || req.query.force === 'true';
  const lastMs = realFeedStatus.lastSyncedAt ? Date.parse(realFeedStatus.lastSyncedAt) : 0;
  if (!force && lastMs > 0 && Date.now() - lastMs < 4 * 60 * 1000) {
    res.json({
      ok: true,
      skippedRecent: true,
      lastSyncedAt: realFeedStatus.lastSyncedAt,
      totalActive: db.listAnnouncements().length,
      pushSubscribersCount: db.getStats().pushSubscribersCount,
    });
    return;
  }
  try {
    const result = await syncRealGovernmentAnnouncements();
    res.json({
      ok: true,
      ...result,
      lastSyncedAt: realFeedStatus.lastSyncedAt,
      pushSubscribersCount: db.getStats().pushSubscribersCount,
    });
  } catch (err) {
    res.status(500).json({ ok: false, error: (err as Error).message });
  }
};
app.get('/api/cron/sync', handleCronSync);
app.post('/api/cron/sync', handleCronSync);

app.get('/api/notices', (_req, res) => {
  res.json({
    notices: db.listNotices(),
    checkedAt: new Date().toISOString(),
  });
});

app.get('/api/qualification-codes', (_req, res) => {
  res.json({ codes: QUALIFICATION_CODES });
});

app.post('/api/match', (req, res) => {
  const profile = req.body?.profile as UserProfile | undefined;
  if (!profile) {
    res.status(400).json({ error: 'profile alanı zorunludur.' });
    return;
  }
  const all = db.listAnnouncements();
  const evaluations: Record<string, MatchEvaluation> = {};
  for (const ann of all) {
    evaluations[ann.id] = evaluateAnnouncementMatch(ann, profile);
  }
  const missingRadar = buildMissingSkillRadar(all, evaluations);
  res.json({ evaluations, missingRadar });
});

app.post('/api/pool/:id/submit', (req, res) => {
  const score = Number(req.body?.score);
  if (Number.isNaN(score) || score < 40 || score > 100) {
    res.status(400).json({ error: 'Geçerli bir KPSS puanı (40–100) gönderin.' });
    return;
  }
  const updatedPool = db.addScoreToPool(req.params.id, score);
  if (!updatedPool) {
    res.status(404).json({ error: 'İlan bulunamadı.' });
    return;
  }
  res.json({ announcementId: req.params.id, poolScores: updatedPool });
});

// --- PUSH TOKEN KAYIT & TEST (UYGULAMA KAPALIYKEN TELEFONA ANLIK BİLDİRİM) ---
app.post('/api/push/register', async (req, res) => {
  const { token, platform, profile, prefs } = req.body as {
    token?: string;
    platform?: string;
    profile?: UserProfile;
    prefs?: NotificationPrefs;
  };
  if (!token?.trim() || !profile) {
    res.status(400).json({ error: 'token ve profile zorunludur.' });
    return;
  }
  db.upsertPushSubscription({
    token: token.trim(),
    platform: platform || 'unknown',
    profile,
    prefs,
    updatedAt: new Date().toISOString(),
  });
  await db.flushCloudWrites();
  res.json({
    ok: true,
    isRealExpoPush:
      token.trim().startsWith('ExponentPushToken[') || token.trim().startsWith('ExpoPushToken['),
    subscribersCount: db.getStats().pushSubscribersCount,
  });
});

app.post('/api/push/test', async (req, res) => {
  const { token, profile } = (req.body || {}) as {
    token?: string;
    profile?: UserProfile;
  };
  if (!token?.trim() || !profile) {
    res.status(400).json({ error: 'token ve profile zorunludur.' });
    return;
  }
  const result = await sendTestPushToDevice(db, token.trim(), profile, db.listAnnouncements());
  res.json(result);
});

// --- KADRO AI UÇLARI (Günlük Kota Korumalı) ---
app.post('/api/ai/interview-questions', aiLimiter, async (req, res) => {
  const { category, mode, count, excludePrompts } = (req.body || {}) as {
    category?: string;
    mode?: 'tf' | 'quiz';
    count?: number;
    excludePrompts?: string[];
  };
  const result = await generateFreshInterviewQuestions({
    category: category || 'all',
    mode: mode === 'quiz' ? 'quiz' : 'tf',
    count: count || 5,
    excludePrompts: Array.isArray(excludePrompts) ? excludePrompts : undefined,
  });
  res.json(result);
});

app.post('/api/ai/ask', aiLimiter, async (req, res) => {
  const { announcementId, profile, question } = req.body as {
    announcementId?: string;
    profile?: UserProfile;
    question?: string;
  };
  const ann = announcementId ? db.getAnnouncementById(announcementId) : null;
  if (!ann || !profile || !question?.trim()) {
    res.status(400).json({ error: 'announcementId, profile ve question alanları zorunludur.' });
    return;
  }
  const evaluation = evaluateAnnouncementMatch(ann, profile);
  const result = await askAboutAnnouncement(ann, profile, evaluation, question);
  res.json(result);
});

app.post('/api/ai/coach', aiLimiter, async (req, res) => {
  const profile = req.body?.profile as UserProfile | undefined;
  if (!profile) {
    res.status(400).json({ error: 'profile alanı zorunludur.' });
    return;
  }
  const all = db.listAnnouncements();
  const evaluations: Record<string, MatchEvaluation> = {};
  for (const ann of all) {
    evaluations[ann.id] = evaluateAnnouncementMatch(ann, profile);
  }
  const report = await generateCareerCoachReport(profile, all, evaluations);
  res.json(report);
});

app.post('/api/ai/branch-rank', aiLimiter, async (req, res) => {
  const { profile, osymRank } = (req.body || {}) as {
    profile?: UserProfile;
    osymRank?: number;
  };
  if (!profile || !osymRank || Number(osymRank) < 1) {
    res.status(400).json({ error: 'profile ve geçerli osymRank (≥ 1) zorunludur.' });
    return;
  }
  const all = db.listAnnouncements();
  let liveOpenQuota = 0;
  let liveMatchingJobsCount = 0;
  for (const ann of all) {
    const ev = evaluateAnnouncementMatch(ann, profile);
    if (ev.tier === 'perfect' || ev.tier === 'almost') {
      liveMatchingJobsCount += 1;
      liveOpenQuota += ann.quota || 1;
    }
  }
  const result = await estimateBranchRankWithAi({
    profile,
    osymRank: Number(osymRank),
    liveOpenQuota,
    liveMatchingJobsCount,
  });
  res.json(result);
});

app.post('/api/ai/interview-eval', aiLimiter, async (req, res) => {
  const { institution, role, question, answer } = req.body as {
    institution?: string;
    role?: string;
    question?: string;
    answer?: string;
  };
  if (!institution || !question || !answer?.trim()) {
    res.status(400).json({ error: 'institution, question ve answer zorunludur.' });
    return;
  }
  const result = await evaluateInterviewAnswer(
    institution,
    role || 'Kamu Personeli',
    question,
    answer
  );
  res.json(result);
});

app.post('/api/ai/parse-announcement', aiLimiter, async (req, res) => {
  const { rawText, profile } = req.body as { rawText?: string; profile?: UserProfile };
  if (!rawText?.trim() || !profile) {
    res.status(400).json({ error: 'rawText ve profile zorunludur.' });
    return;
  }
  const draft = await parseRawAnnouncementText(rawText, profile);
  res.json(draft);
});

/**
 * Yüklenen PDF veya TXT ilan dosyasından okunabilir metni çıkarıp Baykuş AI ile analiz eder.
 */
function extractReadableTextFromBuffer(buf: Buffer, fileName: string): string {
  const lowerName = fileName.toLocaleLowerCase('tr-TR');
  if (!lowerName.endsWith('.pdf')) {
    return buf.toString('utf8');
  }
  // Basit ve bağımlılıksız PDF metin akışı çıkarıcı (UTF-8 / Latin parantezli metin operatörleri)
  const latin = buf.toString('latin1');
  const chunks: string[] = [];
  const regex = /\(([^()\\]{3,200})\)/g;
  let m: RegExpExecArray | null;
  while ((m = regex.exec(latin)) !== null) {
    const cleaned = m[1].replace(/[^\x20-\x7E\u00C0-\u024F]/g, ' ').trim();
    if (cleaned.length >= 3) chunks.push(cleaned);
    if (chunks.length >= 400) break;
  }
  const joined = chunks.join(' ').replace(/\s+/g, ' ').trim();
  if (joined.length >= 25) return joined;
  return buf.toString('utf8').replace(/[^\x20-\x7E\u00C0-\u024F\u011E\u011F\u0130\u0131\u015E\u015F\n]/g, ' ');
}

app.post('/api/ai/parse-file', aiLimiter, async (req, res) => {
  const { fileName, contentBase64, plainText, profile } = req.body as {
    fileName?: string;
    contentBase64?: string;
    plainText?: string;
    profile?: UserProfile;
  };
  if (!profile || (!contentBase64 && !plainText)) {
    res.status(400).json({ error: 'Dosya içeriği ve profil zorunludur.' });
    return;
  }
  const extractedText = plainText
    ? plainText
    : extractReadableTextFromBuffer(
        Buffer.from(contentBase64 || '', 'base64'),
        fileName || 'ilan.pdf'
      );

  if (extractedText.trim().length < 15) {
    res.status(400).json({
      error:
        'Bu PDF dosyası taranmış görsel (OCR gerektiren) formatta görünüyor. Metni kopyalayıp yapıştırarak analiz edebilirsiniz.',
    });
    return;
  }
  const draft = await parseRawAnnouncementText(extractedText, profile);
  res.json({ extractedPreview: extractedText.slice(0, 260), draft });
});

app.post('/api/ai/draft-preferences', aiLimiter, async (req, res) => {
  const { profile, strategy, scope, customInstruction } = req.body as {
    profile?: UserProfile;
    strategy?: PreferenceStrategy;
    scope?: PreferenceScope;
    customInstruction?: string;
  };
  if (!profile) {
    res.status(400).json({ error: 'profile alanı zorunludur.' });
    return;
  }
  const all = db.listAnnouncements();
  const evaluations: Record<string, MatchEvaluation> = {};
  for (const ann of all) {
    evaluations[ann.id] = evaluateAnnouncementMatch(ann, profile);
  }
  const plan = await generateAiDraftPreferences(profile, all, evaluations, {
    strategy: strategy || 'balanced',
    scope: scope || 'central_osym',
    customInstruction,
  });
  res.json(plan);
});

app.post('/api/ai/audit-preferences', aiLimiter, (req, res) => {
  const { orderedIds, profile } = req.body as {
    orderedIds?: string[];
    profile?: UserProfile;
  };
  if (!profile || !Array.isArray(orderedIds)) {
    res.status(400).json({ error: 'orderedIds ve profile alanları zorunludur.' });
    return;
  }
  const all = db.listAnnouncements();
  const evaluations: Record<string, MatchEvaluation> = {};
  for (const ann of all) {
    evaluations[ann.id] = evaluateAnnouncementMatch(ann, profile);
  }
  const report = auditAiPreferences(orderedIds, profile, all, evaluations);
  res.json(report);
});

// --- 7 RESMİ KANAL CANLI TARAMA & ANLIK İLAN EKLEME ---
app.get('/api/crawler/status', (_req, res) => {
  res.json(getCrawlerSnapshot(db.listAnnouncements()));
});

app.post('/api/crawler/scan', async (_req, res) => {
  try {
    await syncRealGovernmentAnnouncements();
  } catch {
    // Mevcut güncel resmi kayıtlarla devam et
  }
  const all = db.listAnnouncements();
  const snapshot = await runLiveOfficialChannelScan(all);
  res.json({ snapshot, announcements: all });
});

app.post('/api/announcements/submit-official', async (req, res) => {
  const { rawText, officialUrl, cityHint, categoryHint } = req.body as {
    rawText?: string;
    officialUrl?: string;
    cityHint?: string;
    categoryHint?: InstitutionCategory;
  };
  if (!rawText?.trim() || !officialUrl?.trim()) {
    res.status(400).json({ error: 'İlan metni ve resmi kurum linki zorunludur.' });
    return;
  }
  const domainCheck = isTrustedTurkishPublicDomain(officialUrl);
  if (!domainCheck.ok) {
    res.status(400).json({
      error:
        'Güvenlik Kalkanı: Yalnızca doğrulanmış resmi kamu alan adları (.gov.tr, .bel.tr, .edu.tr, .org.tr) kabul edilir!',
    });
    return;
  }
  const created = buildLiveAnnouncementFromOfficialText({
    rawText,
    officialUrl,
    cityHint,
    categoryHint,
  });
  db.upsertAnnouncement(created);
  const pushSummary = await dispatchMatchingPushNotifications(db, created);
  res.status(201).json({
    announcement: created,
    pushSummary,
    totalCount: db.getStats().announcementsCount,
  });
});

// --- ADMIN PANELİ GÜVENLİK KALKANI & API UÇLARI ---
const requireAdminAuth: express.RequestHandler = (req, res, next) => {
  const secret = process.env.ADMIN_SECRET?.trim();
  if (!secret) {
    next();
    return;
  }
  const provided =
    (req.headers['x-admin-key'] as string | undefined)?.trim() ||
    (req.query.key as string | undefined)?.trim();
  if (provided !== secret) {
    res.status(401).json({ error: 'Yetkisiz erişim — Geçerli Admin şifresi (x-admin-key) gerekir.' });
    return;
  }
  next();
};

app.get('/api/admin/stats', requireAdminAuth, (_req, res) => {
  res.json(db.getStats());
});

app.get('/api/admin/pending', requireAdminAuth, (_req, res) => {
  res.json({ items: db.listPending('pending') });
});

app.post('/api/admin/scrape', requireAdminAuth, async (_req, res) => {
  const discoveries = await runLiveHtmlScraperToQueue(db);
  const snapshot = await runLiveOfficialChannelScan(db.listAnnouncements());
  res.json({ discoveries, snapshot, pendingCount: db.getStats().pendingCount });
});

app.post('/api/admin/pending/:id/approve', requireAdminAuth, async (req, res) => {
  const approved = db.approvePending(String(req.params.id));
  if (!approved) {
    res.status(404).json({ error: 'Bekleyen ilan bulunamadı.' });
    return;
  }
  const pushSummary = await dispatchMatchingPushNotifications(db, approved);
  res.json({ announcement: approved, pushSummary });
});

app.post('/api/admin/pending/:id/reject', requireAdminAuth, (req, res) => {
  const ok = db.rejectPending(String(req.params.id));
  if (!ok) {
    res.status(404).json({ error: 'Bekleyen ilan bulunamadı.' });
    return;
  }
  res.json({ ok: true });
});

app.delete('/api/admin/announcements/:id', requireAdminAuth, (req, res) => {
  const ok = db.deleteAnnouncement(String(req.params.id));
  res.json({ ok });
});

app.post('/api/admin/subscriptions/grant', requireAdminAuth, (req, res) => {
  const { email, planId } = (req.body || {}) as { email?: string; planId?: string };
  const plan = getPlanById(planId || 'monthly');
  if (!email || !plan) {
    res.status(400).json({ error: 'Geçerli email ve planId girin.' });
    return;
  }
  const user = db.findUserByEmail(email);
  if (!user) {
    res.status(404).json({ error: 'Bu e-posta ile kayıtlı kullanıcı bulunamadı.' });
    return;
  }
  const subscription = db.upsertUserSubscription(user.id, plan.id, 'admin-grant', plan.days);
  res.json({ ok: true, email: user.email, subscription });
});

// SPA Fallback: /api, /admin, /privacy ve eksik statik dosyalar dışındaki web rotalarını index.html'e yönlendir
const STATIC_ASSET_EXT = /\.(?:ttf|otf|woff2?|png|jpe?g|gif|webp|svg|ico|js|css|map|json|txt|xml)$/i;
app.use((req, res, next) => {
  if (
    req.method === 'GET' &&
    !req.path.startsWith('/api/') &&
    !req.path.startsWith('/assets/') &&
    !req.path.startsWith('/fonts/') &&
    !req.path.startsWith('/_expo/') &&
    !STATIC_ASSET_EXT.test(req.path) &&
    fs.existsSync(path.join(webDistDir, 'index.html'))
  ) {
    res.sendFile(path.join(webDistDir, 'index.html'));
    return;
  }
  next();
});

// 10 dakikada bir T.C. SBB Kamu İlan + 81 Valilik + Belediye + Adalet + Resmî Gazete otomatik tarama & anlık push gönderimi
const bgScanner = setInterval(() => {
  syncRealGovernmentAnnouncements().catch(() => {});
  runLiveOfficialChannelScan(db.listAnnouncements()).catch(() => {});
  runLiveHtmlScraperToQueue(db).catch(() => {});
}, AUTO_SYNC_INTERVAL_MS);
bgScanner.unref?.();

const PORT = Number(process.env.PORT) || 4000;
async function startServer() {
  await db.initCloudPersistence();
  // Portu hemen aç (Render sağlık kontrolü anında yanıt versin); canlı PDF tarama arka planda aksın
  app.listen(PORT, () => {
    const modeLabel =
      db.getDbMode() === 'postgres-cloud' ? 'PostgreSQL Bulut Kalıcı' : 'SQLite Yerel';
    console.log(
      `[Kadro Baykuşu API] http://localhost:${PORT} (${modeLabel}: ${db.getStats().announcementsCount} kayıtlı ilan • Admin: /admin • KVKK: /privacy • AI: ${
        process.env.GEMINI_API_KEY?.trim() ? 'Baykuş AI Bulut' : 'Baykuş AI Yerel Motor'
      })`
    );
  });
  warmAuthJwksCache();
  syncRealGovernmentAnnouncements().catch((err) => {
    console.error('[Canlı Resmî İlan İlk Tarama Uyarısı]', (err as Error).message);
  });
}
startServer();
