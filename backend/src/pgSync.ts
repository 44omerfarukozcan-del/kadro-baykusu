import pg from 'pg';

const { Pool } = pg;

export interface HydratedCloudData {
  announcements: Array<{ id: string; payload_json: string; created_at: string; updated_at: string }>;
  pendingAnnouncements: Array<{
    id: string;
    source_channel: string;
    official_url: string;
    raw_text: string;
    draft_json: string;
    status: string;
    created_at: string;
  }>;
  notices: Array<{ id: string; payload_json: string; published_at: string }>;
  pushSubscriptions: Array<{
    token: string;
    platform: string;
    profile_json: string;
    prefs_json: string | null;
    updated_at: string;
  }>;
  sentPushNotifications: Array<{
    token: string;
    announcement_id: string;
    sent_at: string;
  }>;
  aiUsage: Array<{ client_key: string; day_key: string; request_count: number }>;
  users: Array<{
    id: string;
    email: string;
    full_name: string;
    provider: string;
    provider_sub: string | null;
    profile_json: string | null;
    created_at: string;
    last_login_at: string;
  }>;
  sessions: Array<{ token: string; user_id: string; created_at: string; expires_at: string }>;
  subscriptions: Array<{
    user_id: string;
    plan_id: string;
    provider: string;
    activated_at: string;
    expires_at: string;
    order_ref: string | null;
  }>;
  billingOrders: Array<{
    order_ref: string;
    user_id: string;
    email: string;
    full_name: string;
    plan_id: string;
    amount_try: number;
    provider: string;
    status: string;
    provider_payment_id: string | null;
    created_at: string;
    paid_at: string | null;
  }>;
}

const PG_SCHEMA_SQL = `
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

ALTER TABLE push_subscriptions ADD COLUMN IF NOT EXISTS prefs_json TEXT;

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
  amount_try DOUBLE PRECISION NOT NULL,
  provider TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  provider_payment_id TEXT,
  created_at TEXT NOT NULL,
  paid_at TEXT
);
`;

export class PostgresCloudMirror {
  private pool: pg.Pool | null = null;
  private writeChain: Promise<void> = Promise.resolve();
  private connected = false;
  private lastError: string | null = null;

  isConnected(): boolean {
    return this.connected && this.pool !== null;
  }

  getLastError(): string | null {
    return this.lastError;
  }

  async connectAndHydrate(connectionString: string): Promise<HydratedCloudData | null> {
    const isLocal = /localhost|127\.0\.0\.1/i.test(connectionString);
    try {
      const pool = new Pool({
        connectionString,
        ssl: isLocal ? undefined : { rejectUnauthorized: false },
        max: 5,
        idleTimeoutMillis: 30000,
        connectionTimeoutMillis: 10000,
      });

      pool.on('error', (err) => {
        this.lastError = err.message;
        console.error('[PostgreSQL Pool Uyarı]', err.message);
      });

      await pool.query(PG_SCHEMA_SQL);

      const [ann, pending, notices, push, sentPush, aiUsage, users, sessions, subs, orders] =
        await Promise.all([
          pool.query('SELECT id, payload_json, created_at, updated_at FROM announcements'),
          pool.query(
            'SELECT id, source_channel, official_url, raw_text, draft_json, status, created_at FROM pending_announcements'
          ),
          pool.query('SELECT id, payload_json, published_at FROM institution_notices'),
          pool.query('SELECT token, platform, profile_json, prefs_json, updated_at FROM push_subscriptions'),
          pool.query('SELECT token, announcement_id, sent_at FROM sent_push_notifications'),
          pool.query('SELECT client_key, day_key, request_count FROM ai_usage_logs'),
          pool.query(
            'SELECT id, email, full_name, provider, provider_sub, profile_json, created_at, last_login_at FROM users'
          ),
          pool.query('SELECT token, user_id, created_at, expires_at FROM auth_sessions'),
          pool.query(
            'SELECT user_id, plan_id, provider, activated_at, expires_at, order_ref FROM user_subscriptions'
          ),
          pool.query(
            'SELECT order_ref, user_id, email, full_name, plan_id, amount_try, provider, status, provider_payment_id, created_at, paid_at FROM billing_orders'
          ),
        ]);

      this.pool = pool;
      this.connected = true;
      this.lastError = null;

      return {
        announcements: ann.rows,
        pendingAnnouncements: pending.rows,
        notices: notices.rows,
        pushSubscriptions: push.rows,
        sentPushNotifications: sentPush.rows,
        aiUsage: aiUsage.rows,
        users: users.rows,
        sessions: sessions.rows,
        subscriptions: subs.rows,
        billingOrders: orders.rows,
      };
    } catch (err) {
      this.lastError = (err as Error).message || 'PostgreSQL bağlantı hatası';
      this.connected = false;
      console.error('[PostgreSQL Bağlantı Hatası - SQLite yedeğiyle devam ediliyor]', this.lastError);
      return null;
    }
  }

  enqueue(sql: string, params: unknown[] = []): void {
    if (!this.pool || !this.connected) return;
    const activePool = this.pool;
    this.writeChain = this.writeChain
      .then(async () => {
        await activePool.query(sql, params);
      })
      .catch((err) => {
        this.lastError = (err as Error).message;
        console.error('[PostgreSQL Yazma Hatası]', this.lastError);
      });
  }

  async flush(): Promise<void> {
    if (!this.connected) return;
    await this.writeChain;
  }

  async close(): Promise<void> {
    await this.flush();
    if (this.pool) {
      await this.pool.end();
      this.pool = null;
      this.connected = false;
    }
  }
}
