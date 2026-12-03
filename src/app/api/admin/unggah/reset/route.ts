import { NextResponse } from 'next/server';
import {
  DEFAULT_NAMA_PETUGAS,
  DEFAULT_PEMETAAN_STATUS,
} from '@/data/constants';
import { DEFAULT_PETUGAS_DIKENAL } from '@/data/opname-seed';
import { requireAdmin } from '@/lib/auth';
import { hidrasiDataOpname } from '@/lib/opname-seed-loader';
import { buildShellMeta, loadServerState, saveServerState } from '@/lib/server-store';
import type { RiwayatUnggahanItem } from '@/types/simon';

export const maxDuration = 60;

export async function POST(request: Request) {
  const auth = await requireAdmin(request);
  if (!auth.ok) return auth.response;

  const state = await loadServerState();
  const nextPemetaan = structuredClone(DEFAULT_PEMETAAN_STATUS);
  const nextAlias = structuredClone(DEFAULT_NAMA_PETUGAS);
  const nextDikenal = [...DEFAULT_PETUGAS_DIKENAL];
  const nextBerkas = hidrasiDataOpname({
    tabelPemetaanStatus: nextPemetaan,
    tabelNamaPetugas: nextAlias,
    petugasDikenal: new Set(nextDikenal),
  });

  const nextRiwayat: RiwayatUnggahanItem[] = [
    {
      id: 'opname-bawaan',
      waktu: 'Data Awal Sheet OPNAME',
      namaFile: 'Opname Berkas SP 2026.xlsx (Sheet OPNAME)',
      pengunggah: 'Data Bawaan Excel',
      jumlahValid: nextBerkas.length,
      daftarBerkasSnapshot: structuredClone(nextBerkas),
    },
  ];

  const nextState = {
    config: {
      ...state.config,
      tabelPemetaanStatus: nextPemetaan,
      tabelNamaPetugas: nextAlias,
      petugasDikenal: nextDikenal,
      versiUnggahanAktif: 'opname-bawaan',
    },
    daftarBerkas: nextBerkas,
    riwayatUnggahan: nextRiwayat,
  };
  await saveServerState(nextState);

  return NextResponse.json({
    ok: true,
    jumlah: nextBerkas.length,
    versiUnggahanAktif: 'opname-bawaan',
    shellMeta: buildShellMeta(nextState),
  });
}
