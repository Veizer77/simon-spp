import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth';
import { evaluasiSemuaBerkas } from '@/lib/berkas-engine';
import { buildShellMeta, loadServerState, saveServerState } from '@/lib/server-store';
import type { AliasPetugas, PemetaanStatus } from '@/types/simon';

export async function GET(request: Request) {
  const auth = await requireAdmin(request);
  if (!auth.ok) return auth.response;

  const state = await loadServerState({ includeSnapshots: false });
  return NextResponse.json(
    {
      tabelPemetaanStatus: state.config.tabelPemetaanStatus,
      tabelNamaPetugas: state.config.tabelNamaPetugas,
      shellMeta: buildShellMeta(state),
    },
    { headers: { 'Cache-Control': 'no-store' } }
  );
}

export async function PUT(request: Request) {
  const auth = await requireAdmin(request);
  if (!auth.ok) return auth.response;

  try {
    const body = (await request.json()) as {
      tabelPemetaanStatus?: PemetaanStatus[];
      tabelNamaPetugas?: AliasPetugas[];
    };

    if (
      !body ||
      !Array.isArray(body.tabelPemetaanStatus) ||
      !Array.isArray(body.tabelNamaPetugas)
    ) {
      return NextResponse.json(
        { ok: false, message: 'Payload aturan tidak valid.' },
        { status: 400 }
      );
    }

    const state = await loadServerState({ includeSnapshots: false });
    const evaluated = evaluasiSemuaBerkas(state.daftarBerkas, {
      tabelPemetaanStatus: body.tabelPemetaanStatus,
      tabelNamaPetugas: body.tabelNamaPetugas,
      petugasDikenal: new Set(state.config.petugasDikenal),
    });

    const nextState = {
      config: {
        ...state.config,
        tabelPemetaanStatus: body.tabelPemetaanStatus,
        tabelNamaPetugas: body.tabelNamaPetugas,
      },
      daftarBerkas: evaluated,
      riwayatUnggahan: state.riwayatUnggahan,
    };
    await saveServerState(nextState, { skipSnapshots: true });

    return NextResponse.json({
      ok: true,
      tabelPemetaanStatus: body.tabelPemetaanStatus,
      tabelNamaPetugas: body.tabelNamaPetugas,
      shellMeta: buildShellMeta(nextState),
    });
  } catch (err) {
    return NextResponse.json(
      { ok: false, message: err instanceof Error ? err.message : 'Gagal menyimpan aturan.' },
      { status: 400 }
    );
  }
}
