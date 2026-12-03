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
  Peran,
  RiwayatUnggahanItem,
  StatistikData,
} from '@/types/simon';

interface LandingPageViewProps {
  peran: Peran;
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
  onBukaGrafikPantau: () => void;
  onBukaLoginAdmin: () => void;
}

export default function LandingPageView({
  peran,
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
  onBukaGrafikPantau,
  onBukaLoginAdmin,
}: LandingPageViewProps) {
  const adalahAdmin = peran === 'ADMIN';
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
      deskripsi: 'Berkas ukur yang sudah terbit SPK dan sedang dikerjakan Petugas Ukur di lapangan.',
      kode: 'BELUM_SETOR_PU',
      accent: 'from-amber-500 to-orange-500',
      badge: 'bg-amber-50 text-amber-800 border-amber-200',
    },
    {
      langkah: '02',
      judul: 'Penggambaran & Korsub',
      jumlah: rekap.antreKorsub,
      labelJumlah: 'antre Korsub',
      deskripsi: 'Hasil ukur sudah disetor ke PG / Entry SU dan menunggu verifikasi Korsub.',
      kode: 'ANTRE_KORSUB',
      accent: 'from-sky-500 to-blue-600',
      badge: 'bg-sky-50 text-sky-800 border-sky-200',
    },
    {
      langkah: '03',
      judul: 'Pemeriksaan Kasi',
      jumlah: rekap.antreKasi,
      labelJumlah: 'antre Kasi',
      deskripsi: 'Berkas telah lolos pemeriksaan Korsub dan menunggu paraf / peninjauan Kasi.',
      kode: 'ANTRE_KASI',
      accent: 'from-indigo-500 to-violet-600',
      badge: 'bg-indigo-50 text-indigo-800 border-indigo-200',
    },
    {
      langkah: '04',
      judul: 'Siap Serah (307 / LOKET / PHP)',
      jumlah: rekap.kasiBelumSelesai,
      labelJumlah: 'menunggu serah',
      deskripsi: 'Sudah diparaf Kasi dan siap diselesaikan menuju LOKET atau PHP.',
      kode: 'KASI_BELUM_SELESAI',
      accent: 'from-emerald-500 to-teal-600',
      badge: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    },
  ];

  const fiturKartu = [
    {
      id: 'card-fitur-pantau',
      tag: 'Pencarian & Monitoring',
      judul: 'Pantau Daftar Berkas',
      deskripsi:
        'Telusuri seluruh kolom OPNAME, saring berdasarkan status, desa, kecamatan, PU, PG, periode bulan, urutkan terlama tertahan, dan ekspor Excel.',
      cta: 'Buka Pantau Berkas',
      iconBg: 'bg-blue-50 text-brand-blue',
      onClick: () => onPindahHalaman('pantau'),
      icon: (
        <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M21 21l-4.35-4.35M10.5 18a7.5 7.5 0 100-15 7.5 7.5 0 000 15z"
          />
        </svg>
      ),
    },
    {
      id: 'card-fitur-rekap',
      tag: 'Kinerja & Tunggakan',
      judul: 'Rekap PU, PG & Permohonan',
      deskripsi:
        'Pantau otomatis tunggakan PU (>10 hari), PG (>4 hari), antrean Korsub/Kasi, progres per jenis permohonan, salin laporan WhatsApp, dan ekspor Excel multi-sheet.',
      cta: 'Buka Rekap & Tunggakan',
      iconBg: 'bg-emerald-50 text-emerald-600',
      onClick: () => onPindahHalaman('rekap'),
      icon: (
        <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"
          />
        </svg>
      ),
    },
    {
      id: 'card-fitur-grafik',
      tag: 'Analitik Visual',
      judul: 'Grafik Tren & Komposisi',
      deskripsi:
        'Lihat pergerakan berkas masuk dan selesai per bulan serta komposisi 9 status standar termasuk SP BA dan 307 dengan filter interaktif 1 klik.',
      cta: 'Lihat Grafik Interaktif',
      iconBg: 'bg-purple-50 text-purple-600',
      onClick: onBukaGrafikPantau,
      icon: (
        <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
          <path strokeLinecap="round" strokeLinejoin="round" d="M3 3v18h18M7 14l4-4 4 4 5-6" />
        </svg>
      ),
    },
    {
      id: 'card-fitur-admin',
      tag: adalahAdmin ? 'Sesi Admin Aktif' : 'Akses Pengelola',
      judul: adalahAdmin ? 'Kelola Berkas & Impor Excel' : 'Portal Admin SPP',
      deskripsi: adalahAdmin
        ? 'Tambah, edit, hapus berkas langsung di lembar kerja, impor file rekap Excel baru, atur pemetaan status, dan pulihkan cadangan versi.'
        : 'Khusus pengelola data: masuk sebagai Admin untuk menambah, mengubah, menghapus berkas, impor rekap Excel, serta mengelola aturan status.',
      cta: adalahAdmin ? 'Buka Kelola Berkas' : 'Login Admin',
      iconBg: 'bg-amber-50 text-amber-600',
      onClick: adalahAdmin ? () => onPindahHalaman('kelola') : onBukaLoginAdmin,
      icon: (
        <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
          />
        </svg>
      ),
    },
  ];

  return (
    <div id="view-beranda" className="space-y-10 pb-4">
      {/* SECTION 1: HERO LANDING PAGE (2-KOLOM EDITORIAL) */}
      <section
        id="landing-hero-main"
        className="relative overflow-hidden rounded-[24px] sm:rounded-[32px] bg-gradient-to-br from-[#08132E] via-[#0F2454] to-[#1A4FB3] text-white shadow-[0_28px_70px_-24px_rgba(8,19,46,0.55)]"
      >
        {/* Pola bidang tanah kadastral halus */}
        <svg
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full opacity-[0.07]"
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
            stroke="#E5A000"
            strokeWidth="2"
          />
          <path
            d="M780 310 L990 230 L1210 60 M960 120 L990 230 L1010 470"
            fill="none"
            stroke="#FFFFFF"
            strokeWidth="1.2"
            strokeDasharray="6 6"
          />
          <circle cx="960" cy="120" r="5" fill="#E5A000" />
          <circle cx="990" cy="230" r="5" fill="#60A5FA" />
          <circle cx="780" cy="310" r="4" fill="#FFFFFF" />
        </svg>

        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-28 right-1/4 h-80 w-80 rounded-full bg-brand-blue/35 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-28 -left-16 h-72 w-72 rounded-full bg-[#E5A000]/20 blur-3xl"
        />

        <div className="relative z-10 px-5 py-7 sm:px-10 sm:py-12 lg:px-12 lg:py-14 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
          {/* Kolom Kiri: Headline, Search Instan & CTA */}
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-full bg-white/10 border border-white/15 backdrop-blur-xs text-[11.5px] font-bold tracking-[0.07em] uppercase text-blue-100">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/assets/logo-atrbpn.png"
                alt="Logo ATR/BPN"
                className="w-5 h-5 object-contain shrink-0 drop-shadow-xs"
              />
              <span>Kantor Pertanahan Kab. Jombang • {labelVersi}</span>
            </div>

            <div className="space-y-3">
              <h1 className="font-wordmark text-[30px] sm:text-[38px] lg:text-[42px] font-black tracking-tight leading-[1.12] text-white">
                Pantau Berkas <span className="text-[#FFD166]">OPNAME SPP</span> Lebih Cepat &amp;
                Transparan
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
                <div className="flex items-center gap-2 p-2 rounded-2xl bg-white shadow-[0_20px_48px_-12px_rgba(8,19,46,0.55)] border border-white focus-within:ring-4 focus-within:ring-sky-300/35 transition-smooth">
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
                      className="w-full min-w-0 py-2.5 bg-transparent text-[14px] font-medium text-slate-800 placeholder-slate-400 focus:outline-none"
                    />
                    {kataKunci && (
                      <button
                        type="button"
                        onClick={() => onKataKunciChange('')}
                        aria-label="Hapus pencarian"
                        className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-smooth"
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
                  <span className="hidden sm:inline-flex px-2 py-1 rounded-lg bg-slate-100 text-slate-500 text-[10.5px] font-bold border border-slate-200/70 shrink-0">
                    Ctrl K
                  </span>
                  <button
                    type="submit"
                    id="btn-landing-cari"
                    className="h-11 px-3.5 sm:px-5 rounded-xl bg-brand-blue hover:bg-brand-blueDark text-white text-[13px] sm:text-[13.5px] font-bold shadow-blue-glow shrink-0 transition-smooth"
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
                  className="mt-2.5 rounded-2xl bg-white text-slate-800 shadow-2xl border border-slate-200/90 overflow-hidden"
                >
                  <div className="px-4 py-2.5 bg-[#F7F9FC] border-b border-slate-100 flex items-center justify-between gap-2 text-xs">
                    <span className="font-bold text-slate-700 tabular-nums">
                      {hasilInstan.total > 0
                        ? `Ditemukan ${hasilInstan.total.toLocaleString('id-ID')} berkas cocok`
                        : 'Tidak ada berkas yang cocok'}
                    </span>
                    {hasilInstan.total > 0 && (
                      <button
                        type="button"
                        onClick={onCariKePantau}
                        className="font-bold text-brand-blue hover:underline"
                      >
                        Lihat semua di tabel →
                      </button>
                    )}
                  </div>

                  {hasilInstan.items.length > 0 ? (
                    <div className="divide-y divide-slate-100">
                      {hasilInstan.items.map((b) => {
                        const disematkan = isPinned(b.id);
                        const noTampil = b.noBerkasUkur || b.nonUkur || b.berkas;
                        return (
                          <div
                            key={b.id}
                            className={`px-3 py-2.5 flex items-center gap-2.5 transition-smooth ${
                              disematkan
                                ? 'bg-amber-50/75 hover:bg-amber-100/60'
                                : 'hover:bg-blue-50/50'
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
                                  <span className="font-extrabold text-slate-900 text-[13px] tabular-nums">
                                    {noTampil}
                                  </span>
                                  <span className="font-bold text-slate-700 text-[13px] truncate">
                                    {b.nama}
                                  </span>
                                </div>
                                <p className="text-[11.5px] text-slate-500 truncate mt-0.5">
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
                    <div className="px-4 py-5 text-center text-xs text-slate-500">
                      Coba kata kunci lain seperti nomor berkas, nama pemohon, desa, atau nama PU.
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Tombol Aksi Utama */}
            <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2.5 sm:gap-3 pt-1">
              <button
                type="button"
                id="btn-landing-buka-pantau"
                onClick={() => onPindahHalaman('pantau')}
                className="h-12 px-6 rounded-2xl bg-white hover:bg-blue-50 text-[#0B1B40] text-[13.5px] font-extrabold shadow-lg flex items-center justify-center gap-2 transition-smooth"
              >
                <span>Buka Daftar Berkas</span>
                <span>→</span>
              </button>
              <button
                type="button"
                id="btn-landing-buka-rekap"
                onClick={() => onPindahHalaman('rekap')}
                className="h-12 px-5 rounded-2xl bg-white/10 hover:bg-white/20 border border-white/20 text-white text-[13.5px] font-bold flex items-center justify-center gap-2 backdrop-blur-xs transition-smooth"
              >
                <span>Lihat Rekap PU &amp; PG</span>
              </button>
              {adalahAdmin && (
                <button
                  type="button"
                  onClick={() => onPindahHalaman('kelola')}
                  className="h-12 px-5 rounded-2xl bg-[#E5A000]/25 hover:bg-[#E5A000]/35 border border-[#FFD166]/40 text-amber-100 text-[13.5px] font-bold transition-smooth"
                >
                  Kelola Berkas →
                </button>
              )}
            </div>
          </div>

          {/* Kolom Kanan: Kartu Showcase Ringkasan Live OPNAME */}
          <div className="lg:col-span-5">
            <div className="rounded-[26px] bg-white/[0.08] border border-white/15 backdrop-blur-md p-6 space-y-5 shadow-2xl">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-2 text-xs font-bold text-emerald-300">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                  <span>Ringkasan Data Aktif</span>
                </span>
                <span className="px-2.5 py-1 rounded-full bg-white/10 text-[11px] font-bold text-blue-100 tabular-nums">
                  {labelVersi}
                </span>
              </div>

              <div className="flex items-end justify-between gap-4 pb-4 border-b border-white/10">
                <div>
                  <p className="text-xs font-semibold text-blue-200/80">Total Berkas Terpantau</p>
                  <p className="text-[40px] leading-none font-black text-white tracking-tight mt-1.5 tabular-nums">
                    {stats.total.toLocaleString('id-ID')}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-[28px] leading-none font-extrabold text-emerald-300 tabular-nums">
                    {`${persenTuntasNum}%`}
                  </p>
                  <p className="text-[11.5px] font-semibold text-blue-100/80 mt-1 whitespace-nowrap">
                    Tuntas LOKET &amp; PHP
                  </p>
                </div>
              </div>

              {/* Bar Progres Visual */}
              <div className="space-y-2">
                <div className="h-2.5 rounded-full bg-white/15 overflow-hidden flex">
                  <div
                    className="h-full bg-emerald-400"
                    style={{ width: `${(phpCount / (stats.total || 1)) * 100}%` }}
                    title={`PHP: ${phpCount}`}
                  />
                  <div
                    className="h-full bg-violet-400"
                    style={{ width: `${(loketCount / (stats.total || 1)) * 100}%` }}
                    title={`LOKET: ${loketCount}`}
                  />
                  <div
                    className="h-full bg-sky-400"
                    style={{ width: `${(sppCount / (stats.total || 1)) * 100}%` }}
                    title={`Proses SPP: ${sppCount}`}
                  />
                  <div
                    className="h-full bg-amber-400"
                    style={{ width: `${(disuratiTutupCount / (stats.total || 1)) * 100}%` }}
                    title={`Disurati & Ditutup: ${disuratiTutupCount}`}
                  />
                </div>

                <div className="grid grid-cols-2 gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => onPilihStatusKePantau('PHP')}
                    className="p-3 rounded-2xl bg-white/[0.07] hover:bg-white/[0.14] border border-white/10 text-left transition-smooth"
                  >
                    <div className="flex items-center gap-1.5 text-[11px] font-semibold text-blue-100/80">
                      <span className="w-2 h-2 rounded-full bg-emerald-400" />
                      <span>PHP</span>
                    </div>
                    <p className="text-lg font-extrabold text-white mt-1 tabular-nums">
                      {phpCount.toLocaleString('id-ID')}
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => onPilihStatusKePantau('LOKET')}
                    className="p-3 rounded-2xl bg-white/[0.07] hover:bg-white/[0.14] border border-white/10 text-left transition-smooth"
                  >
                    <div className="flex items-center gap-1.5 text-[11px] font-semibold text-blue-100/80">
                      <span className="w-2 h-2 rounded-full bg-violet-300" />
                      <span>LOKET</span>
                    </div>
                    <p className="text-lg font-extrabold text-white mt-1 tabular-nums">
                      {loketCount.toLocaleString('id-ID')}
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => onPilihStatusKePantau('Diproses SPP')}
                    className="p-3 rounded-2xl bg-white/[0.07] hover:bg-white/[0.14] border border-white/10 text-left transition-smooth"
                  >
                    <div className="flex items-center gap-1.5 text-[11px] font-semibold text-blue-100/80">
                      <span className="w-2 h-2 rounded-full bg-sky-400" />
                      <span>Proses SPP</span>
                    </div>
                    <p className="text-lg font-extrabold text-white mt-1 tabular-nums">
                      {sppCount.toLocaleString('id-ID')}
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => onPilihStatusKePantau('SP_BA_307')}
                    className="p-3 rounded-2xl bg-white/[0.07] hover:bg-white/[0.14] border border-white/10 text-left transition-smooth"
                  >
                    <div className="flex items-center gap-1.5 text-[11px] font-semibold text-blue-100/80">
                      <span className="w-2 h-2 rounded-full bg-cyan-300" />
                      <span>SP BA &amp; 307</span>
                    </div>
                    <p className="text-lg font-extrabold text-white mt-1 tabular-nums">
                      {spBa307Count.toLocaleString('id-ID')}
                    </p>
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
            <span className="text-[11.5px] font-bold uppercase tracking-[0.12em] text-brand-blue">
              Alur Pemantauan Langsung
            </span>
            <h2 className="font-wordmark text-[22px] sm:text-[25px] font-extrabold text-slate-900 mt-1">
              Pantau Antrean di Setiap Tahapan SPP
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onPindahHalaman('rekap')}
            className="text-[13px] font-bold text-brand-blue hover:underline w-fit"
          >
            Lihat Rekap Lengkap PU &amp; PG →
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {alurTahapan.map((step) => (
            <button
              key={step.kode}
              type="button"
              onClick={() => onPilihTahapanKePantau(step.kode)}
              className="group text-left bg-white rounded-[22px] p-5 shadow-card border border-slate-200/70 hover:border-brand-blue/40 hover:-translate-y-1 transition-smooth flex flex-col justify-between gap-4"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`inline-flex items-center justify-center w-9 h-9 rounded-xl bg-gradient-to-br ${step.accent} text-white text-xs font-extrabold shadow-xs`}
                  >
                    {step.langkah}
                  </span>
                  <span
                    className={`px-2.5 py-1 rounded-full text-[11px] font-bold border tabular-nums ${step.badge}`}
                  >
                    {`${step.jumlah.toLocaleString('id-ID')} ${step.labelJumlah}`}
                  </span>
                </div>
                <div>
                  <h3 className="text-[15px] font-bold text-slate-900 group-hover:text-brand-blue transition-smooth">
                    {step.judul}
                  </h3>
                  <p className="text-[12.5px] text-slate-500 mt-1 leading-relaxed">
                    {step.deskripsi}
                  </p>
                </div>
              </div>
              <span className="text-xs font-bold text-brand-blue inline-flex items-center gap-1">
                <span>Periksa berkas</span>
                <span className="group-hover:translate-x-0.5 transition-transform">→</span>
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* SECTION 3: FITUR UTAMA PORTAL (BENTO CARDS) */}
      <section aria-label="Fitur Utama SIMON SPP" className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <span className="text-[11.5px] font-bold uppercase tracking-[0.12em] text-brand-blue">
              Layanan &amp; Modul Aplikasi
            </span>
            <h2 className="font-wordmark text-[22px] sm:text-[25px] font-extrabold text-slate-900 mt-1">
              Semua Kebutuhan Monitoring dalam Satu Tempat
            </h2>
          </div>
          <span className="text-xs font-semibold text-slate-500 tabular-nums">
            {`${rekap.rekapPU.length} Petugas Ukur • ${rekap.rekapPG.length} Petugas Gambar • ${rekap.rekapPermohonan.length} Jenis Permohonan`}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {fiturKartu.map((f) => (
            <button
              key={f.id}
              id={f.id}
              type="button"
              onClick={f.onClick}
              className="group text-left bg-white rounded-[24px] p-6 shadow-card border border-slate-200/70 hover:border-brand-blue/40 hover:-translate-y-1 transition-smooth flex items-start gap-4"
            >
              <div
                className={`w-12 h-12 rounded-2xl ${f.iconBg} flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform`}
              >
                {f.icon}
              </div>
              <div className="min-w-0 flex-1 space-y-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  {f.tag}
                </span>
                <h3 className="text-[17px] font-extrabold text-slate-900 group-hover:text-brand-blue transition-smooth">
                  {f.judul}
                </h3>
                <p className="text-[13px] text-slate-500 leading-relaxed">{f.deskripsi}</p>
                <div className="pt-1">
                  <span className="inline-flex items-center gap-1.5 text-[13px] font-bold text-brand-blue">
                    <span>{f.cta}</span>
                    <span className="group-hover:translate-x-1 transition-transform">→</span>
                  </span>
                </div>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* SECTION 4: CTA RINGKAS BAWAH */}
      <section className="rounded-[26px] bg-white border border-slate-200/80 shadow-card p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-5">
        <div className="space-y-1">
          <p className="text-[11.5px] font-bold uppercase tracking-[0.1em] text-brand-blue">
            Akses Cepat Data OPNAME
          </p>
          <h3 className="font-wordmark text-[20px] font-extrabold text-slate-900">
            Ingin memeriksa seluruh {stats.total.toLocaleString('id-ID')} berkas atau mengekspor
            laporan?
          </h3>
          <p className="text-[13px] text-slate-500">
            Seluruh data ({formatPersen(selesaiCount, stats.total)} tuntas) siap dicari, diurutkan,
            dan diekspor ke format Excel kapan saja.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => onPindahHalaman('pantau')}
            className="h-11 px-5 rounded-xl bg-brand-blue hover:bg-brand-blueDark text-white text-[13px] font-bold shadow-blue-glow transition-smooth"
          >
            Buka Pantau Berkas
          </button>
          {adalahAdmin ? (
            <button
              type="button"
              onClick={() => onPindahHalaman('atur')}
              className="h-11 px-4 rounded-xl bg-[#F4F7FB] hover:bg-slate-100 border border-slate-200 text-slate-700 text-[13px] font-semibold transition-smooth"
            >
              Lihat Arti Status
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onPindahHalaman('rekap')}
              className="h-11 px-4 rounded-xl bg-[#F4F7FB] hover:bg-slate-100 border border-slate-200 text-slate-700 text-[13px] font-semibold transition-smooth"
            >
              Lihat Rekap &amp; Tunggakan
            </button>
          )}
        </div>
      </section>
    </div>
  );
}
