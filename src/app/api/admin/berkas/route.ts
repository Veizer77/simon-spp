import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth';
import {
  evaluasiBerkasDenganAturan,
  normalisasiNamaTeks,
} from '@/lib/berkas-engine';
import {
  applySheetSyncMeta,
  isTwoWayAutoPushEnabled,
  syncUpsertBerkasToSheets,
} from '@/lib/google-sheets-bridge';
import {
  getCachedRingkasBerkas,
  getCachedStats,
  getVersiAktifMeta,
  loadServerState,
  logBerkasAudit,
  saveServerState,
} from '@/lib/server-store';
import type { SheetSyncStatusResult } from '@/types/simon';

export async function GET(request: Request) {
  const auth = await requireAdmin(request);
  if (!auth.ok) return auth.response;

  const state = await loadServerState({ includeSnapshots: false });
  const daftarBerkas = getCachedRingkasBerkas(state);
  const stats = getCachedStats(state);
  const versiAktifObj = getVersiAktifMeta(
    state.riwayatUnggahan,
    state.config.versiUnggahanAktif
  );

  return NextResponse.json(
    {
      daftarBerkas,
      tabelPemetaanStatus: state.config.tabelPemetaanStatus,
      tabelNamaPetugas: state.config.tabelNamaPetugas,
      petugasDikenal: state.config.petugasDikenal,
      stats,
      versiAktifObj,
    },
    { headers: { 'Cache-Control': 'no-store' } }
  );
}

export async function POST(request: Request) {
  const auth = await requireAdmin(request);
  if (!auth.ok) return auth.response;

  try {
    const payload = (await request.json()) as Record<string, unknown>;
    const noBerkas = String(payload.noBerkas || '').trim();
    const tahun = String(payload.tahun || '').trim();
    const nama = String(payload.nama || '').trim();
    if (!noBerkas || !tahun || !nama) {
      return NextResponse.json(
        { ok: false, message: 'Nomor berkas, tahun, dan nama pemohon wajib diisi.' },
        { status: 400 }
      );
    }

    const state = await loadServerState({ includeSnapshots: false });
    const ctx = {
      tabelPemetaanStatus: state.config.tabelPemetaanStatus,
      tabelNamaPetugas: state.config.tabelNamaPetugas,
      petugasDikenal: new Set(state.config.petugasDikenal),
    };

    const recordBaru = evaluasiBerkasDenganAturan(
      {
        id: `web-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        noBerkas,
        tahun,
        noBerkasUkur: String(payload.noBerkasUkur || ''),
        nonUkur: String(payload.nonUkur || ''),
        nama,
        desa: String(payload.desa || ''),
        kecamatanAsli: String(payload.kecamatanAsli || ''),
        permohonan: String(payload.permohonan || ''),
        namaPU: String(payload.namaPU || ''),
        tglSPKISO: String(payload.tglSPKISO || ''),
        tglSetorPUISO: String(payload.tglSetorPUISO || ''),
        namaPG: String(payload.namaPG || ''),
        korsubTematikISO: String(payload.korsubTematikISO || ''),
        korsubSurveiISO: String(payload.korsubSurveiISO || ''),
        kasiISO: String(payload.kasiISO || ''),
        posisiAsli: String(payload.posisiAsli || ''),
        tanggalPosisiISO: String(payload.tanggalPosisiISO || ''),
        keterangan: String(payload.keterangan || ''),
        alihmediaSU: '',
        catatanTahunJanggal: '',
        catatanTanggalJanggal: '',
        berkasGanda: false,
        catatanGanda: '',
        tidakDiUnggahanTerakhir: false,
      },
      ctx
    );

    const nextPetugasDikenal = [...state.config.petugasDikenal];
    if (
      recordBaru.statusStandar === 'Diproses SPP' &&
      recordBaru.petugas !== '-' &&
      !nextPetugasDikenal.includes(recordBaru.petugas)
    ) {
      nextPetugasDikenal.push(normalisasiNamaTeks(recordBaru.petugas));
    }

    const nextList = [recordBaru, ...state.daftarBerkas];
    await saveServerState(
      {
        config: { ...state.config, petugasDikenal: nextPetugasDikenal },
        daftarBerkas: nextList,
        riwayatUnggahan: state.riwayatUnggahan,
      },
      { skipSnapshots: true }
    );

    await logBerkasAudit({
      berkasId: recordBaru.id,
      diubahOleh: auth.session.user?.username || 'admin',
      peran: 'ADMIN',
      posisiBaru: recordBaru.posisiAsli,
      statusBaru: recordBaru.statusStandar,
      keterangan: 'Tambah berkas baru',
    });

    let sheetSync: SheetSyncStatusResult = { attempted: false, ok: true };
    let finalRecord = recordBaru;
    if (state.config.googleSheet && isTwoWayAutoPushEnabled(state.config.googleSheet)) {
      sheetSync = await syncUpsertBerkasToSheets(state.config.googleSheet, recordBaru);
      const nextGsCfg = applySheetSyncMeta(
        state.config.googleSheet,
        sheetSync,
        `Tambah ${recordBaru.berkas}`
      );
      if (sheetSync.ok && typeof sheetSync.rowExcel === 'number') {
        finalRecord = { ...recordBaru, rowExcel: sheetSync.rowExcel };
      }
      const syncedList = [finalRecord, ...state.daftarBerkas];
      await saveServerState(
        {
          config: {
            ...state.config,
            petugasDikenal: nextPetugasDikenal,
            googleSheet: nextGsCfg,
          },
          daftarBerkas: syncedList,
          riwayatUnggahan: state.riwayatUnggahan,
        },
        { skipSnapshots: true }
      );
    }

    return NextResponse.json({
      ok: true,
      berkas: finalRecord,
      petugasDikenal: nextPetugasDikenal,
      sheetSync,
    });
  } catch (err) {
    return NextResponse.json(
      { ok: false, message: err instanceof Error ? err.message : 'Gagal menambah berkas.' },
      { status: 400 }
    );
  }
}
