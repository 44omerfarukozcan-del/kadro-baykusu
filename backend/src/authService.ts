import crypto from 'node:crypto';
import type { KadroDatabase, UserRecord, UserSubscriptionRecord } from './db.ts';
import { sendOtpEmail } from './mailer.ts';

const OTP_EXPIRY_SECONDS = 10 * 60; // 10 dakika
const OTP_COOLDOWN_SECONDS = 45; // 45 saniye tekrar gönderim kilidi
const OTP_MAX_ATTEMPTS = 5;
const SESSION_DAYS = 30;

export interface PublicAuthUser {
  id: string;
  email: string;
  fullName: string;
  provider: 'email' | 'google' | 'apple';
  profile: UserRecord['profile'];
  subscription: UserSubscriptionRecord;
  createdAt: string;
  lastLoginAt: string;
}

function normalizeEmail(raw: string): string {
  return raw.trim().toLowerCase();
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);
}

function hashOtp(email: string, code: string): string {
  const secret = process.env.OTP_PEPPER?.trim() || 'kadrobaykusu-otp-v1';
  return crypto.createHash('sha256').update(`${email}:${code}:${secret}`).digest('hex');
}

function toPublicUser(db: KadroDatabase, u: UserRecord): PublicAuthUser {
  return {
    id: u.id,
    email: u.email,
    fullName: u.fullName,
    provider: u.provider,
    profile: u.profile,
    subscription: db.getUserSubscription(u.id),
    createdAt: u.createdAt,
    lastLoginAt: u.lastLoginAt,
  };
}

function issueSessionToken(db: KadroDatabase, userId: string): string {
  const token = `kb_${crypto.randomBytes(32).toString('hex')}`;
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000).toISOString();
  db.createSession(token, userId, expiresAt);
  return token;
}

/**
 * 1) E-posta ile 6 haneli tek kullanımlık doğrulama kodu gönderir (Üyelik + Tekrar Giriş).
 */
export async function requestEmailOtp(
  db: KadroDatabase,
  rawEmail: string,
  fullName?: string,
  options?: { skipCooldown?: boolean; skipEmailDispatch?: boolean }
) {
  const email = normalizeEmail(rawEmail || '');
  if (!isValidEmail(email)) {
    throw new Error('Lütfen geçerli bir e-posta adresi girin.');
  }

  // Spam koruması: 45 sn bekleme süresi
  if (!options?.skipCooldown) {
    const latest = db.getLatestOtpForEmail(email);
    if (latest && !latest.used) {
      const elapsedSec = Math.floor((Date.now() - Date.parse(latest.createdAt)) / 1000);
      if (elapsedSec < OTP_COOLDOWN_SECONDS) {
        const waitSec = OTP_COOLDOWN_SECONDS - elapsedSec;
        throw new Error(`Yeni kod istemek için lütfen ${waitSec} saniye bekleyin.`);
      }
    }
  }

  const existingUser = db.findUserByEmail(email);
  const purpose: 'signup' | 'login' = existingUser ? 'login' : 'signup';
  const code = String(crypto.randomInt(100000, 1000000));
  const codeHash = hashOtp(email, code);
  const expiresAt = new Date(Date.now() + OTP_EXPIRY_SECONDS * 1000).toISOString();

  db.createEmailOtp(email, codeHash, purpose, expiresAt);

  if (options?.skipEmailDispatch) {
    return {
      ok: true,
      email,
      isNewUser: !existingUser,
      purpose,
      expiresInSec: OTP_EXPIRY_SECONDS,
      cooldownSec: OTP_COOLDOWN_SECONDS,
      deliveryMode: 'dev-preview' as const,
      devCode: code,
    };
  }

  const mailResult = await sendOtpEmail({
    to: email,
    code,
    purpose,
    fullName: fullName || existingUser?.fullName,
  });

  return {
    ok: true,
    email,
    isNewUser: !existingUser,
    purpose,
    expiresInSec: OTP_EXPIRY_SECONDS,
    cooldownSec: OTP_COOLDOWN_SECONDS,
    deliveryMode: mailResult.deliveryMode,
    ...(mailResult.devCode ? { devCode: mailResult.devCode } : {}),
  };
}

/**
 * 2) 6 haneli doğrulama kodunu doğrular, kullanıcıyı oluşturur/getirir ve oturum açar.
 */
export function verifyEmailOtp(
  db: KadroDatabase,
  rawEmail: string,
  rawCode: string,
  fullName?: string
) {
  const email = normalizeEmail(rawEmail || '');
  const code = String(rawCode || '').replace(/\D/g, '');
  if (!isValidEmail(email)) {
    throw new Error('Geçersiz e-posta adresi.');
  }
  if (code.length !== 6) {
    throw new Error('Lütfen e-postanıza gelen 6 haneli doğrulama kodunu girin.');
  }

  const latest = db.getLatestOtpForEmail(email);
  if (!latest || latest.used) {
    throw new Error('Aktif doğrulama kodu bulunamadı. Lütfen yeni kod isteyin.');
  }
  if (Date.parse(latest.expiresAt) < Date.now()) {
    throw new Error('Doğrulama kodunun süresi doldu. Lütfen yeni kod isteyin.');
  }
  if (latest.attempts >= OTP_MAX_ATTEMPTS) {
    throw new Error('Çok fazla hatalı deneme yapıldı. Lütfen yeni bir doğrulama kodu isteyin.');
  }

  const expectedBuf = Buffer.from(latest.codeHash, 'hex');
  const providedBuf = Buffer.from(hashOtp(email, code), 'hex');
  const matches =
    expectedBuf.length === providedBuf.length && crypto.timingSafeEqual(expectedBuf, providedBuf);

  if (!matches) {
    db.incrementOtpAttempts(latest.id);
    const left = Math.max(0, OTP_MAX_ATTEMPTS - (latest.attempts + 1));
    throw new Error(
      left > 0
        ? `Doğrulama kodu hatalı. Kalan deneme hakkı: ${left}`
        : 'Hatalı deneme sınırına ulaşıldı. Yeni kod isteyin.'
    );
  }

  db.markOtpUsed(latest.id);

  const existing = db.findUserByEmail(email);
  const isNewUser = !existing;
  const fallbackName = email.split('@')[0].replace(/[._-]+/g, ' ');
  const savedProfileName = existing?.profile?.fullName?.trim() || '';
  const isGenericName = (n?: string | null) =>
    !n ||
    ['Ömer Yılmaz', 'Apple Kullanıcısı', 'Google Kullanıcısı', 'Aday', 'Misafir Aday'].includes(
      n.trim()
    );
  const chosenName =
    (!isGenericName(savedProfileName) ? savedProfileName : '') ||
    (!isGenericName(existing?.fullName) ? existing!.fullName : '') ||
    (!isGenericName(fullName?.trim()) ? fullName!.trim() : '') ||
    fallbackName;
  const user = db.upsertUser({
    id: existing?.id || `usr_${crypto.randomBytes(10).toString('hex')}`,
    email,
    fullName: chosenName,
    provider: existing?.provider || 'email',
    providerSub: existing?.providerSub || null,
    profile: existing?.profile || null,
  });

  const token = issueSessionToken(db, user.id);
  return {
    ok: true,
    token,
    isNewUser,
    user: toPublicUser(db, user),
  };
}

const JWKS_TTL_MS = 6 * 60 * 60 * 1000;
const jwksCache = new Map<string, { keys: Array<crypto.JsonWebKey & { kid?: string }>; fetchedAt: number }>();

async function getCachedJwks(
  url: string,
  forceRefresh = false
): Promise<Array<crypto.JsonWebKey & { kid?: string }>> {
  const cached = jwksCache.get(url);
  if (!forceRefresh && cached && Date.now() - cached.fetchedAt < JWKS_TTL_MS && cached.keys.length > 0) {
    return cached.keys;
  }
  const res = await fetch(url, { signal: AbortSignal.timeout(5000) });
  if (!res.ok) {
    if (cached && cached.keys.length > 0) return cached.keys;
    throw new Error(`JWKS yüklenemedi (${res.status})`);
  }
  const data = (await res.json()) as { keys?: Array<crypto.JsonWebKey & { kid?: string }> };
  const keys = data.keys || [];
  if (keys.length > 0) {
    jwksCache.set(url, { keys, fetchedAt: Date.now() });
  }
  return keys;
}

export function warmAuthJwksCache(): void {
  void getCachedJwks('https://www.googleapis.com/oauth2/v3/certs').catch(() => {});
  void getCachedJwks('https://appleid.apple.com/auth/keys').catch(() => {});
}

/**
 * Apple identityToken JWT doğrulaması (Önbellekli Apple JWKS ile ~1 ms yerel imza kontrolü).
 */
async function verifyAppleIdentityToken(identityToken: string): Promise<{
  sub: string;
  email?: string;
}> {
  const parts = identityToken.split('.');
  if (parts.length !== 3) {
    throw new Error('Geçersiz Apple kimlik belirteci.');
  }
  const header = JSON.parse(Buffer.from(parts[0], 'base64url').toString('utf8')) as {
    kid?: string;
    alg?: string;
  };
  const payload = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8')) as {
    iss?: string;
    aud?: string;
    exp?: number;
    sub?: string;
    email?: string;
  };

  if (payload.iss !== 'https://appleid.apple.com' || !payload.sub) {
    throw new Error('Apple kimlik doğrulama kaynağı geçersiz.');
  }
  if (!payload.exp || payload.exp * 1000 < Date.now()) {
    throw new Error('Apple oturum belirtecinin süresi dolmuş.');
  }

  const allowedAuds = [
    process.env.APPLE_BUNDLE_ID?.trim(),
    process.env.APPLE_SERVICE_ID?.trim(),
  ].filter(Boolean) as string[];
  if (allowedAuds.length > 0 && (!payload.aud || !allowedAuds.includes(payload.aud))) {
    throw new Error('Apple uygulama kimliği (Bundle/Service ID) eşleşmiyor.');
  }

  const appleJwksUrl = 'https://appleid.apple.com/auth/keys';
  let keys = await getCachedJwks(appleJwksUrl);
  let matchingKey = keys.find((k) => k.kid === header.kid);
  if (!matchingKey) {
    keys = await getCachedJwks(appleJwksUrl, true);
    matchingKey = keys.find((k) => k.kid === header.kid);
  }
  if (!matchingKey) {
    throw new Error('Apple genel imza anahtarı eşleşmedi.');
  }
  const pubKey = crypto.createPublicKey({ key: matchingKey, format: 'jwk' });
  const signingInput = Buffer.from(`${parts[0]}.${parts[1]}`);
  const signature = Buffer.from(parts[2], 'base64url');
  const validSig = crypto.verify('RSA-SHA256', signingInput, pubKey, signature);
  if (!validSig) {
    throw new Error('Apple kimlik imzası doğrulanamadı.');
  }

  return { sub: payload.sub, email: payload.email };
}

/**
 * Google idToken doğrulaması (Önce önbellekli Google JWKS ile ~1 ms yerel RSA-SHA256 doğrulama,
 * anahtar erişilemezse tokeninfo yedek doğrulaması).
 */
async function verifyGoogleIdToken(idToken: string): Promise<{
  sub: string;
  email: string;
  name?: string;
}> {
  const expectedClient = process.env.GOOGLE_CLIENT_ID?.trim();
  const parts = idToken.split('.');

  if (parts.length === 3) {
    try {
      const header = JSON.parse(Buffer.from(parts[0], 'base64url').toString('utf8')) as {
        kid?: string;
        alg?: string;
      };
      const payload = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8')) as {
        iss?: string;
        aud?: string;
        exp?: number;
        sub?: string;
        email?: string;
        name?: string;
        given_name?: string;
        family_name?: string;
      };

      const validIss =
        payload.iss === 'https://accounts.google.com' || payload.iss === 'accounts.google.com';
      if (validIss && payload.sub && payload.email && payload.exp && payload.exp * 1000 > Date.now()) {
        if (expectedClient && payload.aud !== expectedClient) {
          throw new Error('Google istemci kimliği (Client ID) uyuşmuyor.');
        }
        const googleJwksUrl = 'https://www.googleapis.com/oauth2/v3/certs';
        let keys = await getCachedJwks(googleJwksUrl);
        let matchingKey = keys.find((k) => k.kid === header.kid);
        if (!matchingKey) {
          keys = await getCachedJwks(googleJwksUrl, true);
          matchingKey = keys.find((k) => k.kid === header.kid);
        }
        if (matchingKey) {
          const pubKey = crypto.createPublicKey({ key: matchingKey, format: 'jwk' });
          const signingInput = Buffer.from(`${parts[0]}.${parts[1]}`);
          const signature = Buffer.from(parts[2], 'base64url');
          if (crypto.verify('RSA-SHA256', signingInput, pubKey, signature)) {
            const resolvedName =
              payload.name?.trim() ||
              [payload.given_name, payload.family_name].filter(Boolean).join(' ').trim() ||
              undefined;
            return { sub: payload.sub, email: normalizeEmail(payload.email), name: resolvedName };
          }
          throw new Error('Google kimlik imzası doğrulanamadı.');
        }
      }
    } catch (localErr) {
      const msg = (localErr as Error).message || '';
      if (msg.includes('Client ID') || msg.includes('imzası')) {
        throw localErr;
      }
      // JWKS ağı erişilemezse tokeninfo yedeğine düş
    }
  }

  const res = await fetch(
    `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(idToken)}`,
    { signal: AbortSignal.timeout(6000) }
  );
  if (!res.ok) {
    throw new Error('Google oturum belirteci doğrulanamadı.');
  }
  const data = (await res.json()) as {
    sub?: string;
    email?: string;
    name?: string;
    given_name?: string;
    family_name?: string;
    aud?: string;
    email_verified?: string;
  };
  if (!data.sub || !data.email) {
    throw new Error('Google hesabından e-posta bilgisi alınamadı.');
  }
  if (expectedClient && data.aud !== expectedClient) {
    throw new Error('Google istemci kimliği (Client ID) uyuşmuyor.');
  }
  const resolvedName =
    data.name?.trim() ||
    [data.given_name, data.family_name].filter(Boolean).join(' ').trim() ||
    undefined;
  return { sub: data.sub, email: normalizeEmail(data.email), name: resolvedName };
}

/**
 * 3) Apple ile Giriş Yap / Google Hesabı ile Giriş Yap
 */
export async function authenticateWithOAuth(
  db: KadroDatabase,
  input: {
    provider: 'apple' | 'google';
    idToken?: string;
    identityToken?: string;
    email?: string;
    fullName?: string;
    providerSub?: string;
  }
) {
  const { provider } = input;
  if (provider !== 'apple' && provider !== 'google') {
    throw new Error('Desteklenmeyen giriş sağlayıcısı.');
  }

  let verifiedEmail = input.email ? normalizeEmail(input.email) : '';
  let verifiedSub = input.providerSub?.trim() || '';
  let verifiedName = input.fullName?.trim() || '';

  if (provider === 'google' && input.idToken) {
    const g = await verifyGoogleIdToken(input.idToken);
    verifiedEmail = g.email;
    verifiedSub = g.sub;
    verifiedName = verifiedName || g.name || '';
  } else if (provider === 'apple' && input.identityToken) {
    const a = await verifyAppleIdentityToken(input.identityToken);
    verifiedSub = a.sub;
    verifiedEmail = a.email ? normalizeEmail(a.email) : verifiedEmail;
  } else {
    // Geliştirme / Web önizleme modu (üretimde / Render'da gerçek imzalı token zorunludur)
    const isProdEnv =
      process.env.NODE_ENV === 'production' ||
      Boolean(process.env.RENDER) ||
      Boolean(process.env.RENDER_EXTERNAL_URL) ||
      Boolean(process.env.DATABASE_URL?.trim());
    if (isProdEnv) {
      throw new Error(
        provider === 'apple'
          ? 'Apple kimlik doğrulama belirteci eksik.'
          : 'Google kimlik doğrulama belirteci eksik.'
      );
    }
    if (!verifiedEmail && !verifiedSub) {
      verifiedEmail =
        provider === 'apple' ? 'apple.kullanici@privaterelay.appleid.com' : 'google.aday@gmail.com';
    }
    if (!verifiedSub) {
      verifiedSub = `${provider}_dev_${crypto.createHash('sha256').update(verifiedEmail).digest('hex').slice(0, 16)}`;
    }
  }

  // Aynı e-posta ile E-posta Kodu, Google ve Apple girişlerini tek hesapta birleştir
  const existingByEmail = verifiedEmail ? db.findUserByEmail(verifiedEmail) : null;
  const existingBySub = verifiedSub ? db.findUserByProviderSub(provider, verifiedSub) : null;
  const existing = existingByEmail || existingBySub;

  const finalEmail =
    verifiedEmail ||
    existing?.email ||
    `${verifiedSub.slice(0, 12)}@privaterelay.appleid.com`;

  const isPlaceholder = (n?: string | null) =>
    !n ||
    ['Ömer Yılmaz', 'Apple Kullanıcısı', 'Google Kullanıcısı', 'Aday', 'Misafir Aday'].includes(
      n.trim()
    );
  const emailPrefixFallback = finalEmail.split('@')[0].replace(/[._-]+/g, ' ');
  const savedProfileName = existing?.profile?.fullName?.trim() || '';
  const existingUserName = existing?.fullName?.trim() || '';
  // Kullanıcının profilinde elle kaydettiği ad HER ZAMAN önceliklidir;
  // Apple/Google ile tekrar girdiğinde kullanıcının özel adını asla ezmez.
  const isMeaningfulExisting =
    !isPlaceholder(existingUserName) &&
    existingUserName.toLowerCase() !== emailPrefixFallback.toLowerCase();
  const resolvedFullName =
    (!isPlaceholder(savedProfileName) ? savedProfileName : '') ||
    (isMeaningfulExisting ? existingUserName : '') ||
    (!isPlaceholder(verifiedName) ? verifiedName : '') ||
    (!isPlaceholder(existingUserName) ? existingUserName : '') ||
    emailPrefixFallback;

  const user = db.upsertUser({
    id: existing?.id || `usr_${crypto.randomBytes(10).toString('hex')}`,
    email: finalEmail,
    fullName: resolvedFullName,
    provider,
    providerSub: verifiedSub || existing?.providerSub || null,
    profile: existing?.profile || null,
  });

  const token = issueSessionToken(db, user.id);
  return {
    ok: true,
    token,
    isNewUser: !existing,
    user: toPublicUser(db, user),
  };
}

export function extractBearerToken(authHeader?: string): string | null {
  if (!authHeader) return null;
  const trimmed = authHeader.trim();
  if (!trimmed.toLowerCase().startsWith('bearer ')) return null;
  const token = trimmed.slice(7).trim();
  return token || null;
}

export function getAuthenticatedUser(
  db: KadroDatabase,
  authHeader?: string
): { token: string; user: PublicAuthUser } | null {
  const token = extractBearerToken(authHeader);
  if (!token) return null;
  const session = db.getSessionWithUser(token);
  if (!session) return null;
  return {
    token,
    user: toPublicUser(db, session.user),
  };
}
