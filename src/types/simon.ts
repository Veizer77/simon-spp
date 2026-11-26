export type Peran = 'SPP' | 'LOKET' | 'PHP';

export type StatusStandar =
  | 'Diproses SPP'
  | 'LOKET'
  | 'PHP'
  | 'Disurati'
  | 'Ditutup'
  | 'Bermasalah'
  | 'Lainnya';

export type HalamanAktif = 'pantau' | 'kelola' | 'unggah' | 'riwayat' | 'atur' | 'kolom';
export type ModeKolom = 'ringkas' | 'opname';
export type KelolaTab = 'ALL' | 'AKTIF' | 'LEBIH_14' | 'JANGGAL';
export type RentangGrafik = '6B' | 'ALL';

export interface TahapanBerkas {
  judul: string;
  tanggal: string;
  iso?: string;
  janggal: boolean;
  info: string;
}

export interface BerkasRecord {
  id: string;
  rowExcel?: number;
  noBerkas: string;
  tahun: string;
  berkas: string;
  noBerkasUkur: string;
  nonUkur: string;
  nama: string;
  desa: string;
  kecamatanAsli: string;
  kecamatan: string;
  permohonan: string;
  namaPU: string;
  tglSPKISO: string;
  tglSetorPUISO: string;
  namaPG: string;
  korsubTematikISO: string;
  korsubSurveiISO: string;
  kasiISO: string;
  posisiAsli: string;
  statusStandar: StatusStandar | string;
  petugas: string;
  tanggalPosisiISO: string | null;
  tanggalPosisiTeks: string;
  keterangan: string;
  alihmediaSU: string;
  tahunJanggal: boolean;
  catatanTahunJanggal: string;
  tanggalJanggal: boolean;
  catatanTanggalJanggal: string;
  berkasGanda: boolean;
  catatanGanda: string;
  tidakDiUnggahanTerakhir: boolean;
  tahapan: TahapanBerkas[];
}

export interface PemetaanStatus {
  kodeExcel: string;
  statusStandar: StatusStandar | string;
  keterangan: string;
}

export interface AliasPetugas {
  mentah: string;
  standar: string;
}

export interface IzinKeterangan {
  SPP: boolean;
  LOKET: boolean;
  PHP: boolean;
}

export interface RiwayatUnggahanItem {
  id: string;
  waktu: string;
  namaFile: string;
  pengunggah: string;
  jumlahValid: number;
  daftarBerkasSnapshot: BerkasRecord[];
}

export interface OpnamePayload {
  masters: {
    PERMOHONAN: string[];
    NAMA_PU: string[];
    NAMA_PG: string[];
    POSISI: string[];
    KECAMATAN: string[];
  };
  records: string[][];
}

export interface DuplikatTemuan {
  kunci: string;
  jumlah: number;
  terpilihBaris: number;
  detail: string;
}

export interface AnomaliJanggalTemuan {
  kunci: string;
  baris: number;
  alasan: string;
}

export interface PratinjauImport {
  namaFile: string;
  jumlahValidBaru: number;
  totalSetelahGabungHilang: number;
  barisKosongDilewati: number;
  barisErrorDilewati: number;
  daftarDuplikat: DuplikatTemuan[];
  namaBaruList: [string, number][];
  daftarAnomaliJanggal: AnomaliJanggalTemuan[];
  berkasHilangCount: number;
  hasilBerkas: BerkasRecord[];
}

export interface StatistikData {
  total: number;
  perStatus: Record<string, number>;
  ganda: number;
  janggal: number;
  lebih14: number;
  tidakDiUnggahan: number;
}

export interface AkunPeranInfo {
  username: string;
  pin: string;
  nama: string;
  inisial: string;
  label: string;
  warnaDot: string;
  deskripsi: string;
}

export interface SimonConfig {
  izinKeterangan: IzinKeterangan;
  tabelPemetaanStatus: PemetaanStatus[];
  tabelNamaPetugas: AliasPetugas[];
  petugasDikenal: string[];
  versiUnggahanAktif: string;
}

export interface PersistedAppState {
  config: SimonConfig;
  daftarBerkas: BerkasRecord[];
  riwayatUnggahan: RiwayatUnggahanItem[];
}
