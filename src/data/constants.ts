import opnameDuplikatJson from './opname-duplikat.json';
import type {
  AkunPeranInfo,
  AliasPetugas,
  IzinKeterangan,
  KemunculanGandaItem,
  PemetaanStatus,
  Peran,
  StatusStandar,
  TampilanKolomUser,
} from '@/types/simon';

export const OPNAME_DUPLIKAT: Record<string, KemunculanGandaItem[]> =
  opnameDuplikatJson as unknown as Record<string, KemunculanGandaItem[]>;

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

export const AKUN_PERAN: Record<Peran, AkunPeranInfo> = {
  ADMIN: {
    username: 'admin',
    nama: 'Admin',
    inisial: 'AD',
    label: 'Dashboard Admin',
    warnaDot: 'bg-emerald-400',
    deskripsi:
      'Masuk sebagai Admin untuk menambah, mengubah, menghapus berkas, impor Excel, dan mengatur sistem.',
  },
  USER: {
    username: 'user',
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

export const DEFAULT_TAMPILAN_KOLOM_USER: TampilanKolomUser = {
  keterangan: true,
  lamaDiPosisiTerakhir: true,
  statusStandar: true,
  tulisanAsliPosisi: true,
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
