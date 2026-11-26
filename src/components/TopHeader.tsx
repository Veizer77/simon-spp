'use client';

import React from 'react';
import SimonLogoMark from '@/components/SimonLogoMark';
import type { HalamanAktif, Peran, RiwayatUnggahanItem, StatistikData } from '@/types/simon';

interface TopHeaderProps {
  peran: Peran;
  halamanAktif: HalamanAktif;
  jumlahBerkas: number;
  versiAktifObj?: RiwayatUnggahanItem;
  kataKunci: string;
  stats: StatistikData;
  anomaliOpen: boolean;
  quickSearchRef: React.RefObject<HTMLInputElement | null>;
  onOpenMobileSidebar: () => void;
  onQuickSearchChange: (val: string) => void;
  onToggleAnomali: () => void;
  onSelectKondisiAnomali: (kode: string) => void;
  onTambahBerkas: () => void;
}

const JUDUL_MAP: Record<HalamanAktif, string> = {
  pantau: 'Pantau Berkas SPP',
  kelola: 'Kelola Berkas SPP',
  unggah: 'Impor Rekap Excel',
  riwayat: 'Riwayat Versi',
  atur: 'Atur Status & Nama',
  kolom: 'Tampilan Kolom',
};

export default function TopHeader({
  peran,
  halamanAktif,
  jumlahBerkas,
  versiAktifObj,
  kataKunci,
  stats,
  anomaliOpen,
  quickSearchRef,
  onOpenMobileSidebar,
  onQuickSearchChange,
  onToggleAnomali,
  onSelectKondisiAnomali,
  onTambahBerkas,
}: TopHeaderProps) {
  const jmlStr = jumlahBerkas.toLocaleString('id-ID');
  const isBawaan = !versiAktifObj || versiAktifObj.id === 'opname-bawaan';
  const badgeTitle = isBawaan
    ? 'Data bawaan dari E:\\PROJECT MAGANG ATRBPN\\WEB APPLICATION\\Opname Berkas SP 2026.xlsx (Sheet OPNAME)'
    : `${versiAktifObj.namaFile} (${versiAktifObj.waktu})`;
  const badgeLabel = isBawaan
    ? `OPNAME 2026 • ${jmlStr} Berkas`
    : `${String(versiAktifObj.waktu || '').split(',')[0] || versiAktifObj.waktu} • ${jmlStr} Berkas`;

  const totalAnomali = stats.ganda + stats.janggal + stats.lebih14 + stats.tidakDiUnggahan;
  const anomaliItems = [
    {
      kode: 'LEBIH_14_HARI',
      judul: `${stats.lebih14.toLocaleString('id-ID')} berkas tertahan > 14 hari`,
      sub: 'Berkas aktif belum selesai/ditutup sejak TANGGAL POSISI',
    },
    {
      kode: 'BERKAS_GANDA',
      judul: `${stats.ganda.toLocaleString('id-ID')} berkas ganda dirapikan`,
      sub: 'Diambil dari tanggal posisi terbaru / baris terbawah',
    },
    {
      kode: 'DATA_JANGGAL',
      judul: `${stats.janggal.toLocaleString('id-ID')} berkas tahun / tanggal janggal`,
      sub: 'Tetap ditampilkan dengan penanda khusus',
    },
    {
      kode: 'TIDAK_DI_UNGGAHAN',
      judul: `${stats.tidakDiUnggahan.toLocaleString('id-ID')} berkas tidak ada di unggahan terakhir`,
      sub: 'Dipertahankan agar riwayat berkas tidak hilang',
    },
  ];

  const teksPeran = peran === 'LOKET' ? 'Petugas Loket' : 'Petugas PHP';

  return (
    <header className="min-h-[88px] py-3 bg-white px-5 sm:px-7 flex flex-wrap lg:flex-nowrap items-center justify-between gap-3 border-b border-slate-100 sticky top-0 z-30">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileSidebar}
          className="lg:hidden w-10 h-10 rounded-xl bg-[#F7F9FC] hover:bg-slate-100 flex items-center justify-center text-slate-700 shrink-0"
          aria-label="Buka Menu Navigasi"
        >
          <svg
            className="w-5 h-5"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth="2"
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
          </svg>
        </button>

        <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
          <SimonLogoMark variant="light-bg" className="w-7 h-7 lg:hidden shrink-0" />
          <h1
            id="top-page-title"
            className="text-[19px] sm:text-[21px] font-bold tracking-tight text-slate-900 whitespace-nowrap truncate"
          >
            {JUDUL_MAP[halamanAktif] || 'Pantau Berkas SPP'}
          </h1>
          <span
            id="data-freshness-badge"
            title={badgeTitle}
            className="hidden xl:inline-flex items-center gap-2 px-3 py-1 rounded-full bg-slate-100/90 border border-slate-200/70 text-[12px] font-semibold text-slate-600 tabular-nums whitespace-nowrap shrink-0"
          >
            <span className="w-2 h-2 rounded-full bg-emerald-500" />
            <span>{badgeLabel}</span>
          </span>
        </div>
      </div>

      <div className="flex items-center gap-2.5 shrink-0">
        <div className="relative hidden md:flex items-center w-[190px] xl:w-[220px] 2xl:w-[270px] h-11 bg-[#F7F9FC] rounded-xl px-3 border border-transparent focus-within:border-brand-blue/40 focus-within:bg-white focus-within:shadow-sm transition-smooth">
          <svg
            className="w-[17px] h-[17px] text-slate-400 mr-2 shrink-0"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth="2"
          >
            <circle cx="11" cy="11" r="7" />
            <path strokeLinecap="round" d="M20 20l-3.5-3.5" />
          </svg>
          <input
            ref={quickSearchRef}
            id="top-quick-search"
            type="text"
            value={kataKunci}
            onChange={(e) => onQuickSearchChange(e.target.value)}
            placeholder="Cari no / nama..."
            className="w-full min-w-0 bg-transparent text-[13px] text-slate-700 placeholder-slate-400 focus:outline-none"
          />
          <span className="ml-1.5 px-1.5 py-0.5 bg-white text-slate-600 font-sans font-bold text-[10.5px] rounded-md shadow-xs border border-slate-200/60 whitespace-nowrap shrink-0">
            Ctrl K
          </span>
        </div>

        <div className="relative">
          <button
            type="button"
            onClick={onToggleAnomali}
            title="Ringkasan Kondisi Data Aktif"
            aria-label="Pemeriksaan Kondisi Data"
            className="relative h-11 px-3 rounded-xl bg-[#F7F9FC] hover:bg-slate-100 flex items-center gap-2 text-slate-700 text-xs font-semibold transition-smooth border border-slate-200/60 whitespace-nowrap"
          >
            <svg
              className="w-4 h-4 text-amber-500 shrink-0"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth="2"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M12 9v2m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"
              />
            </svg>
            <span className="hidden 2xl:inline">Catatan Data</span>
            <span
              id="anomali-badge-count"
              className="px-1.5 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10.5px] font-bold tabular-nums"
            >
              {totalAnomali.toLocaleString('id-ID')}
            </span>
          </button>

          {anomaliOpen && (
            <div
              id="anomali-popover"
              className="absolute right-0 top-[54px] w-80 bg-white rounded-2xl shadow-xl border border-slate-100 p-4 z-50"
            >
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <span className="text-xs font-bold text-slate-900">
                  Ringkasan Kondisi Data Aktif
                </span>
                <span className="text-[10.5px] text-slate-400">Klik untuk saring</span>
              </div>
              <div id="anomali-popover-list" className="divide-y divide-slate-100 text-xs mt-1">
                {anomaliItems.map((it) => (
                  <button
                    key={it.kode}
                    type="button"
                    onClick={() => onSelectKondisiAnomali(it.kode)}
                    className="w-full py-2.5 text-left hover:bg-slate-50 rounded-lg px-2 transition-smooth"
                  >
                    <p className="font-semibold text-slate-800">{it.judul}</p>
                    <p className="text-slate-400 text-[11px] mt-0.5">{it.sub}</p>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        <div id="top-role-action-area">
          {peran === 'SPP' ? (
            <button
              type="button"
              onClick={onTambahBerkas}
              className="h-11 px-4 sm:px-5 rounded-xl bg-brand-blue hover:bg-brand-blueDark text-white text-[13px] font-semibold shadow-blue-glow flex items-center gap-2 whitespace-nowrap transition-smooth"
            >
              <span>+ Tambah Berkas</span>
            </button>
          ) : (
            <span className="h-11 px-4 rounded-xl bg-slate-100 border border-slate-200/80 text-slate-700 text-[12.5px] font-semibold inline-flex items-center gap-2 whitespace-nowrap">
              <span className="w-2 h-2 rounded-full bg-slate-400" />
              <span>Mode Baca Saja • {teksPeran}</span>
            </span>
          )}
        </div>
      </div>
    </header>
  );
}
