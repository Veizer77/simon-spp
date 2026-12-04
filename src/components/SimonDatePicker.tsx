'use client';

import React from 'react';
import { BULAN_PANJANG } from '@/data/constants';
import { tanggalHariIniISO } from '@/lib/berkas-engine';

export interface DatePickerState {
  terbuka: boolean;
  targetId: string | null;
  anchorRect: { left: number; top: number; bottom: number } | null;
  selectedIso: string;
  viewYear: number;
  viewMonth: number;
  onCommit: ((iso: string) => void) | null;
}

interface SimonDatePickerProps {
  state: DatePickerState;
  onGeserBulan: (delta: number) => void;
  onUbahBulanTahun: (month: number, year: number) => void;
  onPilihTanggal: (iso: string) => void;
  onTutup: () => void;
}

export default function SimonDatePicker({
  state,
  onGeserBulan,
  onUbahBulanTahun,
  onPilihTanggal,
  onTutup,
}: SimonDatePickerProps) {
  if (!state.terbuka) return null;

  const nowY = new Date().getFullYear();
  const minY = Math.min(2015, state.viewYear);
  const maxY = Math.max(nowY + 4, 2030, state.viewYear);
  const years: number[] = [];
  for (let y = minY; y <= maxY; y++) years.push(y);

  const y = state.viewYear;
  const m = state.viewMonth;
  const firstDay = new Date(y, m, 1).getDay();
  const daysInMonth = new Date(y, m + 1, 0).getDate();
  const todayIso = tanggalHariIniISO();

  let left = 16;
  let top = 100;
  if (state.anchorRect && typeof window !== 'undefined') {
    const popW = 292;
    const popH = 320;
    const winW = window.innerWidth || 1024;
    const winH = window.innerHeight || 768;
    left = Math.min(Math.max(state.anchorRect.left, 8), Math.max(8, winW - popW - 8));
    const spaceBelow = winH - state.anchorRect.bottom;
    top =
      spaceBelow >= popH + 8 || state.anchorRect.top < popH + 12
        ? Math.min(state.anchorRect.bottom + 6, Math.max(8, winH - popH - 8))
        : Math.max(8, state.anchorRect.top - popH - 6);
  }

  return (
    <div
      id="simon-date-picker"
      style={{ left: `${Math.round(left)}px`, top: `${Math.round(top)}px` }}
      className="fixed z-[90] w-[292px] bg-white dark:bg-[#131C33] rounded-2xl shadow-2xl border border-slate-200/90 dark:border-slate-700/70 overflow-hidden select-none"
    >
      <div className="px-3 py-2.5 bg-[#F7F9FC] dark:bg-[#162038] border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-1.5">
        <button
          type="button"
          onClick={() => onGeserBulan(-1)}
          aria-label="Bulan Sebelumnya"
          className="w-8 h-8 rounded-lg bg-white dark:bg-[#10172A] hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200/80 dark:border-slate-700 flex items-center justify-center text-slate-600 dark:text-slate-300 shrink-0 transition-smooth"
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

        <div className="flex items-center gap-1.5 flex-1 min-w-0 justify-center">
          <select
            id="dp-month-select"
            value={state.viewMonth}
            onChange={(e) => onUbahBulanTahun(Number(e.target.value), state.viewYear)}
            aria-label="Pilih Bulan"
            className="select-clean py-1 px-2 rounded-lg bg-white dark:bg-[#10172A] border border-slate-200/80 dark:border-slate-700 text-xs font-bold text-slate-800 dark:text-slate-100 focus:outline-none focus:border-brand-blue cursor-pointer"
          >
            {BULAN_PANJANG.map((nama, i) => (
              <option key={nama} value={i}>
                {nama}
              </option>
            ))}
          </select>
          <select
            id="dp-year-select"
            value={state.viewYear}
            onChange={(e) => onUbahBulanTahun(state.viewMonth, Number(e.target.value))}
            aria-label="Pilih Tahun"
            className="select-clean py-1 px-2 rounded-lg bg-white dark:bg-[#10172A] border border-slate-200/80 dark:border-slate-700 text-xs font-bold text-slate-800 dark:text-slate-100 tabular-nums focus:outline-none focus:border-brand-blue cursor-pointer"
          >
            {years.map((yr) => (
              <option key={yr} value={yr}>
                {yr}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={() => onGeserBulan(1)}
          aria-label="Bulan Berikutnya"
          className="w-8 h-8 rounded-lg bg-white dark:bg-[#10172A] hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200/80 dark:border-slate-700 flex items-center justify-center text-slate-600 dark:text-slate-300 shrink-0 transition-smooth"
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

      <div className="p-3">
        <div className="grid grid-cols-7 gap-1 text-center text-[10.5px] font-bold text-slate-400 uppercase mb-1.5">
          <span>Min</span>
          <span>Sen</span>
          <span>Sel</span>
          <span>Rab</span>
          <span>Kam</span>
          <span>Jum</span>
          <span>Sab</span>
        </div>
        <div id="dp-days-grid" className="grid grid-cols-7 gap-1 text-center text-xs">
          {Array.from({ length: firstDay }).map((_, idx) => (
            <span key={`empty-${idx}`} className="h-8" />
          ))}
          {Array.from({ length: daysInMonth }).map((_, idx) => {
            const d = idx + 1;
            const iso = `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
            const isSel = iso === state.selectedIso;
            const isToday = iso === todayIso;
            const cls = isSel
              ? 'bg-brand-blue text-white font-bold shadow-xs'
              : isToday
              ? 'bg-blue-50 dark:bg-blue-500/20 text-brand-blue dark:text-sky-300 font-bold ring-1 ring-brand-blue/40 hover:bg-blue-100 dark:hover:bg-blue-500/30'
              : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 font-semibold';
            return (
              <button
                key={iso}
                type="button"
                onClick={() => onPilihTanggal(iso)}
                className={`h-8 rounded-lg flex items-center justify-center tabular-nums transition-smooth ${cls}`}
              >
                {d}
              </button>
            );
          })}
        </div>
      </div>

      <div className="px-3 py-2.5 bg-[#F7F9FC] dark:bg-[#162038] border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => onPilihTanggal('')}
          className="px-2.5 py-1.5 rounded-lg text-[11.5px] font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-700 transition-smooth"
        >
          Kosongkan
        </button>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => onPilihTanggal(tanggalHariIniISO())}
            className="px-2.5 py-1.5 rounded-lg bg-blue-50 dark:bg-blue-500/20 hover:bg-blue-100 dark:hover:bg-blue-500/30 text-[11.5px] font-bold text-brand-blue dark:text-sky-300 transition-smooth"
          >
            Hari Ini
          </button>
          <button
            type="button"
            onClick={onTutup}
            className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#10172A] hover:bg-slate-50 dark:hover:bg-slate-800 text-[11.5px] font-semibold text-slate-600 dark:text-slate-300 transition-smooth"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
}
