import { NextResponse } from 'next/server';
import { AKUN_PERAN, BULAN_ID, MAX_SNAPSHOTS } from '@/data/constants';
import { requireAdmin } from '@/lib/auth';
import {
  buildShellMeta,
  loadServerState,
  saveSnapshotsAndConfig,
} from '@/lib/server-store';

export const maxDuration = 60;

export async function POST(request: Request) {
  const auth = await requireAdmin(request);
  if (!auth.ok) return auth.response;

  const state = await loadServerState();
  const sekarang = new Date();
  const waktu = `${String(sekarang.getDate()).padStart(2, '0')} ${
    BULAN_ID[sekarang.getMonth()]
  } ${sekarang.getFullYear()}, ${String(sekarang.getHours()).padStart(2, '0')}:${String(
    sekarang.getMinutes()
  ).padStart(2, '0')} WIB`;
  const idBaru = `v-${Date.now()}`;

  const nextRiwayat = [
    {
      id: idBaru,
      waktu,
      namaFile: 'Simpan Cadangan Manual (Dashboard Admin)',
      pengunggah: `${AKUN_PERAN.ADMIN.nama} (Admin)`,
      jumlahValid: state.daftarBerkas.length,
      daftarBerkasSnapshot: structuredClone(state.daftarBerkas),
    },
    ...state.riwayatUnggahan,
  ].slice(0, MAX_SNAPSHOTS);

  const nextConfig = { ...state.config, versiUnggahanAktif: idBaru };
  const nextState = {
    config: nextConfig,
    daftarBerkas: state.daftarBerkas,
    riwayatUnggahan: nextRiwayat,
  };
  await saveSnapshotsAndConfig(state, nextConfig, nextRiwayat);

  return NextResponse.json({
    ok: true,
    versiUnggahanAktif: idBaru,
    shellMeta: buildShellMeta(nextState),
  });
}
