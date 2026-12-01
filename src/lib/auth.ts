import { createHmac, timingSafeEqual } from 'node:crypto';
import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { AKUN_PERAN } from '@/data/constants';
import type { Peran } from '@/types/simon';

export const SESSION_COOKIE_NAME = 'simon_spp_session';
const SESSION_TTL_SECONDS = 60 * 60 * 12; // 12 jam

interface SessionPayload {
  u: string;
  role: 'ADMIN';
  exp: number;
}

export interface ServerSession {
  authenticated: boolean;
  role: Peran;
  user: {
    username: string;
    nama: string;
    inisial: string;
    label: string;
    warnaDot: string;
    deskripsi: string;
  } | null;
}

function getSessionSecret(): string {
  const envSecret = process.env.SESSION_SECRET;
  if (envSecret && envSecret.length >= 16) return envSecret;
  if (process.env.NODE_ENV !== 'production') {
    return 'simon-spp-dev-secret-jombang-2026-change-in-prod';
  }
  throw new Error('SESSION_SECRET wajib dikonfigurasi di environment production.');
}

function getAdminCredentials(): { username: string; pin: string } {
  const username = (process.env.ADMIN_USERNAME || 'admin').trim().toLowerCase();
  const pin =
    process.env.ADMIN_PIN ||
    (process.env.NODE_ENV !== 'production' ? 'admin123' : '');
  return { username, pin };
}

function safeEqualStr(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return timingSafeEqual(bufA, bufB);
}

export function verifyAdminCredentials(usernameRaw: string, pinRaw: string): boolean {
  const { username, pin } = getAdminCredentials();
  if (!pin) return false;
  const u = String(usernameRaw || '').trim().toLowerCase();
  const p = String(pinRaw || '').trim();
  return safeEqualStr(u, username) && safeEqualStr(p, pin);
}

function signPayload(encodedPayload: string): string {
  return createHmac('sha256', getSessionSecret())
    .update(encodedPayload)
    .digest('base64url');
}

export function createSessionToken(username: string): string {
  const payload: SessionPayload = {
    u: username,
    role: 'ADMIN',
    exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS,
  };
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = signPayload(encoded);
  return `${encoded}.${sig}`;
}

export function verifySessionToken(token: string | undefined | null): SessionPayload | null {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  if (!encoded || !sig) return null;

  try {
    const expectedSig = signPayload(encoded);
    if (!safeEqualStr(sig, expectedSig)) return null;
    const parsed = JSON.parse(
      Buffer.from(encoded, 'base64url').toString('utf8')
    ) as SessionPayload;
    if (
      !parsed ||
      parsed.role !== 'ADMIN' ||
      typeof parsed.exp !== 'number' ||
      parsed.exp < Math.floor(Date.now() / 1000)
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export async function getServerSession(): Promise<ServerSession> {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
    const payload = verifySessionToken(token);
    if (!payload) {
      return { authenticated: false, role: 'USER', user: null };
    }
    const adminInfo = AKUN_PERAN.ADMIN;
    return {
      authenticated: true,
      role: 'ADMIN',
      user: {
        username: payload.u,
        nama: adminInfo.nama,
        inisial: adminInfo.inisial,
        label: adminInfo.label,
        warnaDot: adminInfo.warnaDot,
        deskripsi: adminInfo.deskripsi,
      },
    };
  } catch {
    return { authenticated: false, role: 'USER', user: null };
  }
}

export function isSameOriginRequest(request: Request): boolean {
  const method = request.method.toUpperCase();
  if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') return true;
  if (request.headers.get('sec-fetch-site') === 'cross-site') return false;
  const origin = request.headers.get('origin');
  if (!origin) return true; // non-browser / same-origin fetch without Origin header
  const host = request.headers.get('x-forwarded-host') || request.headers.get('host');
  if (!host) return false;
  try {
    const originHost = new URL(origin).host;
    return originHost === host;
  } catch {
    return false;
  }
}

export async function requireAdmin(
  request?: Request
): Promise<
  | { ok: true; session: ServerSession }
  | { ok: false; response: NextResponse }
> {
  if (request && !isSameOriginRequest(request)) {
    return {
      ok: false,
      response: NextResponse.json(
        { ok: false, message: 'Origin permintaan tidak diizinkan.' },
        { status: 403 }
      ),
    };
  }

  const session = await getServerSession();
  if (!session.authenticated || session.role !== 'ADMIN') {
    return {
      ok: false,
      response: NextResponse.json(
        { ok: false, message: 'Akses ditolak. Silakan login sebagai Admin.' },
        { status: 401 }
      ),
    };
  }

  return { ok: true, session };
}

export function buildSessionCookieOptions(maxAge = SESSION_TTL_SECONDS) {
  return {
    name: SESSION_COOKIE_NAME,
    httpOnly: true,
    sameSite: 'lax' as const,
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge,
  };
}

// Rate limiter sederhana in-memory untuk endpoint login
// ponytail: in-memory Map per instance; ganti ke Redis/Upstash jika multi-instance serverless
const loginAttempts = new Map<string, { count: number; resetAt: number }>();
const MAX_LOGIN_ATTEMPTS = 10;
const LOGIN_WINDOW_MS = 5 * 60 * 1000;

export function checkLoginRateLimit(ip: string): { allowed: boolean; retryAfterSec: number } {
  const now = Date.now();
  const entry = loginAttempts.get(ip);
  if (!entry || entry.resetAt <= now) {
    loginAttempts.set(ip, { count: 1, resetAt: now + LOGIN_WINDOW_MS });
    return { allowed: true, retryAfterSec: 0 };
  }
  if (entry.count >= MAX_LOGIN_ATTEMPTS) {
    return {
      allowed: false,
      retryAfterSec: Math.max(1, Math.ceil((entry.resetAt - now) / 1000)),
    };
  }
  entry.count += 1;
  return { allowed: true, retryAfterSec: 0 };
}

export function resetLoginRateLimit(ip: string): void {
  loginAttempts.delete(ip);
}
