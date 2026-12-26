-- Kadro Baykuşu Bulut Üretim (PostgreSQL / Supabase) Veritabanı Şeması
-- Yerel geliştirme backend/data/kadrobaykusu.db (SQLite) üzerinde çalışır;
-- Bulut üretime geçerken bu DDL doğrudan Supabase / PostgreSQL üzerine uygulanabilir.

CREATE TABLE IF NOT EXISTS announcements (
  id TEXT PRIMARY KEY,
  institution TEXT NOT NULL,
  institution_category TEXT NOT NULL,
  quota INTEGER NOT NULL DEFAULT 1,
  deadline_date DATE NOT NULL,
  payload_json JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_announcements_category ON announcements (institution_category);
CREATE INDEX IF NOT EXISTS idx_announcements_deadline ON announcements (deadline_date);
CREATE INDEX IF NOT EXISTS idx_announcements_quota ON announcements (quota);

CREATE TABLE IF NOT EXISTS pending_announcements (
  id TEXT PRIMARY KEY,
  source_channel TEXT NOT NULL,
  official_url TEXT NOT NULL UNIQUE,
  raw_text TEXT NOT NULL,
  draft_json JSONB NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS institution_notices (
  id TEXT PRIMARY KEY,
  announcement_id TEXT REFERENCES announcements(id) ON DELETE CASCADE,
  notice_type TEXT NOT NULL,
  payload_json JSONB NOT NULL,
  published_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS push_subscriptions (
  token TEXT PRIMARY KEY,
  platform TEXT NOT NULL,
  profile_json JSONB NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS ai_usage_logs (
  client_key TEXT NOT NULL,
  day_key DATE NOT NULL,
  request_count INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (client_key, day_key)
);

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  full_name TEXT NOT NULL,
  provider TEXT NOT NULL,
  provider_sub TEXT,
  profile_json JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_login_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS email_otp_codes (
  id SERIAL PRIMARY KEY,
  email TEXT NOT NULL,
  code_hash TEXT NOT NULL,
  purpose TEXT NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 0,
  used BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS auth_sessions (
  token TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  expires_at TIMESTAMPTZ NOT NULL
);

CREATE TABLE IF NOT EXISTS user_subscriptions (
  user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  plan_id TEXT NOT NULL,
  provider TEXT NOT NULL,
  activated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  expires_at TIMESTAMPTZ NOT NULL,
  order_ref TEXT
);
