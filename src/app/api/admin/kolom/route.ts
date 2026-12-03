import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth';
import { buildShellMeta, loadServerState, saveServerState } from '@/lib/server-store';
import { migrasiTampilanKolomUser } from '@/lib/storage';
import type { TampilanKolomUser } from '@/types/simon';

export async function GET(request: Request) {
  const auth = await requireAdmin(request);
  if (!auth.ok) return auth.response;

  const state = await loadServerState({ includeSnapshots: false });
  const tampilanKolomUser = migrasiTampilanKolomUser(
    state.config.tampilanKolomUser,
    state.config.izinKeterangan?.USER !== false
  );
  return NextResponse.json(
    {
      izinKeterangan: {
        ADMIN: true,
        USER: tampilanKolomUser.keterangan,
      },
      tampilanKolomUser,
      shellMeta: buildShellMeta(state),
    },
    { headers: { 'Cache-Control': 'no-store' } }
  );
}

export async function PATCH(request: Request) {
  const auth = await requireAdmin(request);
  if (!auth.ok) return auth.response;

  try {
    const body = (await request.json()) as {
      tampilanKolomUser?: Partial<TampilanKolomUser>;
      userVisible?: boolean;
    };
    const patch = body.tampilanKolomUser;
    const hasFieldPatch =
      Boolean(patch && typeof patch === 'object') &&
      (typeof patch?.keterangan === 'boolean' ||
        typeof patch?.lamaDiPosisiTerakhir === 'boolean' ||
        typeof patch?.statusStandar === 'boolean' ||
        typeof patch?.tulisanAsliPosisi === 'boolean');
    const hasUserVisible = typeof body.userVisible === 'boolean';

    if (!hasFieldPatch && !hasUserVisible) {
      return NextResponse.json(
        {
          ok: false,
          message: 'Minimal satu pengaturan tampilan kolom boolean harus diisi.',
        },
        { status: 400 }
      );
    }

    const state = await loadServerState({ includeSnapshots: false });
    const cur = migrasiTampilanKolomUser(
      state.config.tampilanKolomUser,
      state.config.izinKeterangan?.USER !== false
    );
    const nextTampilan: TampilanKolomUser = {
      keterangan:
        typeof patch?.keterangan === 'boolean'
          ? patch.keterangan
          : hasUserVisible
          ? Boolean(body.userVisible)
          : cur.keterangan,
      lamaDiPosisiTerakhir:
        typeof patch?.lamaDiPosisiTerakhir === 'boolean'
          ? patch.lamaDiPosisiTerakhir
          : cur.lamaDiPosisiTerakhir,
      statusStandar:
        typeof patch?.statusStandar === 'boolean' ? patch.statusStandar : cur.statusStandar,
      tulisanAsliPosisi:
        typeof patch?.tulisanAsliPosisi === 'boolean'
          ? patch.tulisanAsliPosisi
          : cur.tulisanAsliPosisi,
    };

    const nextIzin = {
      ADMIN: true,
      USER: nextTampilan.keterangan,
    };

    await saveServerState(
      {
        config: {
          ...state.config,
          izinKeterangan: nextIzin,
          tampilanKolomUser: nextTampilan,
        },
        daftarBerkas: state.daftarBerkas,
        riwayatUnggahan: state.riwayatUnggahan,
      },
      { skipSnapshots: true }
    );

    return NextResponse.json({
      ok: true,
      izinKeterangan: nextIzin,
      tampilanKolomUser: nextTampilan,
    });
  } catch {
    return NextResponse.json(
      { ok: false, message: 'Gagal memperbarui pengaturan kolom.' },
      { status: 400 }
    );
  }
}
