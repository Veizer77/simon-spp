import * as XLSX from 'xlsx';
import {
  BULAN_ID,
  BULAN_PANJANG,
  OPNAME_PAYLOAD,
  PERMOHONAN_LOKET_SET,
  STATUS_STANDAR_LIST,
  STATUS_TUNTAS_SET,
} from '@/data/constants';
import type {
  AliasPetugas,
  AnomaliJanggalTemuan,
  BerkasRecord,
  DuplikatTemuan,
  PemetaanStatus,
  PratinjauImport,
  StatistikData,
  TahapanBerkas,
} from '@/types/simon';

export interface AturanPemetaanContext {
  tabelPemetaanStatus: PemetaanStatus[];
  tabelNamaPetugas: AliasPetugas[];
  petugasDikenal: Set<string>;
}

export function adalahStatusTuntas(statusStandar: string): boolean {
  return STATUS_TUNTAS_SET.has(statusStandar);
}

export function bersihkanNilaiExcel(val: unknown): string {
  if (val === null || val === undefined) return '';
  if (typeof val === 'number') {
    if (!Number.isFinite(val)) return '';
    return Number.isInteger(val) ? String(val) : String(val);
  }
  let s = String(val).trim();
  if (/^\d+\.0+$/.test(s)) s = s.replace(/\.0+$/, '');
  return s;
}

export function normalisasiKecamatan(kecRaw: unknown): string {
  const s = bersihkanNilaiExcel(kecRaw).trim().toUpperCase().replace(/\s+/g, '');
  return s || '-';
}

export function normalisasiNamaTeks(teks: unknown): string {
  return bersihkanNilaiExcel(teks).trim().replace(/\s+/g, ' ').toUpperCase();
}

export function adalahNilaiErrorExcel(s: unknown): boolean {
  return /^#(VALUE!|REF!|N\/A|DIV\/0!|NAME\?|NULL!|NUM!)$/i.test(String(s || '').trim());
}

export function selesaikanStatusBerdasarkanPermohonan(statusDasar: string, permohonan: string): string {
  if (
    statusDasar === 'LOKET' ||
    statusDasar === 'Di Loket' ||
    statusDasar === 'PHP' ||
    statusDasar === 'Selesai' ||
    statusDasar === 'Selesai PHP'
  ) {
    const permNorm = normalisasiNamaTeks(permohonan || '');
    return PERMOHONAN_LOKET_SET.has(permNorm) ? 'LOKET' : 'PHP';
  }
  return statusDasar;
}

export function terapkanAliasPetugas(namaRaw: string, tabelNamaPetugas: AliasPetugas[]): string {
  const norm = normalisasiNamaTeks(namaRaw);
  if (!norm) return '';
  const alias = tabelNamaPetugas.find((a) => normalisasiNamaTeks(a.mentah) === norm);
  return alias ? normalisasiNamaTeks(alias.standar) : norm;
}

export function petakanPosisiKeStatus(
  posisiRaw: string,
  permohonanRaw: string | undefined,
  ctx: AturanPemetaanContext
): { statusStandar: string; petugas: string; adalahNamaPetugasBaru: boolean } {
  const asliTrim = bersihkanNilaiExcel(posisiRaw).trim();
  const norm = normalisasiNamaTeks(asliTrim);
  if (!norm) {
    return { statusStandar: 'Lainnya', petugas: '-', adalahNamaPetugasBaru: false };
  }

  const aturan = ctx.tabelPemetaanStatus.find((m) => normalisasiNamaTeks(m.kodeExcel) === norm);
  if (aturan) {
    const statusStandar =
      permohonanRaw !== undefined
        ? selesaikanStatusBerdasarkanPermohonan(aturan.statusStandar, permohonanRaw)
        : aturan.statusStandar;
    return {
      statusStandar,
      petugas: statusStandar === 'Diproses SPP' ? terapkanAliasPetugas(norm, ctx.tabelNamaPetugas) : '-',
      adalahNamaPetugasBaru: false,
    };
  }

  const petugasStandar = terapkanAliasPetugas(norm, ctx.tabelNamaPetugas);
  const sudahDikenal =
    ctx.petugasDikenal.has(norm) ||
    ctx.petugasDikenal.has(petugasStandar) ||
    ctx.tabelNamaPetugas.some(
      (a) =>
        normalisasiNamaTeks(a.mentah) === norm || normalisasiNamaTeks(a.standar) === petugasStandar
    );

  return {
    statusStandar: 'Diproses SPP',
    petugas: petugasStandar,
    adalahNamaPetugasBaru: !sudahDikenal,
  };
}

export function adalahTanggalISOValid(val: unknown): val is string {
  return typeof val === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(val);
}

export function adalahBulanTahunValid(val: unknown): val is string {
  return typeof val === 'string' && /^\d{4}-(0[1-9]|1[0-2])$/.test(val);
}

export function formatBulanTahunTeks(ym: string | null | undefined, pendek = false): string {
  if (!adalahBulanTahunValid(ym)) return '';
  const [y, m] = ym.split('-');
  const idx = Number(m) - 1;
  const nama = pendek ? BULAN_ID[idx] : BULAN_PANJANG[idx];
  return nama ? `${nama} ${y}` : ym;
}

export function normalisasiRentangBulan(dari: string, sampai: string): [string, string] {
  const d = adalahBulanTahunValid(dari) ? dari : '';
  const s = adalahBulanTahunValid(sampai) ? sampai : '';
  if (d && s && d > s) return [s, d];
  return [d, s];
}

export function formatRentangBulanTeks(dari: string, sampai: string, pendek = false): string {
  const [d, s] = normalisasiRentangBulan(dari, sampai);
  if (d && s) {
    if (d === s) return formatBulanTahunTeks(d, pendek);
    return `${formatBulanTahunTeks(d, pendek)} – ${formatBulanTahunTeks(s, pendek)}`;
  }
  if (d) return `Mulai ${formatBulanTahunTeks(d, pendek)}`;
  if (s) return `s.d. ${formatBulanTahunTeks(s, pendek)}`;
  return '';
}

export function cocokRentangBulan(
  iso: string | null | undefined,
  dari: string,
  sampai: string
): boolean {
  const [d, s] = normalisasiRentangBulan(dari, sampai);
  if (!d && !s) return true;
  if (!adalahTanggalISOValid(iso)) return false;
  const ym = iso.slice(0, 7);
  if (d && ym < d) return false;
  if (s && ym > s) return false;
  return true;
}

export function formatTanggalTeks(val: string | null | undefined): string {
  if (!val) return '-';
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(val);
  if (!m) return String(val);
  const y = Number(m[1]);
  const mo = Number(m[2]) - 1;
  const d = Number(m[3]);
  if (mo < 0 || mo > 11) return String(val);
  return `${String(d).padStart(2, '0')} ${BULAN_ID[mo]} ${y}`;
}

export function formatTanggalExport(val: string | null | undefined): string {
  if (!val) return '';
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(val);
  if (!m) return String(val);
  return `${m[3]}/${m[2]}/${m[1]}`;
}

export function tanggalHariIniISO(): string {
  const s = new Date();
  return `${s.getFullYear()}-${String(s.getMonth() + 1).padStart(2, '0')}-${String(s.getDate()).padStart(2, '0')}`;
}

export function isoKeDdMmYyyy(iso: string | null | undefined): string {
  if (!adalahTanggalISOValid(iso)) return '';
  const [y, m, d] = iso.split('-');
  return `${d}/${m}/${y}`;
}

export function parseInputTanggalFleksibel(teks: string): string {
  const s = String(teks || '').trim();
  if (!s) return '';
  let y = 0;
  let m = 0;
  let d = 0;
  let match = /^(\d{1,2})[\/\-\.](\d{1,2})[\/\-\.](\d{4})$/.exec(s);
  if (match) {
    d = Number(match[1]);
    m = Number(match[2]);
    y = Number(match[3]);
  } else {
    match = /^(\d{4})[\/\-\.](\d{1,2})[\/\-\.](\d{1,2})$/.exec(s);
    if (!match) return '';
    y = Number(match[1]);
    m = Number(match[2]);
    d = Number(match[3]);
  }
  if (y < 1900 || y > 2100 || m < 1 || m > 12 || d < 1 || d > 31) return '';
  const dt = new Date(y, m - 1, d);
  if (dt.getFullYear() !== y || dt.getMonth() !== m - 1 || dt.getDate() !== d) return '';
  return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

export function parseTanggalExcelAtauTeks(rawVal: unknown): {
  iso: string | null;
  teks: string;
  janggal: boolean;
  alasan: string;
} {
  const batasTahunMaks = new Date().getFullYear();
  if (rawVal === null || rawVal === undefined || rawVal === '') {
    return { iso: null, teks: '-', janggal: false, alasan: '' };
  }

  if (typeof rawVal === 'number' || /^\d+(\.\d+)?$/.test(String(rawVal).trim())) {
    const num = Number(rawVal);
    if (!Number.isFinite(num) || num < 36526 || num > 55153) {
      return {
        iso: null,
        teks: String(rawVal),
        janggal: true,
        alasan: `Angka tanggal Excel tidak wajar (${rawVal})`,
      };
    }
    const utcMs = Date.UTC(1899, 11, 30) + Math.floor(num) * 86400000;
    const dt = new Date(utcMs);
    const y = dt.getUTCFullYear();
    const m = String(dt.getUTCMonth() + 1).padStart(2, '0');
    const d = String(dt.getUTCDate()).padStart(2, '0');
    const iso = `${y}-${m}-${d}`;
    const janggal = y < 2015 || y > batasTahunMaks;
    return {
      iso,
      teks: formatTanggalTeks(iso),
      janggal,
      alasan: janggal ? `Tahun tanggal janggal (${y})` : '',
    };
  }

  const str = String(rawVal).trim();
  if (adalahNilaiErrorExcel(str)) {
    return { iso: null, teks: str, janggal: true, alasan: `Nilai tanggal error (${str})` };
  }

  let m = /^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/.exec(str);
  if (m) {
    const y = Number(m[1]);
    const mo = Number(m[2]);
    const d = Number(m[3]);
    if (mo >= 1 && mo <= 12 && d >= 1 && d <= 31) {
      const iso = `${String(y).padStart(4, '0')}-${String(mo).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      const janggal = y < 2015 || y > batasTahunMaks;
      return {
        iso,
        teks: formatTanggalTeks(iso),
        janggal,
        alasan: janggal ? `Tahun tanggal janggal (${y})` : '',
      };
    }
  }

  m = /^(\d{1,2})[-/](\d{1,2})[-/](\d{2,4})$/.exec(str);
  if (m) {
    const d = Number(m[1]);
    const mo = Number(m[2]);
    let y = Number(m[3]);
    if (m[3].length === 2) y += 2000;
    if (mo >= 1 && mo <= 12 && d >= 1 && d <= 31) {
      const iso = `${String(y).padStart(4, '0')}-${String(mo).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      const janggal = y < 2015 || y > batasTahunMaks;
      return {
        iso,
        teks: formatTanggalTeks(iso),
        janggal,
        alasan: janggal ? `Tahun tanggal janggal (${y})` : '',
      };
    }
  }

  const parsed = new Date(str);
  if (!isNaN(parsed.getTime())) {
    const y = parsed.getFullYear();
    const mo = String(parsed.getMonth() + 1).padStart(2, '0');
    const d = String(parsed.getDate()).padStart(2, '0');
    const iso = `${y}-${mo}-${d}`;
    const janggal = y < 2015 || y > batasTahunMaks;
    return {
      iso,
      teks: formatTanggalTeks(iso),
      janggal,
      alasan: janggal ? `Tahun tanggal janggal (${y})` : '',
    };
  }

  return { iso: null, teks: str, janggal: true, alasan: `Format tanggal tidak dikenali (${str})` };
}

export function hitungLamaHari(tanggalISO: string | null | undefined): number | null {
  if (!adalahTanggalISOValid(tanggalISO)) return null;
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(tanggalISO);
  if (!m) return null;
  const tgl = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  if (isNaN(tgl.getTime())) return null;
  const sekarang = new Date();
  const hariIni = new Date(sekarang.getFullYear(), sekarang.getMonth(), sekarang.getDate());
  return Math.floor((hariIni.getTime() - tgl.getTime()) / 86400000);
}

export function bangunTahapanDariFieldTanggal(
  rec: Partial<BerkasRecord>,
  statusStandar: string,
  petugas: string
): TahapanBerkas[] {
  const tahapan: TahapanBerkas[] = [];
  const cekTambah = (judul: string, val: string | undefined, info: string) => {
    if (!val) return;
    const isoValid = adalahTanggalISOValid(val);
    tahapan.push({
      judul,
      tanggal: isoValid ? formatTanggalTeks(val) : String(val),
      iso: isoValid ? val : '9999-99-99',
      janggal: !isoValid,
      info,
    });
  };

  cekTambah(
    'Surat Perintah Kerja (SPK)',
    rec.tglSPKISO,
    rec.namaPU ? `Petugas ukur: ${rec.namaPU}` : 'SPK diterbitkan'
  );
  cekTambah(
    'Setor Petugas Ukur (PU)',
    rec.tglSetorPUISO,
    rec.namaPG ? `PG/Entry SU: ${rec.namaPG}` : 'Hasil ukur disetor'
  );
  cekTambah('Pemeriksaan Korsub Tematik', rec.korsubTematikISO, 'Verifikasi peta tematik');
  cekTambah('Pemeriksaan Korsub Survei', rec.korsubSurveiISO, 'Verifikasi survei & pengukuran');
  cekTambah('Pemeriksaan Kasi', rec.kasiISO, 'Peninjauan / paraf Kasi');

  tahapan.sort((a, b) => (a.iso || '').localeCompare(b.iso || ''));

  const posVal = rec.tanggalPosisiISO;
  const posValid = adalahTanggalISOValid(posVal);
  tahapan.push({
    judul: `Posisi Terakhir: ${statusStandar} (${rec.posisiAsli || 'Kosong'})`,
    tanggal: posValid ? formatTanggalTeks(posVal) : posVal || '-',
    janggal: posVal ? !posValid : true,
    info:
      statusStandar === 'Diproses SPP'
        ? `Dipegang oleh ${petugas}`
        : `Status di OPNAME: ${rec.posisiAsli || '-'}`,
  });
  return tahapan;
}

export type BerkasInput = Omit<
  BerkasRecord,
  | 'berkas'
  | 'kecamatan'
  | 'statusStandar'
  | 'petugas'
  | 'tanggalPosisiTeks'
  | 'tahunJanggal'
  | 'tanggalJanggal'
  | 'tahapan'
> & {
  berkas?: string;
  kecamatan?: string;
  statusStandar?: string;
  petugas?: string;
  tanggalPosisiTeks?: string;
  tahunJanggal?: boolean;
  tanggalJanggal?: boolean;
  tahapan?: TahapanBerkas[];
};

export function evaluasiBerkasDenganAturan(
  item: BerkasInput,
  ctx: AturanPemetaanContext
): BerkasRecord {
  const hasil = petakanPosisiKeStatus(item.posisiAsli, item.permohonan || '', ctx);
  const posISO = adalahTanggalISOValid(item.tanggalPosisiISO) ? item.tanggalPosisiISO : null;
  const posTeks = posISO
    ? formatTanggalTeks(posISO)
    : item.tanggalPosisiISO || item.tanggalPosisiTeks || '-';
  const berkas = `${item.noBerkas}/${item.tahun}`;

  const batasTahunMaks = new Date().getFullYear();
  const thNum = Number(item.tahun);
  const tahunJanggal =
    !/^\d{4}$/.test(String(item.tahun || '')) || thNum < 2015 || thNum > batasTahunMaks;
  const catatanTahunJanggal = tahunJanggal
    ? item.catatanTahunJanggal || `Tahun tertulis "${item.tahun}" (${berkas}).`
    : '';

  const tanggalJanggal = Boolean(
    !posISO ||
      (item.tglSPKISO && !adalahTanggalISOValid(item.tglSPKISO)) ||
      (item.tglSetorPUISO && !adalahTanggalISOValid(item.tglSetorPUISO)) ||
      (item.korsubTematikISO && !adalahTanggalISOValid(item.korsubTematikISO)) ||
      (item.korsubSurveiISO && !adalahTanggalISOValid(item.korsubSurveiISO)) ||
      (item.kasiISO && !adalahTanggalISOValid(item.kasiISO))
  );

  const updated: BerkasRecord = {
    ...item,
    berkas,
    noBerkasUkur: item.noBerkasUkur ? normalisasiNamaTeks(item.noBerkasUkur) : '',
    nonUkur: item.nonUkur ? normalisasiNamaTeks(item.nonUkur) : '',
    kecamatan: normalisasiKecamatan(item.kecamatanAsli || item.kecamatan),
    statusStandar: hasil.statusStandar,
    petugas: hasil.petugas,
    tanggalPosisiISO: posISO,
    tanggalPosisiTeks: posTeks,
    tahunJanggal,
    catatanTahunJanggal,
    tanggalJanggal,
    catatanTanggalJanggal: tanggalJanggal
      ? item.catatanTanggalJanggal ||
        (!posISO ? 'TANGGAL POSISI kosong atau tidak valid.' : 'Ada kolom tanggal yang tidak valid.')
      : '',
    tahapan: [],
  };
  updated.tahapan = bangunTahapanDariFieldTanggal(updated, hasil.statusStandar, hasil.petugas);
  return updated;
}

export function evaluasiSemuaBerkas(
  list: BerkasRecord[],
  ctx: AturanPemetaanContext
): BerkasRecord[] {
  return list.map((b) => evaluasiBerkasDenganAturan(b, ctx));
}

export function hidrasiDataOpname(ctx: AturanPemetaanContext): BerkasRecord[] {
  return OPNAME_PAYLOAD.records.map((r, idx) => {
    return evaluasiBerkasDenganAturan(
      {
        id: `op-${idx + 1}`,
        noBerkas: r[0] || '-',
        tahun: r[1] || '-',
        noBerkasUkur: '',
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
        tidakDiUnggahanTerakhir: false,
      },
      ctx
    );
  });
}

export function hitungStatistikData(daftarBerkas: BerkasRecord[]): StatistikData {
  const total = daftarBerkas.length;
  const perStatus: Record<string, number> = {};
  STATUS_STANDAR_LIST.forEach((s) => (perStatus[s] = 0));

  let ganda = 0;
  let janggal = 0;
  let lebih14 = 0;
  let tidakDiUnggahan = 0;

  daftarBerkas.forEach((b) => {
    const st = (STATUS_STANDAR_LIST as string[]).includes(b.statusStandar)
      ? b.statusStandar
      : 'Lainnya';
    perStatus[st] += 1;
    if (b.berkasGanda) ganda += 1;
    if (b.tahunJanggal || b.tanggalJanggal) janggal += 1;
    if (b.tidakDiUnggahanTerakhir) tidakDiUnggahan += 1;
    const hari = hitungLamaHari(b.tanggalPosisiISO);
    if (hari !== null && hari > 14 && !adalahStatusTuntas(st)) lebih14 += 1;
  });

  return { total, perStatus, ganda, janggal, lebih14, tidakDiUnggahan };
}

export function formatPersen(bagian: number, total: number): string {
  if (!total) return '0%';
  const pct = (bagian / total) * 100;
  return `${pct >= 10 || pct === 0 ? Math.round(pct) : pct.toFixed(1).replace('.', ',')}%`;
}

export function gayaLencanaStatus(status: string): string {
  const map: Record<string, string> = {
    'Diproses SPP': 'bg-blue-50 text-blue-700 border-blue-200',
    LOKET: 'bg-[#4C3277]/10 text-[#4C3277] border-[#4C3277]/25',
    PHP: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    Disurati: 'bg-amber-50 text-amber-800 border-amber-200',
    Bermasalah: 'bg-rose-50 text-rose-700 border-rose-200',
    Ditutup: 'bg-slate-100 text-slate-700 border-slate-200',
    Lainnya: 'bg-purple-50 text-purple-700 border-purple-200',
  };
  return map[status] || 'bg-slate-100 text-slate-700 border-slate-200';
}

export function teksLencanaPosisi(b: BerkasRecord): string {
  if (b.statusStandar === 'Diproses SPP') {
    return b.posisiAsli || b.petugas || b.statusStandar;
  }
  if (b.statusStandar === 'Lainnya' && b.posisiAsli) {
    return `${b.statusStandar} (${b.posisiAsli})`;
  }
  return b.statusStandar;
}

export function ambilDataSesuaiKartu(
  daftarBerkas: BerkasRecord[],
  kunciKpi: string,
  subFilter = 'SEMUA'
): BerkasRecord[] {
  let basis = daftarBerkas;
  if (kunciKpi === 'SPP') {
    basis = daftarBerkas.filter((b) => b.statusStandar === 'Diproses SPP');
  } else if (kunciKpi === 'DISURATI_TUTUP') {
    basis = daftarBerkas.filter(
      (b) => b.statusStandar === 'Disurati' || b.statusStandar === 'Ditutup'
    );
  } else if (kunciKpi === 'SELESAI_GROUP') {
    basis = daftarBerkas.filter((b) => b.statusStandar === 'LOKET' || b.statusStandar === 'PHP');
  }

  if (subFilter === 'MASALAH_LAIN') {
    return basis.filter(
      (b) => b.statusStandar === 'Bermasalah' || b.statusStandar === 'Lainnya'
    );
  }
  if (subFilter === 'AKTIF') {
    return basis.filter((b) => !adalahStatusTuntas(b.statusStandar));
  }
  if (subFilter === 'LEBIH_14') {
    return basis.filter((b) => {
      const h = hitungLamaHari(b.tanggalPosisiISO);
      return h !== null && h > 14 && !adalahStatusTuntas(b.statusStandar);
    });
  }
  if (subFilter !== 'SEMUA' && (STATUS_STANDAR_LIST as string[]).includes(subFilter)) {
    return basis.filter((b) => b.statusStandar === subFilter);
  }
  return basis;
}

export function parseCsvTeks(teks: string): string[][] {
  const barisPertama = teks.split(/\r?\n/)[0] || '';
  let delimiter = ',';
  const jmlKoma = (barisPertama.match(/,/g) || []).length;
  const jmlTitikKoma = (barisPertama.match(/;/g) || []).length;
  const jmlTab = (barisPertama.match(/\t/g) || []).length;
  if (jmlTitikKoma > jmlKoma && jmlTitikKoma >= jmlTab) delimiter = ';';
  else if (jmlTab > jmlKoma && jmlTab > jmlTitikKoma) delimiter = '\t';

  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let inQuotes = false;
  const cleanText = teks.replace(/^\uFEFF/, '');
  for (let i = 0; i < cleanText.length; i++) {
    const ch = cleanText[i];
    const next = cleanText[i + 1];
    if (inQuotes) {
      if (ch === '"' && next === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
      } else if (ch === delimiter) {
        row.push(cell);
        cell = '';
      } else if (ch === '\r' && next === '\n') {
        row.push(cell);
        rows.push(row);
        row = [];
        cell = '';
        i++;
      } else if (ch === '\n' || ch === '\r') {
        row.push(cell);
        rows.push(row);
        row = [];
        cell = '';
      } else {
        cell += ch;
      }
    }
  }
  if (cell.length > 0 || row.length > 0) {
    row.push(cell);
    rows.push(row);
  }
  return rows;
}

export type AnalisisSheetResult =
  | {
      ok: false;
      namaFile: string;
      alasan: string;
      headerDitemukan: string[];
    }
  | {
      ok: true;
      pratinjau: PratinjauImport;
    };

export function analisisMatrixSheet(
  matrix: unknown[][],
  namaFile: string,
  daftarBerkasLama: BerkasRecord[],
  ctx: AturanPemetaanContext
): AnalisisSheetResult {
  if (!Array.isArray(matrix) || matrix.length < 2) {
    return {
      ok: false,
      namaFile,
      alasan: 'File tidak memiliki baris data (minimal 1 header dan 1 baris data).',
      headerDitemukan: [],
    };
  }

  let headerIdx = 0;
  for (let i = 0; i < Math.min(5, matrix.length); i++) {
    const calon = (matrix[i] || []).map((c) => normalisasiNamaTeks(c));
    if (
      (calon.includes('NO BERKAS') && calon.includes('TAHUN')) ||
      (calon.includes('BERKAS') && calon.includes('POSISI'))
    ) {
      headerIdx = i;
      break;
    }
  }

  const headerRaw = (matrix[headerIdx] || []).map((h) => String(h || '').trim());
  const headerNorm = headerRaw.map((h) => normalisasiNamaTeks(h));
  const subHeaderNorm = (matrix[headerIdx + 1] || []).map((h) => normalisasiNamaTeks(h));
  const idxBerkasUtama = headerNorm.indexOf('BERKAS');
  const idxNamaUtama =
    headerNorm.indexOf('NAMA PEMOHON') !== -1
      ? headerNorm.indexOf('NAMA PEMOHON')
      : headerNorm.indexOf('NAMA');
  const adalahSubHeader =
    Boolean(matrix[headerIdx + 1]) &&
    (subHeaderNorm.includes('UKUR') ||
      subHeaderNorm.includes('NON UKUR') ||
      subHeaderNorm.includes('NO BERKAS UKUR')) &&
    (idxBerkasUtama === -1 || !subHeaderNorm[idxBerkasUtama]) &&
    (idxNamaUtama === -1 || !subHeaderNorm[idxNamaUtama]);

  const cariKolom = (kandidatList: string[], hindariSubUkur = false) => {
    for (const k of kandidatList) {
      const target = normalisasiNamaTeks(k);
      for (let idx = 0; idx < headerNorm.length; idx++) {
        if (headerNorm[idx] !== target) continue;
        if (
          hindariSubUkur &&
          adalahSubHeader &&
          (subHeaderNorm[idx] === 'UKUR' || subHeaderNorm[idx] === 'NON UKUR')
        ) {
          continue;
        }
        return idx;
      }
    }
    return -1;
  };
  const cariSubKolom = (kandidatList: string[]) => {
    if (!adalahSubHeader) return -1;
    for (const k of kandidatList) {
      const idx = subHeaderNorm.indexOf(normalisasiNamaTeks(k));
      if (idx !== -1) return idx;
    }
    return -1;
  };

  const noBerkasUkurLangsung = cariKolom([
    'NO BERKAS UKUR',
    'NO. BERKAS UKUR',
    'NO BERKAS UKUR DAN NON UKUR',
    'NO BERKAS UKUR / NON UKUR',
  ]);
  const nonUkurLangsung = cariKolom(['NON UKUR', 'NO BERKAS NON UKUR', 'NO. BERKAS NON UKUR']);

  const colIdx = {
    berkas: cariKolom(['BERKAS']),
    noBerkasUkur:
      noBerkasUkurLangsung !== -1
        ? noBerkasUkurLangsung
        : cariSubKolom(['UKUR', 'NO BERKAS UKUR', 'NO. BERKAS UKUR']),
    nonUkur:
      nonUkurLangsung !== -1
        ? nonUkurLangsung
        : cariSubKolom(['NON UKUR', 'NO BERKAS NON UKUR', 'NO. BERKAS NON UKUR']),
    noBerkas: cariKolom(['NO BERKAS'], true),
    tahun: cariKolom(['TAHUN']),
    nama: cariKolom(['NAMA', 'NAMA PEMOHON']),
    permohonan: cariKolom(['PERMOHONAN', 'JENIS PERMOHONAN']),
    posisi: cariKolom(['Posisi', 'POSISI']),
    tanggalPosisi: cariKolom(['TANGGAL POSISI', 'TGL POSISI']),
    desa: cariKolom(['DESA', 'KELURAHAN']),
    kecamatan: cariKolom(['KECAMATAN', 'KEC']),
    keterangan: cariKolom([
      'KENDALA/ KETERANGAN',
      'KENDALA / KETERANGAN',
      'KETERANGAN',
      'KENDALA',
    ]),
    namaPU: cariKolom(['Nama PU', 'NAMA PU']),
    tglSPK: cariKolom(['Tanggal SPK', 'TGL SPK']),
    tglSetorPU: cariKolom(['TGL Setor PU', 'Tanggal Setor PU']),
    namaPG: cariKolom(['Nama PG dan Entry SU', 'Nama PG']),
    korsubTematik: cariKolom(['Korsub Tematik']),
    korsubSurvei: cariKolom(['Korsub Survei']),
    kasi: cariKolom(['Kasi']),
    alihmediaSU: cariKolom(['ALIHMEDIA SU']),
  };

  const hilang: string[] = [];
  const adaBerkasGabung = colIdx.berkas !== -1;
  if (!adaBerkasGabung && colIdx.noBerkas === -1) hilang.push('BERKAS / NO BERKAS');
  if (!adaBerkasGabung && colIdx.tahun === -1) hilang.push('TAHUN');
  if (colIdx.nama === -1) hilang.push('NAMA PEMOHON');
  if (colIdx.permohonan === -1) hilang.push('JENIS PERMOHONAN');
  if (colIdx.posisi === -1) hilang.push('Posisi');
  if (colIdx.tanggalPosisi === -1) hilang.push('TANGGAL POSISI');

  if (hilang.length > 0) {
    return {
      ok: false,
      namaFile,
      alasan: `Kolom wajib berikut tidak ditemukan pada header: ${hilang.join(', ')}.`,
      headerDitemukan: headerRaw.filter(Boolean),
    };
  }

  const batasTahunMaks = new Date().getFullYear();
  let barisKosongDilewati = 0;
  let barisErrorDilewati = 0;
  const petaBerkas = new Map<string, { terpilih: BerkasRecord; kemunculan: BerkasRecord[] }>();
  const daftarDuplikat: DuplikatTemuan[] = [];
  const namaBaruMap = new Map<string, number>();
  const daftarAnomaliJanggal: AnomaliJanggalTemuan[] = [];

  const dataStartIdx = adalahSubHeader ? headerIdx + 2 : headerIdx + 1;
  for (let r = dataStartIdx; r < matrix.length; r++) {
    const row = matrix[r] || [];
    if (!row.some((cell) => String(cell ?? '').trim() !== '')) {
      barisKosongDilewati++;
      continue;
    }

    let noBerkasRaw = colIdx.noBerkas !== -1 ? bersihkanNilaiExcel(row[colIdx.noBerkas]) : '';
    let tahunRaw = colIdx.tahun !== -1 ? bersihkanNilaiExcel(row[colIdx.tahun]) : '';
    if ((!noBerkasRaw || !tahunRaw) && colIdx.berkas !== -1) {
      const berkasRaw = bersihkanNilaiExcel(row[colIdx.berkas]);
      if (adalahNilaiErrorExcel(berkasRaw)) {
        barisErrorDilewati++;
        continue;
      }
      if (berkasRaw.includes('/')) {
        const parts = berkasRaw.split('/');
        if (!noBerkasRaw) noBerkasRaw = parts[0].trim();
        if (!tahunRaw) tahunRaw = parts.slice(1).join('/').trim();
      } else if (berkasRaw && !noBerkasRaw) {
        noBerkasRaw = berkasRaw;
      }
    }
    const namaRaw = bersihkanNilaiExcel(row[colIdx.nama]);
    const permRaw = bersihkanNilaiExcel(row[colIdx.permohonan]);
    const posisiRaw = bersihkanNilaiExcel(row[colIdx.posisi]);

    if (
      adalahNilaiErrorExcel(noBerkasRaw) ||
      adalahNilaiErrorExcel(tahunRaw) ||
      adalahNilaiErrorExcel(namaRaw) ||
      adalahNilaiErrorExcel(posisiRaw)
    ) {
      barisErrorDilewati++;
      continue;
    }
    if (!noBerkasRaw && !namaRaw) {
      barisKosongDilewati++;
      continue;
    }

    const noBerkas = noBerkasRaw || '-';
    const tahun = tahunRaw || '-';
    const kunci = `${noBerkas}/${tahun}`;
    const tahunNum = Number(tahun);
    const tahunJanggal = !/^\d{4}$/.test(tahun) || tahunNum < 2015 || tahunNum > batasTahunMaks;
    const catatanTahunJanggal = tahunJanggal
      ? `Tahun tertulis "${tahun}" (${kunci}). Tetap diimpor dengan tanda.`
      : '';

    const parseColTgl = (idx: number) =>
      idx !== -1
        ? parseTanggalExcelAtauTeks(row[idx])
        : { iso: null, teks: '', janggal: false, alasan: '' };
    const tglSPK = parseColTgl(colIdx.tglSPK);
    const tglSetor = parseColTgl(colIdx.tglSetorPU);
    const tglKT = parseColTgl(colIdx.korsubTematik);
    const tglKS = parseColTgl(colIdx.korsubSurvei);
    const tglKasi = parseColTgl(colIdx.kasi);
    const tglPosisi = parseColTgl(colIdx.tanggalPosisi);

    const pemetaan = petakanPosisiKeStatus(posisiRaw, undefined, ctx);
    if (pemetaan.adalahNamaPetugasBaru) {
      const normPosisi = normalisasiNamaTeks(posisiRaw);
      namaBaruMap.set(normPosisi, (namaBaruMap.get(normPosisi) || 0) + 1);
    }

    const catTanggalJanggal: string[] = [];
    if (tglSPK.janggal) catTanggalJanggal.push(`Tanggal SPK: ${tglSPK.alasan}`);
    if (tglSetor.janggal) catTanggalJanggal.push(`TGL Setor PU: ${tglSetor.alasan}`);
    if (tglKT.janggal) catTanggalJanggal.push(`Korsub Tematik: ${tglKT.alasan}`);
    if (tglKS.janggal) catTanggalJanggal.push(`Korsub Survei: ${tglKS.alasan}`);
    if (tglKasi.janggal) catTanggalJanggal.push(`Kasi: ${tglKasi.alasan}`);
    if (tglPosisi.janggal) catTanggalJanggal.push(`TANGGAL POSISI: ${tglPosisi.alasan}`);
    else if (!tglPosisi.iso) catTanggalJanggal.push('TANGGAL POSISI kosong');

    const kecAsli = colIdx.kecamatan !== -1 ? bersihkanNilaiExcel(row[colIdx.kecamatan]) : '';
    const record = evaluasiBerkasDenganAturan(
      {
        id: `imp-${r}-${noBerkas}-${tahun}`,
        rowExcel: r + 1,
        noBerkas,
        tahun,
        noBerkasUkur:
          colIdx.noBerkasUkur !== -1 ? normalisasiNamaTeks(row[colIdx.noBerkasUkur]) : '',
        nonUkur: colIdx.nonUkur !== -1 ? normalisasiNamaTeks(row[colIdx.nonUkur]) : '',
        nama: namaRaw || '(Tanpa Nama)',
        desa: colIdx.desa !== -1 ? bersihkanNilaiExcel(row[colIdx.desa]) : '',
        kecamatanAsli: kecAsli,
        permohonan: permRaw ? normalisasiNamaTeks(permRaw) : '-',
        namaPU: colIdx.namaPU !== -1 ? normalisasiNamaTeks(row[colIdx.namaPU]) : '',
        tglSPKISO: tglSPK.iso || (tglSPK.janggal ? tglSPK.teks : ''),
        tglSetorPUISO: tglSetor.iso || (tglSetor.janggal ? tglSetor.teks : ''),
        namaPG: colIdx.namaPG !== -1 ? normalisasiNamaTeks(row[colIdx.namaPG]) : '',
        korsubTematikISO: tglKT.iso || (tglKT.janggal ? tglKT.teks : ''),
        korsubSurveiISO: tglKS.iso || (tglKS.janggal ? tglKS.teks : ''),
        kasiISO: tglKasi.iso || (tglKasi.janggal ? tglKasi.teks : ''),
        posisiAsli: posisiRaw,
        tanggalPosisiISO: tglPosisi.iso || (tglPosisi.janggal ? tglPosisi.teks : ''),
        keterangan: colIdx.keterangan !== -1 ? bersihkanNilaiExcel(row[colIdx.keterangan]) : '',
        alihmediaSU:
          colIdx.alihmediaSU !== -1 ? normalisasiNamaTeks(row[colIdx.alihmediaSU]) : '',
        catatanTahunJanggal,
        catatanTanggalJanggal: catTanggalJanggal.join(' • '),
        berkasGanda: false,
        catatanGanda: '',
        tidakDiUnggahanTerakhir: false,
      },
      ctx
    );

    if (record.tahunJanggal || record.tanggalJanggal) {
      daftarAnomaliJanggal.push({
        kunci,
        baris: r + 1,
        alasan: [catatanTahunJanggal, record.catatanTanggalJanggal].filter(Boolean).join(' | '),
      });
    }

    if (!petaBerkas.has(kunci)) {
      petaBerkas.set(kunci, { terpilih: record, kemunculan: [record] });
    } else {
      const grup = petaBerkas.get(kunci)!;
      grup.kemunculan.push(record);
      const isoBaru = record.tanggalPosisiISO || '';
      const isoLama = grup.terpilih.tanggalPosisiISO || '';
      if (isoBaru >= isoLama) grup.terpilih = record;
    }
  }

  const hasilBerkas: BerkasRecord[] = [];
  const kunciBaruSet = new Set<string>();
  for (const [kunci, grup] of Array.from(petaBerkas.entries())) {
    kunciBaruSet.add(kunci);
    const rec = grup.terpilih;
    if (grup.kemunculan.length > 1) {
      rec.berkasGanda = true;
      const ringkasMuncul = grup.kemunculan
        .map((m) => `Baris ${m.rowExcel} (${m.tanggalPosisiTeks}, Posisi: ${m.posisiAsli || '-'})`)
        .join('; ');
      rec.catatanGanda = `Muncul ${grup.kemunculan.length}x: ${ringkasMuncul}. Dipilih Baris ${rec.rowExcel} (${rec.tanggalPosisiTeks}).`;
      daftarDuplikat.push({
        kunci,
        jumlah: grup.kemunculan.length,
        terpilihBaris: rec.rowExcel || 0,
        detail: ringkasMuncul,
      });
    }
    hasilBerkas.push(rec);
  }

  const berkasHilang: BerkasRecord[] = [];
  daftarBerkasLama.forEach((bLama) => {
    const k = `${bLama.noBerkas}/${bLama.tahun}`;
    if (!kunciBaruSet.has(k)) {
      const salinan: BerkasRecord = structuredClone(bLama);
      salinan.tidakDiUnggahanTerakhir = true;
      hasilBerkas.push(salinan);
      berkasHilang.push(salinan);
    }
  });

  return {
    ok: true,
    pratinjau: {
      namaFile,
      jumlahValidBaru: petaBerkas.size,
      totalSetelahGabungHilang: hasilBerkas.length,
      barisKosongDilewati,
      barisErrorDilewati,
      daftarDuplikat,
      namaBaruList: Array.from(namaBaruMap.entries()).sort((a, b) => b[1] - a[1]),
      daftarAnomaliJanggal,
      berkasHilangCount: berkasHilang.length,
      hasilBerkas,
    },
  };
}

export function amanSelCsv(val: unknown): string {
  let s = String(val ?? '');
  if (/^[=+\-@]/.test(s)) s = "'" + s;
  return `"${s.replace(/"/g, '""')}"`;
}

export function eksporKeExcelOpname(data: BerkasRecord[], bolehLihatKet: boolean): number {
  const headerRow1 = [
    'BERKAS',
    'No. Berkas',
    '',
    'NAMA PEMOHON',
    'DESA',
    'KECAMATAN',
    'JENIS PERMOHONAN',
    'Nama PU',
    'Tanggal SPK',
    'TGL Setor PU',
    'Nama PG dan Entry SU',
    'Korsub Tematik',
    'Korsub Survei',
    'Kasi',
    'Posisi',
    'TANGGAL POSISI',
  ];
  if (bolehLihatKet) headerRow1.push('KETERANGAN');

  const headerRow2 = ['', 'Ukur', 'Non Ukur', ...Array(headerRow1.length - 3).fill('')];

  const aoaRows = data.map((b) => {
    const row = [
      b.berkas,
      b.noBerkasUkur || '',
      b.nonUkur || '',
      b.nama,
      b.desa || '',
      b.kecamatan === '-' ? '' : b.kecamatan,
      b.permohonan === '-' ? '' : b.permohonan,
      b.namaPU || '',
      formatTanggalExport(b.tglSPKISO),
      formatTanggalExport(b.tglSetorPUISO),
      b.namaPG || '',
      formatTanggalExport(b.korsubTematikISO),
      formatTanggalExport(b.korsubSurveiISO),
      formatTanggalExport(b.kasiISO),
      b.posisiAsli || '',
      formatTanggalExport(b.tanggalPosisiISO),
    ];
    if (bolehLihatKet) row.push(b.keterangan || '');
    return row;
  });

  const ws = XLSX.utils.aoa_to_sheet([headerRow1, headerRow2, ...aoaRows]);
  const merges: XLSX.Range[] = [
    { s: { r: 0, c: 0 }, e: { r: 1, c: 0 } },
    { s: { r: 0, c: 1 }, e: { r: 0, c: 2 } },
  ];
  for (let c = 3; c < headerRow1.length; c++) {
    merges.push({ s: { r: 0, c }, e: { r: 1, c } });
  }
  ws['!merges'] = merges;

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'OPNAME');
  XLSX.writeFile(wb, 'Opname_Berkas_SP_2026_Update.xlsx');
  return data.length;
}
