import { OPNAME_DUPLIKAT } from '@/data/constants';
import { OPNAME_PAYLOAD } from '@/data/opname-seed';
import { evaluasiBerkasDenganAturan, type AturanPemetaanContext } from '@/lib/berkas-engine';
import type { BerkasRecord } from '@/types/simon';

export function hidrasiDataOpname(ctx: AturanPemetaanContext): BerkasRecord[] {
  return OPNAME_PAYLOAD.records.map((r, idx) => {
    const noBerkas = r[0] || '-';
    const tahun = r[1] || '-';
    return evaluasiBerkasDenganAturan(
      {
        id: `op-${idx + 1}`,
        noBerkas,
        tahun,
        noBerkasUkur: `${noBerkas}/${tahun}`,
        nonUkur: '',
        nama: r[2] || '(Tanpa Nama)',
        desa: r[3] || '',
        kecamatanAsli: r[4] || '',
        permohonan: r[5] || '-',
        namaPU: r[6] || '',
        tglSPKISO: r[7] || '',
        tglSetorPUISO: r[8] || '',
        namaPG: r[9] || '',
        korsubTematikISO: r[10] || '',
        korsubSurveiISO: r[11] || '',
        kasiISO: r[12] || '',
        posisiAsli: r[13] || '',
        tanggalPosisiISO: r[14] || '',
        keterangan: r[15] || '',
        alihmediaSU: r[16] || '',
        catatanTahunJanggal: r[17] || '',
        catatanTanggalJanggal: r[18] || '',
        berkasGanda: Boolean(r[19]),
        catatanGanda: r[19] || '',
        kemunculanGanda: OPNAME_DUPLIKAT[`${noBerkas}/${tahun}`],
        tidakDiUnggahanTerakhir: false,
      },
      ctx
    );
  });
}
