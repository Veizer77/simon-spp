'use client';

import React, { useMemo } from 'react';
import { PinRowButton } from '@/components/PinControls';
import {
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
      langkah: '1',
      judul: 'SPK & Pengukuran (PU)',
      jumlah: rekap.belumSetorPU,
      labelJumlah: 'belum setor PU',
      deskripsi: 'Berkas ukur sudah terbit SPK dan sedang dikerjakan Petugas Ukur di lapangan.',
      kode: 'BELUM_SETOR_PU',
      accent: 'from-amber-500 to-orange-500',
      badge: 'bg-amber-50 text-amber-800 border-amber-200',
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
      langkah: '2',
      judul: 'Pemetaan (PG)',
      jumlah: rekap.prosesPG,
      labelJumlah: 'proses PG',
      deskripsi: 'Berkas sedang dipetakan bidangnya dan entry Surat Ukur (SU) oleh Petugas Gambar.',
      kode: 'PROSES_PG',
      accent: 'from-cyan-500 to-teal-500',
      badge: 'bg-cyan-50 text-cyan-800 border-cyan-200',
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
      langkah: '3',
      judul: 'Verifikasi KORSUB',
      jumlah: rekap.verifikasiKorsub,
      labelJumlah: 'berkas KORSUB',
      deskripsi: 'Seluruh berkas yang tercatat pada kolom Korsub Tematik maupun Korsub Survei.',
      kode: 'VERIFIKASI_KORSUB',
      accent: 'from-sky-500 to-blue-600',
      badge: 'bg-sky-50 text-sky-800 border-sky-200',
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
      langkah: '4',
      judul: 'Pemeriksaan & Persetujuan Kasi',
      jumlah: rekap.antreKasi,
      labelJumlah: 'antre Kasi',
      deskripsi: 'Berkas lolos verifikasi Korsub dan menunggu pemeriksaan serta persetujuan Kasi.',
      kode: 'ANTRE_KASI',
      accent: 'from-indigo-500 to-violet-600',
      badge: 'bg-indigo-50 text-indigo-800 border-indigo-200',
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
      langkah: '5',
      judul: 'Siap Serah',
      jumlah: rekap.kasiBelumSelesai,
      labelJumlah: 'siap serah',
      deskripsi: 'Sudah disetujui Kasi dan siap diserahkan menuju 307, LOKET, atau PHP.',
      kode: 'KASI_BELUM_SELESAI',
      accent: 'from-emerald-500 to-teal-600',
      badge: 'bg-emerald-50 text-emerald-800 border-emerald-200',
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

  const fiturKartu = [
    {
      id: 'card-fitur-pantau',
      tag: 'Pencarian & Monitoring',
      judul: 'Pantau Daftar Berkas',
      deskripsi:
        'Telusuri seluruh kolom OPNAME, saring berdasarkan status, desa, kecamatan, PU, PG, periode bulan, urutkan terlama tertahan, dan ekspor Excel.',
      cta: 'Buka Pantau Berkas',
      accent: 'from-sky-500 to-blue-600',
      tagBadge: 'bg-blue-50 text-blue-700 border-blue-200',
      onClick: () => onPindahHalaman('pantau'),
      icon: (
        <svg
          className="w-11 h-11 xl:w-12 xl:h-12 drop-shadow-xs"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M21 21l-4.35-4.35M10.5 18a7.5 7.5 0 100-15 7.5 7.5 0 000 15z" />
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
      accent: 'from-emerald-500 to-teal-600',
      tagBadge: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      onClick: () => onPindahHalaman('rekap'),
      icon: (
        <svg
          className="w-11 h-11 xl:w-12 xl:h-12 drop-shadow-xs"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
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
      accent: 'from-indigo-500 to-violet-600',
      tagBadge: 'bg-violet-50 text-violet-700 border-violet-200',
      onClick: onBukaGrafikPantau,
      icon: (
        <svg
          className="w-11 h-11 xl:w-12 xl:h-12 drop-shadow-xs"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M3 3v18h18M7 14l4-4 4 4 5-6" />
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
      accent: 'from-amber-500 to-orange-500',
      tagBadge: 'bg-amber-50 text-amber-800 border-amber-200',
      onClick: adalahAdmin ? () => onPindahHalaman('kelola') : onBukaLoginAdmin,
      icon: (
        <svg
          className="w-11 h-11 xl:w-12 xl:h-12 drop-shadow-xs"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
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

        <div className="grid grid-cols-1 sm:grid-cols-2 min-[900px]:grid-cols-5 gap-3 xl:gap-4">
          {alurTahapan.map((step, idx) => (
            <button
              key={step.kode}
              type="button"
              onClick={() => onPilihTahapanKePantau(step.kode)}
              className={`group text-left bg-white rounded-[22px] overflow-hidden p-0 shadow-card border border-slate-200/70 hover:border-brand-blue/40 hover:-translate-y-1 transition-smooth flex flex-col ${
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
                <span className="absolute top-2.5 left-2.5 w-6 h-6 rounded-full bg-black/25 backdrop-blur-xs text-white text-[11px] font-extrabold flex items-center justify-center ring-1 ring-white/30 tabular-nums">
                  {step.langkah}
                </span>
                <span className="relative z-10 group-hover:scale-110 transition-transform duration-200">
                  {step.icon}
                </span>
              </div>

              <div className="p-3.5 xl:p-4 flex-1 flex flex-col justify-between gap-3 w-full">
                <div className="space-y-2.5">
                  <span
                    className={`inline-flex w-fit px-2.5 py-0.5 rounded-full text-[11px] font-bold border tabular-nums ${step.badge}`}
                  >
                    {`${step.jumlah.toLocaleString('id-ID')} ${step.labelJumlah}`}
                  </span>
                  <div>
                    <h3 className="text-[13.5px] xl:text-[15px] font-extrabold text-slate-900 leading-snug group-hover:text-brand-blue transition-smooth">
                      {step.judul}
                    </h3>
                    <p className="text-[11.5px] xl:text-[12.5px] text-slate-500 mt-1 leading-relaxed">
                      {step.deskripsi}
                    </p>
                  </div>
                </div>
                <span className="text-xs font-bold text-brand-blue inline-flex items-center gap-1">
                  <span>Periksa berkas</span>
                  <span className="group-hover:translate-x-0.5 transition-transform">→</span>
                </span>
              </div>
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

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 xl:gap-5">
          {fiturKartu.map((f) => (
            <button
              key={f.id}
              id={f.id}
              type="button"
              onClick={f.onClick}
              className="group text-left bg-white rounded-[24px] overflow-hidden p-0 shadow-card border border-slate-200/70 hover:border-brand-blue/40 hover:-translate-y-1 transition-smooth flex flex-col sm:flex-row items-stretch"
            >
              <div
                className={`relative w-full h-24 sm:w-28 lg:w-32 sm:h-auto bg-gradient-to-br ${f.accent} text-white flex items-center justify-center overflow-hidden shrink-0`}
              >
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute -right-5 -bottom-5 w-24 h-24 rounded-full bg-white/15"
                />
                <span className="relative z-10 group-hover:scale-110 transition-transform duration-200">
                  {f.icon}
                </span>
              </div>
              <div className="min-w-0 flex-1 p-5 flex flex-col justify-between gap-2.5">
                <div className="space-y-2">
                  <span
                    className={`inline-flex w-fit px-2.5 py-0.5 rounded-full text-[10.5px] font-bold uppercase tracking-wider border ${f.tagBadge}`}
                  >
                    {f.tag}
                  </span>
                  <h3 className="text-[16.5px] font-extrabold text-slate-900 leading-snug group-hover:text-brand-blue transition-smooth">
                    {f.judul}
                  </h3>
                  <p className="text-[12.5px] text-slate-500 leading-relaxed">{f.deskripsi}</p>
                </div>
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
    </div>
  );
}
