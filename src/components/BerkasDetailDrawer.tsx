'use client';

import React, { useMemo } from 'react';
import { PinIcon } from '@/components/PinControls';
import {
  analisisBerkasGanda,
  analisisKondisiBerkas,
  bangunTahapanDariFieldTanggal,
  formatLabelStatus,
  hitungLamaHari,
  normalisasiNamaTeks,
} from '@/lib/berkas-engine';
import { usePinDaftar } from '@/lib/pin-store';
import type {
  BerkasRecord,
  KondisiTone,
  PemetaanStatus,
  Peran,
  TampilanKolomUser,
} from '@/types/simon';

interface BerkasDetailDrawerProps {
  berkas: BerkasRecord | null;
  daftarBerkas: BerkasRecord[];
  peran: Peran;
  bolehLihatKet: boolean;
  tampilanKolom?: TampilanKolomUser;
  tabelPemetaanStatus: PemetaanStatus[];
  onTutup: () => void;
  onPilihBerkasLain?: (id: string) => void;
  onEditDariDrawer: (id: string) => void;
}

export default function BerkasDetailDrawer({
  berkas,
  daftarBerkas,
  peran,
  bolehLihatKet,
  tampilanKolom,
  tabelPemetaanStatus,
  onTutup,
  onPilihBerkasLain,
  onEditDariDrawer,
}: BerkasDetailDrawerProps) {
  const tampilKet = peran === 'ADMIN' ? true : (tampilanKolom?.keterangan ?? bolehLihatKet);
  const tampilLamaDiPosisi =
    peran === 'ADMIN' ? true : (tampilanKolom?.lamaDiPosisiTerakhir ?? true);
  const tampilStatusStandar =
    peran === 'ADMIN' ? true : (tampilanKolom?.statusStandar ?? true);
  const tampilTulisanAsliPosisi =
    peran === 'ADMIN' ? true : (tampilanKolom?.tulisanAsliPosisi ?? true);
  const { isPinned, togglePin } = usePinDaftar('berkas');
  const terbuka = Boolean(berkas);
  const disematkan = berkas ? isPinned(berkas.id) : false;
  const infoGanda = useMemo(
    () => (berkas ? analisisBerkasGanda(berkas, daftarBerkas) : null),
    [berkas, daftarBerkas]
  );
  const infoKondisi = useMemo(
    () => (berkas ? analisisKondisiBerkas(berkas) : null),
    [berkas]
  );
  const daftarTahapan = useMemo(
    () =>
      berkas
        ? berkas.tahapan && berkas.tahapan.length > 0
          ? berkas.tahapan
          : bangunTahapanDariFieldTanggal(berkas, berkas.statusStandar, berkas.petugas)
        : [],
    [berkas]
  );

  const gayaTone: Record<
    KondisiTone,
    { card: string; badge: string; title: string; dot: string; tag: string }
  > = {
    emerald: {
      card: 'bg-emerald-50/70 dark:bg-emerald-500/15 border-emerald-200 dark:border-emerald-400/30',
      badge: 'bg-emerald-100 dark:bg-emerald-500/20 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-400/30',
      title: 'text-emerald-800 dark:text-emerald-300',
      dot: 'bg-emerald-500',
      tag: 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-400/30',
    },
    blue: {
      card: 'bg-blue-50/75 dark:bg-blue-500/15 border-blue-200 dark:border-blue-400/30',
      badge: 'bg-blue-100 dark:bg-blue-500/20 text-brand-blue border-blue-200 dark:border-blue-400/30',
      title: 'text-brand-blue',
      dot: 'bg-brand-blue',
      tag: 'bg-blue-50 dark:bg-blue-500/15 text-brand-blue border-blue-200 dark:border-blue-400/30',
    },
    amber: {
      card: 'bg-amber-50/80 dark:bg-amber-500/15 border-amber-200 dark:border-amber-400/30',
      badge: 'bg-amber-100 dark:bg-amber-500/20 text-amber-800 dark:text-amber-300 border-amber-300 dark:border-amber-400/40',
      title: 'text-amber-800 dark:text-amber-300',
      dot: 'bg-amber-500',
      tag: 'bg-amber-50 dark:bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-400/30',
    },
    sky: {
      card: 'bg-sky-50/80 dark:bg-sky-500/15 border-sky-200 dark:border-sky-400/30',
      badge: 'bg-sky-100 dark:bg-sky-500/20 text-sky-800 dark:text-sky-300 border-sky-200 dark:border-sky-400/30',
      title: 'text-sky-800 dark:text-sky-300',
      dot: 'bg-sky-500',
      tag: 'bg-sky-50 dark:bg-sky-500/15 text-sky-800 dark:text-sky-300 border-sky-200 dark:border-sky-400/30',
    },
    indigo: {
      card: 'bg-indigo-50/80 dark:bg-indigo-500/15 border-indigo-200 dark:border-indigo-400/30',
      badge: 'bg-indigo-100 dark:bg-indigo-500/20 text-indigo-800 dark:text-indigo-300 border-indigo-200 dark:border-indigo-400/30',
      title: 'text-indigo-800 dark:text-indigo-300',
      dot: 'bg-indigo-500',
      tag: 'bg-indigo-50 dark:bg-indigo-500/15 text-indigo-800 dark:text-indigo-300 border-indigo-200 dark:border-indigo-400/30',
    },
    rose: {
      card: 'bg-rose-50/75 dark:bg-rose-500/15 border-rose-200 dark:border-rose-400/30',
      badge: 'bg-rose-100 dark:bg-rose-500/20 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-400/30',
      title: 'text-rose-700 dark:text-rose-300',
      dot: 'bg-rose-500',
      tag: 'bg-rose-50 dark:bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-400/30',
    },
    orange: {
      card: 'bg-orange-50/80 dark:bg-orange-500/15 border-orange-200 dark:border-orange-400/30',
      badge: 'bg-orange-100 dark:bg-orange-500/20 text-orange-800 dark:text-orange-300 border-orange-200 dark:border-orange-400/30',
      title: 'text-orange-800 dark:text-orange-300',
      dot: 'bg-orange-500',
      tag: 'bg-orange-50 dark:bg-orange-500/15 text-orange-800 dark:text-orange-300 border-orange-200 dark:border-orange-400/30',
    },
    slate: {
      card: 'bg-slate-100/90 dark:bg-slate-800/90 border-slate-200 dark:border-slate-700/70',
      badge: 'bg-white dark:bg-[#10172A] text-slate-700 dark:text-slate-200 border-slate-300 dark:border-slate-600',
      title: 'text-slate-700 dark:text-slate-200',
      dot: 'bg-slate-500',
      tag: 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700/70',
    },
  };

  const gayaSorotFakta = (sorot?: 'rose' | 'amber' | 'emerald' | 'blue') => {
    if (sorot === 'rose') return 'text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-500/15 px-1.5 py-0.5 rounded font-bold';
    if (sorot === 'amber') return 'text-amber-900 dark:text-amber-200 bg-amber-50 dark:bg-amber-500/15 px-1.5 py-0.5 rounded font-bold';
    if (sorot === 'emerald') return 'text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-500/15 px-1.5 py-0.5 rounded font-bold';
    if (sorot === 'blue') return 'text-brand-blue bg-blue-50 dark:bg-blue-500/15 px-1.5 py-0.5 rounded font-bold';
    return 'text-slate-800 dark:text-slate-100 font-semibold';
  };
  const hari = berkas ? hitungLamaHari(berkas.tanggalPosisiISO) : null;
  const aturanStatus = berkas
    ? tabelPemetaanStatus.find(
        (m) => normalisasiNamaTeks(m.kodeExcel) === normalisasiNamaTeks(berkas.posisiAsli || '')
      ) ||
      tabelPemetaanStatus.find((m) => m.statusStandar === berkas.statusStandar) ||
      null
    : null;
  const teksHari = !berkas
    ? '-'
    : hari === null
    ? `Tanggal tidak valid (${berkas.tanggalPosisiTeks})`
    : hari < 0
    ? `Tanggal mendatang (${berkas.tanggalPosisiTeks})`
    : `${hari} hari (sejak ${berkas.tanggalPosisiTeks})`;

  return (
    <>
      {terbuka && (
        <div
          id="detail-drawer-backdrop"
          onClick={onTutup}
          className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs z-[55] transition-smooth"
        />
      )}

      <aside
        id="detail-drawer"
        aria-label="Rincian Berkas"
        aria-hidden={!terbuka}
        className={`fixed top-0 right-0 h-screen w-full max-w-xl bg-white dark:bg-[#10172A] shadow-2xl z-[60] transition-smooth flex flex-col border-l border-slate-100 dark:border-slate-800 ${
          terbuka ? 'translate-x-0' : 'translate-x-full invisible pointer-events-none'
        }`}
      >
        <div className="px-4 py-4 sm:px-6 sm:py-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3 sm:gap-4 bg-[#F7F9FC] dark:bg-[#162038]">
          <div className="min-w-0">
            <span className="text-[11px] font-bold uppercase tracking-wider text-brand-blue">
              Rincian Informasi Berkas
            </span>
            <h3
              id="drawer-nomor-berkas"
              className="text-[17px] sm:text-[20px] font-extrabold text-slate-900 dark:text-slate-100 tabular-nums mt-0.5 truncate"
            >
              {berkas ? `Berkas No. ${berkas.berkas}` : '-'}
            </h3>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {berkas && (
              <button
                type="button"
                id="btn-drawer-pin"
                aria-pressed={disematkan}
                onClick={() => togglePin(berkas.id)}
                className={`h-10 px-3 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 transition-smooth ${
                  disematkan
                    ? 'bg-amber-100 dark:bg-amber-500/20 border-amber-300 dark:border-amber-400/40 text-amber-800 dark:text-amber-300 hover:bg-amber-200/80 dark:hover:bg-amber-500/30'
                    : 'bg-white dark:bg-[#10172A] border-slate-200 dark:border-slate-700/70 text-slate-600 dark:text-slate-300 hover:border-amber-300 dark:hover:border-amber-400/50 hover:text-amber-700 dark:hover:text-amber-200 hover:bg-amber-50 dark:hover:bg-amber-500/20'
                }`}
              >
                <PinIcon filled={disematkan} className="w-3.5 h-3.5" />
                <span>{disematkan ? 'Disematkan' : 'Pin'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={onTutup}
              className="w-10 h-10 rounded-xl bg-white dark:bg-[#10172A] hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700/70 flex items-center justify-center text-slate-600 dark:text-slate-300 transition-smooth"
              aria-label="Tutup Rincian Berkas"
            >
              <svg
                className="w-5 h-5"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth="2"
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>

        <div id="drawer-body-content" className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5 text-[13px]">
          {berkas && (
            <>
              {/* Ringkasan Kondisi & Jejak 5 Tahapan OPNAME (dinamis per berkas) */}
              {infoKondisi && (
                <div
                  id="drawer-ringkasan-kondisi"
                  className="p-4 rounded-2xl bg-[#F7F9FC] dark:bg-[#162038] border border-slate-200/80 dark:border-slate-700/60 space-y-3.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Kondisi Berkas Aktif
                    </span>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {infoKondisi.daftarTagKondisi.map((tag) => (
                        <span
                          key={tag.kode}
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10.5px] font-bold border ${gayaTone[tag.tone].tag}`}
                        >
                          <span className={`w-1.5 h-1.5 rounded-full ${gayaTone[tag.tone].dot}`} />
                          <span>{tag.label}</span>
                        </span>
                      ))}
                      {infoGanda && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10.5px] font-bold border bg-rose-50 dark:bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-400/30">
                          <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
                          <span>{`Berkas Ganda (${infoGanda.jumlahMuncul}x)`}</span>
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Mini Progress 5 Tahapan OPNAME */}
                  <div
                    id="drawer-tahapan-stepper"
                    className="grid grid-cols-2 sm:grid-cols-5 gap-2 sm:gap-1.5 pt-1"
                  >
                    {infoKondisi.langkahTahapan.map((step) => {
                      const clsBox =
                        step.status === 'selesai'
                          ? 'bg-emerald-50 dark:bg-emerald-500/15 border-emerald-200 dark:border-emerald-400/30 text-emerald-800 dark:text-emerald-300'
                          : step.status === 'menunggu'
                          ? 'bg-amber-50 dark:bg-amber-500/15 border-amber-300 dark:border-amber-400/40 text-amber-900 dark:text-amber-200 ring-1 ring-amber-200/70'
                          : 'bg-white dark:bg-[#10172A] border-slate-200/80 dark:border-slate-700/60 text-slate-400';
                      const ikon =
                        step.status === 'selesai'
                          ? '✓'
                          : step.status === 'menunggu'
                          ? '●'
                          : String(step.nomor);
                      return (
                        <div
                          key={step.nomor}
                          className={`rounded-xl border px-2 py-2 text-center last:col-span-2 sm:last:col-span-1 ${clsBox}`}
                        >
                          <div className="text-[10px] font-extrabold uppercase tracking-wide flex items-center justify-center gap-1">
                            <span>{ikon}</span>
                            <span className="truncate">{step.label}</span>
                          </div>
                          <div className="text-[10px] font-semibold mt-0.5 truncate tabular-nums opacity-90">
                            {step.tanggal}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Rincian Diagnostik Berkas Ganda (bila ada) */}
              {infoGanda && (
                <div
                  id="drawer-info-ganda"
                  className={`p-4 rounded-2xl border space-y-3.5 ${
                    infoGanda.tingkatPerhatian === 'tinggi'
                      ? 'bg-rose-50/75 dark:bg-rose-500/15 border-rose-200 dark:border-rose-400/30 text-slate-900 dark:text-slate-100'
                      : 'bg-blue-50/80 dark:bg-blue-500/15 border-blue-200 dark:border-blue-400/30 text-slate-900 dark:text-slate-100'
                  }`}
                >
                  {/* Header status berkas ganda */}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span
                        className={`inline-flex items-center justify-center w-6 h-6 rounded-lg text-xs font-extrabold ${
                          infoGanda.tingkatPerhatian === 'tinggi'
                            ? 'bg-rose-600 text-white'
                            : 'bg-brand-blue text-white'
                        }`}
                      >
                        !
                      </span>
                      <p
                        className={`font-extrabold text-xs uppercase tracking-wider ${
                          infoGanda.tingkatPerhatian === 'tinggi'
                            ? 'text-rose-700 dark:text-rose-300'
                            : 'text-brand-blue'
                        }`}
                      >
                        {`Informasi Berkas Ganda (Muncul ${infoGanda.jumlahMuncul}x)`}
                      </p>
                    </div>
                    <span className="px-2.5 py-0.5 rounded-full bg-white dark:bg-[#10172A] border border-slate-200/80 dark:border-slate-700/60 text-[11px] font-bold text-slate-700 dark:text-slate-200 tabular-nums">
                      {`No. ${berkas.berkas}`}
                    </span>
                  </div>

                  {/* Alasan / Penyebab kenapa berkas ganda */}
                  <div className="rounded-xl bg-white/95 dark:bg-[#10172A]/95 border border-slate-200/70 dark:border-slate-700/60 p-3 space-y-2">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Kenapa Berkas Ini Ditandai Ganda?
                    </p>
                    <p className="text-[12.5px] font-semibold text-slate-800 dark:text-slate-100 leading-relaxed">
                      {infoGanda.penyebabUtama}
                    </p>
                    {infoGanda.perbedaanBidang.length > 0 && (
                      <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                        {infoGanda.perbedaanBidang.map((tag) => (
                          <span
                            key={tag}
                            className={`px-2 py-0.5 rounded-md text-[10.5px] font-bold border ${
                              tag.includes('Pemohon Berbeda') || tag.includes('Desa Berbeda')
                                ? 'bg-rose-50 dark:bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-400/30'
                                : 'bg-amber-50 dark:bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-400/30'
                            }`}
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                    )}
                    {infoGanda.alasanDetail.length > 0 && (
                      <ul className="space-y-1 pt-1 text-[12px] text-slate-600 dark:text-slate-300 list-disc pl-4">
                        {infoGanda.alasanDetail.map((alasan, i) => (
                          <li key={i} className="leading-snug">
                            {alasan}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  {/* Rincian baris mana saja yang ganda (perbandingan) */}
                  {infoGanda.kemunculan.length > 0 && (
                    <div className="space-y-2">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                        {`Daftar Baris Ganda di Sheet OPNAME (${infoGanda.kemunculan.length} Baris):`}
                      </p>
                      <div className="space-y-2">
                        {infoGanda.kemunculan.map((row, idx) => (
                          <div
                            key={`${row.rowExcel}-${idx}`}
                            data-ganda-row={row.rowExcel}
                            className={`rounded-xl p-3 border text-[12px] space-y-1.5 ${
                              row.terpilih
                                ? 'bg-white dark:bg-[#10172A] border-brand-blue/50 shadow-2xs ring-1 ring-brand-blue/15'
                                : 'bg-white/85 dark:bg-[#10172A]/85 border-amber-200/90 dark:border-amber-400/35'
                            }`}
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="font-extrabold text-slate-900 dark:text-slate-100 tabular-nums">
                                {`Baris ${row.rowExcel} Excel`}
                              </span>
                              <span
                                className={`px-2 py-0.5 rounded-full text-[10.5px] font-bold ${
                                  row.terpilih
                                    ? 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-400/30'
                                    : 'bg-amber-50 dark:bg-amber-500/15 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-400/30'
                                }`}
                              >
                                {row.terpilih ? '✓ Dipakai Saat Ini' : 'Baris Ganda Lainnya'}
                              </span>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-3 gap-y-1.5 pt-1 border-t border-slate-100 dark:border-slate-800">
                              <div>
                                <span className="text-[10.5px] text-slate-400 block">
                                  Nama Pemohon
                                </span>
                                <span
                                  className={`font-bold ${
                                    infoGanda.fieldBerbeda.nama
                                      ? 'text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-500/15 px-1 rounded'
                                      : 'text-slate-800 dark:text-slate-100'
                                  }`}
                                >
                                  {row.nama || '-'}
                                </span>
                              </div>
                              <div>
                                <span className="text-[10.5px] text-slate-400 block">
                                  Desa / Kecamatan
                                </span>
                                <span
                                  className={`font-semibold ${
                                    infoGanda.fieldBerbeda.desa || infoGanda.fieldBerbeda.kecamatan
                                      ? 'text-amber-900 dark:text-amber-200 bg-amber-50 dark:bg-amber-500/15 px-1 rounded'
                                      : 'text-slate-700 dark:text-slate-200'
                                  }`}
                                >
                                  {`${row.desa ? `${row.desa}, ` : ''}${row.kecamatan}`}
                                </span>
                              </div>
                              <div>
                                <span className="text-[10.5px] text-slate-400 block">Posisi</span>
                                <span
                                  className={`font-bold ${
                                    infoGanda.fieldBerbeda.posisi
                                      ? 'text-brand-blue bg-blue-50 dark:bg-blue-500/15 px-1 rounded'
                                      : 'text-slate-800 dark:text-slate-100'
                                  }`}
                                >
                                  {row.posisiAsli || '(Kosong)'}
                                </span>
                              </div>
                              <div>
                                <span className="text-[10.5px] text-slate-400 block">
                                  Tanggal Posisi
                                </span>
                                <span
                                  className={`font-semibold tabular-nums ${
                                    infoGanda.fieldBerbeda.tanggal
                                      ? 'text-amber-900 dark:text-amber-200 bg-amber-50 dark:bg-amber-500/15 px-1 rounded'
                                      : 'text-slate-700 dark:text-slate-200'
                                  }`}
                                >
                                  {row.tanggalPosisiTeks || '-'}
                                </span>
                              </div>
                              {(row.namaPU || row.namaPG) && (
                                <div className="col-span-2 text-[11.5px] text-slate-600 dark:text-slate-300">
                                  <span className="text-slate-400">PU / PG: </span>
                                  <span
                                    className={
                                      infoGanda.fieldBerbeda.pu || infoGanda.fieldBerbeda.pg
                                        ? 'font-bold text-amber-900 dark:text-amber-200 bg-amber-50 dark:bg-amber-500/15 px-1 rounded'
                                        : 'font-semibold text-slate-700 dark:text-slate-200'
                                    }
                                  >
                                    {`${row.namaPU || '-'} / ${row.namaPG || '-'}`}
                                  </span>
                                </div>
                              )}
                              {tampilKet && row.keterangan && (
                                <div className="col-span-2 text-[11.5px] text-slate-600 dark:text-slate-300">
                                  <span className="text-slate-400">Keterangan: </span>
                                  <span>{row.keterangan}</span>
                                </div>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Berkas lain dengan nomor sama yang masih aktif di daftar */}
                  {infoGanda.berkasTerkaitDiDaftar.length > 0 && (
                    <div className="rounded-xl bg-white/95 dark:bg-[#10172A]/95 border border-slate-200/80 dark:border-slate-700/60 p-3 space-y-1.5">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        Berkas Lain dengan Nomor Sama di Daftar Aktif:
                      </p>
                      <div className="space-y-1.5">
                        {infoGanda.berkasTerkaitDiDaftar.map((lain) => (
                          <div
                            key={lain.id}
                            className="flex items-center justify-between gap-2 text-xs bg-slate-50 dark:bg-[#141D33] rounded-lg px-2.5 py-1.5"
                          >
                            <div className="min-w-0">
                              <span className="font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                                {lain.berkas}
                              </span>
                              <span className="text-slate-600 dark:text-slate-300">{` — ${lain.nama} (${formatLabelStatus(
                                lain.statusStandar
                              )})`}</span>
                            </div>
                            {onPilihBerkasLain && (
                              <button
                                type="button"
                                onClick={() => onPilihBerkasLain(lain.id)}
                                className="text-[11.5px] font-bold text-brand-blue hover:underline shrink-0"
                              >
                                Buka →
                              </button>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Alasan pemilihan baris aktif */}
                  {infoGanda.alasanDipilih && (
                    <p className="text-[11.5px] text-slate-600 dark:text-slate-300 leading-relaxed pt-0.5">
                      <strong className="text-slate-800 dark:text-slate-100">Penanganan Sistem: </strong>
                      {infoGanda.alasanDipilih}
                    </p>
                  )}
                </div>
              )}

              {/* Rincian Diagnostik Semua Kondisi Aktif pada Berkas Ini */}
              {infoKondisi && infoKondisi.rincianKondisi.length > 0 && (
                <div id="drawer-kondisi-cards" className="space-y-3">
                  {infoKondisi.rincianKondisi.map((k) => {
                    const t = gayaTone[k.tone];
                    return (
                      <div
                        key={k.kode}
                        data-kondisi-card={k.kode}
                        className={`p-4 rounded-2xl border space-y-3 ${t.card}`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${t.dot}`} />
                            <p className={`font-extrabold text-xs uppercase tracking-wider ${t.title}`}>
                              {k.judul}
                            </p>
                          </div>
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[10.5px] font-bold border tabular-nums shrink-0 ${t.badge}`}
                          >
                            {k.lencana}
                          </span>
                        </div>

                        <div className="rounded-xl bg-white/95 dark:bg-[#10172A]/95 border border-slate-200/70 dark:border-slate-700/60 p-3 space-y-2.5">
                          <p className="text-[12.5px] text-slate-700 dark:text-slate-200 leading-relaxed">
                            {k.penjelasan}
                          </p>

                          {k.fakta.length > 0 && (
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2 border-t border-slate-100 dark:border-slate-800 text-[12px]">
                              {k.fakta.map((f, fIdx) => (
                                <div key={`${k.kode}-f-${fIdx}`} className="min-w-0">
                                  <span className="text-[10.5px] text-slate-400 block">
                                    {f.label}
                                  </span>
                                  <span className={`inline-block mt-0.5 tabular-nums ${gayaSorotFakta(f.sorot)}`}>
                                    {f.nilai}
                                  </span>
                                </div>
                              ))}
                            </div>
                          )}

                          {k.saran && (
                            <p className="text-[11.5px] text-slate-600 dark:text-slate-300 pt-2 border-t border-slate-100 dark:border-slate-800 leading-relaxed">
                              <strong className="text-slate-800 dark:text-slate-100">Tindak Lanjut: </strong>
                              {k.saran}
                            </p>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              <div className="p-5 rounded-2xl bg-[#F7F9FC] dark:bg-[#162038] border border-slate-200/70 dark:border-slate-700/60 space-y-3">
                <div>
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    Nama Pemohon
                  </span>
                  <p className="text-[16px] font-bold text-slate-900 dark:text-slate-100 mt-0.5">{berkas.nama}</p>
                </div>
                <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-200/60 dark:border-slate-700/60">
                  <div>
                    <span className="text-[11px] font-semibold text-slate-400">
                      No Berkas Ukur
                    </span>
                    <p className="font-semibold text-slate-800 dark:text-slate-100 mt-0.5 tabular-nums">
                      {berkas.noBerkasUkur || '-'}
                    </p>
                  </div>
                  <div>
                    <span className="text-[11px] font-semibold text-slate-400">Non Ukur</span>
                    <p className="font-semibold text-slate-800 dark:text-slate-100 mt-0.5 tabular-nums">
                      {berkas.nonUkur || '-'}
                    </p>
                  </div>
                  <div>
                    <span className="text-[11px] font-semibold text-slate-400">
                      Jenis Permohonan
                    </span>
                    <p className="font-semibold text-slate-800 dark:text-slate-100 mt-0.5">{berkas.permohonan}</p>
                  </div>
                  <div>
                    <span className="text-[11px] font-semibold text-slate-400">
                      Wilayah (Desa / Kecamatan)
                    </span>
                    <p className="font-semibold text-slate-800 dark:text-slate-100 mt-0.5">
                      {`${berkas.desa ? `${berkas.desa}, ` : ''}${berkas.kecamatan}`}{' '}
                      {berkas.kecamatanAsli && berkas.kecamatanAsli !== berkas.kecamatan && (
                        <span className="text-[11px] text-slate-400">
                          {`(Asli: ${berkas.kecamatanAsli})`}
                        </span>
                      )}
                    </p>
                  </div>
                  <div>
                    <span className="text-[11px] font-semibold text-slate-400">
                      Petugas Penanggung Jawab
                    </span>
                    <p className="font-semibold text-slate-800 dark:text-slate-100 mt-0.5">{berkas.petugas || '-'}</p>
                  </div>
                  {tampilLamaDiPosisi && (
                    <div>
                      <span className="text-[11px] font-semibold text-slate-400">
                        Lama di Posisi Terakhir
                      </span>
                      <p
                        className={`font-bold tabular-nums mt-0.5 ${
                          hari !== null && hari > 14 ? 'text-amber-600 dark:text-amber-400' : 'text-slate-900 dark:text-slate-100'
                        }`}
                      >
                        {teksHari}
                      </p>
                    </div>
                  )}
                  <div>
                    <span className="text-[11px] font-semibold text-slate-400">
                      Petugas Ukur (Nama PU)
                    </span>
                    <p className="font-semibold text-slate-800 dark:text-slate-100 mt-0.5">{berkas.namaPU || '-'}</p>
                  </div>
                  <div>
                    <span className="text-[11px] font-semibold text-slate-400">
                      Petugas Gambar (PG &amp; SU)
                    </span>
                    <p className="font-semibold text-slate-800 dark:text-slate-100 mt-0.5">{berkas.namaPG || '-'}</p>
                  </div>
                </div>
              </div>

              {(tampilStatusStandar || tampilTulisanAsliPosisi) && (
                <div
                  className={`grid grid-cols-1 ${
                    tampilStatusStandar && tampilTulisanAsliPosisi ? 'sm:grid-cols-2' : ''
                  } gap-3`}
                >
                  {tampilStatusStandar && (
                    <div className="p-4 rounded-2xl bg-blue-50/70 dark:bg-blue-500/15 border border-blue-200/70 dark:border-blue-400/30">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-brand-blue">
                        Status Standar
                      </span>
                      <p className="text-[15px] font-extrabold text-slate-900 dark:text-slate-100 mt-1">
                        {formatLabelStatus(berkas.statusStandar)}
                      </p>
                      {aturanStatus?.keterangan && (
                        <p className="text-[11.5px] text-slate-600 dark:text-slate-300 mt-1 leading-snug">
                          {aturanStatus.keterangan}
                        </p>
                      )}
                    </div>
                  )}
                  {tampilTulisanAsliPosisi && (
                    <div className="p-4 rounded-2xl bg-[#F7F9FC] dark:bg-[#162038] border border-slate-200/80 dark:border-slate-700/60">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        Tulisan Asli Kolom Posisi
                      </span>
                      <p className="text-[15px] font-extrabold text-slate-900 dark:text-slate-100 mt-1">
                        {berkas.posisiAsli || '(Kosong)'}
                      </p>
                    </div>
                  )}
                </div>
              )}

              <div className="p-4 rounded-2xl bg-white dark:bg-[#10172A] border border-slate-200/80 dark:border-slate-700/60">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  KETERANGAN
                </span>
                {tampilKet ? (
                  <p className="text-[13px] text-slate-700 dark:text-slate-200 mt-1.5 leading-relaxed">
                    {berkas.keterangan || '-'}
                  </p>
                ) : (
                  <p className="text-[12.5px] italic text-slate-400 mt-1.5">
                    Kolom keterangan sedang disembunyikan untuk peran ini sesuai pengaturan tampilan
                    kolom.
                  </p>
                )}
              </div>

              <div className="space-y-3">
                <h4 className="text-[14px] font-bold text-slate-900 dark:text-slate-100">
                  Timeline Tahapan (Dari Kolom Tanggal OPNAME)
                </h4>
                <ol className="space-y-3">
                  {daftarTahapan.map((t, idx) => {
                    const terakhir = idx === daftarTahapan.length - 1;
                    return (
                      <li
                        key={`${t.judul}-${idx}`}
                        className={`p-4 rounded-2xl border flex items-start gap-3.5 ${
                          terakhir
                            ? 'bg-blue-50/50 dark:bg-blue-500/15 border-brand-blue/30'
                            : 'bg-[#F7F9FC] dark:bg-[#162038] border-slate-200/60 dark:border-slate-700/60'
                        }`}
                      >
                        <span
                          className={`w-7 h-7 rounded-full text-xs font-bold flex items-center justify-center shrink-0 mt-0.5 tabular-nums ${
                            terakhir ? 'bg-brand-blue text-white' : 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200'
                          }`}
                        >
                          {idx + 1}
                        </span>
                        <div className="flex-1 min-w-0">
                          <div className="flex flex-wrap items-center justify-between gap-1">
                            <p className="font-bold text-slate-900 dark:text-slate-100 text-[13px]">{t.judul}</p>
                            <span
                              className={`text-[11px] font-semibold tabular-nums ${
                                t.janggal ? 'text-orange-600 dark:text-orange-400' : 'text-slate-500 dark:text-slate-400'
                              }`}
                            >
                              {t.tanggal}
                            </span>
                          </div>
                          <p className="text-[12px] text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">
                            {t.info}
                          </p>
                        </div>
                      </li>
                    );
                  })}
                </ol>
              </div>
            </>
          )}
        </div>

        <div className="px-4 py-3.5 sm:px-6 sm:py-4 border-t border-slate-100 dark:border-slate-800 bg-[#F7F9FC] dark:bg-[#162038] flex flex-col-reverse sm:flex-row sm:justify-end gap-2 sm:gap-2.5">
          {peran === 'ADMIN' && berkas && (
            <button
              id="btn-drawer-edit-admin"
              type="button"
              onClick={() => onEditDariDrawer(berkas.id)}
              className="w-full sm:w-auto px-4 py-2.5 rounded-xl border border-brand-blue/40 bg-blue-50 dark:bg-blue-500/15 text-brand-blue hover:bg-blue-100 dark:hover:bg-blue-500/25 text-xs font-bold transition-smooth text-center"
            >
              Edit Berkas Ini
            </button>
          )}
          <button
            type="button"
            onClick={onTutup}
            className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-brand-blue hover:bg-brand-blueDark text-white text-xs font-semibold shadow-blue-glow transition-smooth text-center"
          >
            Tutup Rincian
          </button>
        </div>
      </aside>
    </>
  );
}
