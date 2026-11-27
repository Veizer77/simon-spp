import opnameDuplikatJson from './opname-duplikat.json';
import opnamePayloadJson from './opname-payload.json';
import type {
  AkunPeranInfo,
  AliasPetugas,
  IzinKeterangan,
  KemunculanGandaItem,
  OpnamePayload,
  PemetaanStatus,
  Peran,
  StatusStandar,
} from '@/types/simon';

export const OPNAME_DUPLIKAT: Record<string, KemunculanGandaItem[]> =
  opnameDuplikatJson as unknown as Record<string, KemunculanGandaItem[]>;

export const STORAGE_CONFIG_KEY = 'simon_spp_config_v3';
export const IDB_NAME = 'simon_spp_db_v3';
export const IDB_STORE = 'state_store';
export const UKURAN_HALAMAN = 50;
export const MAX_SNAPSHOTS = 6;

export const BULAN_ID: string[] = [
  'Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun',
  'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des',
];

export const BULAN_PANJANG: string[] = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
];

export const STATUS_STANDAR_LIST: StatusStandar[] = [
  'Diproses SPP',
  '307',
  'LOKET',
  'PHP',
  'SP BA',
  'Disurati',
  'Ditutup',
  'Bermasalah',
  'Lainnya',
];

export const STATUS_TUNTAS_SET = new Set<string>(['PHP', 'Ditutup']);

export const KODE_NON_PETUGAS = new Set<string>([
  'SELESAI',
  'LOKET',
  'DISURATI',
  'DITUTUP',
  'ERROR',
  'SP BA',
  '307',
  'ALIHMEDIA BT',
  'ALIHMEDIA SU',
]);

export const PERMOHONAN_LOKET_SET = new Set<string>([
  'PENGUKURAN DAN PEMETAAN KADASTRAL',
  'PENGEMBALIAN BATAS',
]);

export const OPNAME_PAYLOAD: OpnamePayload = opnamePayloadJson as OpnamePayload;

export const MASTER_PERMOHONAN: string[] = OPNAME_PAYLOAD.masters.PERMOHONAN;
export const MASTER_NAMA_PU: string[] = OPNAME_PAYLOAD.masters.NAMA_PU;
export const MASTER_NAMA_PG: string[] = OPNAME_PAYLOAD.masters.NAMA_PG;
export const MASTER_POSISI: string[] = OPNAME_PAYLOAD.masters.POSISI.filter(
  (p) => !/^ALIH\s*MEDIA\b/i.test(p.trim())
);
export const MASTER_KECAMATAN: string[] = OPNAME_PAYLOAD.masters.KECAMATAN;

export const AKUN_PERAN: Record<Peran, AkunPeranInfo> = {
  ADMIN: {
    username: 'admin',
    pin: 'admin123',
    nama: 'Admin',
    inisial: 'AD',
    label: 'Dashboard Admin',
    warnaDot: 'bg-emerald-400',
    deskripsi:
      'Masuk sebagai Admin untuk menambah, mengubah, menghapus berkas, impor Excel, dan mengatur sistem.',
  },
  USER: {
    username: 'user',
    pin: 'user123',
    nama: 'Pengguna',
    inisial: 'US',
    label: 'Dashboard User',
    warnaDot: 'bg-brand-blue',
    deskripsi: 'Pantau posisi dan rincian berkas OPNAME.',
  },
};

export const DEFAULT_IZIN_KETERANGAN: IzinKeterangan = {
  ADMIN: true,
  USER: true,
};

export const DEFAULT_PEMETAAN_STATUS: PemetaanStatus[] = [
  {
    kodeExcel: 'SELESAI',
    statusStandar: 'PHP',
    keterangan: 'Tuntas SPP (Pengukuran & Pemetaan Kadastral dan Pengembalian Batas ke LOKET, lainnya ke PHP)',
  },
  {
    kodeExcel: 'LOKET',
    statusStandar: 'LOKET',
    keterangan: 'LOKET (Pengukuran & Pemetaan Kadastral / Pengembalian Batas) atau PHP (jenis permohonan lain)',
  },
  {
    kodeExcel: 'DISURATI',
    statusStandar: 'Disurati',
    keterangan: 'Surat pemberitahuan/panggilan telah dikirim ke pemohon',
  },
  {
    kodeExcel: 'DITUTUP',
    statusStandar: 'Ditutup',
    keterangan: 'Berkas ditutup atau dicabut oleh pemohon',
  },
  {
    kodeExcel: 'ERROR',
    statusStandar: 'Bermasalah',
    keterangan: 'Terdapat kendala teknis batas atau gambar bidang',
  },
  {
    kodeExcel: 'SP BA',
    statusStandar: 'SP BA',
    keterangan: 'Surat Pernyataan dan Berita Acara',
  },
  {
    kodeExcel: '307',
    statusStandar: '307',
    keterangan: 'Proses selesai dari SPP sebelum ke LOKET dan PHP',
  },
];

export const DEFAULT_NAMA_PETUGAS: AliasPetugas[] = [
  { mentah: 'SOEKARNO', standar: 'SUKARNO' },
  { mentah: 'PK KARNO', standar: 'SUKARNO' },
  { mentah: 'P. HARI', standar: 'P HARI' },
  { mentah: 'SULIKAH S.', standar: 'SULIKAH' },
];

export const DEFAULT_PETUGAS_DIKENAL: string[] = MASTER_POSISI.filter(
  (p) => !KODE_NON_PETUGAS.has(p.toUpperCase())
);
