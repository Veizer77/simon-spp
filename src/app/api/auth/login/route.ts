import { NextResponse } from 'next/server';
import { AKUN_PERAN } from '@/data/constants';
import {
  buildSessionCookieOptions,
  checkLoginRateLimit,
  createSessionToken,
  isSameOriginRequest,
  resetLoginRateLimit,
  verifyAdminCredentials,
} from '@/lib/auth';

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json(
      { ok: false, message: 'Origin permintaan tidak diizinkan.' },
      { status: 403 }
    );
  }

  const ip =
    request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    request.headers.get('x-real-ip') ||
    'local';

  const rate = checkLoginRateLimit(ip);
  if (!rate.allowed) {
    return NextResponse.json(
      {
        ok: false,
        message: `Terlalu banyak percobaan login. Coba lagi dalam ${rate.retryAfterSec} detik.`,
      },
      { status: 429 }
    );
  }

  try {
    const body = (await request.json()) as {
      username?: string;
      pin?: string;
      password?: string;
    };
    const username = String(body.username || '').trim().toLowerCase();
    const secret = String(body.pin ?? body.password ?? '').trim();

    if (!(await verifyAdminCredentials(username, secret))) {
      return NextResponse.json(
        {
          ok: false,
          message: 'Username atau password salah.',
        },
        { status: 401 }
      );
    }

    resetLoginRateLimit(ip);
    const token = await createSessionToken(username);
    const adminInfo = AKUN_PERAN.ADMIN;

    const response = NextResponse.json({
      ok: true,
      peran: 'ADMIN' as const,
      user: {
        username,
        nama: adminInfo.nama,
        inisial: adminInfo.inisial,
        label: adminInfo.label,
        warnaDot: adminInfo.warnaDot,
        deskripsi: adminInfo.deskripsi,
      },
    });

    response.cookies.set({
      ...buildSessionCookieOptions(),
      value: token,
    });

    return response;
  } catch {
    return NextResponse.json(
      { ok: false, message: 'Permintaan login tidak valid.' },
      { status: 400 }
    );
  }
}
