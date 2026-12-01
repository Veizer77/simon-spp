const SESSION_COOKIE_NAME = 'simon_admin_session';
const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24; // 24 jam

interface AuthEnvValues {
  adminUsername: string;
  adminPassword: string;
  sessionSecret: string;
}

async function readSecret(name: string): Promise<string> {
  try {
    const modName = 'cloudflare:workers';
    const cfMod = (await import(/* webpackIgnore: true */ /* @vite-ignore */ modName)) as {
      env?: Record<string, unknown>;
    };
    const cfVal = cfMod.env?.[name];
    if (typeof cfVal === 'string' && cfVal.trim()) {
      return cfVal.trim();
    }
  } catch {
    // Non-Workers runtime (Node.js / Next.js dev)
  }

  const nodeVal = process.env[name];
  return typeof nodeVal === 'string' ? nodeVal.trim() : '';
}

async function loadAuthEnv(): Promise<AuthEnvValues | null> {
  const [adminUsername, adminPassword, sessionSecret] = await Promise.all([
    readSecret('ADMIN_USERNAME'),
    readSecret('ADMIN_PASSWORD'),
    readSecret('SESSION_SECRET'),
  ]);

  if (!adminUsername || !adminPassword || !sessionSecret) {
    return null;
  }

  return {
    adminUsername: adminUsername.toLowerCase(),
    adminPassword,
    sessionSecret,
  };
}

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function base64UrlToBytes(input: string): Uint8Array | null {
  try {
    const padded = input.replace(/-/g, '+').replace(/_/g, '/');
    const padLen = (4 - (padded.length % 4)) % 4;
    const binary = atob(padded + '='.repeat(padLen));
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  } catch {
    return null;
  }
}

async function sha256Equal(a: string, b: string): Promise<boolean> {
  const enc = new TextEncoder();
  const [ha, hb] = await Promise.all([
    crypto.subtle.digest('SHA-256', enc.encode(a)),
    crypto.subtle.digest('SHA-256', enc.encode(b)),
  ]);
  const ba = new Uint8Array(ha);
  const bb = new Uint8Array(hb);
  let diff = 0;
  for (let i = 0; i < ba.length; i++) {
    diff |= ba[i] ^ bb[i];
  }
  return diff === 0;
}

async function signPayload(payloadB64: string, secret: string): Promise<string> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    enc.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sigBuf = await crypto.subtle.sign('HMAC', key, enc.encode(payloadB64));
  return bytesToBase64Url(new Uint8Array(sigBuf));
}

export async function verifyAdminCredentials(
  usernameInput: string,
  passwordInput: string
): Promise<{ status: 'ok'; username: string } | { status: 'invalid' } | { status: 'misconfigured' }> {
  const envCfg = await loadAuthEnv();
  if (!envCfg) {
    return { status: 'misconfigured' };
  }

  const normalizedUser = usernameInput.trim().toLowerCase();
  const normalizedPass = passwordInput.trim();

  const [userOk, passOk] = await Promise.all([
    sha256Equal(normalizedUser, envCfg.adminUsername),
    sha256Equal(normalizedPass, envCfg.adminPassword),
  ]);

  if (!userOk || !passOk) {
    return { status: 'invalid' };
  }

  return { status: 'ok', username: envCfg.adminUsername };
}

export async function createAdminSessionToken(username: string): Promise<string | null> {
  const envCfg = await loadAuthEnv();
  if (!envCfg) return null;

  const payload = {
    u: username,
    role: 'ADMIN',
    exp: Date.now() + SESSION_MAX_AGE_SECONDS * 1000,
  };
  const payloadB64 = bytesToBase64Url(new TextEncoder().encode(JSON.stringify(payload)));
  const sigB64 = await signPayload(payloadB64, envCfg.sessionSecret);
  return `${payloadB64}.${sigB64}`;
}

function parseCookieValue(cookieHeader: string | null, name: string): string | null {
  if (!cookieHeader) return null;
  const parts = cookieHeader.split(';');
  for (const part of parts) {
    const eqIdx = part.indexOf('=');
    if (eqIdx === -1) continue;
    const key = part.slice(0, eqIdx).trim();
    if (key === name) {
      return part.slice(eqIdx + 1).trim();
    }
  }
  return null;
}

export async function isAdminRequest(request: Request): Promise<boolean> {
  const envCfg = await loadAuthEnv();
  if (!envCfg) return false;

  const token = parseCookieValue(request.headers.get('cookie'), SESSION_COOKIE_NAME);
  if (!token) return false;

  const dotIdx = token.indexOf('.');
  if (dotIdx <= 0) return false;

  const payloadB64 = token.slice(0, dotIdx);
  const sigB64 = token.slice(dotIdx + 1);
  if (!payloadB64 || !sigB64) return false;

  const expectedSig = await signPayload(payloadB64, envCfg.sessionSecret);
  const sigOk = await sha256Equal(sigB64, expectedSig);
  if (!sigOk) return false;

  const payloadBytes = base64UrlToBytes(payloadB64);
  if (!payloadBytes) return false;

  try {
    const parsed = JSON.parse(new TextDecoder().decode(payloadBytes)) as {
      u?: string;
      role?: string;
      exp?: number;
    };
    if (parsed.role !== 'ADMIN') return false;
    if (typeof parsed.exp !== 'number' || parsed.exp <= Date.now()) return false;
    return await sha256Equal(String(parsed.u || '').toLowerCase(), envCfg.adminUsername);
  } catch {
    return false;
  }
}

export function isHttpsRequest(request: Request): boolean {
  const proto = request.headers.get('x-forwarded-proto');
  if (proto) return proto.toLowerCase().includes('https');
  try {
    return new URL(request.url).protocol === 'https:';
  } catch {
    return true;
  }
}

export function buildAdminSessionCookie(token: string, secure: boolean): string {
  const parts = [
    `${SESSION_COOKIE_NAME}=${token}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${SESSION_MAX_AGE_SECONDS}`,
  ];
  if (secure) parts.push('Secure');
  return parts.join('; ');
}

export function buildClearSessionCookie(secure: boolean): string {
  const parts = [
    `${SESSION_COOKIE_NAME}=`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    'Max-Age=0',
  ];
  if (secure) parts.push('Secure');
  return parts.join('; ');
}
