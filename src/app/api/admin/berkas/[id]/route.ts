import { NextResponse } from 'next/server';
import { AKUN_PERAN, BULAN_ID, MAX_SNAPSHOTS } from '@/data/constants';
import { requireAdmin } from '@/lib/auth';
import {
  evaluasiBerkasDenganAturan,
  normalisasiNamaTeks,
  tanggalHariIniISO,
} from '@/lib/berkas-engine';
import {
  loadServerState,
  logBerkasAudit,
  saveServerState,
} from '@/lib/server-store';

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin(request);
  if (!auth.ok) return auth.response;

  try {
    const { id } = await context.params;
    const payload = (await request.json()) as Record<string, unknown>;
    const state = await loadServerState({ includeSnapshots: false });
    const idx = state.daftarBerkas.findIndex((b) => b.id === id);
    if (idx === -1) {
      return NextResponse.json(
        { ok: false, message: 'Berkas tidak ditemukan.' },
        { status: 404 }
      );
    }

    const existing = state.daftarBerkas[idx];
    const ctx = {
      tabelPemetaanStatus: state.config.tabelPemetaanStatus,
      tabelNamaPetugas: state.config.tabelNamaPetugas,
      petugasDikenal: new Set(state.config.petugasDikenal),
    };

    let updated = existing;
    if (payload.mode === 'quick_posisi') {
      const posisiBaru = normalisasiNamaTeks(String(payload.posisiAsli || ''));
      const tglHariIni = tanggalHariIniISO();
      updated = evaluasiBerkasDenganAturan(
        {
          ...existing,
          posisiAsli: posisiBaru,
          tanggalPosisiISO: tglHariIni,
        },
        ctx
      );
    } else if (payload.mode === 'quick_tanggal') {
      updated = evaluasiBerkasDenganAturan(
        {
          ...existing,
          tanggalPosisiISO: String(payload.tanggalPosisiISO || '').trim(),
        },
        ctx
      );
    } else if (payload.mode === 'quick_keterangan') {
      updated = {
        ...existing,
        keterangan: String(payload.keterangan || '').trim(),
      };
    } else {
      updated = evaluasiBerkasDenganAturan(
        {
          ...existing,
          noBerkas: String(payload.noBerkas ?? existing.noBerkas),
          tahun: String(payload.tahun ?? existing.tahun),
          noBerkasUkur: String(payload.noBerkasUkur ?? existing.noBerkasUkur),
          nonUkur: String(payload.nonUkur ?? existing.nonUkur),
          nama: String(payload.nama ?? existing.nama),
          desa: String(payload.desa ?? existing.desa),
          kecamatanAsli: String(payload.kecamatanAsli ?? existing.kecamatanAsli),
          permohonan: String(payload.permohonan ?? existing.permohonan),
          namaPU: String(payload.namaPU ?? existing.namaPU),
          tglSPKISO: String(payload.tglSPKISO ?? existing.tglSPKISO),
          tglSetorPUISO: String(payload.tglSetorPUISO ?? existing.tglSetorPUISO),
          namaPG: String(payload.namaPG ?? existing.namaPG),
          korsubTematikISO: String(payload.korsubTematikISO ?? existing.korsubTematikISO),
          korsubSurveiISO: String(payload.korsubSurveiISO ?? existing.korsubSurveiISO),
          kasiISO: String(payload.kasiISO ?? existing.kasiISO),
          posisiAsli: String(payload.posisiAsli ?? existing.posisiAsli),
          tanggalPosisiISO: String(payload.tanggalPosisiISO ?? existing.tanggalPosisiISO ?? ''),
          keterangan: String(payload.keterangan ?? existing.keterangan),
        },
        ctx
      );
    }

    const nextPetugasDikenal = [...state.config.petugasDikenal];
    if (
      updated.statusStandar === 'Diproses SPP' &&
      updated.petugas !== '-' &&
      !nextPetugasDikenal.includes(updated.petugas)
    ) {
      nextPetugasDikenal.push(normalisasiNamaTeks(updated.petugas));
    }

    const nextList = state.daftarBerkas.map((b, i) => (i === idx ? updated : b));
    await saveServerState(
      {
        config: { ...state.config, petugasDikenal: nextPetugasDikenal },
        daftarBerkas: nextList,
        riwayatUnggahan: state.riwayatUnggahan,
      },
      { skipSnapshots: true }
    );

    await logBerkasAudit({
      berkasId: updated.id,
      diubahOleh: auth.session.user?.username || 'admin',
      peran: 'ADMIN',
      posisiLama: existing.posisiAsli,
      posisiBaru: updated.posisiAsli,
      statusLama: existing.statusStandar,
      statusBaru: updated.statusStandar,
      keterangan: String(payload.mode || 'edit_berkas'),
    });

    return NextResponse.json({ ok: true, berkas: updated });
  } catch (err) {
    return NextResponse.json(
      { ok: false, message: err instanceof Error ? err.message : 'Gagal memperbarui berkas.' },
      { status: 400 }
    );
  }
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin(request);
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  const state = await loadServerState();
  const target = state.daftarBerkas.find((b) => b.id === id);
  if (!target) {
    return NextResponse.json(
      { ok: false, message: 'Berkas tidak ditemukan.' },
      { status: 404 }
    );
  }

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
      namaFile: `Cadangan Sebelum Hapus (${target.berkas})`,
      pengunggah: `${AKUN_PERAN.ADMIN.nama} (Admin)`,
      jumlahValid: state.daftarBerkas.length,
      daftarBerkasSnapshot: structuredClone(state.daftarBerkas),
    },
    ...state.riwayatUnggahan,
  ].slice(0, MAX_SNAPSHOTS);

  const nextList = state.daftarBerkas.filter((b) => b.id !== id);
  await saveServerState({
    config: state.config,
    daftarBerkas: nextList,
    riwayatUnggahan: nextRiwayat,
  });

  await logBerkasAudit({
    berkasId: target.id,
    diubahOleh: auth.session.user?.username || 'admin',
    peran: 'ADMIN',
    posisiLama: target.posisiAsli,
    statusLama: target.statusStandar,
    keterangan: 'Hapus berkas',
  });

  return NextResponse.json({
    ok: true,
    deletedId: id,
    versiUnggahanAktif: state.config.versiUnggahanAktif,
  });
}
