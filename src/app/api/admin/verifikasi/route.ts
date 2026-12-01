import { NextResponse } from 'next/server';
import { AKUN_PERAN, BULAN_ID, MAX_SNAPSHOTS } from '@/data/constants';
import { requireAdmin } from '@/lib/auth';
import { evaluasiSemuaBerkas, normalisasiNamaTeks } from '@/lib/berkas-engine';
import {
  buildShellMeta,
  loadServerState,
  logBerkasAudit,
  saveServerState,
} from '@/lib/server-store';
import { terapkanDrafKeDaftarUtama } from '@/lib/verifikasi-engine';
import type { DrafPerubahanItem } from '@/types/simon';

export async function POST(request: Request) {
  const auth = await requireAdmin(request);
  if (!auth.ok) return auth.response;

  try {
    const body = (await request.json()) as {
      drafMap?: Record<string, DrafPerubahanItem>;
      catatan?: string;
    };

    const drafMap = body?.drafMap;
    if (!drafMap || typeof drafMap !== 'object' || Array.isArray(drafMap)) {
      return NextResponse.json(
        { ok: false, message: 'Data draf verifikasi tidak valid.' },
        { status: 400 }
      );
    }

    const entries = Object.values(drafMap);
    if (entries.length === 0) {
      return NextResponse.json(
        { ok: false, message: 'Tidak ada draf perubahan untuk diverifikasi.' },
        { status: 400 }
      );
    }

    const state = await loadServerState();
    const ctx = {
      tabelPemetaanStatus: state.config.tabelPemetaanStatus,
      tabelNamaPetugas: state.config.tabelNamaPetugas,
      petugasDikenal: new Set(state.config.petugasDikenal),
    };

    const { nextList, upserts, deletes, ringkasan } = terapkanDrafKeDaftarUtama(
      state.daftarBerkas,
      drafMap
    );
    const evaluated = evaluasiSemuaBerkas(nextList, ctx);

    const nextPetugasDikenal = [...state.config.petugasDikenal];
    for (const u of upserts) {
      const rec = evaluated.find((b) => b.id === u.record.id);
      if (
        rec &&
        rec.statusStandar === 'Diproses SPP' &&
        rec.petugas !== '-' &&
        !nextPetugasDikenal.includes(rec.petugas)
      ) {
        nextPetugasDikenal.push(normalisasiNamaTeks(rec.petugas));
      }
    }

    const sekarang = new Date();
    const waktu = `${String(sekarang.getDate()).padStart(2, '0')} ${
      BULAN_ID[sekarang.getMonth()]
    } ${sekarang.getFullYear()}, ${String(sekarang.getHours()).padStart(2, '0')}:${String(
      sekarang.getMinutes()
    ).padStart(2, '0')} WIB`;
    const idBaru = `v-${Date.now()}`;
    const catatanBersih = String(body.catatan || '').trim();
    const namaFile = `Verifikasi Admin (${ringkasan.total} perubahan)${
      catatanBersih ? ` — ${catatanBersih}` : ''
    }`;

    const nextRiwayat = [
      {
        id: idBaru,
        waktu,
        namaFile,
        pengunggah: `${AKUN_PERAN.ADMIN.nama} (Admin)`,
        jumlahValid: evaluated.length,
        daftarBerkasSnapshot: structuredClone(evaluated),
      },
      ...state.riwayatUnggahan,
    ].slice(0, MAX_SNAPSHOTS);

    const nextState = {
      config: {
        ...state.config,
        petugasDikenal: nextPetugasDikenal,
        versiUnggahanAktif: idBaru,
      },
      daftarBerkas: evaluated,
      riwayatUnggahan: nextRiwayat,
    };

    await saveServerState(nextState);

    const actor = auth.session.user?.username || 'admin';
    for (const item of entries) {
      await logBerkasAudit({
        berkasId: item.id,
        diubahOleh: actor,
        peran: 'ADMIN',
        posisiLama: item.berkasLama?.posisiAsli ?? null,
        posisiBaru: item.berkasBaru?.posisiAsli ?? null,
        statusLama: item.berkasLama?.statusStandar ?? null,
        statusBaru: item.berkasBaru?.statusStandar ?? null,
        keterangan: `verifikasi:${item.aksi.toLowerCase()}${catatanBersih ? ` (${catatanBersih})` : ''}`,
      });
    }

    return NextResponse.json({
      ok: true,
      daftarBerkas: evaluated,
      petugasDikenal: nextPetugasDikenal,
      ringkasan,
      upserts,
      deletes,
      shellMeta: buildShellMeta(nextState),
    });
  } catch (err) {
    return NextResponse.json(
      { ok: false, message: err instanceof Error ? err.message : 'Gagal memverifikasi perubahan.' },
      { status: 400 }
    );
  }
}
