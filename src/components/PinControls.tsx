'use client';

import React, { useState } from 'react';

export interface StickyPinnedItem {
  id: string;
  judul: string;
  subjudul?: string;
  badgeText?: string;
  badgeClass?: string;
  metaKanan?: string;
  onClick?: () => void;
}

export function PinIcon({ filled = false, className = 'w-3.5 h-3.5' }: { filled?: boolean; className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill={filled ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth={filled ? '1.8' : '2'}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M12 17v5" />
      <path d="M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 1 1 0 0 0 1-1V4a1 1 0 0 0-1-1H8a1 1 0 0 0-1 1v1a1 1 0 0 0 1 1 1 1 0 0 1 1 1z" />
    </svg>
  );
}

export function PinRowButton({
  pinned,
  itemKey,
  label,
  size = 'sm',
  onToggle,
}: {
  pinned: boolean;
  itemKey?: string;
  label?: string;
  size?: 'xs' | 'sm';
  onToggle: () => void;
}) {
  const dim = size === 'xs' ? 'w-6 h-6 rounded-md' : 'w-7 h-7 rounded-lg';
  const iconDim = size === 'xs' ? 'w-3 h-3' : 'w-3.5 h-3.5';

  return (
    <button
      type="button"
      data-pin-btn={itemKey}
      aria-pressed={pinned}
      aria-label={
        pinned
          ? `Lepas pin ${label || 'baris ini'}`
          : `Sematkan (pin) ${label || 'baris ini'} di paling atas`
      }
      title={
        pinned
          ? 'Disematkan di atas — klik untuk lepas pin'
          : 'Sematkan (Pin) agar selalu berada di paling atas'
      }
      onClick={(e) => {
        e.stopPropagation();
        onToggle();
      }}
      className={`inline-flex items-center justify-center shrink-0 transition-smooth ${dim} ${
        pinned
          ? 'bg-amber-100 text-amber-700 border border-amber-300 shadow-2xs hover:bg-amber-200/80'
          : 'text-slate-300 hover:text-amber-600 hover:bg-amber-50 border border-transparent hover:border-amber-200'
      }`}
    >
      <PinIcon filled={pinned} className={`${iconDim} ${pinned ? '' : '-rotate-12'}`} />
    </button>
  );
}

export function StickyPinnedDock({
  id,
  items,
  judul = 'Disematkan di Atas',
  variant = 'sticky-page',
  onUnpin,
  onClearAll,
}: {
  id?: string;
  items: StickyPinnedItem[];
  judul?: string;
  /**
   * - 'sticky-page': menempel di bawah TopHeader (sticky top-[78px]) saat halaman digeser ke bawah
   * - 'fixed-header': menempel di atas area scroll internal (misal Modal KPI / Akordeon Desa)
   */
  variant?: 'sticky-page' | 'fixed-header';
  onUnpin: (id: string) => void;
  onClearAll: () => void;
}) {
  const [expanded, setExpanded] = useState(false);

  if (items.length === 0) return null;

  const limitAwal = variant === 'fixed-header' ? 2 : 3;
  const tampilItems = expanded ? items : items.slice(0, limitAwal);
  const sisaTersembunyi = items.length - tampilItems.length;

  const containerCls =
    variant === 'sticky-page'
      ? 'sticky top-[78px] z-[26] rounded-2xl bg-amber-50/95 backdrop-blur-md border border-amber-300/90 shadow-[0_12px_28px_-12px_rgba(217,119,6,0.34)] px-3.5 py-2.5 space-y-2'
      : 'bg-amber-50/95 border-b border-amber-200/90 px-4 py-2.5 space-y-2 shrink-0';

  return (
    <div id={id} data-sticky-pinned-dock="true" className={containerCls}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="inline-flex items-center justify-center w-6 h-6 rounded-lg bg-amber-500 text-white shadow-2xs shrink-0">
            <PinIcon filled className="w-3.5 h-3.5" />
          </span>
          <span className="text-[12px] font-extrabold text-amber-950 truncate">
            {`${judul} (${items.length})`}
          </span>
          <span className="hidden sm:inline text-[11px] font-medium text-amber-800/80">
            • Tetap tampil saat digeser ke bawah
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {items.length > limitAwal && (
            <button
              type="button"
              onClick={() => setExpanded((e) => !e)}
              className="px-2.5 py-1 rounded-lg bg-white/90 hover:bg-white border border-amber-200 text-[11px] font-bold text-amber-900 transition-smooth"
            >
              {expanded ? 'Ringkas' : `Lihat semua (+${sisaTersembunyi})`}
            </button>
          )}
          <button
            type="button"
            onClick={onClearAll}
            className="px-2.5 py-1 rounded-lg bg-white/80 hover:bg-rose-50 border border-amber-200 hover:border-rose-200 text-[11px] font-semibold text-amber-900 hover:text-rose-700 transition-smooth"
          >
            Lepas Semua
          </button>
        </div>
      </div>

      <div className="flex flex-col gap-1.5 max-h-[180px] overflow-y-auto pr-0.5">
        {tampilItems.map((item) => (
          <div
            key={item.id}
            data-pinned-dock-item={item.id}
            className="flex items-center justify-between gap-2.5 px-3 py-1.5 rounded-xl bg-white/95 hover:bg-white border border-amber-200/80 shadow-2xs transition-smooth"
          >
            {item.onClick ? (
              <button
                type="button"
                onClick={item.onClick}
                className="flex-1 min-w-0 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-left group"
              >
                <span className="text-[12.5px] font-extrabold text-slate-900 group-hover:text-brand-blue transition-smooth truncate max-w-[340px]">
                  {item.judul}
                </span>
                {item.subjudul && (
                  <span className="text-[11.5px] text-slate-500 truncate max-w-[360px]">
                    {item.subjudul}
                  </span>
                )}
                {item.badgeText && (
                  <span
                    className={`inline-flex px-2 py-0.5 rounded-full text-[10.5px] font-bold border shrink-0 ${
                      item.badgeClass || 'bg-amber-50 text-amber-800 border-amber-200'
                    }`}
                  >
                    {item.badgeText}
                  </span>
                )}
                {item.metaKanan && (
                  <span className="text-[11px] font-semibold text-slate-500 tabular-nums shrink-0">
                    {item.metaKanan}
                  </span>
                )}
              </button>
            ) : (
              <div className="flex-1 min-w-0 flex flex-wrap items-center gap-x-2.5 gap-y-0.5">
                <span className="text-[12.5px] font-extrabold text-slate-900 truncate max-w-[340px]">
                  {item.judul}
                </span>
                {item.subjudul && (
                  <span className="text-[11.5px] text-slate-500 truncate max-w-[360px]">
                    {item.subjudul}
                  </span>
                )}
                {item.badgeText && (
                  <span
                    className={`inline-flex px-2 py-0.5 rounded-full text-[10.5px] font-bold border shrink-0 ${
                      item.badgeClass || 'bg-amber-50 text-amber-800 border-amber-200'
                    }`}
                  >
                    {item.badgeText}
                  </span>
                )}
                {item.metaKanan && (
                  <span className="text-[11px] font-semibold text-slate-500 tabular-nums shrink-0">
                    {item.metaKanan}
                  </span>
                )}
              </div>
            )}

            <button
              type="button"
              onClick={() => onUnpin(item.id)}
              aria-label={`Lepas pin ${item.judul}`}
              title="Lepas pin"
              className="px-2 py-1 rounded-lg bg-amber-50 hover:bg-rose-50 text-amber-800 hover:text-rose-700 text-[11px] font-bold shrink-0 transition-smooth inline-flex items-center gap-1"
            >
              <PinIcon filled className="w-3 h-3" />
              <span className="hidden sm:inline">Lepas</span>
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
