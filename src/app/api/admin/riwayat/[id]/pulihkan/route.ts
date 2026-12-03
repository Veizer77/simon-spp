import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth';
import { evaluasiSemuaBerkas } from '@/lib/berkas-engine';
import { buildShellMeta, loadServerState, saveServerState } from '@/lib/server-store';

export const maxDuration = 60;

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin(request);
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  const state = await loadServerState();
  const target = state.riwayatUnggahan.find((r) => r.id === id);
  if (
    !target ||
    !Array.isArray(target.daftarBerkasSnapshot) ||
    target.daftarBerkasSnapshot.length === 0
  ) {
    return NextResponse.json(
      { ok: false, message: 'Snapshot versi tersebut tidak ditemukan atau kosong.' },
      { status: 404 }
    );
  }

  const ctx = {
    tabelPemetaanStatus: state.config.tabelPemetaanStatus,
    tabelNamaPetugas: state.config.tabelNamaPetugas,
    petugasDikenal: new Set(state.config.petugasDikenal),
  };
  const restored = evaluasiSemuaBerkas(
    structuredClone(target.daftarBerkasSnapshot),
    ctx
  );

  const nextState = {
    config: { ...state.config, versiUnggahanAktif: target.id },
    daftarBerkas: restored,
    riwayatUnggahan: state.riwayatUnggahan,
  };
  await saveServerState(nextState);

  return NextResponse.json({
    ok: true,
    versiUnggahanAktif: target.id,
    waktu: target.waktu,
    jumlah: restored.length,
    shellMeta: buildShellMeta(nextState),
  });
}
