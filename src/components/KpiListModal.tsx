'use client';

import React, { useMemo } from 'react';
import {
  PinRowButton,
  StickyPinnedDock,
  type StickyPinnedItem,
} from '@/components/PinControls';
import { UKURAN_HALAMAN } from '@/data/constants';
import {
  adalahStatusTuntas,
  ambilDataSesuaiKartu,
  formatLabelStatus,
  gayaLencanaStatus,
  hitungLamaHari,
  teksLencanaPosisi,
} from '@/lib/berkas-engine';
import { urutkanDenganPin, usePinDaftar } from '@/lib/pin-store';
import type { BerkasRecord } from '@/types/simon';

interface KpiListModalProps {
  kpiModalKunci: string | null;
  kpiModalSubFilter: string;
  kpiModalCari: string;
  kpiModalHalaman: number;
  daftarBerkas: BerkasRecord[];
  bolehLihatKet: boolean;
  onTutup: () => void;
  onSetSubFilter: (sub: string) => void;
  onCariChange: (val: string) => void;
  onUbahHalaman: (delta: number) => void;
  onTerapkanKeTabel: () => void;
  onBukaRincian: (id: string) => void;
}

export default function KpiListModal({
  kpiModalKunci,
  kpiModalSubFilter,
  kpiModalCari,
  kpiModalHalaman,
  daftarBerkas,
  bolehLihatKet,
  onTutup,
  onSetSubFilter,
  onCariChange,
  onUbahHalaman,
  onTerapkanKeTabel,
  onBukaRincian,
}: KpiListModalProps) {
  const { pinnedIds, isPinned, togglePin, clearPins } = usePinDaftar('berkas');

  const basisSub = useMemo(
    () => (kpiModalKunci ? ambilDataSesuaiKartu(daftarBerkas, kpiModalKunci, kpiModalSubFilter) : []),
    [daftarBerkas, kpiModalKunci, kpiModalSubFilter]
  );

  const hasilTerpin = useMemo(() => {
    const q = kpiModalCari.trim().toLowerCase();
    const filtered = !q
      ? basisSub
      : basisSub.filter(
          (b) =>
            b.berkas.toLowerCase().includes(q) ||
            String(b.nama).toLowerCase().includes(q) ||
            String(b.desa || '').toLowerCase().includes(q) ||
            String(b.kecamatan).toLowerCase().includes(q) ||
            String(b.permohonan).toLowerCase().includes(q) ||
            String(b.statusStandar || '').toLowerCase().includes(q) ||
            formatLabelStatus(b.statusStandar).toLowerCase().includes(q) ||
            String(b.posisiAsli || '').toLowerCase().includes(q) ||
            (bolehLihatKet && String(b.keterangan || '').toLowerCase().includes(q))
        );
    return urutkanDenganPin(filtered, (b) => b.id, pinnedIds);
  }, [basisSub, kpiModalCari, bolehLihatKet, pinnedIds]);

  const pinnedDockItems = useMemo<StickyPinnedItem[]>(
    () =>
      hasilTerpin
        .filter((b) => isPinned(b.id))
        .map((b) => ({
          id: b.id,
          judul: `${b.noBerkasUkur || b.nonUkur || b.berkas} — ${b.nama}`,
          subjudul: `${b.desa ? `${b.desa}, ` : ''}Kec. ${b.kecamatan}`,
          badgeText: teksLencanaPosisi(b),
          badgeClass: gayaLencanaStatus(b.statusStandar),
          onClick: () => onBukaRincian(b.id),
        })),
    [hasilTerpin, isPinned, onBukaRincian]
  );

  if (!kpiModalKunci) return null;

  const metaJudul: Record<string, string> = {
    ALL: 'Total Berkas OPNAME',
    SPP: 'Proses SPP',
    DISURATI_TUTUP: 'Disurati & Ditutup',
    SELESAI_GROUP: 'Selesai',
  };

  const opsiTabs: Record<
    string,
    { id: string; label: string; tone?: 'loket' | 'emerald' }[]
  > = {
    ALL: [
      {
        id: 'SEMUA',
        label: `Semua (${ambilDataSesuaiKartu(daftarBerkas, 'ALL', 'SEMUA').length.toLocaleString('id-ID')})`,
      },
      {
        id: 'AKTIF',
        label: `Belum Selesai (${ambilDataSesuaiKartu(daftarBerkas, 'ALL', 'AKTIF').length.toLocaleString('id-ID')})`,
      },
      {
        id: 'SP_BA_307',
        label: `SP BA & 307 (${ambilDataSesuaiKartu(daftarBerkas, 'ALL', 'SP_BA_307').length.toLocaleString('id-ID')})`,
      },
      {
        id: 'MASALAH_LAIN',
        label: `Masalah / Lainnya (${ambilDataSesuaiKartu(daftarBerkas, 'ALL', 'MASALAH_LAIN').length.toLocaleString('id-ID')})`,
      },
    ],
    SPP: [
      {
        id: 'SEMUA',
        label: `Semua SPP (${ambilDataSesuaiKartu(daftarBerkas, 'SPP', 'SEMUA').length.toLocaleString('id-ID')})`,
      },
    ],
    DISURATI_TUTUP: [
      {
        id: 'SEMUA',
        label: `Semua (${ambilDataSesuaiKartu(daftarBerkas, 'DISURATI_TUTUP', 'SEMUA').length.toLocaleString('id-ID')})`,
      },
      {
        id: 'Disurati',
        label: `Disurati (${ambilDataSesuaiKartu(daftarBerkas, 'DISURATI_TUTUP', 'Disurati').length.toLocaleString('id-ID')})`,
      },
      {
        id: 'Ditutup',
        label: `Ditutup (${ambilDataSesuaiKartu(daftarBerkas, 'DISURATI_TUTUP', 'Ditutup').length.toLocaleString('id-ID')})`,
      },
    ],
    SELESAI_GROUP: [
      {
        id: 'SEMUA',
        label: `Semua (${ambilDataSesuaiKartu(daftarBerkas, 'SELESAI_GROUP', 'SEMUA').length.toLocaleString('id-ID')})`,
      },
      {
        id: 'LOKET',
        label: `LOKET (${ambilDataSesuaiKartu(daftarBerkas, 'SELESAI_GROUP', 'LOKET').length.toLocaleString('id-ID')})`,
        tone: 'loket',
      },
      {
        id: 'PHP',
        label: `PHP (${ambilDataSesuaiKartu(daftarBerkas, 'SELESAI_GROUP', 'PHP').length.toLocaleString('id-ID')})`,
        tone: 'emerald',
      },
    ],
  };

  const hasil = hasilTerpin;

  const gayaTabKpi = {
    loket: {
      dot: 'bg-[#4C3277]',
      aktif: 'bg-[#4C3277] text-white font-bold shadow-xs border border-[#4C3277]',
      pasif: 'bg-[#4C3277]/10 dark:bg-violet-500/20 text-[#4C3277] dark:text-violet-200 border border-[#4C3277]/25 dark:border-violet-400/35 hover:bg-[#4C3277]/15 dark:hover:bg-violet-500/30',
    },
    emerald: {
      dot: 'bg-emerald-500',
      aktif: 'bg-emerald-600 text-white font-bold shadow-xs border border-emerald-600',
      pasif: 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-400/30 hover:bg-emerald-100 dark:hover:bg-emerald-500/25',
    },
  };

  const tabs = opsiTabs[kpiModalKunci] || [];
  const totalHalaman = Math.max(1, Math.ceil(hasil.length / UKURAN_HALAMAN));
  const pageSafe = Math.min(Math.max(1, kpiModalHalaman), totalHalaman);
  const mulai = (pageSafe - 1) * UKURAN_HALAMAN;
  const selesaiIdx = Math.min(mulai + UKURAN_HALAMAN, hasil.length);
  const irisan = hasil.slice(mulai, selesaiIdx);

  return (
    <div
      id="modal-kpi-list"
      role="dialog"
      aria-modal="true"
      aria-labelledby="kpi-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onTutup();
      }}
      className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5"
    >
      <div className="w-full max-w-5xl bg-white dark:bg-[#10172A] rounded-[24px] shadow-2xl border border-slate-100 dark:border-slate-800 flex flex-col max-h-[88vh]">
        <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-4 bg-[#F7F9FC] dark:bg-[#162038] rounded-t-[24px]">
          <div className="min-w-0">
            <span className="text-[11px] font-bold uppercase tracking-wider text-brand-blue">
              Daftar Berkas Sesuai Kartu Ringkasan
            </span>
            <div className="flex flex-wrap items-center gap-2.5 mt-0.5">
              <h3 id="kpi-modal-title" className="text-[18px] font-extrabold text-slate-900 dark:text-slate-100">
                {metaJudul[kpiModalKunci] || 'Daftar Berkas'}
              </h3>
              <span
                id="kpi-modal-count"
                className="px-2.5 py-0.5 rounded-full bg-blue-50 dark:bg-blue-500/15 text-brand-blue text-xs font-bold tabular-nums"
              >
                {`${hasil.length.toLocaleString('id-ID')} berkas`}
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={onTutup}
            className="w-9 h-9 rounded-xl bg-white dark:bg-[#10172A] hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700/70 flex items-center justify-center text-slate-600 dark:text-slate-300 shrink-0"
            aria-label="Tutup Daftar Berkas"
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

        <div className="px-6 py-3.5 border-b border-slate-100 dark:border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-3 bg-white dark:bg-[#10172A]">
          <div id="kpi-modal-tabs" className="flex flex-wrap items-center gap-1.5">
            {tabs.map((t) => {
              const aktif = kpiModalSubFilter === t.id;
              const tone = t.tone ? gayaTabKpi[t.tone] : null;
              const cls = tone
                ? aktif
                  ? tone.aktif
                  : tone.pasif
                : aktif
                ? 'bg-brand-blue text-white font-bold shadow-xs'
                : 'bg-[#F7F9FC] dark:bg-[#162038] text-slate-700 dark:text-slate-200 border border-slate-200/70 dark:border-slate-700/60 hover:bg-slate-100 dark:hover:bg-slate-800';
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => onSetSubFilter(t.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-smooth ${cls}`}
                >
                  {tone && (
                    <span
                      className={`w-2 h-2 rounded-full shrink-0 ${aktif ? 'bg-white' : tone.dot}`}
                    />
                  )}
                  <span>{t.label}</span>
                </button>
              );
            })}
          </div>
          <div className="relative flex items-center w-full md:w-72 h-10 bg-[#F7F9FC] dark:bg-[#162038] rounded-xl px-3 border border-slate-200/70 dark:border-slate-700/60 focus-within:border-brand-blue focus-within:bg-white dark:focus-within:bg-[#10172A] transition-smooth">
            <svg
              className="w-4 h-4 text-slate-400 mr-2 shrink-0"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth="2"
            >
              <circle cx="11" cy="11" r="7" />
              <path strokeLinecap="round" d="M20 20l-3.5-3.5" />
            </svg>
            <input
              id="kpi-modal-search"
              type="text"
              value={kpiModalCari}
              onChange={(e) => onCariChange(e.target.value)}
              placeholder="Cari no berkas, nama, kecamatan..."
              className="w-full bg-transparent text-xs text-slate-700 dark:text-slate-200 placeholder-slate-400 focus:outline-none"
            />
          </div>
        </div>

        <StickyPinnedDock
          id="kpi-modal-sticky-pinned"
          items={pinnedDockItems}
          judul="Berkas Disematkan"
          variant="fixed-header"
          onUnpin={togglePin}
          onClearAll={clearPins}
        />

        <div className="flex-1 overflow-auto">
          <table className="w-full text-left border-collapse">
            <thead
              id="thead-kpi-modal"
              className="sticky top-0 z-10 bg-[#F7F9FC] dark:bg-[#162038] border-b border-slate-200/70 dark:border-slate-700/60 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400"
            >
              <tr>
                <th className="py-3 px-4 whitespace-nowrap">No. Berkas Ukur</th>
                <th className="py-3 px-4">Nama Pemohon &amp; Wilayah</th>
                <th className="py-3 px-4">Jenis Permohonan</th>
                <th className="py-3 px-4">Posisi &amp; Tgl Posisi</th>
                <th className="py-3 px-4 whitespace-nowrap">Lama</th>
                {bolehLihatKet && <th className="py-3 px-4">Keterangan</th>}
                <th className="py-3 px-4 text-right whitespace-nowrap">Rincian</th>
              </tr>
            </thead>
            <tbody id="tbody-kpi-modal" className="divide-y divide-slate-100 dark:divide-slate-800 text-[12.5px] text-slate-800 dark:text-slate-100">
              {hasil.length > 0 &&
                irisan.map((b) => {
                  const hari = hitungLamaHari(b.tanggalPosisiISO);
                  const badgeClass = gayaLencanaStatus(b.statusStandar);
                  const wilayah = b.desa
                    ? `${b.desa} • Kec. ${b.kecamatan}`
                    : `Kec. ${b.kecamatan}`;
                  const badgeHari =
                    hari === null ? (
                      <span className="text-[11px] font-semibold text-orange-600 dark:text-orange-400">Tgl invalid</span>
                    ) : adalahStatusTuntas(b.statusStandar) ? (
                      <span className="text-[11px] font-semibold text-slate-400">Tuntas</span>
                    ) : (
                      <span
                        className={`inline-flex px-2 py-0.5 rounded-md text-[11px] font-bold ${
                          hari > 14
                            ? 'bg-amber-50 dark:bg-amber-500/15 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-400/30'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200'
                        } tabular-nums`}
                      >
                        {`${hari} hari`}
                      </span>
                    );

                  const disematkan = isPinned(b.id);
                  const noTampil = b.noBerkasUkur || b.nonUkur || b.berkas;

                  return (
                    <tr
                      key={b.id}
                      data-pinned-row={disematkan ? 'true' : undefined}
                      onClick={() => onBukaRincian(b.id)}
                      className={`cursor-pointer transition-smooth group ${
                        disematkan
                          ? 'bg-amber-50/75 dark:bg-amber-500/15 hover:bg-amber-100/60 dark:hover:bg-amber-500/25'
                          : 'hover:bg-blue-50/40 dark:hover:bg-blue-500/12'
                      }`}
                    >
                      <td className="py-3 px-4 font-bold text-slate-900 dark:text-slate-100 tabular-nums whitespace-nowrap align-top group-hover:text-brand-blue">
                        <div className="flex items-center gap-1.5">
                          <PinRowButton
                            pinned={disematkan}
                            itemKey={b.id}
                            label={noTampil}
                            size="xs"
                            onToggle={() => togglePin(b.id)}
                          />
                          <span>{noTampil}</span>
                        </div>
                      </td>
                      <td className="py-3 px-4 align-top">
                        <div className="font-bold text-slate-900 dark:text-slate-100">{b.nama}</div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">{wilayah}</div>
                      </td>
                      <td className="py-3 px-4 align-top max-w-[210px]">
                        <span className="line-clamp-2 text-slate-700 dark:text-slate-200">{b.permohonan}</span>
                      </td>
                      <td className="py-3 px-4 align-top whitespace-nowrap">
                        <span
                          className={`inline-flex px-2 py-0.5 rounded-full text-[11px] font-bold border ${badgeClass}`}
                          title={b.posisiAsli || '-'}
                        >
                          {teksLencanaPosisi(b)}
                        </span>
                        <div className="text-[11px] text-slate-400 mt-0.5">
                          {b.tanggalPosisiTeks}
                        </div>
                      </td>
                      <td className="py-3 px-4 align-top whitespace-nowrap">{badgeHari}</td>
                      {bolehLihatKet && (
                        <td className="py-3 px-4 align-top max-w-[190px] text-slate-600 dark:text-slate-300">
                          <span className="line-clamp-2">{b.keterangan || '-'}</span>
                        </td>
                      )}
                      <td className="py-3 px-4 align-top text-right whitespace-nowrap">
                        <span className="text-xs font-semibold text-brand-blue">Lihat →</span>
                      </td>
                    </tr>
                  );
                })}
            </tbody>
          </table>
          {hasil.length === 0 && (
            <div id="empty-kpi-modal" className="py-12 text-center text-xs text-slate-500 dark:text-slate-400">
              Tidak ada berkas yang cocok dengan pencarian pada daftar ini.
            </div>
          )}
        </div>

        <div className="px-6 py-3.5 border-t border-slate-100 dark:border-slate-800 bg-[#F7F9FC] dark:bg-[#162038] rounded-b-[24px] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div id="kpi-modal-pagination" className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
            <button
              type="button"
              id="btn-kpi-prev"
              onClick={() => onUbahHalaman(-1)}
              disabled={pageSafe <= 1}
              className="px-3 py-1.5 rounded-lg bg-white dark:bg-[#10172A] border border-slate-200 dark:border-slate-700/70 hover:bg-slate-50 dark:hover:bg-white/5 font-semibold disabled:opacity-40 disabled:cursor-not-allowed"
            >
              ← Sebelumnya
            </button>
            <span
              id="kpi-modal-page-label"
              className="px-2.5 py-1 rounded-lg bg-white dark:bg-[#10172A] border border-slate-200/70 dark:border-slate-700/60 font-bold text-slate-800 dark:text-slate-100 tabular-nums"
            >
              {`${pageSafe} / ${totalHalaman}`}
            </span>
            <button
              type="button"
              id="btn-kpi-next"
              onClick={() => onUbahHalaman(1)}
              disabled={pageSafe >= totalHalaman}
              className="px-3 py-1.5 rounded-lg bg-white dark:bg-[#10172A] border border-slate-200 dark:border-slate-700/70 hover:bg-slate-50 dark:hover:bg-white/5 font-semibold disabled:opacity-40 disabled:cursor-not-allowed"
            >
              Berikutnya →
            </button>
            <span
              id="kpi-modal-page-info"
              className="ml-1 text-[11.5px] text-slate-500 dark:text-slate-400 tabular-nums"
            >
              {hasil.length
                ? `${(mulai + 1).toLocaleString('id-ID')}–${selesaiIdx.toLocaleString(
                    'id-ID'
                  )} dari ${hasil.length.toLocaleString('id-ID')}`
                : '0 berkas'}
            </span>
          </div>
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onTutup}
              className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700/70 bg-white dark:bg-[#10172A] hover:bg-slate-50 dark:hover:bg-white/5 text-xs font-semibold text-slate-700 dark:text-slate-200 transition-smooth"
            >
              Tutup
            </button>
            <button
              type="button"
              onClick={onTerapkanKeTabel}
              className="px-4 py-2 rounded-xl bg-brand-blue hover:bg-brand-blueDark text-white text-xs font-bold shadow-blue-glow transition-smooth"
            >
              Tampilkan di Tabel Utama
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
