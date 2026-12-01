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

let cfWorkersChecked = false;
let cfWorkersEnvCache: Record<string, unknown> | null = null;

async function readEnvSecret(name: string): Promise<string> {
  if (!cfWorkersChecked) {
    cfWorkersChecked = true;
    try {
      const modName = 'cloudflare:workers';
      const cfMod = (await import(/* webpackIgnore: true */ /* @vite-ignore */ modName)) as {
        env?: Record<string, unknown>;
      };
      cfWorkersEnvCache = cfMod.env ?? null;
    } catch {
      cfWorkersEnvCache = null;
    }
  }
  const cfVal = cfWorkersEnvCache?.[name];
  if (typeof cfVal === 'string' && cfVal.trim()) return cfVal.trim();
  const nodeVal = process.env[name];
  return typeof nodeVal === 'string' ? nodeVal.trim() : '';
}

async function getSessionSecret(): Promise<string> {
  const envSecret = await readEnvSecret('SESSION_SECRET');
  if (envSecret.length >= 16) return envSecret;
  if (process.env.NODE_ENV !== 'production') {
    return 'simon-spp-dev-secret-jombang-2026-change-in-prod';
  }
  throw new Error('SESSION_SECRET wajib dikonfigurasi di environment production.');
}

async function getAdminCredentials(): Promise<{ username: string; password: string }> {
  const [rawUser, rawPassword, rawPin] = await Promise.all([
    readEnvSecret('ADMIN_USERNAME'),
    readEnvSecret('ADMIN_PASSWORD'),
    readEnvSecret('ADMIN_PIN'),
  ]);
  const username = (rawUser || 'admin').toLowerCase();
  const password =
    rawPassword ||
    rawPin ||
    (process.env.NODE_ENV !== 'production' ? 'admin123' : '');
  return { username, password };
}

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function base64UrlToBytes(input: string): Uint8Array | null {
  try {
    const b64 = input.replace(/-/g, '+').replace(/_/g, '/');
    const pad = b64.length % 4 === 0 ? '' : '='.repeat(4 - (b64.length % 4));
    const binary = atob(b64 + pad);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    return bytes;
  } catch {
    return null;
  }
}

// Hash keduanya ke SHA-256 sebelum XOR agar panjang string tidak bocor dan constant-time
async function safeEqualStr(a: string, b: string): Promise<boolean> {
  const enc = new TextEncoder();
  const [ha, hb] = await Promise.all([
    crypto.subtle.digest('SHA-256', enc.encode(a)),
    crypto.subtle.digest('SHA-256', enc.encode(b)),
  ]);
  const ba = new Uint8Array(ha);
  const bb = new Uint8Array(hb);
  let diff = 0;
  for (let i = 0; i < ba.length; i++) diff |= ba[i] ^ bb[i];
  return diff === 0;
}

async function signPayload(encodedPayload: string): Promise<string> {
  const secret = await getSessionSecret();
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    enc.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(encodedPayload));
  return bytesToBase64Url(new Uint8Array(sig));
}

export async function verifyAdminCredentials(
  usernameRaw: string,
  passwordRaw: string
): Promise<boolean> {
  const { username, password } = await getAdminCredentials();
  if (!password) return false;
  const u = String(usernameRaw || '').trim().toLowerCase();
  const p = String(passwordRaw || '').trim();
  const [uOk, pOk] = await Promise.all([safeEqualStr(u, username), safeEqualStr(p, password)]);
  return uOk && pOk;
}

export async function createSessionToken(username: string): Promise<string> {
  const payload: SessionPayload = {
    u: username,
    role: 'ADMIN',
    exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS,
  };
  const encoded = bytesToBase64Url(new TextEncoder().encode(JSON.stringify(payload)));
  const sig = await signPayload(encoded);
  return `${encoded}.${sig}`;
}

export async function verifySessionToken(
  token: string | undefined | null
): Promise<SessionPayload | null> {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  if (!encoded || !sig) return null;

  try {
    const expectedSig = await signPayload(encoded);
    if (!(await safeEqualStr(sig, expectedSig))) return null;
    const bytes = base64UrlToBytes(encoded);
    if (!bytes) return null;
    const parsed = JSON.parse(new TextDecoder().decode(bytes)) as SessionPayload;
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
    const payload = await verifySessionToken(token);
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
