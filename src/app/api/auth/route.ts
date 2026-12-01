import { NextResponse } from 'next/server';
import { AKUN_PERAN } from '@/data/constants';
import type { Peran } from '@/types/simon';

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { username?: string; pin?: string };
    const username = String(body.username || '').trim().toLowerCase();
    const pin = String(body.pin || '').trim();

    const adminInfo = AKUN_PERAN.ADMIN;
    if (username !== adminInfo.username || pin !== adminInfo.pin) {
      return NextResponse.json(
        {
          ok: false,
          message: 'ID Admin atau PIN salah. Periksa kredensial demo di bawah.',
        },
        { status: 401 }
      );
    }

    const peran: Peran = 'ADMIN';
    return NextResponse.json({
      ok: true,
      peran,
      user: {
        username: adminInfo.username,
        nama: adminInfo.nama,
        inisial: adminInfo.inisial,
        label: adminInfo.label,
        warnaDot: adminInfo.warnaDot,
        deskripsi: adminInfo.deskripsi,
      },
    });
  } catch {
    return NextResponse.json(
      { ok: false, message: 'Permintaan login tidak valid.' },
      { status: 400 }
    );
  }
}
