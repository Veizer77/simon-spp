'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { BULAN_ID, BULAN_PANJANG } from '@/data/constants';
import {
  adalahBulanTahunValid,
  formatBulanTahunTeks,
  normalisasiRentangBulan,
} from '@/lib/berkas-engine';

type TargetBatas = 'dari' | 'sampai';

interface PeriodeBulanFilterProps {
  bulanDari: string;
  bulanSampai: string;
  tahunTersedia: number[];
  onChangePeriode: (dari: string, sampai: string) => void;
}

export default function PeriodeBulanFilter({
  bulanDari,
  bulanSampai,
  tahunTersedia,
  onChangePeriode,
}: PeriodeBulanFilterProps) {
  const [targetAktif, setTargetAktif] = useState<TargetBatas | null>(null);
  const [viewYear, setViewYear] = useState<number>(() => new Date().getFullYear());
  const [pos, setPos] = useState<{ left: number; top: number }>({ left: 16, top: 100 });

  const dariBtnRef = useRef<HTMLButtonElement>(null);
  const sampaiBtnRef = useRef<HTMLButtonElement>(null);

  const years = useMemo(() => {
    const nowY = new Date().getFullYear();
    const minData = tahunTersedia.length > 0 ? Math.min(...tahunTersedia) : nowY;
    const maxData = tahunTersedia.length > 0 ? Math.max(...tahunTersedia) : nowY;
    const minY = Math.min(2015, minData, viewYear);
    const maxY = Math.max(nowY + 2, 2030, maxData, viewYear);
    const list: number[] = [];
    for (let y = minY; y <= maxY; y++) list.push(y);
    return list;
  }, [tahunTersedia, viewYear]);

  const [rentangDari, rentangSampai] = useMemo(
    () => normalisasiRentangBulan(bulanDari, bulanSampai),
    [bulanDari, bulanSampai]
  );

  const hitungPosisiAnchor = (target: TargetBatas) => {
    const anchorEl = target === 'dari' ? dariBtnRef.current : sampaiBtnRef.current;
    if (!anchorEl || typeof window === 'undefined') return;
    const rect = anchorEl.getBoundingClientRect();
    const popW = 280;
    const popH = 264;
    const winW = window.innerWidth || 1024;
    const winH = window.innerHeight || 768;
    const left = Math.min(Math.max(rect.left, 8), Math.max(8, winW - popW - 8));
    const spaceBelow = winH - rect.bottom;
    const top =
      spaceBelow >= popH + 8 || rect.top < popH + 12
        ? Math.min(rect.bottom + 6, Math.max(8, winH - popH - 8))
        : Math.max(8, rect.top - popH - 6);
    setPos({ left: Math.round(left), top: Math.round(top) });
  };

  useEffect(() => {
    if (!targetAktif) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setTargetAktif(null);
    };
    const onMouseDown = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target) return;
      if (
        !target.closest('#simon-month-picker') &&
        !target.closest('[data-month-filter-trigger="true"]')
      ) {
        setTargetAktif(null);
      }
    };
    const onReposition = () => hitungPosisiAnchor(targetAktif);
    window.addEventListener('keydown', onKeyDown);
    document.addEventListener('mousedown', onMouseDown);
    window.addEventListener('scroll', onReposition, true);
    window.addEventListener('resize', onReposition);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('scroll', onReposition, true);
      window.removeEventListener('resize', onReposition);
    };
  }, [targetAktif]);

  const bukaPopover = (target: TargetBatas) => {
    if (targetAktif === target) {
      setTargetAktif(null);
      return;
    }

    const nilaiUtama = target === 'dari' ? bulanDari : bulanSampai;
    const nilaiLawan = target === 'dari' ? bulanSampai : bulanDari;
    const defaultDataYear =
      tahunTersedia.length > 0 ? tahunTersedia[tahunTersedia.length - 1] : new Date().getFullYear();

    let nextYear = defaultDataYear;
    if (adalahBulanTahunValid(nilaiUtama)) {
      nextYear = Number(nilaiUtama.slice(0, 4));
    } else if (adalahBulanTahunValid(nilaiLawan)) {
      nextYear = Number(nilaiLawan.slice(0, 4));
    }
    setViewYear(nextYear);
    hitungPosisiAnchor(target);
    setTargetAktif(target);
  };

  const pilihBulan = (ym: string) => {
    if (targetAktif === 'dari') {
      onChangePeriode(ym, bulanSampai);
    } else if (targetAktif === 'sampai') {
      onChangePeriode(bulanDari, ym);
    }
    setTargetAktif(null);
  };

  const pilihBulanIni = () => {
    const now = new Date();
    const ym = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    pilihBulan(ym);
  };

  const aktifSekarang = targetAktif === 'dari' ? bulanDari : bulanSampai;
  const adaFilterPeriode = Boolean(bulanDari || bulanSampai);

  return (
    <div className="flex flex-wrap items-center gap-2.5 pt-0.5">
      <div className="inline-flex items-center gap-2 text-[12px] font-bold text-slate-600 dark:text-slate-300 pr-1">
        <svg
          className="w-4 h-4 text-brand-blue shrink-0"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth="2"
        >
          <rect x="3" y="4" width="18" height="18" rx="3" />
          <path strokeLinecap="round" d="M16 2v4M8 2v4M3 10h18" />
        </svg>
        <span>Periode Tgl Posisi</span>
        <span className="hidden sm:inline text-[11px] font-medium text-slate-400">
          (Bulan &amp; Tahun)
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {/* Tombol Bulan Dari */}
        <div className="relative inline-flex items-center">
          <button
            ref={dariBtnRef}
            type="button"
            id="saring-periode-dari"
            data-month-filter-trigger="true"
            onClick={() => bukaPopover('dari')}
            aria-expanded={targetAktif === 'dari'}
            aria-label="Pilih bulan dan tahun mulai"
            className={`h-10 pl-3.5 ${
              bulanDari ? 'pr-8' : 'pr-3'
            } rounded-xl border text-[12.5px] font-medium inline-flex items-center gap-2 transition-smooth ${
              bulanDari || targetAktif === 'dari'
                ? 'bg-blue-50/70 dark:bg-blue-500/15 border-brand-blue/50 text-slate-900 dark:text-slate-100'
                : 'bg-[#F7F9FC] dark:bg-[#162038] border-slate-200/70 dark:border-slate-700/60 text-slate-700 dark:text-slate-200 hover:bg-slate-100/80 dark:hover:bg-slate-800/80'
            }`}
          >
            <span className="text-slate-400 font-semibold">Dari:</span>
            <span className={bulanDari ? 'font-bold text-brand-blue' : 'text-slate-500 dark:text-slate-400'}>
              {bulanDari ? formatBulanTahunTeks(bulanDari) : 'Semua bulan'}
            </span>
            {!bulanDari && (
              <svg
                className="w-3.5 h-3.5 text-slate-400"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth="2.2"
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
              </svg>
            )}
          </button>
          {bulanDari && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onChangePeriode('', bulanSampai);
                if (targetAktif === 'dari') setTargetAktif(null);
              }}
              aria-label="Hapus bulan awal"
              title="Kosongkan bulan awal"
              className="absolute right-2 w-5 h-5 rounded-md text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-white/80 dark:hover:bg-[#162038]/90 flex items-center justify-center text-xs font-bold transition-smooth"
            >
              ×
            </button>
          )}
        </div>

        <span className="text-[12px] font-semibold text-slate-400 select-none">s.d.</span>

        {/* Tombol Bulan Sampai */}
        <div className="relative inline-flex items-center">
          <button
            ref={sampaiBtnRef}
            type="button"
            id="saring-periode-sampai"
            data-month-filter-trigger="true"
            onClick={() => bukaPopover('sampai')}
            aria-expanded={targetAktif === 'sampai'}
            aria-label="Pilih bulan dan tahun akhir"
            className={`h-10 pl-3.5 ${
              bulanSampai ? 'pr-8' : 'pr-3'
            } rounded-xl border text-[12.5px] font-medium inline-flex items-center gap-2 transition-smooth ${
              bulanSampai || targetAktif === 'sampai'
                ? 'bg-blue-50/70 dark:bg-blue-500/15 border-brand-blue/50 text-slate-900 dark:text-slate-100'
                : 'bg-[#F7F9FC] dark:bg-[#162038] border-slate-200/70 dark:border-slate-700/60 text-slate-700 dark:text-slate-200 hover:bg-slate-100/80 dark:hover:bg-slate-800/80'
            }`}
          >
            <span className="text-slate-400 font-semibold">Sampai:</span>
            <span className={bulanSampai ? 'font-bold text-brand-blue' : 'text-slate-500 dark:text-slate-400'}>
              {bulanSampai ? formatBulanTahunTeks(bulanSampai) : 'Semua bulan'}
            </span>
            {!bulanSampai && (
              <svg
                className="w-3.5 h-3.5 text-slate-400"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth="2.2"
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
              </svg>
            )}
          </button>
          {bulanSampai && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onChangePeriode(bulanDari, '');
                if (targetAktif === 'sampai') setTargetAktif(null);
              }}
              aria-label="Hapus bulan akhir"
              title="Kosongkan bulan akhir"
              className="absolute right-2 w-5 h-5 rounded-md text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-white/80 dark:hover:bg-[#162038]/90 flex items-center justify-center text-xs font-bold transition-smooth"
            >
              ×
            </button>
          )}
        </div>

        {adaFilterPeriode && (
          <button
            type="button"
            id="btn-reset-periode-bulan"
            onClick={() => {
              setTargetAktif(null);
              onChangePeriode('', '');
            }}
            className="h-10 px-3 rounded-xl text-[12px] font-semibold text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white bg-slate-100/80 dark:bg-slate-800/80 hover:bg-slate-200/70 dark:hover:bg-slate-700/80 transition-smooth"
          >
            Reset Periode
          </button>
        )}
      </div>

      {/* Popover Pemilih Bulan & Tahun (tanpa tanggal harian) */}
      {targetAktif && (
        <div
          id="simon-month-picker"
          style={{ left: `${pos.left}px`, top: `${pos.top}px` }}
          className="fixed z-[90] w-[280px] bg-white dark:bg-[#10172A] rounded-2xl shadow-2xl border border-slate-200/90 dark:border-slate-700/70 overflow-hidden select-none"
        >
          <div className="px-3 py-2 bg-blue-50/70 dark:bg-blue-500/15 border-b border-blue-100/80 dark:border-blue-400/25 text-[11px] font-bold text-brand-blue flex items-center justify-between">
            <span>
              {targetAktif === 'dari'
                ? 'Pilih Bulan Awal (Dari)'
                : 'Pilih Bulan Akhir (Sampai)'}
            </span>
            <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-400">Bulan &amp; Tahun</span>
          </div>

          <div className="px-3 py-2.5 bg-[#F7F9FC] dark:bg-[#162038] border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setViewYear((y) => y - 1)}
              aria-label="Tahun Sebelumnya"
              className="w-8 h-8 rounded-lg bg-white dark:bg-[#10172A] hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200/80 dark:border-slate-700/60 flex items-center justify-center text-slate-600 dark:text-slate-300 shrink-0 transition-smooth"
            >
              <svg
                className="w-4 h-4"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth="2.2"
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
              </svg>
            </button>

            <select
              id="mp-year-select"
              value={viewYear}
              onChange={(e) => setViewYear(Number(e.target.value))}
              aria-label="Pilih Tahun"
              className="select-clean py-1 px-3 rounded-lg bg-white dark:bg-[#10172A] border border-slate-200/80 dark:border-slate-700/60 text-xs font-bold text-slate-800 dark:text-slate-100 tabular-nums focus:outline-none focus:border-brand-blue cursor-pointer"
            >
              {years.map((yr) => (
                <option key={yr} value={yr}>
                  {yr}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => setViewYear((y) => y + 1)}
              aria-label="Tahun Berikutnya"
              className="w-8 h-8 rounded-lg bg-white dark:bg-[#10172A] hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200/80 dark:border-slate-700/60 flex items-center justify-center text-slate-600 dark:text-slate-300 shrink-0 transition-smooth"
            >
              <svg
                className="w-4 h-4"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth="2.2"
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
              </svg>
            </button>
          </div>

          <div id="mp-months-grid" className="p-3 grid grid-cols-3 gap-1.5">
            {BULAN_ID.map((namaPendek, idx) => {
              const ym = `${viewYear}-${String(idx + 1).padStart(2, '0')}`;
              const isEndpointAktif = ym === aktifSekarang;
              const isEndpointLawan =
                (targetAktif === 'dari' && ym === bulanSampai) ||
                (targetAktif === 'sampai' && ym === bulanDari);
              const isInRange =
                Boolean(rentangDari && rentangSampai) &&
                ym > rentangDari &&
                ym < rentangSampai;

              let btnClass = 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 font-semibold';
              if (isEndpointAktif) {
                btnClass = 'bg-brand-blue text-white font-bold shadow-xs';
              } else if (isEndpointLawan) {
                btnClass =
                  'bg-blue-100 dark:bg-blue-500/20 text-brand-blue font-bold ring-1 ring-brand-blue/40 hover:bg-blue-200/70 dark:hover:bg-blue-500/30';
              } else if (isInRange) {
                btnClass = 'bg-blue-50 dark:bg-blue-500/15 text-brand-blue font-semibold hover:bg-blue-100 dark:hover:bg-blue-500/25';
              }

              return (
                <button
                  key={ym}
                  type="button"
                  title={`${BULAN_PANJANG[idx]} ${viewYear}`}
                  onClick={() => pilihBulan(ym)}
                  className={`h-9 rounded-xl text-xs flex items-center justify-center transition-smooth ${btnClass}`}
                >
                  {namaPendek}
                </button>
              );
            })}
          </div>

          <div className="px-3 py-2 bg-[#F7F9FC] dark:bg-[#162038] border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => pilihBulan('')}
              className="px-2.5 py-1.5 rounded-lg text-[11.5px] font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-700/80 transition-smooth"
            >
              Kosongkan
            </button>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={pilihBulanIni}
                className="px-2.5 py-1.5 rounded-lg bg-blue-50 dark:bg-blue-500/15 hover:bg-blue-100 dark:hover:bg-blue-500/25 text-[11.5px] font-bold text-brand-blue transition-smooth"
              >
                Bulan Ini
              </button>
              <button
                type="button"
                onClick={() => setTargetAktif(null)}
                className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700/70 bg-white dark:bg-[#10172A] hover:bg-slate-50 dark:hover:bg-white/5 text-[11.5px] font-semibold text-slate-600 dark:text-slate-300 transition-smooth"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
