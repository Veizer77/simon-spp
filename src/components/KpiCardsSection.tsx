'use client';

import React from 'react';
import { formatPersen } from '@/lib/berkas-engine';
import type { StatistikData } from '@/types/simon';

interface KpiCardsSectionProps {
  stats: StatistikData;
  kartuKpiAktif: string | null;
  onPilihKartu: (kunci: string) => void;
}

export default function KpiCardsSection({
  stats,
  kartuKpiAktif,
  onPilihKartu,
}: KpiCardsSectionProps) {
  const sppCount = stats.perStatus['Diproses SPP'] || 0;
  const disuratiTutupCount =
    (stats.perStatus['Disurati'] || 0) + (stats.perStatus['Ditutup'] || 0);
  const selesaiGroupCount =
    (stats.perStatus['LOKET'] || 0) + (stats.perStatus['PHP'] || 0);
  const masalahLainCount =
    (stats.perStatus['Bermasalah'] || 0) + (stats.perStatus['Lainnya'] || 0);

  const cards = [
    {
      id: 'ALL',
      label: 'Total Berkas OPNAME',
      nilai: stats.total.toLocaleString('id-ID'),
      sub: `${masalahLainCount} masalah/lainnya`,
      solidIcon: 'bg-brand-blue text-white',
      pastelIcon: 'bg-[#EFF6FF] dark:bg-blue-500/15 text-brand-blue dark:text-sky-400',
      subNormal: 'text-slate-500 dark:text-slate-400',
      icon: (
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.2">
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z"
          />
        </svg>
      ),
    },
    {
      id: 'SPP',
      label: 'Proses SPP',
      nilai: sppCount.toLocaleString('id-ID'),
      sub: `${formatPersen(sppCount, stats.total)} dari total`,
      solidIcon: 'bg-brand-purple text-white',
      pastelIcon: 'bg-[#F6E8FF] dark:bg-purple-500/15 text-brand-purple dark:text-purple-300',
      subNormal: 'text-purple-600 dark:text-purple-400',
      icon: (
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.2">
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7"
          />
        </svg>
      ),
    },
    {
      id: 'DISURATI_TUTUP',
      label: 'Disurati & Ditutup',
      nilai: disuratiTutupCount.toLocaleString('id-ID'),
      sub: `${formatPersen(disuratiTutupCount, stats.total)} dari total`,
      solidIcon: 'bg-brand-amber text-white',
      pastelIcon: 'bg-[#FEF7D6] dark:bg-amber-500/15 text-amber-500 dark:text-amber-300',
      subNormal: 'text-amber-600 dark:text-amber-400',
      icon: (
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.2">
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
          />
        </svg>
      ),
    },
    {
      id: 'SELESAI_GROUP',
      label: 'Selesai',
      nilai: selesaiGroupCount.toLocaleString('id-ID'),
      sub: `${formatPersen(selesaiGroupCount, stats.total)} tuntas`,
      solidIcon: 'bg-brand-orange text-white',
      pastelIcon: 'bg-[#FFEDD5] dark:bg-orange-500/15 text-brand-orange dark:text-orange-300',
      subNormal: 'text-emerald-500 dark:text-emerald-400',
      icon: (
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.2">
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
          />
        </svg>
      ),
    },
  ];

  return (
    <section
      aria-label="Ringkasan Jumlah Berkas"
      className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4"
    >
      {cards.map((cfg) => {
        const aktif = kartuKpiAktif === cfg.id;
        const noneAktif = kartuKpiAktif === null;

        const cardCls = aktif
          ? 'group cursor-pointer select-none rounded-[20px] bg-brand-blue p-4 sm:p-5 shadow-blue-glow transition-smooth hover:-translate-y-0.5 relative overflow-hidden'
          : 'group cursor-pointer select-none rounded-[20px] bg-white/95 dark:bg-[#10172A] p-4 sm:p-5 shadow-card border border-slate-200/60 dark:border-slate-700/60 hover:border-brand-blue/30 dark:hover:border-sky-400/40 transition-smooth hover:-translate-y-0.5 relative overflow-hidden';

        const iconCls = aktif
          ? 'w-10 h-10 rounded-xl bg-white text-brand-blue flex items-center justify-center shrink-0 transition-smooth'
          : `w-10 h-10 rounded-xl ${noneAktif ? cfg.solidIcon : cfg.pastelIcon} flex items-center justify-center shrink-0 transition-smooth`;

        const labelCls = aktif
          ? 'text-[12.5px] font-semibold text-white/85 transition-smooth truncate'
          : 'text-[12.5px] font-semibold text-slate-500 dark:text-slate-400 transition-smooth truncate';

        const valCls = aktif
          ? 'text-[24px] 2xl:text-[28px] leading-none font-extrabold text-white tracking-tight tabular-nums transition-smooth'
          : 'text-[24px] 2xl:text-[28px] leading-none font-extrabold text-slate-900 dark:text-slate-100 tracking-tight tabular-nums transition-smooth';

        const subCls = aktif
          ? 'text-[11.5px] font-semibold text-white/90 tabular-nums transition-smooth'
          : `text-[11.5px] font-semibold ${cfg.subNormal} tabular-nums transition-smooth`;

        const pillCls = aktif
          ? 'opacity-100 absolute top-3 right-3.5 text-[10px] font-bold px-2 py-0.5 rounded-full bg-white/20 text-white transition-smooth'
          : 'opacity-0 group-hover:opacity-100 absolute top-3 right-3.5 text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-300 transition-smooth';

        return (
          <div
            key={cfg.id}
            id={`kpi-card-${cfg.id}`}
            role="button"
            tabIndex={0}
            onClick={() => onPilihKartu(cfg.id)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onPilihKartu(cfg.id);
              }
            }}
            className={cardCls}
          >
            <span id={`kpi-pill-${cfg.id}`} className={pillCls}>
              {aktif ? 'Aktif' : 'Detail →'}
            </span>
            <div className="flex items-center gap-3.5">
              <div id={`kpi-icon-${cfg.id}`} className={iconCls}>
                {cfg.icon}
              </div>
              <div className="min-w-0 flex-1">
                <p id={`kpi-label-${cfg.id}`} className={labelCls}>
                  {cfg.label}
                </p>
                <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1 mt-1.5">
                  <h2 id={`kpi-val-${cfg.id}`} className={valCls}>
                    {cfg.nilai}
                  </h2>
                  <span id={`kpi-sub-${cfg.id}`} className={subCls}>
                    {cfg.sub}
                  </span>
                </div>
              </div>
            </div>
          </div>
        );
      })}
    </section>
  );
}
