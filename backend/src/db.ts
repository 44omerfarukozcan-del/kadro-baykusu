import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import type { Announcement, InstitutionNotice, NotificationPrefs, UserProfile } from './types.ts';
import { ANNOUNCEMENTS_DATA, INITIAL_INSTITUTION_NOTICES } from './announcementsData.ts';
import { PDF_ANALYZER_VERSION } from './pdfAnalyzer.ts';
import { PostgresCloudMirror } from './pgSync.ts';

export interface PendingAnnouncementRecord {
  id: string;
  sourceChannel: string;
  officialUrl: string;
  rawText: string;
  draftAnnouncement: Announcement;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: string;
}

export interface PushSubscriptionRecord {
  token: string;
  platform: string;
  profile: UserProfile;
  prefs?: NotificationPrefs;
  updatedAt: string;
}

export interface UserRecord {
  id: string;
  email: string;
  fullName: string;
  provider: 'email' | 'google' | 'apple';
  providerSub: string | null;
  profile: UserProfile | null;
  createdAt: string;
  lastLoginAt: string;
}

export interface EmailOtpRecord {
  id: number;
  email: string;
  codeHash: string;
  purpose: 'signup' | 'login';
  expiresAt: string;
  attempts: number;
  used: boolean;
  createdAt: string;
}

export interface UserSubscriptionRecord {
  planId: 'free' | 'monthly' | 'quarterly' | 'semiannual' | 'yearly';
  active: boolean;
  provider: string;
  activatedAt?: string;
  expiresAt?: string;
  orderRef?: string;
}

export interface BillingOrderRecord {
  orderRef: string;
  userId: string;
  email: string;
  fullName: string;
  planId: 'monthly' | 'quarterly' | 'semiannual' | 'yearly';
  amountTry: number;
  provider: string;
  status: 'pending' | 'paid' | 'failed';
  providerPaymentId?: string;
  createdAt: string;
  paidAt?: string;
}

export const DEMO_ANNOUNCEMENT_IDS = new Set(ANNOUNCEMENTS_DATA.map((a) => a.id));

export class KadroDatabase {
  private db: DatabaseSync;
  private pgMirror = new PostgresCloudMirror();
  private isTestMemoryDb: boolean;

  constructor(dbPath?: string) {
    const resolved =
      dbPath || path.resolve(process.cwd(), 'data', 'kadrobaykusu.db');
    this.isTestMemoryDb = resolved === ':memory:';
    if (!this.isTestMemoryDb) {
      fs.mkdirSync(path.dirname(resolved), { recursive: true });
    }
    this.db = new DatabaseSync(resolved);
    this.initSchema();
    // Yalnızca birim testleri (:memory:) için örnek seed yükle; canlı sunucu %100 gerçek resmi ilanlarla dolar
    if (this.isTestMemoryDb) {
      this.seedIfEmpty();
    }
  }

  getDbMode(): 'postgres-cloud' | 'sqlite-local' {
    return this.pgMirror.isConnected() ? 'postgres-cloud' : 'sqlite-local';
  }

  async initCloudPersistence(databaseUrl?: string): Promise<boolean> {
    const conn = (databaseUrl ?? process.env.DATABASE_URL)?.trim();
    if (!conn) return false;

    const hydrated = await this.pgMirror.connectAndHydrate(conn);
    if (!hydrated) return false;

    // 1) Buluttaki kalıcı PostgreSQL verilerini hızlı yerel SQLite önbelleğine yükle
    const putAnn = this.db.prepare(
      'INSERT OR REPLACE INTO announcements (id, payload_json, created_at, updated_at) VALUES (?, ?, ?, ?)'
    );
    for (const r of hydrated.announcements) {
      putAnn.run(r.id, r.payload_json, r.created_at, r.updated_at);
    }

    const putPending = this.db.prepare(
      `INSERT OR REPLACE INTO pending_announcements
       (id, source_channel, official_url, raw_text, draft_json, status, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    );
    for (const r of hydrated.pendingAnnouncements) {
      putPending.run(
        r.id,
        r.source_channel,
        r.official_url,
        r.raw_text,
        r.draft_json,
        r.status,
        r.created_at
      );
    }

    const putNotice = this.db.prepare(
      'INSERT OR REPLACE INTO institution_notices (id, payload_json, published_at) VALUES (?, ?, ?)'
    );
    for (const r of hydrated.notices) {
      putNotice.run(r.id, r.payload_json, r.published_at);
    }

    const putPush = this.db.prepare(
      'INSERT OR REPLACE INTO push_subscriptions (token, platform, profile_json, prefs_json, updated_at) VALUES (?, ?, ?, ?, ?)'
    );
    for (const r of hydrated.pushSubscriptions) {
      putPush.run(r.token, r.platform, r.profile_json, r.prefs_json ?? null, r.updated_at);
    }

    const putSentPush = this.db.prepare(
      'INSERT OR IGNORE INTO sent_push_notifications (token, announcement_id, sent_at) VALUES (?, ?, ?)'
    );
    for (const r of hydrated.sentPushNotifications || []) {
      putSentPush.run(r.token, r.announcement_id, r.sent_at);
    }

    const putAi = this.db.prepare(
      'INSERT OR REPLACE INTO ai_usage_logs (client_key, day_key, request_count) VALUES (?, ?, ?)'
    );
    for (const r of hydrated.aiUsage) {
      putAi.run(r.client_key, r.day_key, r.request_count);
    }

    const putUser = this.db.prepare(
      `INSERT OR REPLACE INTO users
       (id, email, full_name, provider, provider_sub, profile_json, created_at, last_login_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    );
    for (const r of hydrated.users) {
      putUser.run(
        r.id,
        r.email,
        r.full_name,
        r.provider,
        r.provider_sub,
        r.profile_json,
        r.created_at,
        r.last_login_at
      );
    }

    const putSession = this.db.prepare(
      'INSERT OR REPLACE INTO auth_sessions (token, user_id, created_at, expires_at) VALUES (?, ?, ?, ?)'
    );
    for (const r of hydrated.sessions) {
      putSession.run(r.token, r.user_id, r.created_at, r.expires_at);
    }

    const sandboxProviders = new Set(['web-sandbox', 'mobile-iap-dev']);
    let skippedSandboxSubs = 0;
    const putSub = this.db.prepare(
      `INSERT OR REPLACE INTO user_subscriptions
       (user_id, plan_id, provider, activated_at, expires_at, order_ref)
       VALUES (?, ?, ?, ?, ?, ?)`
    );
    for (const r of hydrated.subscriptions) {
      if (sandboxProviders.has(String(r.provider || '').toLowerCase())) {
        skippedSandboxSubs += 1;
        continue;
      }
      putSub.run(r.user_id, r.plan_id, r.provider, r.activated_at, r.expires_at, r.order_ref);
    }

    // Üretimde eski test/sandbox modundan kalmış ücretsiz Pro kayıtlarını hem SQLite hem Neon PostgreSQL'den temizle
    const purgedSandbox = this.purgeSandboxSubscriptions();
    if (skippedSandboxSubs > 0 || purgedSandbox > 0) {
      console.log(
        `[Abonelik Temizliği] ${Math.max(skippedSandboxSubs, purgedSandbox)} adet eski web-sandbox/test Pro kaydı kaldırıldı.`
      );
    }

    const putOrder = this.db.prepare(
      `INSERT OR REPLACE INTO billing_orders
       (order_ref, user_id, email, full_name, plan_id, amount_try, provider, status, provider_payment_id, created_at, paid_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );
    for (const r of hydrated.billingOrders || []) {
      putOrder.run(
        r.order_ref,
        r.user_id,
        r.email,
        r.full_name,
        r.plan_id,
        r.amount_try,
        r.provider,
        r.status,
        r.provider_payment_id,
        r.created_at,
        r.paid_at
      );
    }

    await this.pgMirror.flush();
    console.log(
      `[PostgreSQL Bulut Aktif] ${hydrated.users.length} kullanıcı, ${hydrated.subscriptions.length} Pro üyelik, ${hydrated.sessions.length} aktif oturum ve ${hydrated.announcements.length} kayıtlı ilan yüklendi.`
    );
    return true;
  }

  /**
   * Eski örnek/demo ilanları ve son başvuru tarihi geçmiş ilanları temizler,
   * yalnızca gerçek canlı resmi devlet ilanlarını veritabanına (SQLite + Neon PostgreSQL) yazar.
   */
  async syncRealOfficialAnnouncements(
    liveAnnouncements: Announcement[],
    todayIso: string
  ): Promise<{
    addedOrUpdated: number;
    removedCount: number;
    totalActive: number;
    addedAnnouncements: Announcement[];
    wasColdStart: boolean;
  }> {
    let removedCount = 0;
    const freshIds = new Set(liveAnnouncements.map((a) => a.id));
    // Hangi otomatik kaynaklar bu turda taze veri döndürdüyse, o kaynağın artık geçersiz/çift eski kayıtlarını temizle
    const autoPrefixes = ['sbb-', 'val-', 'csb-', 'adl-', 'rg-'];
    const activeAutoPrefixes = new Set(
      autoPrefixes.filter((pfx) => liveAnnouncements.some((a) => a.id.startsWith(pfx)))
    );

    const current = this.listAnnouncements();
    const existingRealIds = new Set(
      current.filter((a) => !DEMO_ANNOUNCEMENT_IDS.has(a.id)).map((a) => a.id)
    );
    const wasColdStart = existingRealIds.size === 0;
    const addedAnnouncements: Announcement[] = [];

    const hasFreshV3Rg = liveAnnouncements.some(
      (a) => a.id.startsWith('rg-') && a.pdfSchemaVersion === PDF_ANALYZER_VERSION
    );

    for (const ann of current) {
      const isDemo = DEMO_ANNOUNCEMENT_IDS.has(ann.id);
      const isExpired = Boolean(ann.deadlineDate && ann.deadlineDate < todayIso);
      const isUnverifiedLegacyRg =
        ann.id.startsWith('rg-') &&
        !ann.pdfSchemaVersion &&
        !(ann.amendmentNote || '').includes('Resmî PDF');
      // PDF analiz motoru yeni sürüme (v3) yükseltildiğinde, eski sürümle kaydedilmiş
      // ve artık akademik/süresi dolmuş/hatalı olduğu tespit edilen rg- kayıtlarını anında temizle!
      const isOutdatedRgSchema =
        hasFreshV3Rg &&
        ann.id.startsWith('rg-') &&
        ann.pdfSchemaVersion !== PDF_ANALYZER_VERSION &&
        !freshIds.has(ann.id);
      // Süresi HENÜZ GEÇMEMİŞ gerçek ilanlar (deadlineDate >= todayIso) tarama penceresinden düşse bile
      // son başvuru tarihine kadar veritabanında korunur; süresi geçince otomatik silinir!
      // Yalnızca SBB canlı döndüğünde SBB'nin iptal/kaldırdığı eski sbb- kayıtları temizlenir.
      const staleSbbCanceled =
        ann.id.startsWith('sbb-') && activeAutoPrefixes.has('sbb-') && !freshIds.has(ann.id);
      if (isDemo || isExpired || isUnverifiedLegacyRg || isOutdatedRgSchema || staleSbbCanceled) {
        if (this.deleteAnnouncement(ann.id)) {
          removedCount += 1;
        }
      }
    }

    for (const liveAnn of liveAnnouncements) {
      if (!existingRealIds.has(liveAnn.id)) {
        addedAnnouncements.push(liveAnn);
      }
      this.upsertAnnouncement(liveAnn);
    }

    // Eski örnek kurum duyurularını da temizle (yalnızca gerçek duyurular kalsın)
    for (const demoNotice of INITIAL_INSTITUTION_NOTICES) {
      const delRes = this.db.prepare('DELETE FROM institution_notices WHERE id = ?').run(demoNotice.id);
      if (Number(delRes.changes) > 0) {
        this.pgMirror.enqueue('DELETE FROM institution_notices WHERE id = $1', [demoNotice.id]);
      }
    }

    await this.flushCloudWrites();
    return {
      addedOrUpdated: liveAnnouncements.length,
      removedCount,
      totalActive: this.listAnnouncements().length,
      addedAnnouncements,
      wasColdStart,
    };
  }

  async flushCloudWrites(): Promise<void> {
    await this.pgMirror.flush();
  }

  private initSchema() {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS announcements (
        id TEXT PRIMARY KEY,
        payload_json TEXT NOT NULL,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS pending_announcements (
        id TEXT PRIMARY KEY,
        source_channel TEXT NOT NULL,
        official_url TEXT NOT NULL,
        raw_text TEXT NOT NULL,
        draft_json TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'pending',
        created_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS institution_notices (
        id TEXT PRIMARY KEY,
        payload_json TEXT NOT NULL,
        published_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS push_subscriptions (
        token TEXT PRIMARY KEY,
        platform TEXT NOT NULL,
        profile_json TEXT NOT NULL,
        prefs_json TEXT,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS sent_push_notifications (
        token TEXT NOT NULL,
        announcement_id TEXT NOT NULL,
        sent_at TEXT NOT NULL,
        PRIMARY KEY (token, announcement_id)
      );

      CREATE TABLE IF NOT EXISTS ai_usage_logs (
        client_key TEXT NOT NULL,
        day_key TEXT NOT NULL,
        request_count INTEGER NOT NULL DEFAULT 0,
        PRIMARY KEY (client_key, day_key)
      );

      CREATE TABLE IF NOT EXISTS users (
        id TEXT PRIMARY KEY,
        email TEXT UNIQUE NOT NULL,
        full_name TEXT NOT NULL,
        provider TEXT NOT NULL,
        provider_sub TEXT,
        profile_json TEXT,
        created_at TEXT NOT NULL,
        last_login_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS email_otp_codes (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        email TEXT NOT NULL,
        code_hash TEXT NOT NULL,
        purpose TEXT NOT NULL,
        expires_at TEXT NOT NULL,
        attempts INTEGER NOT NULL DEFAULT 0,
        used INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS auth_sessions (
        token TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        created_at TEXT NOT NULL,
        expires_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS user_subscriptions (
        user_id TEXT PRIMARY KEY,
        plan_id TEXT NOT NULL,
        provider TEXT NOT NULL,
        activated_at TEXT NOT NULL,
        expires_at TEXT NOT NULL,
        order_ref TEXT
      );

      CREATE TABLE IF NOT EXISTS billing_orders (
        order_ref TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        email TEXT NOT NULL,
        full_name TEXT NOT NULL,
        plan_id TEXT NOT NULL,
        amount_try REAL NOT NULL,
        provider TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'pending',
        provider_payment_id TEXT,
        created_at TEXT NOT NULL,
        paid_at TEXT
      );
    `);

    // Mevcut SQLite tablolarında eksikse prefs_json sütununu güvenle ekle
    const cols = this.db.prepare('PRAGMA table_info(push_subscriptions)').all() as Array<{
      name: string;
    }>;
    if (!cols.some((c) => c.name === 'prefs_json')) {
      this.db.exec('ALTER TABLE push_subscriptions ADD COLUMN prefs_json TEXT');
    }
  }

  private seedIfEmpty() {
    const now = new Date().toISOString();
    const row = this.db.prepare('SELECT COUNT(*) as cnt FROM announcements').get() as { cnt: number };
    if (row.cnt === 0) {
      const insert = this.db.prepare(
        'INSERT OR IGNORE INTO announcements (id, payload_json, created_at, updated_at) VALUES (?, ?, ?, ?)'
      );
      for (const ann of ANNOUNCEMENTS_DATA) {
        insert.run(ann.id, JSON.stringify(ann), now, now);
      }
    } else {
      // Yeni eklenen yerleşik ilanları mevcut veritabanına zarar vermeden ekle
      const insert = this.db.prepare(
        'INSERT OR IGNORE INTO announcements (id, payload_json, created_at, updated_at) VALUES (?, ?, ?, ?)'
      );
      for (const ann of ANNOUNCEMENTS_DATA) {
        insert.run(ann.id, JSON.stringify(ann), now, now);
      }
    }

    const nRow = this.db.prepare('SELECT COUNT(*) as cnt FROM institution_notices').get() as {
      cnt: number;
    };
    if (nRow.cnt === 0) {
      const insertNotice = this.db.prepare(
        'INSERT OR IGNORE INTO institution_notices (id, payload_json, published_at) VALUES (?, ?, ?)'
      );
      for (const notice of INITIAL_INSTITUTION_NOTICES) {
        insertNotice.run(notice.id, JSON.stringify(notice), notice.publishedAt);
      }
    }
  }

  // --- ANNOUNCEMENTS ---
  listAnnouncements(): Announcement[] {
    const rows = this.db
      .prepare('SELECT payload_json FROM announcements ORDER BY created_at DESC')
      .all() as Array<{ payload_json: string }>;
    return rows.map((r) => JSON.parse(r.payload_json) as Announcement);
  }

  getAnnouncementById(id: string): Announcement | null {
    const row = this.db
      .prepare('SELECT payload_json FROM announcements WHERE id = ?')
      .get(id) as { payload_json: string } | undefined;
    return row ? (JSON.parse(row.payload_json) as Announcement) : null;
  }

  upsertAnnouncement(ann: Announcement): void {
    const now = new Date().toISOString();
    const payload = JSON.stringify(ann);
    this.db
      .prepare(
        `INSERT INTO announcements (id, payload_json, created_at, updated_at)
         VALUES (?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET payload_json = excluded.payload_json, updated_at = excluded.updated_at`
      )
      .run(ann.id, payload, now, now);
    this.pgMirror.enqueue(
      `INSERT INTO announcements (id, payload_json, created_at, updated_at)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (id) DO UPDATE SET payload_json = EXCLUDED.payload_json, updated_at = EXCLUDED.updated_at`,
      [ann.id, payload, now, now]
    );
  }

  deleteAnnouncement(id: string): boolean {
    const res = this.db.prepare('DELETE FROM announcements WHERE id = ?').run(id);
    if (Number(res.changes) > 0) {
      this.pgMirror.enqueue('DELETE FROM announcements WHERE id = $1', [id]);
      return true;
    }
    return false;
  }

  addScoreToPool(announcementId: string, score: number): number[] | null {
    const ann = this.getAnnouncementById(announcementId);
    if (!ann) return null;
    ann.poolScores = [...ann.poolScores, Number(score.toFixed(2))].sort((a, b) => b - a);
    this.upsertAnnouncement(ann);
    return ann.poolScores;
  }

  // --- PENDING ADMIN QUEUE ---
  listPending(statusFilter: 'pending' | 'all' = 'pending'): PendingAnnouncementRecord[] {
    const query =
      statusFilter === 'pending'
        ? "SELECT * FROM pending_announcements WHERE status = 'pending' ORDER BY created_at DESC"
        : 'SELECT * FROM pending_announcements ORDER BY created_at DESC LIMIT 100';
    const rows = this.db.prepare(query).all() as Array<{
      id: string;
      source_channel: string;
      official_url: string;
      raw_text: string;
      draft_json: string;
      status: 'pending' | 'approved' | 'rejected';
      created_at: string;
    }>;
    return rows.map((r) => ({
      id: r.id,
      sourceChannel: r.source_channel,
      officialUrl: r.official_url,
      rawText: r.raw_text,
      draftAnnouncement: JSON.parse(r.draft_json) as Announcement,
      status: r.status,
      createdAt: r.created_at,
    }));
  }

  hasPendingUrl(officialUrl: string): boolean {
    const row = this.db
      .prepare('SELECT id FROM pending_announcements WHERE official_url = ? LIMIT 1')
      .get(officialUrl);
    return Boolean(row);
  }

  insertPending(record: PendingAnnouncementRecord): void {
    const draftJson = JSON.stringify(record.draftAnnouncement);
    this.db
      .prepare(
        `INSERT OR IGNORE INTO pending_announcements
         (id, source_channel, official_url, raw_text, draft_json, status, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        record.id,
        record.sourceChannel,
        record.officialUrl,
        record.rawText,
        draftJson,
        record.status,
        record.createdAt
      );
    this.pgMirror.enqueue(
      `INSERT INTO pending_announcements
       (id, source_channel, official_url, raw_text, draft_json, status, created_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7) ON CONFLICT (id) DO NOTHING`,
      [
        record.id,
        record.sourceChannel,
        record.officialUrl,
        record.rawText,
        draftJson,
        record.status,
        record.createdAt,
      ]
    );
  }

  approvePending(pendingId: string): Announcement | null {
    const row = this.db
      .prepare('SELECT draft_json FROM pending_announcements WHERE id = ?')
      .get(pendingId) as { draft_json: string } | undefined;
    if (!row) return null;
    const ann = JSON.parse(row.draft_json) as Announcement;
    this.upsertAnnouncement(ann);
    this.db
      .prepare("UPDATE pending_announcements SET status = 'approved' WHERE id = ?")
      .run(pendingId);
    this.pgMirror.enqueue("UPDATE pending_announcements SET status = 'approved' WHERE id = $1", [
      pendingId,
    ]);
    return ann;
  }

  rejectPending(pendingId: string): boolean {
    const res = this.db
      .prepare("UPDATE pending_announcements SET status = 'rejected' WHERE id = ?")
      .run(pendingId);
    if (Number(res.changes) > 0) {
      this.pgMirror.enqueue("UPDATE pending_announcements SET status = 'rejected' WHERE id = $1", [
        pendingId,
      ]);
      return true;
    }
    return false;
  }

  // --- INSTITUTION NOTICES ---
  listNotices(): InstitutionNotice[] {
    const rows = this.db
      .prepare('SELECT payload_json FROM institution_notices ORDER BY rowid DESC')
      .all() as Array<{ payload_json: string }>;
    return rows.map((r) => JSON.parse(r.payload_json) as InstitutionNotice);
  }

  insertNotice(notice: InstitutionNotice): void {
    const payload = JSON.stringify(notice);
    this.db
      .prepare(
        'INSERT OR REPLACE INTO institution_notices (id, payload_json, published_at) VALUES (?, ?, ?)'
      )
      .run(notice.id, payload, notice.publishedAt);
    this.pgMirror.enqueue(
      `INSERT INTO institution_notices (id, payload_json, published_at)
       VALUES ($1, $2, $3)
       ON CONFLICT (id) DO UPDATE SET payload_json = EXCLUDED.payload_json, published_at = EXCLUDED.published_at`,
      [notice.id, payload, notice.publishedAt]
    );
  }

  // --- PUSH SUBSCRIPTIONS ---
  upsertPushSubscription(sub: PushSubscriptionRecord): void {
    const profileJson = JSON.stringify(sub.profile);
    const prefsJson = sub.prefs ? JSON.stringify(sub.prefs) : null;
    this.db
      .prepare(
        `INSERT INTO push_subscriptions (token, platform, profile_json, prefs_json, updated_at)
         VALUES (?, ?, ?, ?, ?)
         ON CONFLICT(token) DO UPDATE SET
           platform = excluded.platform,
           profile_json = excluded.profile_json,
           prefs_json = COALESCE(excluded.prefs_json, push_subscriptions.prefs_json),
           updated_at = excluded.updated_at`
      )
      .run(sub.token, sub.platform, profileJson, prefsJson, sub.updatedAt);
    this.pgMirror.enqueue(
      `INSERT INTO push_subscriptions (token, platform, profile_json, prefs_json, updated_at)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (token) DO UPDATE SET
         platform = EXCLUDED.platform,
         profile_json = EXCLUDED.profile_json,
         prefs_json = COALESCE(EXCLUDED.prefs_json, push_subscriptions.prefs_json),
         updated_at = EXCLUDED.updated_at`,
      [sub.token, sub.platform, profileJson, prefsJson, sub.updatedAt]
    );
  }

  deletePushSubscription(token: string): boolean {
    const res = this.db.prepare('DELETE FROM push_subscriptions WHERE token = ?').run(token);
    if (Number(res.changes) > 0) {
      this.pgMirror.enqueue('DELETE FROM push_subscriptions WHERE token = $1', [token]);
      return true;
    }
    return false;
  }

  listPushSubscriptions(): PushSubscriptionRecord[] {
    const rows = this.db
      .prepare('SELECT token, platform, profile_json, prefs_json, updated_at FROM push_subscriptions')
      .all() as Array<{
      token: string;
      platform: string;
      profile_json: string;
      prefs_json: string | null;
      updated_at: string;
    }>;
    return rows.map((r) => ({
      token: r.token,
      platform: r.platform,
      profile: JSON.parse(r.profile_json) as UserProfile,
      prefs: r.prefs_json ? (JSON.parse(r.prefs_json) as NotificationPrefs) : undefined,
      updatedAt: r.updated_at,
    }));
  }

  hasPushBeenSent(token: string, announcementId: string): boolean {
    const row = this.db
      .prepare('SELECT 1 FROM sent_push_notifications WHERE token = ? AND announcement_id = ? LIMIT 1')
      .get(token, announcementId);
    return Boolean(row);
  }

  markPushSent(token: string, announcementId: string): void {
    const now = new Date().toISOString();
    this.db
      .prepare(
        'INSERT OR IGNORE INTO sent_push_notifications (token, announcement_id, sent_at) VALUES (?, ?, ?)'
      )
      .run(token, announcementId, now);
    this.pgMirror.enqueue(
      'INSERT INTO sent_push_notifications (token, announcement_id, sent_at) VALUES ($1, $2, $3) ON CONFLICT (token, announcement_id) DO NOTHING',
      [token, announcementId, now]
    );
  }

  // --- AI DAILY RATE LIMITING ---
  incrementAiUsage(clientKey: string, dayKey: string): number {
    this.db
      .prepare(
        `INSERT INTO ai_usage_logs (client_key, day_key, request_count)
         VALUES (?, ?, 1)
         ON CONFLICT(client_key, day_key) DO UPDATE SET request_count = request_count + 1`
      )
      .run(clientKey, dayKey);
    this.pgMirror.enqueue(
      `INSERT INTO ai_usage_logs (client_key, day_key, request_count)
       VALUES ($1, $2, 1)
       ON CONFLICT (client_key, day_key) DO UPDATE SET request_count = ai_usage_logs.request_count + 1`,
      [clientKey, dayKey]
    );
    const row = this.db
      .prepare('SELECT request_count FROM ai_usage_logs WHERE client_key = ? AND day_key = ?')
      .get(clientKey, dayKey) as { request_count: number };
    return row.request_count;
  }

  // --- USERS, EMAIL OTP & AUTH SESSIONS ---
  private mapUserRow(r: {
    id: string;
    email: string;
    full_name: string;
    provider: 'email' | 'google' | 'apple';
    provider_sub: string | null;
    profile_json: string | null;
    created_at: string;
    last_login_at: string;
  }): UserRecord {
    return {
      id: r.id,
      email: r.email,
      fullName: r.full_name,
      provider: r.provider,
      providerSub: r.provider_sub,
      profile: r.profile_json ? (JSON.parse(r.profile_json) as UserProfile) : null,
      createdAt: r.created_at,
      lastLoginAt: r.last_login_at,
    };
  }

  findUserByEmail(email: string): UserRecord | null {
    const row = this.db
      .prepare('SELECT * FROM users WHERE email = ? LIMIT 1')
      .get(email.trim().toLowerCase()) as
      | {
          id: string;
          email: string;
          full_name: string;
          provider: 'email' | 'google' | 'apple';
          provider_sub: string | null;
          profile_json: string | null;
          created_at: string;
          last_login_at: string;
        }
      | undefined;
    return row ? this.mapUserRow(row) : null;
  }

  findUserByProviderSub(
    provider: 'google' | 'apple',
    providerSub: string
  ): UserRecord | null {
    const row = this.db
      .prepare('SELECT * FROM users WHERE provider = ? AND provider_sub = ? LIMIT 1')
      .get(provider, providerSub) as
      | {
          id: string;
          email: string;
          full_name: string;
          provider: 'email' | 'google' | 'apple';
          provider_sub: string | null;
          profile_json: string | null;
          created_at: string;
          last_login_at: string;
        }
      | undefined;
    return row ? this.mapUserRow(row) : null;
  }

  findUserById(id: string): UserRecord | null {
    const row = this.db
      .prepare('SELECT * FROM users WHERE id = ? LIMIT 1')
      .get(id) as
      | {
          id: string;
          email: string;
          full_name: string;
          provider: 'email' | 'google' | 'apple';
          provider_sub: string | null;
          profile_json: string | null;
          created_at: string;
          last_login_at: string;
        }
      | undefined;
    return row ? this.mapUserRow(row) : null;
  }

  upsertUser(input: {
    id: string;
    email: string;
    fullName: string;
    provider: 'email' | 'google' | 'apple';
    providerSub: string | null;
    profile: UserProfile | null;
  }): UserRecord {
    const now = new Date().toISOString();
    const cleanEmail = input.email.trim().toLowerCase();
    const existing = this.findUserByEmail(cleanEmail) || this.findUserById(input.id);
    const profileJson = input.profile ? JSON.stringify(input.profile) : null;
    if (existing) {
      const nextName = input.fullName || existing.fullName;
      const nextProvider = input.provider || existing.provider;
      this.db
        .prepare(
          `UPDATE users
           SET full_name = ?, provider = ?, provider_sub = COALESCE(?, provider_sub),
               profile_json = COALESCE(?, profile_json), last_login_at = ?
           WHERE id = ?`
        )
        .run(nextName, nextProvider, input.providerSub, profileJson, now, existing.id);
      this.pgMirror.enqueue(
        `UPDATE users
         SET full_name = $1, provider = $2, provider_sub = COALESCE($3, provider_sub),
             profile_json = COALESCE($4, profile_json), last_login_at = $5
         WHERE id = $6`,
        [nextName, nextProvider, input.providerSub, profileJson, now, existing.id]
      );
      return this.findUserById(existing.id)!;
    }

    this.db
      .prepare(
        `INSERT INTO users (id, email, full_name, provider, provider_sub, profile_json, created_at, last_login_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        input.id,
        cleanEmail,
        input.fullName,
        input.provider,
        input.providerSub,
        profileJson,
        now,
        now
      );
    this.pgMirror.enqueue(
      `INSERT INTO users (id, email, full_name, provider, provider_sub, profile_json, created_at, last_login_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       ON CONFLICT (email) DO UPDATE SET
         full_name = EXCLUDED.full_name,
         provider = EXCLUDED.provider,
         provider_sub = COALESCE(EXCLUDED.provider_sub, users.provider_sub),
         profile_json = COALESCE(EXCLUDED.profile_json, users.profile_json),
         last_login_at = EXCLUDED.last_login_at`,
      [
        input.id,
        cleanEmail,
        input.fullName,
        input.provider,
        input.providerSub,
        profileJson,
        now,
        now,
      ]
    );
    return this.findUserById(input.id)!;
  }

  updateUserProfile(userId: string, profile: UserProfile): UserRecord | null {
    const cleanName = (profile.fullName || '').trim();
    const usableName =
      cleanName &&
      cleanName !== 'Ömer Yılmaz' &&
      cleanName !== 'Misafir Aday' &&
      cleanName !== 'Apple Kullanıcısı' &&
      cleanName !== 'Google Kullanıcısı'
        ? cleanName
        : '';
    const profileJson = JSON.stringify(profile);
    this.db
      .prepare("UPDATE users SET profile_json = ?, full_name = COALESCE(NULLIF(?, ''), full_name) WHERE id = ?")
      .run(profileJson, usableName, userId);
    this.pgMirror.enqueue(
      "UPDATE users SET profile_json = $1, full_name = COALESCE(NULLIF($2, ''), full_name) WHERE id = $3",
      [profileJson, usableName, userId]
    );
    return this.findUserById(userId);
  }

  deleteUserAccount(userId: string): boolean {
    const user = this.findUserById(userId);
    if (!user) return false;
    this.db.prepare('DELETE FROM auth_sessions WHERE user_id = ?').run(userId);
    this.db.prepare('DELETE FROM user_subscriptions WHERE user_id = ?').run(userId);
    this.db.prepare('DELETE FROM email_otp_codes WHERE email = ?').run(user.email);
    const res = this.db.prepare('DELETE FROM users WHERE id = ?').run(userId);
    this.pgMirror.enqueue('DELETE FROM auth_sessions WHERE user_id = $1', [userId]);
    this.pgMirror.enqueue('DELETE FROM user_subscriptions WHERE user_id = $1', [userId]);
    this.pgMirror.enqueue('DELETE FROM users WHERE id = $1', [userId]);
    return Number(res.changes) > 0;
  }

  // --- CROSS-PLATFORM PRO SUBSCRIPTIONS (WEB + iOS + ANDROID ORTAK) ---
  purgeSandboxSubscriptions(): number {
    const res = this.db
      .prepare("DELETE FROM user_subscriptions WHERE provider IN ('web-sandbox', 'mobile-iap-dev')")
      .run();
    this.pgMirror.enqueue(
      "DELETE FROM user_subscriptions WHERE provider IN ('web-sandbox', 'mobile-iap-dev')",
      []
    );
    return Number(res.changes || 0);
  }

  getUserSubscription(userId: string): UserSubscriptionRecord {
    const row = this.db
      .prepare('SELECT * FROM user_subscriptions WHERE user_id = ? LIMIT 1')
      .get(userId) as
      | {
          user_id: string;
          plan_id: 'monthly' | 'quarterly' | 'semiannual' | 'yearly';
          provider: string;
          activated_at: string;
          expires_at: string;
          order_ref: string | null;
        }
      | undefined;
    if (!row) {
      return { planId: 'free', active: false, provider: 'none' };
    }
    const isProdEnv =
      process.env.NODE_ENV === 'production' ||
      Boolean(process.env.RENDER) ||
      Boolean(process.env.RENDER_EXTERNAL_URL) ||
      Boolean(process.env.DATABASE_URL?.trim());
    if (isProdEnv && (row.provider === 'web-sandbox' || row.provider === 'mobile-iap-dev')) {
      return { planId: 'free', active: false, provider: 'none' };
    }
    const isActive = Date.parse(row.expires_at) > Date.now();
    return {
      planId: isActive ? row.plan_id : 'free',
      active: isActive,
      provider: row.provider,
      activatedAt: row.activated_at,
      expiresAt: row.expires_at,
      orderRef: row.order_ref || undefined,
    };
  }

  upsertUserSubscription(
    userId: string,
    planId: 'monthly' | 'quarterly' | 'semiannual' | 'yearly',
    provider: string,
    days: number,
    orderRef?: string,
    customExpiresAtIso?: string
  ): UserSubscriptionRecord {
    const now = new Date();
    const existing = this.getUserSubscription(userId);
    const baseTime =
      existing.active && existing.expiresAt && Date.parse(existing.expiresAt) > now.getTime()
        ? Date.parse(existing.expiresAt)
        : now.getTime();
    const expiresAt =
      customExpiresAtIso && !Number.isNaN(Date.parse(customExpiresAtIso))
        ? new Date(customExpiresAtIso).toISOString()
        : new Date(baseTime + days * 24 * 60 * 60 * 1000).toISOString();
    const activatedAt = now.toISOString();

    this.db
      .prepare(
        `INSERT INTO user_subscriptions (user_id, plan_id, provider, activated_at, expires_at, order_ref)
         VALUES (?, ?, ?, ?, ?, ?)
         ON CONFLICT(user_id) DO UPDATE SET
           plan_id = excluded.plan_id,
           provider = excluded.provider,
           activated_at = excluded.activated_at,
           expires_at = excluded.expires_at,
           order_ref = excluded.order_ref`
      )
      .run(userId, planId, provider, activatedAt, expiresAt, orderRef || null);
    this.pgMirror.enqueue(
      `INSERT INTO user_subscriptions (user_id, plan_id, provider, activated_at, expires_at, order_ref)
       VALUES ($1, $2, $3, $4, $5, $6)
       ON CONFLICT (user_id) DO UPDATE SET
         plan_id = EXCLUDED.plan_id,
         provider = EXCLUDED.provider,
         activated_at = EXCLUDED.activated_at,
         expires_at = EXCLUDED.expires_at,
         order_ref = EXCLUDED.order_ref`,
      [userId, planId, provider, activatedAt, expiresAt, orderRef || null]
    );

    return this.getUserSubscription(userId);
  }

  deactivateUserSubscription(userId: string): void {
    const expiredIso = new Date(Date.now() - 1000).toISOString();
    this.db
      .prepare('UPDATE user_subscriptions SET expires_at = ? WHERE user_id = ?')
      .run(expiredIso, userId);
    this.pgMirror.enqueue('UPDATE user_subscriptions SET expires_at = $1 WHERE user_id = $2', [
      expiredIso,
      userId,
    ]);
  }

  createBillingOrder(order: {
    orderRef: string;
    userId: string;
    email: string;
    fullName: string;
    planId: 'monthly' | 'quarterly' | 'semiannual' | 'yearly';
    amountTry: number;
    provider: string;
  }): BillingOrderRecord {
    const now = new Date().toISOString();
    this.db
      .prepare(
        `INSERT OR REPLACE INTO billing_orders
         (order_ref, user_id, email, full_name, plan_id, amount_try, provider, status, provider_payment_id, created_at, paid_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, 'pending', NULL, ?, NULL)`
      )
      .run(
        order.orderRef,
        order.userId,
        order.email,
        order.fullName,
        order.planId,
        order.amountTry,
        order.provider,
        now
      );
    this.pgMirror.enqueue(
      `INSERT INTO billing_orders
       (order_ref, user_id, email, full_name, plan_id, amount_try, provider, status, provider_payment_id, created_at, paid_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, 'pending', NULL, $8, NULL)
       ON CONFLICT (order_ref) DO NOTHING`,
      [
        order.orderRef,
        order.userId,
        order.email,
        order.fullName,
        order.planId,
        order.amountTry,
        order.provider,
        now,
      ]
    );
    return {
      ...order,
      status: 'pending',
      createdAt: now,
    };
  }

  getBillingOrder(orderRef: string): BillingOrderRecord | null {
    const row = this.db
      .prepare('SELECT * FROM billing_orders WHERE order_ref = ? LIMIT 1')
      .get(orderRef) as
      | {
          order_ref: string;
          user_id: string;
          email: string;
          full_name: string;
          plan_id: 'monthly' | 'quarterly' | 'semiannual' | 'yearly';
          amount_try: number;
          provider: string;
          status: 'pending' | 'paid' | 'failed';
          provider_payment_id: string | null;
          created_at: string;
          paid_at: string | null;
        }
      | undefined;
    if (!row) return null;
    return {
      orderRef: row.order_ref,
      userId: row.user_id,
      email: row.email,
      fullName: row.full_name,
      planId: row.plan_id,
      amountTry: row.amount_try,
      provider: row.provider,
      status: row.status,
      providerPaymentId: row.provider_payment_id || undefined,
      createdAt: row.created_at,
      paidAt: row.paid_at || undefined,
    };
  }

  markBillingOrderPaid(orderRef: string, providerPaymentId?: string): BillingOrderRecord | null {
    const existing = this.getBillingOrder(orderRef);
    if (!existing) return null;
    if (existing.status === 'paid') return existing;
    const paidAt = new Date().toISOString();
    this.db
      .prepare(
        `UPDATE billing_orders SET status = 'paid', provider_payment_id = ?, paid_at = ? WHERE order_ref = ?`
      )
      .run(providerPaymentId || null, paidAt, orderRef);
    this.pgMirror.enqueue(
      `UPDATE billing_orders SET status = 'paid', provider_payment_id = $1, paid_at = $2 WHERE order_ref = $3`,
      [providerPaymentId || null, paidAt, orderRef]
    );
    return this.getBillingOrder(orderRef);
  }

  markBillingOrderFailed(orderRef: string): void {
    this.db
      .prepare(`UPDATE billing_orders SET status = 'failed' WHERE order_ref = ? AND status = 'pending'`)
      .run(orderRef);
    this.pgMirror.enqueue(
      `UPDATE billing_orders SET status = 'failed' WHERE order_ref = $1 AND status = 'pending'`,
      [orderRef]
    );
  }

  getLatestOtpForEmail(email: string): EmailOtpRecord | null {
    const row = this.db
      .prepare('SELECT * FROM email_otp_codes WHERE email = ? ORDER BY id DESC LIMIT 1')
      .get(email.trim().toLowerCase()) as
      | {
          id: number;
          email: string;
          code_hash: string;
          purpose: 'signup' | 'login';
          expires_at: string;
          attempts: number;
          used: number;
          created_at: string;
        }
      | undefined;
    if (!row) return null;
    return {
      id: row.id,
      email: row.email,
      codeHash: row.code_hash,
      purpose: row.purpose,
      expiresAt: row.expires_at,
      attempts: row.attempts,
      used: Boolean(row.used),
      createdAt: row.created_at,
    };
  }

  createEmailOtp(
    email: string,
    codeHash: string,
    purpose: 'signup' | 'login',
    expiresAt: string
  ): void {
    const now = new Date().toISOString();
    const clean = email.trim().toLowerCase();
    // Önceki kullanılmamış kodları iptal et (her istekte taze kod geçerli olsun)
    this.db.prepare('UPDATE email_otp_codes SET used = 1 WHERE email = ? AND used = 0').run(clean);
    this.db
      .prepare(
        `INSERT INTO email_otp_codes (email, code_hash, purpose, expires_at, attempts, used, created_at)
         VALUES (?, ?, ?, ?, 0, 0, ?)`
      )
      .run(clean, codeHash, purpose, expiresAt, now);
  }

  incrementOtpAttempts(id: number): void {
    this.db.prepare('UPDATE email_otp_codes SET attempts = attempts + 1 WHERE id = ?').run(id);
  }

  markOtpUsed(id: number): void {
    this.db.prepare('UPDATE email_otp_codes SET used = 1 WHERE id = ?').run(id);
  }

  createSession(token: string, userId: string, expiresAt: string): void {
    const now = new Date().toISOString();
    this.db
      .prepare(
        'INSERT INTO auth_sessions (token, user_id, created_at, expires_at) VALUES (?, ?, ?, ?)'
      )
      .run(token, userId, now, expiresAt);
    this.pgMirror.enqueue(
      `INSERT INTO auth_sessions (token, user_id, created_at, expires_at)
       VALUES ($1, $2, $3, $4) ON CONFLICT (token) DO NOTHING`,
      [token, userId, now, expiresAt]
    );
  }

  getSessionWithUser(token: string): { token: string; user: UserRecord } | null {
    const row = this.db
      .prepare('SELECT token, user_id, expires_at FROM auth_sessions WHERE token = ? LIMIT 1')
      .get(token) as { token: string; user_id: string; expires_at: string } | undefined;
    if (!row) return null;
    if (Date.parse(row.expires_at) < Date.now()) {
      this.deleteSession(token);
      return null;
    }
    const user = this.findUserById(row.user_id);
    if (!user) return null;
    return { token: row.token, user };
  }

  deleteSession(token: string): boolean {
    const res = this.db.prepare('DELETE FROM auth_sessions WHERE token = ?').run(token);
    if (Number(res.changes) > 0) {
      this.pgMirror.enqueue('DELETE FROM auth_sessions WHERE token = $1', [token]);
      return true;
    }
    return false;
  }

  getStats() {
    const annCnt = (
      this.db.prepare('SELECT COUNT(*) as c FROM announcements').get() as { c: number }
    ).c;
    const pendingCnt = (
      this.db
        .prepare("SELECT COUNT(*) as c FROM pending_announcements WHERE status = 'pending'")
        .get() as { c: number }
    ).c;
    const pushCnt = (
      this.db.prepare('SELECT COUNT(*) as c FROM push_subscriptions').get() as { c: number }
    ).c;
    const noticeCnt = (
      this.db.prepare('SELECT COUNT(*) as c FROM institution_notices').get() as { c: number }
    ).c;
    const usersCnt = (
      this.db.prepare('SELECT COUNT(*) as c FROM users').get() as { c: number }
    ).c;
    return {
      announcementsCount: annCnt,
      pendingCount: pendingCnt,
      pushSubscribersCount: pushCnt,
      noticesCount: noticeCnt,
      usersCount: usersCnt,
    };
  }
}
