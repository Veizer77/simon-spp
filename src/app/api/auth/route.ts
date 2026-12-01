import { NextResponse } from 'next/server';
import { AKUN_PERAN } from '@/data/constants';
import {
  buildAdminSessionCookie,
  buildClearSessionCookie,
  createAdminSessionToken,
  isAdminRequest,
  isHttpsRequest,
  verifyAdminCredentials,
} from '@/lib/admin-auth';
import type { Peran } from '@/types/simon';

export async function GET(request: Request) {
  const authenticated = await isAdminRequest(request);
  return NextResponse.json(
    {
      authenticated,
      peran: authenticated ? ('ADMIN' as Peran) : ('USER' as Peran),
    },
    {
      headers: { 'Cache-Control': 'no-store' },
    }
  );
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { username?: string; pin?: string };
    const username = String(body.username || '');
    const pin = String(body.pin || '');

    const result = await verifyAdminCredentials(username, pin);
    if (result.status === 'misconfigured') {
      return NextResponse.json(
        {
          ok: false,
          message: 'Konfigurasi autentikasi server belum lengkap.',
        },
        { status: 503 }
      );
    }

    if (result.status !== 'ok') {
      return NextResponse.json(
        {
          ok: false,
          message: 'Username atau kata sandi salah.',
        },
        { status: 401 }
      );
    }

    const token = await createAdminSessionToken(result.username);
    if (!token) {
      return NextResponse.json(
        { ok: false, message: 'Gagal membuat sesi login.' },
        { status: 503 }
      );
    }

    const adminInfo = AKUN_PERAN.ADMIN;
    const peran: Peran = 'ADMIN';
    const response = NextResponse.json({
      ok: true,
      peran,
      user: {
        username: result.username,
        nama: adminInfo.nama,
        inisial: adminInfo.inisial,
        label: adminInfo.label,
        warnaDot: adminInfo.warnaDot,
        deskripsi: adminInfo.deskripsi,
      },
    });
    response.headers.set('Set-Cookie', buildAdminSessionCookie(token, isHttpsRequest(request)));
    response.headers.set('Cache-Control', 'no-store');
    return response;
  } catch {
    return NextResponse.json(
      { ok: false, message: 'Permintaan login tidak valid.' },
      { status: 400 }
    );
  }
}

export async function DELETE(request: Request) {
  const response = NextResponse.json({ ok: true });
  response.headers.set('Set-Cookie', buildClearSessionCookie(isHttpsRequest(request)));
  response.headers.set('Cache-Control', 'no-store');
  return response;
}
