'use client';

import React from 'react';
import { BULAN_ID, BULAN_PANJANG, STATUS_STANDAR_LIST } from '@/data/constants';
import {
  adalahStatusTuntas,
  adalahTanggalISOValid,
  formatPersen,
  formatRentangBulanTeks,
} from '@/lib/berkas-engine';
import type { BerkasRecord, RentangGrafik, StatistikData } from '@/types/simon';

interface ChartsSectionProps {
  stats: StatistikData;
  dataUntukTren: BerkasRecord[];
  grafikTampil: boolean;
  statusFilter: string;
  kartuKpiAktif: string | null;
  irisanDonatAktif: string | null;
  donatSegmenDipilih: string;
  bulanPosisiFilter: string | null;
  periodeBulanDari: string;
  periodeBulanSampai: string;
  rentangGrafikTren: RentangGrafik;
  garisTotalTampil: boolean;
  garisSelesaiTampil: boolean;
  garisAktifTampil: boolean;
  onToggleGrafik: () => void;
  onPilihStatusStrip: (status: string) => void;
  onUbahRentangTren: (rentang: RentangGrafik) => void;
  onToggleGarisTren: (jenis: 'total' | 'selesai' | 'aktif') => void;
  onKlikBulanTren: (ym: string) => void;
  onHapusFocusTren: () => void;
  onPilihIrisanDonat: (kode: string) => void;
}

const WARNA_DOT_STRIP: Record<string, string> = {
  'Diproses SPP': 'bg-blue-500',
  '307': 'bg-cyan-500',
  LOKET: 'bg-[#4C3277]',
  PHP: 'bg-emerald-500',
  'SP BA': 'bg-indigo-500',
  Disurati: 'bg-amber-500',
  Ditutup: 'bg-slate-400',
  Bermasalah: 'bg-rose-500',
  Lainnya: 'bg-purple-500',
};

export default function ChartsSection({
  stats,
  dataUntukTren,
  grafikTampil,
  statusFilter,
  kartuKpiAktif,
  irisanDonatAktif,
  donatSegmenDipilih,
  bulanPosisiFilter,
  periodeBulanDari,
  periodeBulanSampai,
  rentangGrafikTren,
  garisTotalTampil,
  garisSelesaiTampil,
  garisAktifTampil,
  onToggleGrafik,
  onPilihStatusStrip,
  onUbahRentangTren,
  onToggleGarisTren,
  onKlikBulanTren,
  onHapusFocusTren,
  onPilihIrisanDonat,
}: ChartsSectionProps) {
  const sppCount = stats.perStatus['Diproses SPP'] || 0;
  const disuratiTutupCount =
    (stats.perStatus['Disurati'] || 0) + (stats.perStatus['Ditutup'] || 0);
  const selesaiGroupCount =
    (stats.perStatus['LOKET'] || 0) + (stats.perStatus['PHP'] || 0);

  // Chip filter aktif grafik
  const partsChip: string[] = [];
  if (statusFilter !== 'ALL') {
    partsChip.push(`Status: ${statusFilter}`);
  } else if (kartuKpiAktif && kartuKpiAktif !== 'ALL') {
    const labelKpi: Record<string, string> = {
      SPP: `Diproses SPP (${sppCount.toLocaleString('id-ID')})`,
      DISURATI_TUTUP: `Disurati & Ditutup (${disuratiTutupCount.toLocaleString('id-ID')})`,
      SELESAI_GROUP: `Selesai (${selesaiGroupCount.toLocaleString('id-ID')})`,
      BELUM_SELESAI: 'Belum Selesai',
    };
    partsChip.push(labelKpi[kartuKpiAktif] || 'Semua');
  } else if (irisanDonatAktif) {
    const labelDonat: Record<string, string> = {
      SPP: 'Diproses SPP',
      PHP: 'PHP',
      LOKET: 'LOKET',
      DISURATI_TUTUP: 'Disurati & Ditutup',
      SP_BA_307: 'SP BA & 307',
      MASALAH_LAIN: 'Bermasalah & Lainnya',
    };
    partsChip.push(labelDonat[irisanDonatAktif] || irisanDonatAktif);
  }
  if (bulanPosisiFilter && /^\d{4}-\d{2}$/.test(bulanPosisiFilter)) {
    const [th, bl] = bulanPosisiFilter.split('-');
    const nmBln = `${BULAN_ID[Number(bl) - 1] || bl} ${th}`;
    partsChip.push(`Bulan: ${nmBln}`);
  }
  const teksPeriodeChip = formatRentangBulanTeks(periodeBulanDari, periodeBulanSampai, true);
  if (teksPeriodeChip) {
    partsChip.push(`Periode: ${teksPeriodeChip}`);
  }

  // Hitung seri bulanan grafik tren
  const petaBulan = new Map<
    string,
    { ym: string; tahun: number; bulan: number; total: number; selesai: number; aktif: number }
  >();
  dataUntukTren.forEach((b) => {
    if (!adalahTanggalISOValid(b.tanggalPosisiISO)) return;
    const m = /^(\d{4})-(\d{2})-\d{2}$/.exec(b.tanggalPosisiISO);
    if (!m) return;
    const ym = `${m[1]}-${m[2]}`;
    if (!petaBulan.has(ym)) {
      petaBulan.set(ym, {
        ym,
        tahun: Number(m[1]),
        bulan: Number(m[2]) - 1,
        total: 0,
        selesai: 0,
        aktif: 0,
      });
    }
    const e = petaBulan.get(ym)!;
    e.total += 1;
    if (adalahStatusTuntas(b.statusStandar)) e.selesai += 1;
    else e.aktif += 1;
  });

  let seri = Array.from(petaBulan.values()).sort((a, b) => a.ym.localeCompare(b.ym));
  if (rentangGrafikTren === '6B' && seri.length > 6) seri = seri.slice(-6);

  const seriUntukSkala = seri.map((s) =>
    Math.max(
      garisTotalTampil ? s.total : 0,
      garisSelesaiTampil ? s.selesai : 0,
      garisAktifTampil ? s.aktif : 0
    )
  );
  const maxRaw = Math.max(...seriUntukSkala, 4);
  const stepBase = maxRaw > 50 ? 10 : 1;
  const stepY = Math.ceil(maxRaw / 5 / stepBase) * stepBase || 1;
  const yMax = stepY * 5;
  const xStart = 68;
  const xEnd = 678;
  const yTop = 20;
  const yBottom = 220;
  const satuTahunSama = new Set(seri.map((s) => s.tahun)).size === 1;

  const titik = seri.map((s, idx) => {
    const x =
      seri.length === 1
        ? (xStart + xEnd) / 2
        : xStart + ((xEnd - xStart) * idx) / (seri.length - 1);
    const yTotal = yBottom - (s.total / yMax) * (yBottom - yTop);
    const ySelesai = yBottom - (s.selesai / yMax) * (yBottom - yTop);
    const yAktif = yBottom - (s.aktif / yMax) * (yBottom - yTop);
    const label =
      seri.length > 8 && satuTahunSama
        ? BULAN_ID[s.bulan]
        : `${BULAN_ID[s.bulan]} ${String(s.tahun).slice(-2)}`;
    const namaPanjang = `${BULAN_PANJANG[s.bulan]} ${s.tahun}`;
    return { ...s, x, yTotal, ySelesai, yAktif, label, namaPanjang };
  });

  const buatPathSmooth = (
    pts: typeof titik,
    keyY: 'yTotal' | 'ySelesai' | 'yAktif'
  ): string => {
    if (pts.length === 0) return '';
    if (pts.length === 1) {
      return `M ${(pts[0].x - 24).toFixed(1)} ${pts[0][keyY].toFixed(1)} L ${(pts[0].x + 24).toFixed(1)} ${pts[0][keyY].toFixed(1)}`;
    }
    let d = `M ${pts[0].x.toFixed(1)} ${pts[0][keyY].toFixed(1)}`;
    for (let i = 1; i < pts.length; i++) {
      const prev = pts[i - 1];
      const curr = pts[i];
      const cx = ((prev.x + curr.x) / 2).toFixed(1);
      d += ` C ${cx} ${prev[keyY].toFixed(1)}, ${cx} ${curr[keyY].toFixed(1)}, ${curr.x.toFixed(1)} ${curr[keyY].toFixed(1)}`;
    }
    return d;
  };

  const dMasuk = buatPathSmooth(titik, 'yTotal');
  const dSelesai = buatPathSmooth(titik, 'ySelesai');
  const dAktif = buatPathSmooth(titik, 'yAktif');
  const dArea =
    titik.length > 1
      ? `${dMasuk} L ${titik[titik.length - 1].x.toFixed(1)} ${yBottom} L ${titik[0].x.toFixed(1)} ${yBottom} Z`
      : '';

  const titikFokus =
    titik.length > 0
      ? (bulanPosisiFilter && titik.find((t) => t.ym === bulanPosisiFilter)) ||
        titik[titik.length - 1]
      : null;

  const yAnchor = titikFokus
    ? garisTotalTampil
      ? titikFokus.yTotal
      : garisAktifTampil
      ? titikFokus.yAktif
      : titikFokus.ySelesai
    : 0;

  const boxW = 190;
  const boxH = 80;
  const boxX = titikFokus ? Math.min(Math.max(titikFokus.x - boxW / 2, 12), 720 - boxW - 12) : 0;
  const tipX = titikFokus ? Math.min(Math.max(titikFokus.x, boxX + 14), boxX + boxW - 14) : 0;
  const letakDiBawah = yAnchor < 108;
  const boxY = letakDiBawah ? yAnchor + 14 : yAnchor - boxH - 12;
  const triPts = letakDiBawah
    ? `${tipX - 6},${boxY} ${tipX},${boxY - 7} ${tipX + 6},${boxY}`
    : `${tipX - 6},${boxY + boxH} ${tipX},${boxY + boxH + 7} ${tipX + 6},${boxY + boxH}`;
  const hitWidth = titik.length > 1 ? Math.max(28, (xEnd - xStart) / titik.length) : 120;

  const periodLabel =
    titik.length === 0
      ? 'Tidak ada data'
      : titik[0].namaPanjang === titik[titik.length - 1].namaPanjang
      ? titik[0].namaPanjang
      : `${titik[0].namaPanjang} – ${titik[titik.length - 1].namaPanjang}`;

  const clickHintText =
    titik.length === 0
      ? 'Ubah filter untuk melihat tren bulanan'
      : bulanPosisiFilter && titikFokus && titik.some((t) => t.ym === bulanPosisiFilter)
      ? `Tabel disaring ke ${titikFokus.namaPanjang} (klik lagi untuk lepas)`
      : 'Klik bulan pada grafik untuk menyaring tabel';

  // Grafik Donat
  const totalDonat = stats.total || 1;
  const keliling = 2 * Math.PI * 72;
  const kelompokDonat = [
    {
      kode: 'SPP',
      label: 'Diproses SPP',
      jumlah: stats.perStatus['Diproses SPP'] || 0,
      warna: '#1E78FF',
      dotClass: 'bg-brand-blue',
      hoverClass: 'hover:text-brand-blue',
    },
    {
      kode: 'PHP',
      label: 'PHP',
      jumlah: stats.perStatus['PHP'] || 0,
      warna: '#10B981',
      dotClass: 'bg-emerald-500',
      hoverClass: 'hover:text-emerald-600',
    },
    {
      kode: 'LOKET',
      label: 'LOKET',
      jumlah: stats.perStatus['LOKET'] || 0,
      warna: '#4C3277',
      dotClass: 'bg-[#4C3277]',
      hoverClass: 'hover:text-[#4C3277]',
    },
    {
      kode: 'DISURATI_TUTUP',
      label: 'Disurati & Ditutup',
      jumlah: (stats.perStatus['Disurati'] || 0) + (stats.perStatus['Ditutup'] || 0),
      warna: '#FACC15',
      dotClass: 'bg-brand-yellow',
      hoverClass: 'hover:text-amber-500',
    },
    {
      kode: 'SP_BA_307',
      label: 'SP BA & 307',
      jumlah: (stats.perStatus['SP BA'] || 0) + (stats.perStatus['307'] || 0),
      warna: '#06B6D4',
      dotClass: 'bg-cyan-500',
      hoverClass: 'hover:text-cyan-600',
    },
    {
      kode: 'MASALAH_LAIN',
      label: 'Bermasalah & Lainnya',
      jumlah: (stats.perStatus['Bermasalah'] || 0) + (stats.perStatus['Lainnya'] || 0),
      warna: '#FB923C',
      dotClass: 'bg-brand-orange',
      hoverClass: 'hover:text-brand-orange',
    },
  ];

  let donatOffset = 0;
  const segmenDonat = kelompokDonat.map((k) => {
    const panjang = (k.jumlah / totalDonat) * keliling;
    const currentOffset = donatOffset;
    donatOffset += panjang;
    return { ...k, panjang, offset: currentOffset };
  });

  const fokusDonat =
    kelompokDonat.find((k) => k.kode === (irisanDonatAktif || donatSegmenDipilih)) ||
    kelompokDonat[0];

  return (
    <>
      <div id="bar-kontrol-grafik" className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
          <span className="w-1.5 h-4 rounded-full bg-brand-blue" />
          <span id="lbl-status-seksi-grafik">
            {grafikTampil
              ? 'Grafik & Filter Cepat Status'
              : 'Grafik & filter cepat status disembunyikan'}
          </span>
        </div>
        <button
          type="button"
          id="btn-toggle-grafik"
          onClick={onToggleGrafik}
          className="px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 border border-slate-200/80 shadow-xs text-[12px] font-semibold text-slate-700 flex items-center gap-2 shrink-0 w-fit transition-smooth"
        >
          <svg
            className="w-4 h-4 text-brand-blue"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth="2"
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M3 3v18h18M7 14l4-4 4 4 5-6" />
          </svg>
          <span id="lbl-toggle-grafik">
            {grafikTampil ? 'Sembunyikan Grafik' : 'Tampilkan Grafik'}
          </span>
        </button>
      </div>

      {grafikTampil && (
        <div id="grafik-collapsible-area" className="space-y-6">
          {/* Strip Filter Status */}
          <section
            id="section-status-strip"
            aria-label="Pilihan Filter Status Grafik"
            className="bg-white rounded-[20px] p-3.5 sm:px-5 shadow-card"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2" id="status-breakdown-strip">
                {STATUS_STANDAR_LIST.map((st) => {
                  const aktif = statusFilter === st;
                  return (
                    <button
                      key={st}
                      type="button"
                      onClick={() => onPilihStatusStrip(st)}
                      className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-2 border transition-smooth ${
                        aktif
                          ? 'bg-brand-blue text-white border-brand-blue shadow-xs'
                          : 'bg-[#F7F9FC] hover:bg-slate-100 text-slate-700 border-slate-200/70'
                      }`}
                    >
                      <span
                        className={`w-2 h-2 rounded-full ${aktif ? 'bg-white' : WARNA_DOT_STRIP[st]}`}
                      />
                      <span>{st}</span>
                    </button>
                  );
                })}
              </div>
              <span className="text-[11.5px] font-medium text-slate-400 hidden xl:inline shrink-0">
                Klik status untuk saring grafik &amp; tabel
              </span>
            </div>
          </section>

          {/* Visualisasi Grafik Dinamis */}
          <section
            id="section-visual-grafik"
            aria-label="Grafik Tren dan Komposisi Berkas"
            className="grid grid-cols-1 lg:grid-cols-12 gap-6"
          >
            <div className="lg:col-span-8 bg-white rounded-[20px] p-6 shadow-card flex flex-col justify-between min-w-0">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <div className="flex flex-wrap items-center gap-2.5 min-w-0">
                  <h3 className="text-[17px] font-bold text-slate-900">
                    Tren Berkas per Bulan (Tgl Posisi)
                  </h3>
                  {partsChip.length > 0 && (
                    <button
                      type="button"
                      id="chart-focus-chip"
                      onClick={onHapusFocusTren}
                      title="Klik untuk hapus filter aktif grafik"
                      className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-blue-50 text-brand-blue hover:bg-blue-100 transition-smooth"
                    >
                      {`${partsChip.join(' • ')} ×`}
                    </button>
                  )}
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <div className="inline-flex rounded-lg bg-[#F7F9FC] p-0.5 border border-slate-200/80 text-[11px]">
                    <button
                      type="button"
                      id="btn-tren-6b"
                      onClick={() => onUbahRentangTren('6B')}
                      className={
                        rentangGrafikTren === '6B'
                          ? 'px-2.5 py-1 rounded-md font-bold bg-white text-brand-blue shadow-2xs transition-smooth'
                          : 'px-2.5 py-1 rounded-md font-semibold text-slate-600 hover:text-slate-900 transition-smooth'
                      }
                    >
                      6 Bulan
                    </button>
                    <button
                      type="button"
                      id="btn-tren-all"
                      onClick={() => onUbahRentangTren('ALL')}
                      className={
                        rentangGrafikTren === 'ALL'
                          ? 'px-2.5 py-1 rounded-md font-bold bg-white text-brand-blue shadow-2xs transition-smooth'
                          : 'px-2.5 py-1 rounded-md font-semibold text-slate-600 hover:text-slate-900 transition-smooth'
                      }
                    >
                      Semua Bulan
                    </button>
                  </div>
                  <span
                    id="chart-period-label"
                    className="px-2.5 py-1 rounded-lg border border-slate-200/80 text-[11.5px] font-medium text-slate-500 whitespace-nowrap"
                  >
                    {periodLabel}
                  </span>
                </div>
              </div>

              <div className="relative w-full pt-1 select-none">
                <svg id="trend-chart-svg" viewBox="0 0 720 270" className="w-full h-auto overflow-visible">
                  {titik.length === 0 ? (
                    <text x="360" y="135" textAnchor="middle" className="text-sm fill-slate-400">
                      Tidak ada berkas dengan TGL POSISI valid pada filter ini
                    </text>
                  ) : (
                    <>
                      <defs>
                        <linearGradient id="areaGradSimon" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#257CFF" stopOpacity="0.20" />
                          <stop offset="85%" stopColor="#257CFF" stopOpacity="0.02" />
                          <stop offset="100%" stopColor="#257CFF" stopOpacity="0.0" />
                        </linearGradient>
                      </defs>

                      <g className="text-[11px] fill-slate-400 font-medium tabular-nums">
                        {[0, 1, 2, 3, 4, 5].map((i) => {
                          const val = stepY * (5 - i);
                          const y = yTop + ((yBottom - yTop) * i) / 5;
                          return (
                            <React.Fragment key={i}>
                              <text x="38" y={y + 4} textAnchor="end">
                                {val.toLocaleString('id-ID')}
                              </text>
                              <line x1="48" y1={y} x2="705" y2={y} className="chart-grid-line" />
                            </React.Fragment>
                          );
                        })}
                      </g>

                      {bulanPosisiFilter &&
                        titikFokus &&
                        titik.some((t) => t.ym === bulanPosisiFilter) && (
                          <line
                            x1={titikFokus.x.toFixed(1)}
                            y1={yTop}
                            x2={titikFokus.x.toFixed(1)}
                            y2={yBottom}
                            stroke="#257CFF"
                            strokeWidth="1.8"
                            strokeDasharray="3 3"
                            opacity="0.55"
                          />
                        )}

                      {dArea && garisTotalTampil && (
                        <path
                          d={dArea}
                          fill="url(#areaGradSimon)"
                          className="transition-smooth pointer-events-none"
                        />
                      )}

                      <path
                        id="simon-selesai-line"
                        d={dSelesai}
                        fill="none"
                        stroke="#B030F8"
                        strokeWidth="2.2"
                        strokeDasharray="5 5"
                        style={{ opacity: garisSelesaiTampil ? '1' : '0.1' }}
                        className="transition-smooth pointer-events-none"
                      />
                      <path
                        id="simon-aktif-line"
                        d={dAktif}
                        fill="none"
                        stroke="#FB923C"
                        strokeWidth="2.4"
                        strokeLinecap="round"
                        style={{ opacity: garisAktifTampil ? '1' : '0.1' }}
                        className="transition-smooth pointer-events-none"
                      />
                      <path
                        id="simon-total-line"
                        d={dMasuk}
                        fill="none"
                        stroke="#1967E5"
                        strokeWidth="2.6"
                        strokeLinecap="round"
                        style={{ opacity: garisTotalTampil ? '1' : '0.1' }}
                        className="transition-smooth pointer-events-none"
                      />

                      <g className="pointer-events-none">
                        {titik.map((t) => (
                          <React.Fragment key={t.ym}>
                            {garisTotalTampil && (
                              <circle
                                cx={t.x.toFixed(1)}
                                cy={t.yTotal.toFixed(1)}
                                r={bulanPosisiFilter === t.ym ? '4.5' : '3'}
                                fill="#1967E5"
                                stroke="#FFFFFF"
                                strokeWidth="1.5"
                              />
                            )}
                            {garisAktifTampil && (
                              <circle
                                cx={t.x.toFixed(1)}
                                cy={t.yAktif.toFixed(1)}
                                r={bulanPosisiFilter === t.ym ? '4' : '2.8'}
                                fill="#FB923C"
                                stroke="#FFFFFF"
                                strokeWidth="1.3"
                              />
                            )}
                          </React.Fragment>
                        ))}
                      </g>

                      <g>
                        {titik.map((t) => (
                          <rect
                            key={t.ym}
                            onClick={() => onKlikBulanTren(t.ym)}
                            x={(t.x - hitWidth / 2).toFixed(1)}
                            y="10"
                            width={hitWidth.toFixed(1)}
                            height="248"
                            rx="6"
                            className="fill-transparent hover:fill-brand-blue/[0.04] cursor-pointer"
                          >
                            <title>{`${t.namaPanjang}: Total ${t.total}, Selesai/Tutup ${t.selesai}, Belum Selesai ${t.aktif}`}</title>
                          </rect>
                        ))}
                      </g>

                      {titikFokus && (
                        <g id="simon-chart-callout" className="transition-smooth pointer-events-none">
                          <circle
                            cx={titikFokus.x.toFixed(1)}
                            cy={yAnchor.toFixed(1)}
                            r="5"
                            fill="#FFFFFF"
                            stroke="#0F172A"
                            strokeWidth="2.5"
                          />
                          <g transform={`translate(${boxX.toFixed(1)}, ${boxY.toFixed(1)})`}>
                            <rect
                              x="0"
                              y="0"
                              width={boxW}
                              height={boxH}
                              rx="10"
                              fill="#0B0F23"
                              className="shadow-tooltip"
                            />
                            <text
                              id="callout-bulan"
                              x="12"
                              y="18"
                              fill="#94A3B8"
                              fontSize="10.5"
                              fontWeight="700"
                            >
                              {titikFokus.namaPanjang}
                            </text>
                            <circle cx="16" cy="33" r="3" fill="#257CFF" />
                            <text x="24" y="36.5" fill="#E2E8F0" fontSize="10.5" fontWeight="500">
                              Total:
                            </text>
                            <text
                              id="callout-masuk"
                              x="178"
                              y="36.5"
                              textAnchor="end"
                              fill="#FFFFFF"
                              fontSize="10.5"
                              fontWeight="700"
                            >
                              {`${titikFokus.total.toLocaleString('id-ID')} berkas`}
                            </text>
                            <circle cx="16" cy="49" r="3" fill="#B030F8" />
                            <text x="24" y="52.5" fill="#E2E8F0" fontSize="10.5" fontWeight="500">
                              Tuntas:
                            </text>
                            <text
                              id="callout-selesai"
                              x="178"
                              y="52.5"
                              textAnchor="end"
                              fill="#FFFFFF"
                              fontSize="10.5"
                              fontWeight="700"
                            >
                              {`${titikFokus.selesai.toLocaleString('id-ID')} berkas`}
                            </text>
                            <circle cx="16" cy="65" r="3" fill="#FB923C" />
                            <text x="24" y="68.5" fill="#E2E8F0" fontSize="10.5" fontWeight="500">
                              Belum Selesai:
                            </text>
                            <text
                              id="callout-aktif"
                              x="178"
                              y="68.5"
                              textAnchor="end"
                              fill="#FDBA74"
                              fontSize="10.5"
                              fontWeight="700"
                            >
                              {`${titikFokus.aktif.toLocaleString('id-ID')} berkas`}
                            </text>
                          </g>
                          <polygon points={triPts} fill="#0B0F23" />
                        </g>
                      )}

                      <g className="text-[11px] font-medium cursor-pointer" textAnchor="middle">
                        {titik.map((t) => {
                          const aktif = bulanPosisiFilter === t.ym;
                          return (
                            <text
                              key={t.ym}
                              onClick={() => onKlikBulanTren(t.ym)}
                              className={
                                aktif
                                  ? 'fill-brand-blue font-extrabold'
                                  : 'fill-slate-500 hover:fill-brand-blue hover:font-bold'
                              }
                              x={t.x.toFixed(1)}
                              y="252"
                            >
                              {t.label}
                            </text>
                          );
                        })}
                      </g>
                    </>
                  )}
                </svg>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 pl-2">
                <div className="flex flex-wrap items-center gap-3 sm:gap-5">
                  <button
                    type="button"
                    onClick={() => onToggleGarisTren('total')}
                    className="flex items-center gap-2 px-2 py-1 rounded-lg hover:bg-slate-50 transition-smooth"
                  >
                    <span className="w-2.5 h-2.5 rounded-full bg-brand-blue" />
                    <span
                      id="lbl-garis-total"
                      className={`text-[12px] font-medium text-slate-700 ${
                        garisTotalTampil ? '' : 'line-through opacity-50'
                      }`}
                    >
                      Total di Bulan
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onToggleGarisTren('selesai')}
                    className="flex items-center gap-2 px-2 py-1 rounded-lg hover:bg-slate-50 transition-smooth"
                  >
                    <span className="w-2.5 h-2.5 rounded-full bg-brand-purple" />
                    <span
                      id="lbl-garis-selesai"
                      className={`text-[12px] font-medium text-slate-700 ${
                        garisSelesaiTampil ? '' : 'line-through opacity-50'
                      }`}
                    >
                      Selesai / Ditutup
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onToggleGarisTren('aktif')}
                    className="flex items-center gap-2 px-2 py-1 rounded-lg hover:bg-slate-50 transition-smooth"
                  >
                    <span className="w-2.5 h-2.5 rounded-full bg-brand-orange" />
                    <span
                      id="lbl-garis-aktif"
                      className={`text-[12px] font-medium text-slate-700 ${
                        garisAktifTampil ? '' : 'line-through opacity-50'
                      }`}
                    >
                      Belum Selesai
                    </span>
                  </button>
                </div>
                <span id="chart-click-hint" className="text-[11px] text-slate-400 hidden sm:inline">
                  {clickHintText}
                </span>
              </div>
            </div>

            <div className="lg:col-span-4 bg-white rounded-[20px] p-6 shadow-card flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <h3 className="text-[17px] font-bold text-slate-900">Komposisi Status Berkas</h3>
                <span className="text-[11px] font-semibold text-slate-400">Klik irisan</span>
              </div>
              <div className="relative flex items-center justify-center my-2 select-none">
                <svg
                  id="donut-chart-svg"
                  viewBox="0 0 310 250"
                  className="w-full max-w-[310px] h-auto overflow-visible"
                >
                  <g transform="rotate(-90 155 128)">
                    {segmenDonat.map((k) => {
                      const aktif =
                        irisanDonatAktif === k.kode ||
                        (!irisanDonatAktif && donatSegmenDipilih === k.kode);
                      return (
                        <circle
                          key={k.kode}
                          id={`donut-seg-${k.kode}`}
                          onClick={() => onPilihIrisanDonat(k.kode)}
                          cx="155"
                          cy="128"
                          r="72"
                          fill="none"
                          stroke={k.warna}
                          strokeWidth={aktif ? '28' : '23'}
                          style={{
                            opacity: irisanDonatAktif && irisanDonatAktif !== k.kode ? '0.55' : '1',
                          }}
                          className="donut-segment"
                          strokeDasharray={`${k.panjang.toFixed(2)} ${keliling.toFixed(2)}`}
                          strokeDashoffset={(-k.offset).toFixed(2)}
                        />
                      );
                    })}
                    <circle
                      cx="155"
                      cy="128"
                      r="57"
                      fill="none"
                      stroke="#FFFFFF"
                      strokeOpacity="0.34"
                      strokeWidth="7"
                      className="pointer-events-none"
                    />
                  </g>
                  <text
                    x="155"
                    y="124"
                    textAnchor="middle"
                    className="text-[26px] font-extrabold fill-slate-900 tabular-nums"
                  >
                    {formatPersen(fokusDonat.jumlah, stats.total)}
                  </text>
                  <text
                    x="155"
                    y="143"
                    textAnchor="middle"
                    className="text-[10.5px] font-semibold fill-slate-500"
                  >
                    {fokusDonat.label}
                  </text>
                </svg>
              </div>
              <div
                id="donut-legend-grid"
                className="grid grid-cols-1 2xl:grid-cols-2 gap-y-2 gap-x-3 text-[11.5px] font-semibold text-slate-700 pt-1"
              >
                {kelompokDonat.map((k) => {
                  const aktif = irisanDonatAktif === k.kode;
                  return (
                    <button
                      key={k.kode}
                      type="button"
                      onClick={() => onPilihIrisanDonat(k.kode)}
                      className={`flex items-center gap-1.5 text-left ${k.hoverClass} ${
                        aktif ? 'underline font-bold' : ''
                      } transition-smooth`}
                    >
                      <span className={`w-2.5 h-2.5 rounded-full ${k.dotClass} shrink-0`} />
                      <span className="truncate">{`${k.label} (${formatPersen(k.jumlah, stats.total)})`}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </section>
        </div>
      )}
    </>
  );
}
