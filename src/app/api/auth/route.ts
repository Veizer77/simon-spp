import { NextResponse } from 'next/server';
import { AKUN_PERAN } from '@/data/constants';
import type { Peran } from '@/types/simon';

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { username?: string; pin?: string };
    const username = String(body.username || '').trim().toLowerCase();
    const pin = String(body.pin || '').trim();

    const roleEntry = (Object.entries(AKUN_PERAN) as [Peran, (typeof AKUN_PERAN)[Peran]][]).find(
      ([, info]) => info.username === username && info.pin === pin
    );

    if (!roleEntry) {
      return NextResponse.json(
        {
          ok: false,
          message: 'ID Pengguna atau PIN salah. Periksa kredensial demo di bawah.',
        },
        { status: 401 }
      );
    }

    const [peran, info] = roleEntry;
    return NextResponse.json({
      ok: true,
      peran,
      user: {
        username: info.username,
        nama: info.nama,
        inisial: info.inisial,
        label: info.label,
        warnaDot: info.warnaDot,
        deskripsi: info.deskripsi,
      },
    });
  } catch {
    return NextResponse.json(
      { ok: false, message: 'Permintaan login tidak valid.' },
      { status: 400 }
    );
  }
}
