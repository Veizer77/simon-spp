import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth';
import { buildShellMeta, loadServerState, saveServerState } from '@/lib/server-store';

export async function GET(request: Request) {
  const auth = await requireAdmin(request);
  if (!auth.ok) return auth.response;

  const state = await loadServerState({ includeSnapshots: false });
  return NextResponse.json(
    {
      izinKeterangan: state.config.izinKeterangan,
      shellMeta: buildShellMeta(state),
    },
    { headers: { 'Cache-Control': 'no-store' } }
  );
}

export async function PATCH(request: Request) {
  const auth = await requireAdmin(request);
  if (!auth.ok) return auth.response;

  try {
    const body = (await request.json()) as { userVisible?: boolean };
    if (typeof body.userVisible !== 'boolean') {
      return NextResponse.json(
        { ok: false, message: 'Nilai userVisible harus boolean.' },
        { status: 400 }
      );
    }

    const state = await loadServerState({ includeSnapshots: false });
    const nextIzin = {
      ADMIN: true,
      USER: body.userVisible,
    };

    await saveServerState(
      {
        config: {
          ...state.config,
          izinKeterangan: nextIzin,
        },
        daftarBerkas: state.daftarBerkas,
        riwayatUnggahan: state.riwayatUnggahan,
      },
      { skipSnapshots: true }
    );

    return NextResponse.json({
      ok: true,
      izinKeterangan: nextIzin,
    });
  } catch {
    return NextResponse.json(
      { ok: false, message: 'Gagal memperbarui pengaturan kolom.' },
      { status: 400 }
    );
  }
}
