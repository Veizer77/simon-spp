'use client';

import React, { useMemo } from 'react';
import { PinRowButton } from '@/components/PinControls';
import {
  formatPersen,
  gayaLencanaStatus,
  hitungRekapOpname,
  teksLencanaPosisi,
} from '@/lib/berkas-engine';
import { urutkanDenganPin, usePinDaftar } from '@/lib/pin-store';
import type {
  BerkasRecord,
  HalamanAktif,
  RiwayatUnggahanItem,
  StatistikData,
} from '@/types/simon';

interface LandingPageViewProps {
  daftarBerkas: BerkasRecord[];
  stats: StatistikData;
  versiAktifObj?: Omit<RiwayatUnggahanItem, 'daftarBerkasSnapshot'>;
  kataKunci: string;
  heroSearchRef: React.RefObject<HTMLInputElement | null>;
  onKataKunciChange: (val: string) => void;
  onCariKePantau: () => void;
  onBukaRincian: (id: string) => void;
  onPindahHalaman: (halaman: HalamanAktif) => void;
  onPilihStatusKePantau: (status: string) => void;
  onPilihTahapanKePantau: (kodeTahapan: string) => void;
}

export default function LandingPageView({
  daftarBerkas,
  stats,
  versiAktifObj,
  kataKunci,
  heroSearchRef,
  onKataKunciChange,
  onCariKePantau,
  onBukaRincian,
  onPindahHalaman,
  onPilihStatusKePantau,
  onPilihTahapanKePantau,
}: LandingPageViewProps) {
  const rekap = useMemo(() => hitungRekapOpname(daftarBerkas), [daftarBerkas]);
  const { pinnedIds, isPinned, togglePin } = usePinDaftar('berkas');

  const selesaiCount = (stats.perStatus['LOKET'] || 0) + (stats.perStatus['PHP'] || 0);
  const sppCount = stats.perStatus['Diproses SPP'] || 0;
  const loketCount = stats.perStatus['LOKET'] || 0;
  const phpCount = stats.perStatus['PHP'] || 0;
  const disuratiTutupCount =
    (stats.perStatus['Disurati'] || 0) + (stats.perStatus['Ditutup'] || 0);
  const spBa307Count = (stats.perStatus['SP BA'] || 0) + (stats.perStatus['307'] || 0);
  const persenTuntasNum = stats.total ? Math.round((selesaiCount / stats.total) * 100) : 0;
  const belumSelesaiCount = Math.max(0, stats.total - selesaiCount);
  const gaugeRadius = 32;
  const gaugeCircumference = 2 * Math.PI * gaugeRadius;
  const gaugeDash =
    (Math.min(100, Math.max(0, persenTuntasNum)) / 100) * gaugeCircumference;

  const isBawaan = !versiAktifObj || versiAktifObj.id === 'opname-bawaan';
  const labelVersi = isBawaan
    ? 'OPNAME 2026'
    : String(versiAktifObj.waktu || '').split(',')[0] || versiAktifObj.waktu;

  // Hasil pencarian instan langsung di Hero Landing Page
  const hasilInstan = useMemo(() => {
    const q = kataKunci.trim().toLowerCase();
    if (!q) return { total: 0, items: [] as BerkasRecord[] };
    const cocok = daftarBerkas.filter((b) => {
      const nomorGabung = `${b.noBerkas}/${b.tahun}`.toLowerCase();
      return (
        nomorGabung.includes(q) ||
        String(b.noBerkas).toLowerCase().includes(q) ||
        String(b.noBerkasUkur || '').toLowerCase().includes(q) ||
        String(b.nonUkur || '').toLowerCase().includes(q) ||
        String(b.nama).toLowerCase().includes(q) ||
        String(b.namaPU || '').toLowerCase().includes(q) ||
        String(b.namaPG || '').toLowerCase().includes(q) ||
        String(b.desa || '').toLowerCase().includes(q) ||
        String(b.kecamatan || '').toLowerCase().includes(q)
      );
    });
    const terurutPin = urutkanDenganPin(cocok, (b) => b.id, pinnedIds);
    return { total: terurutPin.length, items: terurutPin.slice(0, 5) };
  }, [daftarBerkas, kataKunci, pinnedIds]);

  const alurTahapan = [
    {
      langkah: '01',
      judul: 'SPK & Pengukuran (PU)',
      jumlah: rekap.belumSetorPU,
      labelJumlah: 'belum setor PU',
      deskripsi: 'Berkas ukur sudah terbit SPK dan sedang dikerjakan Petugas Ukur di lapangan.',
      kode: 'BELUM_SETOR_PU',
      accent: 'from-amber-500 to-orange-500',
      badge:
        'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-400/30',
      icon: (
        <svg
          className="w-12 h-12 xl:w-14 xl:h-14 drop-shadow-xs"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M12 21s-6-5.33-6-10a6 6 0 1112 0c0 4.67-6 10-6 10z" />
          <circle cx="12" cy="11" r="2.2" />
        </svg>
      ),
    },
    {
      langkah: '02',
      judul: 'Pemetaan (PG)',
      jumlah: rekap.prosesPG,
      labelJumlah: 'proses PG',
      deskripsi: 'Berkas sedang dipetakan bidangnya dan entry Surat Ukur (SU) oleh Petugas Gambar.',
      kode: 'PROSES_PG',
      accent: 'from-cyan-500 to-teal-500',
      badge:
        'bg-cyan-50 text-cyan-800 border-cyan-200 dark:bg-cyan-500/15 dark:text-cyan-300 dark:border-cyan-400/30',
      icon: (
        <svg
          className="w-12 h-12 xl:w-14 xl:h-14 drop-shadow-xs"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M9 4L3 6.5v13L9 17l6 2.5 6-2.5v-13L15 6.5 9 4z" />
          <path d="M9 4v13M15 6.5v13" />
        </svg>
      ),
    },
    {
      langkah: '03',
      judul: 'Verifikasi KORSUB',
      jumlah: rekap.verifikasiKorsub,
      labelJumlah: 'berkas KORSUB',
      deskripsi: 'Seluruh berkas yang tercatat pada kolom Korsub Tematik maupun Korsub Survei.',
      kode: 'VERIFIKASI_KORSUB',
      accent: 'from-sky-500 to-blue-600',
      badge:
        'bg-sky-50 text-sky-800 border-sky-200 dark:bg-sky-500/15 dark:text-sky-300 dark:border-sky-400/30',
      icon: (
        <svg
          className="w-12 h-12 xl:w-14 xl:h-14 drop-shadow-xs"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2" />
          <rect x="9" y="3" width="6" height="4" rx="1" />
          <path d="M9 14l2 2 4-4" />
        </svg>
      ),
    },
    {
      langkah: '04',
      judul: 'Pemeriksaan & Persetujuan Kasi',
      jumlah: rekap.antreKasi,
      labelJumlah: 'antre Kasi',
      deskripsi: 'Berkas lolos verifikasi Korsub dan menunggu pemeriksaan serta persetujuan Kasi.',
      kode: 'ANTRE_KASI',
      accent: 'from-indigo-500 to-violet-600',
      badge:
        'bg-indigo-50 text-indigo-800 border-indigo-200 dark:bg-indigo-500/15 dark:text-indigo-300 dark:border-indigo-400/30',
      icon: (
        <svg
          className="w-12 h-12 xl:w-14 xl:h-14 drop-shadow-xs"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M12 3l7 3v5c0 4.5-3 8.2-7 10-4-1.8-7-5.5-7-10V6l7-3z" />
          <path d="M9 12l2 2 4-4" />
        </svg>
      ),
    },
    {
      langkah: '05',
      judul: 'Siap Kirim',
      jumlah: rekap.kasiBelumSelesai,
      labelJumlah: 'siap kirim',
      deskripsi: 'Berkas dipegang Pak Hari Purwanto, status SP BA, dan 307 yang siap dikirim.',
      kode: 'KASI_BELUM_SELESAI',
      accent: 'from-emerald-500 to-teal-600',
      badge:
        'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-400/30',
      icon: (
        <svg
          className="w-12 h-12 xl:w-14 xl:h-14 drop-shadow-xs"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <circle cx="12" cy="12" r="9" />
          <path d="M8.5 12.5l2.3 2.3 4.7-5.1" />
        </svg>
      ),
    },
  ];

  return (
    <div id="view-beranda" className="space-y-9 sm:space-y-10 pb-4">
      {/* SECTION 1: HERO LANDING PAGE (2-KOLOM EDITORIAL) */}
      <section
        id="landing-hero-main"
        className="relative overflow-hidden rounded-[24px] sm:rounded-[32px] bg-gradient-to-br from-[#050C21] via-[#0C1D48] to-[#1645A6] text-white ring-1 ring-white/10 shadow-[0_28px_72px_-24px_rgba(5,12,33,0.62)]"
      >
        {/* Pola bidang tanah kadastral halus */}
        <svg
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full opacity-[0.08]"
          xmlns="http://www.w3.org/2000/svg"
          preserveAspectRatio="none"
          viewBox="0 0 1280 560"
        >
          <defs>
            <pattern id="landingGrid" width="72" height="72" patternUnits="userSpaceOnUse">
              <path d="M 72 0 L 0 0 0 72" fill="none" stroke="#FFFFFF" strokeWidth="1" />
            </pattern>
          </defs>
          <rect width="1280" height="560" fill="url(#landingGrid)" />
          <path
            d="M720 -30 L960 120 L1210 60 L1320 340 L1010 470 L780 310 Z"
            fill="none"
            stroke="#F59E0B"
            strokeWidth="2"
          />
          <path
            d="M780 310 L990 230 L1210 60 M960 120 L990 230 L1010 470"
            fill="none"
            stroke="#FFFFFF"
            strokeWidth="1.2"
            strokeDasharray="6 6"
          />
          <circle cx="960" cy="120" r="5" fill="#F59E0B" />
          <circle cx="990" cy="230" r="5" fill="#60A5FA" />
          <circle cx="780" cy="310" r="4" fill="#FFFFFF" />
        </svg>

        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-28 right-1/4 h-80 w-80 rounded-full bg-[#257CFF]/35 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-28 -left-16 h-72 w-72 rounded-full bg-[#F59E0B]/20 blur-3xl"
        />

        <div className="relative z-10 px-5 py-7 sm:px-10 sm:py-11 lg:px-12 lg:py-12 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
          {/* Kolom Kiri: Headline, Search Instan & Ringkasan Cakupan */}
          <div className="lg:col-span-7 space-y-5">
            <div className="inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-full bg-white/10 border border-white/15 backdrop-blur-xs text-[11.5px] font-bold tracking-[0.07em] uppercase text-blue-100">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/assets/logo-atrbpn.png"
                alt="Logo ATR/BPN"
                className="w-5 h-5 object-contain shrink-0 drop-shadow-xs"
              />
              <span>Kantor Pertanahan Kab. Jombang • {labelVersi}</span>
              <span className="inline-flex items-center gap-1.5 border-l border-white/15 pl-2.5 text-emerald-300">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                <span>Live</span>
              </span>
            </div>

            <div className="space-y-3">
              <h1 className="font-wordmark text-[30px] sm:text-[38px] lg:text-[42px] font-black tracking-tight leading-[1.12] text-white">
                Pantau Berkas{' '}
                <span className="bg-gradient-to-r from-[#FFE082] via-[#FFD166] to-[#F59E0B] bg-clip-text text-transparent">
                  OPNAME SPP
                </span>{' '}
                Lebih Cepat &amp; Transparan
              </h1>
              <p className="text-[14.5px] sm:text-[15.5px] text-blue-100/85 leading-relaxed max-w-xl">
                Lacak posisi berkas ukur maupun non-ukur, lihat progres Petugas Ukur (PU) dan
                Petugas Gambar (PG), serta cek tunggakan tahapan secara langsung dalam satu portal.
              </p>
            </div>

            {/* Kotak Pencarian Instan + Pratinjau Langsung */}
            <div className="relative max-w-2xl">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  onCariKePantau();
                }}
              >
                <div className="flex items-center gap-2 p-2 rounded-2xl bg-white dark:bg-[#0F172A]/95 shadow-[0_20px_48px_-12px_rgba(8,19,46,0.55)] border border-white dark:border-slate-700/80 focus-within:ring-4 focus-within:ring-sky-300/35 transition-smooth">
                  <div className="flex items-center flex-1 min-w-0 pl-3">
                    <svg
                      className="w-5 h-5 text-slate-400 mr-2.5 shrink-0"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                      strokeWidth="2.2"
                    >
                      <circle cx="11" cy="11" r="7" />
                      <path strokeLinecap="round" d="M20 20l-3.5-3.5" />
                    </svg>
                    <input
                      ref={heroSearchRef}
                      id="landing-search-input"
                      type="text"
                      value={kataKunci}
                      onChange={(e) => onKataKunciChange(e.target.value)}
                      placeholder="Ketik no. berkas, nama pemohon, desa, PU, atau PG..."
                      className="w-full min-w-0 py-2.5 bg-transparent text-[14px] font-medium text-slate-800 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-400 focus:outline-none"
                    />
                    {kataKunci && (
                      <button
                        type="button"
                        onClick={() => onKataKunciChange('')}
                        aria-label="Hapus pencarian"
                        className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-smooth"
                      >
                        <svg
                          className="w-4 h-4"
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                          strokeWidth="2.2"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            d="M6 18L18 6M6 6l12 12"
                          />
                        </svg>
                      </button>
                    )}
                  </div>
                  <span className="hidden sm:inline-flex px-2 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-300 text-[10.5px] font-bold border border-slate-200/70 dark:border-slate-700 shrink-0">
                    Ctrl K
                  </span>
                  <button
                    type="submit"
                    id="btn-landing-cari"
                    className="h-11 px-3.5 sm:px-5 rounded-xl bg-gradient-to-r from-brand-blue to-[#1454CC] hover:from-brand-blueDark hover:to-[#0F3F9F] text-white text-[13px] sm:text-[13.5px] font-bold shadow-blue-glow shrink-0 transition-smooth"
                  >
                    <span className="sm:hidden">Cari</span>
                    <span className="hidden sm:inline">Cari Berkas</span>
                  </button>
                </div>
              </form>

              {/* Pratinjau Hasil Pencarian Instan */}
              {kataKunci.trim() && (
                <div
                  id="landing-instant-results"
                  className="mt-2.5 rounded-2xl bg-white dark:bg-[#131C33] text-slate-800 dark:text-slate-100 shadow-2xl border border-slate-200/90 dark:border-slate-700/70 overflow-hidden"
                >
                  <div className="px-4 py-2.5 bg-[#F7F9FC] dark:bg-[#162038] border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2 text-xs">
                    <span className="font-bold text-slate-700 dark:text-slate-200 tabular-nums">
                      {hasilInstan.total > 0
                        ? `Ditemukan ${hasilInstan.total.toLocaleString('id-ID')} berkas cocok`
                        : 'Tidak ada berkas yang cocok'}
                    </span>
                    {hasilInstan.total > 0 && (
                      <button
                        type="button"
                        onClick={onCariKePantau}
                        className="font-bold text-brand-blue dark:text-sky-400 hover:underline"
                      >
                        Lihat semua di tabel →
                      </button>
                    )}
                  </div>

                  {hasilInstan.items.length > 0 ? (
                    <div className="divide-y divide-slate-100 dark:divide-slate-800">
                      {hasilInstan.items.map((b) => {
                        const disematkan = isPinned(b.id);
                        const noTampil = b.noBerkasUkur || b.nonUkur || b.berkas;
                        return (
                          <div
                            key={b.id}
                            className={`px-3 py-2.5 flex items-center gap-2.5 transition-smooth ${
                              disematkan
                                ? 'bg-amber-50/75 dark:bg-amber-500/15 hover:bg-amber-100/60 dark:hover:bg-amber-500/20'
                                : 'hover:bg-blue-50/50 dark:hover:bg-white/5'
                            }`}
                          >
                            <PinRowButton
                              pinned={disematkan}
                              itemKey={b.id}
                              label={noTampil}
                              size="xs"
                              onToggle={() => togglePin(b.id)}
                            />
                            <button
                              type="button"
                              onClick={() => onBukaRincian(b.id)}
                              className="flex-1 min-w-0 text-left flex items-center justify-between gap-3"
                            >
                              <div className="min-w-0">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <span className="font-extrabold text-slate-900 dark:text-slate-100 text-[13px] tabular-nums">
                                    {noTampil}
                                  </span>
                                  <span className="font-bold text-slate-700 dark:text-slate-200 text-[13px] truncate">
                                    {b.nama}
                                  </span>
                                </div>
                                <p className="text-[11.5px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                                  {`${b.permohonan} • ${b.desa ? `${b.desa}, ` : ''}Kec. ${b.kecamatan}`}
                                  {b.namaPU ? ` • PU: ${b.namaPU}` : ''}
                                </p>
                              </div>
                              <span
                                className={`inline-flex px-2.5 py-0.5 rounded-full text-[11px] font-bold border shrink-0 ${gayaLencanaStatus(
                                  b.statusStandar
                                )}`}
                              >
                                {teksLencanaPosisi(b)}
                              </span>
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="px-4 py-5 text-center text-xs text-slate-500 dark:text-slate-400">
                      Coba kata kunci lain seperti nomor berkas, nama pemohon, desa, atau nama PU.
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Strip Telemetri Cakupan Data OPNAME */}
            <div
              id="hero-telemetry-strip"
              className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 max-w-2xl pt-1"
            >
              <div className="px-3.5 py-2.5 rounded-2xl bg-white/[0.06] border border-white/12 backdrop-blur-xs">
                <p className="text-[10.5px] font-semibold uppercase tracking-wider text-blue-200/75">
                  Petugas Ukur
                </p>
                <div className="flex items-baseline gap-1.5 mt-1">
                  <span className="text-xl font-black text-white tabular-nums">
                    {rekap.rekapPU.length.toLocaleString('id-ID')}
                  </span>
                  <span className="text-[11px] font-medium text-sky-200/80">PU aktif</span>
                </div>
              </div>

              <div className="px-3.5 py-2.5 rounded-2xl bg-white/[0.06] border border-white/12 backdrop-blur-xs">
                <p className="text-[10.5px] font-semibold uppercase tracking-wider text-blue-200/75">
                  Petugas Gambar
                </p>
                <div className="flex items-baseline gap-1.5 mt-1">
                  <span className="text-xl font-black text-white tabular-nums">
                    {rekap.rekapPG.length.toLocaleString('id-ID')}
                  </span>
                  <span className="text-[11px] font-medium text-teal-200/80">PG aktif</span>
                </div>
              </div>

              <div className="px-3.5 py-2.5 rounded-2xl bg-white/[0.06] border border-white/12 backdrop-blur-xs">
                <p className="text-[10.5px] font-semibold uppercase tracking-wider text-blue-200/75">
                  Kecamatan
                </p>
                <div className="flex items-baseline gap-1.5 mt-1">
                  <span className="text-xl font-black text-white tabular-nums">
                    {rekap.rekapKecamatan.length.toLocaleString('id-ID')}
                  </span>
                  <span className="text-[11px] font-medium text-amber-200/85">Wilayah</span>
                </div>
              </div>

              <div className="px-3.5 py-2.5 rounded-2xl bg-white/[0.06] border border-white/12 backdrop-blur-xs">
                <p className="text-[10.5px] font-semibold uppercase tracking-wider text-blue-200/75">
                  Permohonan
                </p>
                <div className="flex items-baseline gap-1.5 mt-1">
                  <span className="text-xl font-black text-white tabular-nums">
                    {rekap.rekapPermohonan.length.toLocaleString('id-ID')}
                  </span>
                  <span className="text-[11px] font-medium text-emerald-200/85">
                    Jenis layanan
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Kolom Kanan: Kartu Showcase Ringkasan Live OPNAME */}
          <div className="lg:col-span-5">
            <div className="rounded-[28px] bg-gradient-to-b from-white/[0.12] to-white/[0.05] border border-white/20 ring-1 ring-inset ring-white/10 backdrop-blur-xl p-6 space-y-5 shadow-[0_24px_60px_-16px_rgba(3,9,26,0.65)]">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-2 text-xs font-bold text-emerald-300">
                  <span className="relative flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-400" />
                  </span>
                  <span>Ringkasan Data Aktif</span>
                </span>
                <span className="px-2.5 py-1 rounded-full bg-white/10 border border-white/10 text-[11px] font-bold text-blue-100 tabular-nums">
                  {labelVersi}
                </span>
              </div>

              <div className="flex items-center justify-between gap-4 pb-4 border-b border-white/10">
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-blue-200/80">Total Berkas Terpantau</p>
                  <p className="text-[42px] leading-none font-black text-white tracking-tight mt-1.5 tabular-nums">
                    {stats.total.toLocaleString('id-ID')}
                  </p>
                  <p className="text-[11.5px] font-medium text-blue-100/75 mt-2 tabular-nums">
                    {`${selesaiCount.toLocaleString('id-ID')} tuntas • ${belumSelesaiCount.toLocaleString('id-ID')} berjalan`}
                  </p>
                </div>

                {/* Cincin Progres Ketuntasan */}
                <div className="relative w-[78px] h-[78px] shrink-0 flex items-center justify-center">
                  <svg
                    viewBox="0 0 84 84"
                    aria-label={`Ketuntasan ${persenTuntasNum} persen`}
                    className="w-full h-full"
                  >
                    <defs>
                      <linearGradient id="heroCompletionGrad" x1="0" y1="0" x2="1" y2="1">
                        <stop offset="0%" stopColor="#34D399" />
                        <stop offset="55%" stopColor="#10B981" />
                        <stop offset="100%" stopColor="#059669" />
                      </linearGradient>
                    </defs>
                    <circle
                      cx="42"
                      cy="42"
                      r={gaugeRadius}
                      fill="none"
                      stroke="rgba(255,255,255,0.12)"
                      strokeWidth="8"
                    />
                    <g transform="rotate(-90 42 42)">
                      <circle
                        cx="42"
                        cy="42"
                        r={gaugeRadius}
                        fill="none"
                        stroke="url(#heroCompletionGrad)"
                        strokeWidth="8"
                        strokeLinecap="round"
                        strokeDasharray={`${gaugeDash.toFixed(2)} ${gaugeCircumference.toFixed(2)}`}
                      />
                    </g>
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
                    <span className="text-[17px] leading-none font-black text-emerald-300 tabular-nums">
                      {`${persenTuntasNum}%`}
                    </span>
                    <span className="text-[9.5px] font-bold uppercase tracking-wider text-blue-100/80 mt-0.5">
                      Tuntas
                    </span>
                  </div>
                </div>
              </div>

              {/* Bar Progres Visual */}
              <div className="space-y-2.5">
                <div className="h-2.5 rounded-full bg-white/15 p-[2px] flex gap-[2px] overflow-hidden">
                  {phpCount > 0 && (
                    <div
                      className="h-full rounded-full bg-emerald-400"
                      style={{ width: `${(phpCount / (stats.total || 1)) * 100}%` }}
                      title={`PHP: ${phpCount}`}
                    />
                  )}
                  {loketCount > 0 && (
                    <div
                      className="h-full rounded-full bg-violet-400"
                      style={{ width: `${(loketCount / (stats.total || 1)) * 100}%` }}
                      title={`LOKET: ${loketCount}`}
                    />
                  )}
                  {sppCount > 0 && (
                    <div
                      className="h-full rounded-full bg-sky-400"
                      style={{ width: `${(sppCount / (stats.total || 1)) * 100}%` }}
                      title={`Proses SPP: ${sppCount}`}
                    />
                  )}
                  {disuratiTutupCount > 0 && (
                    <div
                      className="h-full rounded-full bg-amber-400"
                      style={{ width: `${(disuratiTutupCount / (stats.total || 1)) * 100}%` }}
                      title={`Disurati & Ditutup: ${disuratiTutupCount}`}
                    />
                  )}
                </div>

                <div className="grid grid-cols-2 gap-2.5 pt-1.5">
                  <button
                    type="button"
                    onClick={() => onPilihStatusKePantau('PHP')}
                    className="group p-3 rounded-2xl bg-white/[0.07] hover:bg-white/[0.14] border border-white/10 hover:border-white/25 hover:-translate-y-0.5 text-left transition-smooth"
                  >
                    <div className="flex items-center justify-between gap-1.5 text-[11px] font-semibold text-blue-100/85">
                      <span className="inline-flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-emerald-400" />
                        <span>PHP</span>
                      </span>
                      <span className="px-1.5 py-0.5 rounded-md bg-white/10 text-[10px] font-bold text-emerald-200 tabular-nums">
                        {formatPersen(phpCount, stats.total)}
                      </span>
                    </div>
                    <div className="flex items-baseline justify-between gap-2 mt-1.5">
                      <p className="text-lg font-extrabold text-white tabular-nums">
                        {phpCount.toLocaleString('id-ID')}
                      </p>
                      <span className="text-xs text-white/40 group-hover:text-white/90 group-hover:translate-x-0.5 transition-smooth">
                        →
                      </span>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => onPilihStatusKePantau('LOKET')}
                    className="group p-3 rounded-2xl bg-white/[0.07] hover:bg-white/[0.14] border border-white/10 hover:border-white/25 hover:-translate-y-0.5 text-left transition-smooth"
                  >
                    <div className="flex items-center justify-between gap-1.5 text-[11px] font-semibold text-blue-100/85">
                      <span className="inline-flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-violet-300" />
                        <span>LOKET</span>
                      </span>
                      <span className="px-1.5 py-0.5 rounded-md bg-white/10 text-[10px] font-bold text-violet-200 tabular-nums">
                        {formatPersen(loketCount, stats.total)}
                      </span>
                    </div>
                    <div className="flex items-baseline justify-between gap-2 mt-1.5">
                      <p className="text-lg font-extrabold text-white tabular-nums">
                        {loketCount.toLocaleString('id-ID')}
                      </p>
                      <span className="text-xs text-white/40 group-hover:text-white/90 group-hover:translate-x-0.5 transition-smooth">
                        →
                      </span>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => onPilihStatusKePantau('Diproses SPP')}
                    className="group p-3 rounded-2xl bg-white/[0.07] hover:bg-white/[0.14] border border-white/10 hover:border-white/25 hover:-translate-y-0.5 text-left transition-smooth"
                  >
                    <div className="flex items-center justify-between gap-1.5 text-[11px] font-semibold text-blue-100/85">
                      <span className="inline-flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-sky-400" />
                        <span>Proses SPP</span>
                      </span>
                      <span className="px-1.5 py-0.5 rounded-md bg-white/10 text-[10px] font-bold text-sky-200 tabular-nums">
                        {formatPersen(sppCount, stats.total)}
                      </span>
                    </div>
                    <div className="flex items-baseline justify-between gap-2 mt-1.5">
                      <p className="text-lg font-extrabold text-white tabular-nums">
                        {sppCount.toLocaleString('id-ID')}
                      </p>
                      <span className="text-xs text-white/40 group-hover:text-white/90 group-hover:translate-x-0.5 transition-smooth">
                        →
                      </span>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => onPilihStatusKePantau('SP_BA_307')}
                    className="group p-3 rounded-2xl bg-white/[0.07] hover:bg-white/[0.14] border border-white/10 hover:border-white/25 hover:-translate-y-0.5 text-left transition-smooth"
                  >
                    <div className="flex items-center justify-between gap-1.5 text-[11px] font-semibold text-blue-100/85">
                      <span className="inline-flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-cyan-300" />
                        <span>SP BA &amp; 307</span>
                      </span>
                      <span className="px-1.5 py-0.5 rounded-md bg-white/10 text-[10px] font-bold text-cyan-200 tabular-nums">
                        {formatPersen(spBa307Count, stats.total)}
                      </span>
                    </div>
                    <div className="flex items-baseline justify-between gap-2 mt-1.5">
                      <p className="text-lg font-extrabold text-white tabular-nums">
                        {spBa307Count.toLocaleString('id-ID')}
                      </p>
                      <span className="text-xs text-white/40 group-hover:text-white/90 group-hover:translate-x-0.5 transition-smooth">
                        →
                      </span>
                    </div>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 2: ALUR TAHAPAN & ANTREAN LIVE */}
      <section aria-label="Alur Tahapan Berkas OPNAME" className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1.5 text-[11.5px] font-bold uppercase tracking-[0.12em] text-brand-blue dark:text-sky-400">
              <span className="w-2 h-2 rounded-full bg-brand-blue dark:bg-sky-400" />
              <span>Alur Pemantauan Langsung</span>
            </span>
            <h2 className="font-wordmark text-[22px] sm:text-[26px] font-extrabold text-slate-900 dark:text-slate-100 mt-1">
              Pantau Antrean di Setiap Tahapan SPP
            </h2>
            <p className="text-[12.5px] sm:text-[13px] text-slate-500 dark:text-slate-400 mt-0.5">
              Pilih salah satu tahapan untuk langsung memantau daftar berkas terkait.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onPindahHalaman('rekap')}
            className="px-4 py-2 rounded-xl bg-white dark:bg-[#10172A] hover:bg-blue-50 dark:hover:bg-[#162038] border border-slate-200/80 dark:border-slate-700/70 shadow-2xs text-[12.5px] font-bold text-brand-blue dark:text-sky-400 transition-smooth w-fit shrink-0"
          >
            Lihat Rekap Lengkap PU &amp; PG →
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 min-[900px]:grid-cols-5 gap-3.5 xl:gap-4">
          {alurTahapan.map((step, idx) => (
            <button
              key={step.kode}
              type="button"
              onClick={() => onPilihTahapanKePantau(step.kode)}
              className={`group text-left bg-white dark:bg-[#10172A] rounded-[22px] overflow-hidden p-0 shadow-card border border-slate-200/70 dark:border-slate-700/60 hover:border-brand-blue/40 dark:hover:border-sky-400/50 hover:shadow-[0_18px_40px_-16px_rgba(25,103,229,0.22)] hover:-translate-y-1.5 transition-smooth flex flex-col ${
                idx === 4 ? 'sm:col-span-2 min-[900px]:col-span-1' : ''
              }`}
            >
              <div
                className={`relative w-full h-24 xl:h-28 bg-gradient-to-br ${step.accent} text-white flex items-center justify-center overflow-hidden shrink-0`}
              >
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute -right-5 -bottom-5 w-24 h-24 rounded-full bg-white/15"
                />
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute -left-4 -top-4 w-16 h-16 rounded-full bg-white/10"
                />
                <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-full bg-black/25 backdrop-blur-xs text-white text-[10.5px] font-extrabold ring-1 ring-white/30 tabular-nums">
                  {step.langkah}
                </span>
                <span className="relative z-10 group-hover:scale-110 transition-transform duration-200">
                  {step.icon}
                </span>
              </div>

              <div className="p-4 flex-1 flex flex-col justify-between gap-3.5 w-full">
                <div className="space-y-3">
                  <div className="flex items-baseline justify-between gap-2 flex-wrap">
                    <span className="text-[26px] xl:text-[28px] font-black leading-none tracking-tight text-slate-900 dark:text-slate-100 tabular-nums">
                      {step.jumlah.toLocaleString('id-ID')}
                    </span>
                    <span
                      className={`inline-flex w-fit px-2 py-0.5 rounded-full text-[10.5px] font-bold border ${step.badge}`}
                    >
                      {step.labelJumlah}
                    </span>
                  </div>
                  <div>
                    <h3 className="text-[13.5px] xl:text-[15px] font-extrabold text-slate-900 dark:text-slate-100 leading-snug group-hover:text-brand-blue dark:group-hover:text-sky-400 transition-smooth">
                      {step.judul}
                    </h3>
                    <p className="text-[11.5px] xl:text-[12.5px] text-slate-500 dark:text-slate-400 mt-1.5 leading-relaxed">
                      {step.deskripsi}
                    </p>
                  </div>
                </div>
                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs font-bold text-brand-blue dark:text-sky-400">
                  <span>Periksa berkas</span>
                  <span className="w-6 h-6 rounded-full bg-blue-50 dark:bg-blue-500/15 text-brand-blue dark:text-sky-400 group-hover:bg-brand-blue group-hover:text-white flex items-center justify-center transition-smooth">
                    →
                  </span>
                </div>
              </div>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
