import { NextResponse } from 'next/server';
import { buildShellMeta, loadServerState } from '@/lib/server-store';

export async function GET() {
  const state = await loadServerState({ includeSnapshots: false });
  const riwayatMeta = state.riwayatUnggahan.map((r) => ({
    id: r.id,
    waktu: r.waktu,
    namaFile: r.namaFile,
    pengunggah: r.pengunggah,
    jumlahValid: r.jumlahValid,
    punyaSnapshot: false,
    daftarBerkasSnapshot: [],
  }));

  return NextResponse.json(
    {
      riwayatUnggahan: riwayatMeta,
      versiUnggahanAktif: state.config.versiUnggahanAktif,
      shellMeta: buildShellMeta(state),
    },
    { headers: { 'Cache-Control': 'no-store' } }
  );
}
