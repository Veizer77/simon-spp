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
  onPindahHalaman: (halaman: HalamanAktif) => void;
  onKembaliKeUtama: () => void;
  onQuickSearchChange: (val: string) => void;
  onToggleAnomali: () => void;
  onSelectKondisiAnomali: (kode: string) => void;
  onTambahBerkas: () => void;
  onBukaLoginAdmin: () => void;
}

const JUDUL_MAP: Record<HalamanAktif, string> = {
  beranda: 'Beranda SIMON SPP',
  pantau: 'Pantau Berkas',
  rekap: 'Rekap & Tunggakan',
  kelola: 'Kelola Berkas',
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
  onPindahHalaman,
  onKembaliKeUtama,
  onQuickSearchChange,
  onToggleAnomali,
  onSelectKondisiAnomali,
  onTambahBerkas,
  onBukaLoginAdmin,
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

  const adalahAdmin = peran === 'ADMIN';
  const judulHalaman =
    halamanAktif === 'pantau'
      ? adalahAdmin
        ? 'Dashboard Admin'
        : 'Dashboard User'
      : JUDUL_MAP[halamanAktif] || 'Pantau Berkas';

  const navUserItems: { id: HalamanAktif; label: string }[] = [
    { id: 'beranda', label: 'Beranda' },
    { id: 'pantau', label: 'Pantau Berkas' },
    { id: 'rekap', label: 'Rekap & Tunggakan' },
    { id: 'riwayat', label: 'Riwayat' },
    { id: 'atur', label: 'Status & Nama' },
  ];

  return (
    <header className="sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-slate-200/70">
      <div
        className={`${
          adalahAdmin ? 'px-3 sm:px-7' : 'max-w-[1380px] mx-auto px-3 sm:px-6 lg:px-8'
        } min-h-[68px] sm:min-h-[76px] py-2 sm:py-2.5 flex items-center justify-between gap-2 sm:gap-3`}
      >
        <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1 lg:flex-initial">
          <button
            type="button"
            onClick={onOpenMobileSidebar}
            className="lg:hidden w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-[#F4F7FB] hover:bg-slate-100 flex items-center justify-center text-slate-700 shrink-0"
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

          {!adalahAdmin ? (
            <button
              type="button"
              onClick={onKembaliKeUtama}
              title="Kembali ke Halaman Utama SIMON SPP"
              className="flex items-center gap-2 sm:gap-3 text-left group min-w-0"
            >
              <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-navy-950 flex items-center justify-center shadow-xs group-hover:scale-105 transition-transform shrink-0">
                <SimonLogoMark variant="dark-bg" className="w-4 h-4 sm:w-5 sm:h-5" />
              </div>
              <div className="min-w-0">
                <span className="block font-display font-extrabold text-[13.5px] sm:text-[15px] tracking-[0.08em] sm:tracking-[0.12em] text-slate-900 leading-tight truncate">
                  SIMON SPP
                </span>
                <span className="hidden sm:block text-[9.5px] font-bold uppercase tracking-[0.11em] text-[#D99100] mt-0.5 truncate">
                  ATR/BPN Kab. Jombang
                </span>
              </div>
            </button>
          ) : (
            <div className="flex items-center gap-2 sm:gap-3 min-w-0">
              <SimonLogoMark variant="light-bg" className="w-7 h-7 lg:hidden shrink-0" />
              <h1
                id="top-page-title"
                className="text-[16px] sm:text-[21px] font-bold tracking-tight text-slate-900 whitespace-nowrap truncate"
              >
                {judulHalaman}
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
          )}
        </div>

        {/* Navigasi horizontal bergaya landing page khusus Dashboard User */}
        {!adalahAdmin && (
          <nav
            id="landing-top-nav"
            aria-label="Navigasi Portal SIMON SPP"
            className="hidden lg:flex items-center gap-1 p-1 rounded-2xl bg-[#F4F7FB] border border-slate-200/70"
          >
            {navUserItems.map((item) => {
              const aktif = halamanAktif === item.id;
              return (
                <button
                  key={item.id}
                  id={`top-nav-${item.id}`}
                  type="button"
                  onClick={() => onPindahHalaman(item.id)}
                    className={
                      aktif
                        ? 'px-3 py-1.5 rounded-xl text-[12px] font-bold bg-white text-brand-blue shadow-xs transition-smooth whitespace-nowrap'
                        : 'px-3 py-1.5 rounded-xl text-[12px] font-semibold text-slate-600 hover:text-slate-900 hover:bg-white/60 transition-smooth whitespace-nowrap'
                    }
                >
                  {item.label}
                </button>
              );
            })}
          </nav>
        )}

        <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
          {adalahAdmin && (
            <div className="relative hidden md:flex items-center w-[185px] xl:w-[220px] h-10 bg-[#F4F7FB] rounded-xl px-3 border border-slate-200/70 focus-within:border-brand-blue/50 focus-within:bg-white focus-within:shadow-xs transition-smooth">
              <svg
                className="w-[16px] h-[16px] text-slate-400 mr-2 shrink-0"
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
                className="w-full min-w-0 bg-transparent text-[12.5px] text-slate-700 placeholder-slate-400 focus:outline-none"
              />
              <span className="ml-1.5 px-1.5 py-0.5 bg-white text-slate-500 font-sans font-bold text-[10px] rounded-md border border-slate-200/70 whitespace-nowrap shrink-0">
                Ctrl K
              </span>
            </div>
          )}

          <div className="relative">
            <button
              type="button"
              onClick={onToggleAnomali}
              title="Ringkasan Kondisi Data Aktif"
              aria-label="Pemeriksaan Kondisi Data"
              className="relative h-9 sm:h-10 px-2 sm:px-3 rounded-xl bg-[#F4F7FB] hover:bg-slate-100 flex items-center gap-1.5 sm:gap-2 text-slate-700 text-xs font-semibold transition-smooth border border-slate-200/70 whitespace-nowrap"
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
                className="absolute right-0 top-[50px] w-80 bg-white rounded-2xl shadow-xl border border-slate-100 p-4 z-50"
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
            {adalahAdmin ? (
              <button
                type="button"
                onClick={onTambahBerkas}
                className="h-9 sm:h-10 px-3 sm:px-5 rounded-xl bg-brand-blue hover:bg-brand-blueDark text-white text-[12px] sm:text-[13px] font-semibold shadow-blue-glow flex items-center gap-1.5 sm:gap-2 whitespace-nowrap transition-smooth"
              >
                <span className="sm:hidden">+ Tambah</span>
                <span className="hidden sm:inline">+ Tambah Berkas</span>
              </button>
            ) : (
              <button
                id="btn-top-login-admin"
                type="button"
                onClick={onBukaLoginAdmin}
                className="h-9 sm:h-10 px-2.5 sm:px-4 rounded-xl bg-navy-950 hover:bg-slate-800 text-white text-[11.5px] sm:text-[12.5px] font-semibold flex items-center gap-1.5 sm:gap-2 whitespace-nowrap transition-smooth shadow-xs"
              >
                <svg
                  className="w-3.5 h-3.5 shrink-0"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth="2.1"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
                  />
                </svg>
                <span className="sm:hidden">Admin</span>
                <span className="hidden sm:inline">Login Admin</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
