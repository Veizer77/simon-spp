import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth';
import { buildShellMeta, loadServerState } from '@/lib/server-store';

export async function GET(request: Request) {
  const auth = await requireAdmin(request);
  if (!auth.ok) return auth.response;

  const state = await loadServerState();
  const riwayatMeta = state.riwayatUnggahan.map((r) => ({
    id: r.id,
    waktu: r.waktu,
    namaFile: r.namaFile,
    pengunggah: r.pengunggah,
    jumlahValid: r.jumlahValid,
    punyaSnapshot: Array.isArray(r.daftarBerkasSnapshot) && r.daftarBerkasSnapshot.length > 0,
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
