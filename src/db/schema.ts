import {
  boolean,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
  varchar,
} from 'drizzle-orm/pg-core';

/**
 * 1. Users — Akun petugas internal ATR/BPN Jombang (SPP, LOKET, PHP, ADMIN)
 */
export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  username: varchar('username', { length: 64 }).notNull().unique(),
  pinHash: text('pin_hash').notNull(),
  nama: varchar('nama', { length: 160 }).notNull(),
  inisial: varchar('inisial', { length: 8 }).notNull(),
  role: varchar('role', { length: 24 }).notNull(), // 'SPP' | 'LOKET' | 'PHP' | 'ADMIN'
  label: varchar('label', { length: 160 }).notNull(),
  deskripsi: text('deskripsi').notNull().default(''),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

/**
 * 2. Berkas — Data utama 17 kolom OPNAME + status pemetaan & extra_data JSONB untuk ekspansi Loket/PHP
 */
export const berkas = pgTable('berkas', {
  id: varchar('id', { length: 120 }).primaryKey(),
  rowExcel: integer('row_excel'),
  noBerkas: varchar('no_berkas', { length: 64 }).notNull(),
  tahun: varchar('tahun', { length: 16 }).notNull(),
  berkas: varchar('berkas', { length: 80 }).notNull(),
  noBerkasUkur: varchar('no_berkas_ukur', { length: 120 }).notNull().default(''),
  nonUkur: varchar('non_ukur', { length: 120 }).notNull().default(''),
  nama: text('nama').notNull(),
  desa: varchar('desa', { length: 160 }).notNull().default(''),
  kecamatanAsli: varchar('kecamatan_asli', { length: 160 }).notNull().default(''),
  kecamatan: varchar('kecamatan', { length: 160 }).notNull().default('-'),
  permohonan: text('permohonan').notNull(),
  namaPU: varchar('nama_pu', { length: 160 }).notNull().default(''),
  tglSPKISO: varchar('tgl_spk_iso', { length: 32 }).notNull().default(''),
  tglSetorPUISO: varchar('tgl_setor_pu_iso', { length: 32 }).notNull().default(''),
  namaPG: varchar('nama_pg', { length: 160 }).notNull().default(''),
  korsubTematikISO: varchar('korsub_tematik_iso', { length: 32 }).notNull().default(''),
  korsubSurveiISO: varchar('korsub_survei_iso', { length: 32 }).notNull().default(''),
  kasiISO: varchar('kasi_iso', { length: 32 }).notNull().default(''),
  posisiAsli: varchar('posisi_asli', { length: 160 }).notNull().default(''),
  statusStandar: varchar('status_standar', { length: 64 }).notNull().default('Lainnya'),
  petugas: varchar('petugas', { length: 160 }).notNull().default('-'),
  tanggalPosisiISO: varchar('tanggal_posisi_iso', { length: 32 }),
  tanggalPosisiTeks: varchar('tanggal_posisi_teks', { length: 64 }).notNull().default('-'),
  keterangan: text('keterangan').notNull().default(''),
  alihmediaSU: varchar('alihmedia_su', { length: 160 }).notNull().default(''),
  tahunJanggal: boolean('tahun_janggal').notNull().default(false),
  catatanTahunJanggal: text('catatan_tahun_janggal').notNull().default(''),
  tanggalJanggal: boolean('tanggal_janggal').notNull().default(false),
  catatanTanggalJanggal: text('catatan_tanggal_janggal').notNull().default(''),
  berkasGanda: boolean('berkas_ganda').notNull().default(false),
  catatanGanda: text('catatan_ganda').notNull().default(''),
  tidakDiUnggahanTerakhir: boolean('tidak_di_unggahan_terakhir').notNull().default(false),
  tahapan: jsonb('tahapan').notNull().default([]),
  extraData: jsonb('extra_data').notNull().default({}),
  updatedBy: varchar('updated_by', { length: 64 }),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});

/**
 * 3. Berkas Riwayat — Audit trail perpindahan posisi/status antar seksi (SPP <-> LOKET <-> PHP)
 */
export const berkasRiwayat = pgTable('berkas_riwayat', {
  id: serial('id').primaryKey(),
  berkasId: varchar('berkas_id', { length: 120 }).notNull(),
  diubahOleh: varchar('diubah_oleh', { length: 120 }).notNull(),
  peran: varchar('peran', { length: 24 }).notNull(),
  posisiLama: varchar('posisi_lama', { length: 160 }),
  posisiBaru: varchar('posisi_baru', { length: 160 }),
  statusLama: varchar('status_lama', { length: 64 }),
  statusBaru: varchar('status_baru', { length: 64 }),
  keterangan: text('keterangan').notNull().default(''),
  waktu: timestamp('waktu', { withTimezone: true }).defaultNow().notNull(),
});

/**
 * 4. Pengaturan Aplikasi — Pemetaan status, alias petugas, izin kolom keterangan, dan versi aktif
 */
export const pengaturanAplikasi = pgTable('pengaturan_aplikasi', {
  key: varchar('key', { length: 120 }).primaryKey(),
  value: jsonb('value').notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});

/**
 * 5. Riwayat Snapshots — Cadangan versi impor Excel & rollback
 */
export const riwayatSnapshots = pgTable('riwayat_snapshots', {
  id: varchar('id', { length: 120 }).primaryKey(),
  waktu: varchar('waktu', { length: 120 }).notNull(),
  namaFile: text('nama_file').notNull(),
  pengunggah: varchar('pengunggah', { length: 160 }).notNull(),
  jumlahValid: integer('jumlah_valid').notNull().default(0),
  daftarBerkasSnapshot: jsonb('daftar_berkas_snapshot').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});
