import { API_BASE_URL } from '../config';
import { AuthSession, AuthUser, UserProfile } from '../types';

export interface SendOtpResponse {
  ok: boolean;
  email: string;
  isNewUser: boolean;
  purpose: 'signup' | 'login';
  expiresInSec: number;
  cooldownSec: number;
  deliveryMode: 'smtp' | 'resend' | 'dev-preview';
  devCode?: string;
}

export interface AuthResponse {
  ok: boolean;
  token: string;
  isNewUser: boolean;
  user: AuthUser;
}

async function parseJsonOrThrow<T>(res: Response): Promise<T> {
  const data = (await res.json().catch(() => ({}))) as { error?: string } & T;
  if (!res.ok) {
    throw new Error(data.error || `Sunucu hatası (HTTP ${res.status})`);
  }
  return data;
}

export async function sendEmailAuthCode(
  email: string,
  fullName?: string
): Promise<SendOtpResponse> {
  const res = await fetch(`${API_BASE_URL}/api/auth/email/send-code`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: email.trim(), fullName: fullName?.trim() || undefined }),
  });
  return parseJsonOrThrow<SendOtpResponse>(res);
}

export async function verifyEmailAuthCode(
  email: string,
  code: string,
  fullName?: string
): Promise<AuthResponse> {
  const res = await fetch(`${API_BASE_URL}/api/auth/email/verify-code`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: email.trim(),
      code: code.trim(),
      fullName: fullName?.trim() || undefined,
    }),
  });
  return parseJsonOrThrow<AuthResponse>(res);
}

export async function loginWithOAuthProvider(payload: {
  provider: 'apple' | 'google';
  idToken?: string;
  identityToken?: string;
  email?: string;
  fullName?: string;
  providerSub?: string;
}): Promise<AuthResponse> {
  const res = await fetch(`${API_BASE_URL}/api/auth/oauth`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return parseJsonOrThrow<AuthResponse>(res);
}

export async function fetchCurrentAuthUser(token: string): Promise<AuthUser | null> {
  try {
    const res = await fetch(`${API_BASE_URL}/api/auth/me`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { ok?: boolean; user?: AuthUser };
    return data.user || null;
  } catch {
    return null;
  }
}

export async function syncProfileToAccount(
  session: AuthSession,
  profile: UserProfile
): Promise<void> {
  try {
    await fetch(`${API_BASE_URL}/api/auth/profile`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${session.token}`,
      },
      body: JSON.stringify({ profile }),
    });
  } catch {
    // Çevrimdışıysa yerel AsyncStorage zaten günceldir
  }
}

export async function logoutAccount(token: string): Promise<void> {
  try {
    await fetch(`${API_BASE_URL}/api/auth/logout`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    });
  } catch {}
}

export async function deleteAccountPermanently(token: string): Promise<boolean> {
  try {
    const res = await fetch(`${API_BASE_URL}/api/auth/account`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    return res.ok;
  } catch {
    return false;
  }
}
