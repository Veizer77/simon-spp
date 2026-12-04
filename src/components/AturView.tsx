'use client';

import React, { useMemo, useState } from 'react';
import {
  PinRowButton,
  StickyPinnedDock,
  type StickyPinnedItem,
} from '@/components/PinControls';
import { STATUS_STANDAR_LIST } from '@/data/constants';
import { formatLabelStatus } from '@/lib/berkas-engine';
import { urutkanDenganPin, usePinDaftar } from '@/lib/pin-store';
import type { AliasPetugas, PemetaanStatus, Peran } from '@/types/simon';

interface AturViewProps {
  peran: Peran;
  tabelPemetaanStatus: PemetaanStatus[];
  tabelNamaPetugas: AliasPetugas[];
  onKembaliPantau: () => void;
  onUbahPemetaanStatus: (idx: number, statusBaru: string) => void;
  onTambahPemetaanStatus: (kodeExcel: string, statusStandar: string, keterangan: string) => void;
  onHapusPemetaanStatus: (idx: number) => void;
  onTambahAliasNama: (mentah: string, standar: string) => void;
  onHapusAliasNama: (idx: number) => void;
}

export default function AturView({
  peran,
  tabelPemetaanStatus,
  tabelNamaPetugas,
  onKembaliPantau,
  onUbahPemetaanStatus,
  onTambahPemetaanStatus,
  onHapusPemetaanStatus,
  onTambahAliasNama,
  onHapusAliasNama,
}: AturViewProps) {
  const [kode, setKode] = useState('');
  const [statusStandar, setStatusStandar] = useState<string>('PHP');
  const [ket, setKet] = useState('');
  const [namaMentah, setNamaMentah] = useState('');
  const [namaStandar, setNamaStandar] = useState('');
  const pinAturan = usePinDaftar('aturan_status');
  const pinAlias = usePinDaftar('alias_petugas');

  const aturanTerpin = useMemo(
    () =>
      urutkanDenganPin(
        tabelPemetaanStatus.map((row, origIdx) => ({ row, origIdx })),
        (item) => item.row.kodeExcel,
        pinAturan.pinnedIds
      ),
    [tabelPemetaanStatus, pinAturan.pinnedIds]
  );

  const aliasTerpin = useMemo(
    () =>
      urutkanDenganPin(
        tabelNamaPetugas.map((row, origIdx) => ({ row, origIdx })),
        (item) => item.row.mentah,
        pinAlias.pinnedIds
      ),
    [tabelNamaPetugas, pinAlias.pinnedIds]
  );

  const pinnedAturanDock = useMemo<StickyPinnedItem[]>(
    () =>
      aturanTerpin
        .filter((item) => pinAturan.isPinned(item.row.kodeExcel))
        .map((item) => ({
          id: item.row.kodeExcel,
          judul: item.row.kodeExcel,
          subjudul: item.row.keterangan,
          badgeText: formatLabelStatus(item.row.statusStandar),
          badgeClass: 'bg-blue-50 dark:bg-blue-500/15 text-brand-blue border-blue-200 dark:border-blue-400/30',
        })),
    [aturanTerpin, pinAturan]
  );

  const pinnedAliasDock = useMemo<StickyPinnedItem[]>(
    () =>
      aliasTerpin
        .filter((item) => pinAlias.isPinned(item.row.mentah))
        .map((item) => ({
          id: item.row.mentah,
          judul: item.row.mentah,
          subjudul: `Disamakan menjadi ${item.row.standar}`,
          badgeText: item.row.standar,
          badgeClass: 'bg-blue-50 dark:bg-blue-500/15 text-brand-blue border-blue-200 dark:border-blue-400/30',
        })),
    [aliasTerpin, pinAlias]
  );

  const adalahAdmin = peran === 'ADMIN';
  const adalahKodeLoketForm = kode.trim().toUpperCase() === 'LOKET';
  const opsiStatusForm = adalahKodeLoketForm
    ? STATUS_STANDAR_LIST.filter((opt) => opt !== 'PHP')
    : STATUS_STANDAR_LIST;

  const handleUbahKode = (val: string) => {
    setKode(val);
    if (val.trim().toUpperCase() === 'LOKET' && statusStandar === 'PHP') {
      setStatusStandar('LOKET');
    }
  };

  const handleTambahPemetaan = () => {
    const statusFinal =
      kode.trim().toUpperCase() === 'LOKET' && statusStandar === 'PHP' ? 'LOKET' : statusStandar;
    onTambahPemetaanStatus(kode, statusFinal, ket);
    if (kode.trim()) {
      setKode('');
      setKet('');
    }
  };

  const handleTambahAlias = () => {
    onTambahAliasNama(namaMentah, namaStandar);
    if (namaMentah.trim() && namaStandar.trim()) {
      setNamaMentah('');
      setNamaStandar('');
    }
  };

  return (
    <div id="view-atur" className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 sm:gap-3">
        <button
          type="button"
          onClick={onKembaliPantau}
          className="text-[13px] font-semibold text-brand-blue hover:underline w-fit"
        >
          ← Kembali ke Pantau Berkas
        </button>
        <span id="atur-mode-note" className="text-xs font-medium text-slate-500 dark:text-slate-400">
          {adalahAdmin
            ? 'Perubahan langsung diterapkan ke seluruh berkas yang cocok'
            : 'Hanya Admin yang dapat mengubah aturan'}
        </span>
      </div>

      <div className="grid grid-cols-1 2xl:grid-cols-12 gap-6">
        <div className="2xl:col-span-7 bg-white dark:bg-[#10172A] rounded-[20px] p-4 sm:p-6 shadow-card space-y-5 min-w-0">
          <div>
            <h2 className="text-[17px] font-bold text-slate-900 dark:text-slate-100">
              Pemetaan Nilai Kolom Posisi
            </h2>
            <p className="text-[12.5px] text-slate-500 dark:text-slate-400 mt-1">
              Nilai asli kolom <code>Posisi</code> tetap disimpan, lalu dipetakan ke{' '}
              {STATUS_STANDAR_LIST.length} status standar berikut (untuk posisi{' '}
              <code>SELESAI</code> / <code>LOKET</code>: permohonan{' '}
              <strong>Pengukuran dan Pemetaan Kadastral</strong> dan{' '}
              <strong>Pengembalian Batas</strong> masuk <strong>LOKET</strong>, selainnya masuk{' '}
              <strong>PHP</strong>). Nilai yang belum tercantum di tabel ini otomatis dianggap nama
              petugas (<strong>Proses SPP</strong>).
            </p>
          </div>

          {adalahAdmin && (
            <div
              id="form-tambah-pemetaan-status"
              className="p-4 rounded-2xl bg-[#F7F9FC] dark:bg-[#162038] border border-slate-200/70 dark:border-slate-700/60 space-y-3"
            >
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                    Nilai Kolom Posisi
                  </label>
                  <input
                    id="input-posisi-kode"
                    type="text"
                    value={kode}
                    onChange={(e) => handleUbahKode(e.target.value)}
                    placeholder="Contoh: SP BA"
                    className="w-full h-10 px-3 rounded-xl bg-white dark:bg-[#10172A] border border-slate-200 dark:border-slate-700/70 text-xs font-semibold uppercase"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                    Status Standar
                  </label>
                  <select
                    id="input-posisi-status"
                    value={adalahKodeLoketForm && statusStandar === 'PHP' ? 'LOKET' : statusStandar}
                    onChange={(e) => setStatusStandar(e.target.value)}
                    className="select-clean w-full py-[11px] px-3 rounded-xl bg-white dark:bg-[#10172A] border border-slate-200 dark:border-slate-700/70 text-xs leading-4 font-semibold text-slate-800 dark:text-slate-100 focus:outline-none focus:border-brand-blue cursor-pointer"
                  >
                    {opsiStatusForm.map((opt) => (
                      <option key={opt} value={opt}>
                        {formatLabelStatus(opt)}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                    Catatan Arti
                  </label>
                  <input
                    id="input-posisi-ket"
                    type="text"
                    value={ket}
                    onChange={(e) => setKet(e.target.value)}
                    placeholder="Keterangan singkat..."
                    className="w-full h-10 px-3 rounded-xl bg-white dark:bg-[#10172A] border border-slate-200 dark:border-slate-700/70 text-xs"
                  />
                </div>
              </div>
              <button
                type="button"
                onClick={handleTambahPemetaan}
                className="w-full h-10 rounded-xl bg-brand-blue hover:bg-brand-blueDark text-white text-xs font-semibold shadow-blue-glow transition-smooth"
              >
                + Tambah / Perbarui Aturan Pemetaan Posisi
              </button>
            </div>
          )}

          <StickyPinnedDock
            id="atur-status-sticky-pinned"
            items={pinnedAturanDock}
            judul="Aturan Status Disematkan"
            variant="sticky-page"
            onUnpin={pinAturan.togglePin}
            onClearAll={pinAturan.clearPins}
          />

          <div className="overflow-x-auto border border-slate-100 dark:border-slate-800 rounded-2xl">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#F7F9FC] dark:bg-[#162038] border-b border-slate-200/70 dark:border-slate-700/60 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  <th className="py-3 px-4">Tulisan di Excel</th>
                  <th className="py-3 px-4">Status Standar</th>
                  <th className="py-3 px-4">Catatan Arti</th>
                  <th className="py-3 px-4 text-right">Hapus</th>
                </tr>
              </thead>
              <tbody id="tbody-pemetaan-status" className="divide-y divide-slate-100 dark:divide-slate-800 text-[13px]">
                {aturanTerpin.map(({ row, origIdx }) => {
                  const adalahBarisLoket = row.kodeExcel.trim().toUpperCase() === 'LOKET';
                  const opsiStatusBaris = adalahBarisLoket
                    ? STATUS_STANDAR_LIST.filter((opt) => opt !== 'PHP')
                    : STATUS_STANDAR_LIST;
                  const nilaiStatusBaris =
                    adalahBarisLoket && row.statusStandar === 'PHP' ? 'LOKET' : row.statusStandar;
                  const disematkan = pinAturan.isPinned(row.kodeExcel);

                  return (
                    <tr
                      key={`${row.kodeExcel}-${origIdx}`}
                      data-pinned-row={disematkan ? 'true' : undefined}
                      className={disematkan ? 'bg-amber-50/75 dark:bg-amber-500/15' : ''}
                    >
                      <td className="py-3 px-4 font-bold text-slate-900 dark:text-slate-100">
                        <div className="flex items-center gap-2">
                          <PinRowButton
                            pinned={disematkan}
                            itemKey={row.kodeExcel}
                            label={row.kodeExcel}
                            size="xs"
                            onToggle={() => pinAturan.togglePin(row.kodeExcel)}
                          />
                          <span>{row.kodeExcel}</span>
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <select
                          disabled={!adalahAdmin}
                          value={nilaiStatusBaris}
                          onChange={(e) => onUbahPemetaanStatus(origIdx, e.target.value)}
                          className="select-clean w-full min-w-[144px] py-2 px-3 rounded-xl bg-[#F7F9FC] dark:bg-[#162038] border border-slate-200 dark:border-slate-700/70 text-xs leading-4 font-semibold text-slate-800 dark:text-slate-100 focus:outline-none focus:border-brand-blue cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                        >
                          {opsiStatusBaris.map((opt) => (
                            <option key={opt} value={opt}>
                              {formatLabelStatus(opt)}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-500 dark:text-slate-400">{row.keterangan}</td>
                      <td className="py-3 px-4 text-right">
                        {adalahAdmin ? (
                          <button
                            type="button"
                            onClick={() => onHapusPemetaanStatus(origIdx)}
                            className="text-xs font-semibold text-rose-600 dark:text-rose-400 hover:underline"
                          >
                            Hapus
                          </button>
                        ) : (
                          <span className="text-xs text-slate-400">-</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        <div className="2xl:col-span-5 bg-white dark:bg-[#10172A] rounded-[20px] p-5 sm:p-6 shadow-card space-y-5 min-w-0">
          <div>
            <h2 className="text-[17px] font-bold text-slate-900 dark:text-slate-100">Tabel Alias Nama Petugas</h2>
            <p className="text-[12.5px] text-slate-500 dark:text-slate-400 mt-1">
              Seragamkan perbedaan ejaan nama petugas (misalnya SOEKARNO menjadi SUKARNO).
            </p>
          </div>

          {adalahAdmin && (
            <div
              id="form-tambah-nama-petugas"
              className="p-4 rounded-2xl bg-[#F7F9FC] dark:bg-[#162038] border border-slate-200/70 dark:border-slate-700/60 space-y-3"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                    Tulisan di Excel
                  </label>
                  <input
                    id="input-nama-mentah"
                    type="text"
                    value={namaMentah}
                    onChange={(e) => setNamaMentah(e.target.value)}
                    placeholder="Contoh: PK KARNO"
                    className="w-full h-10 px-3 rounded-xl bg-white dark:bg-[#10172A] border border-slate-200 dark:border-slate-700/70 text-xs font-semibold uppercase"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                    Disamakan Menjadi
                  </label>
                  <input
                    id="input-nama-standar"
                    type="text"
                    value={namaStandar}
                    onChange={(e) => setNamaStandar(e.target.value)}
                    placeholder="Contoh: SUKARNO"
                    className="w-full h-10 px-3 rounded-xl bg-white dark:bg-[#10172A] border border-slate-200 dark:border-slate-700/70 text-xs font-semibold uppercase"
                  />
                </div>
              </div>
              <button
                type="button"
                onClick={handleTambahAlias}
                className="w-full h-10 rounded-xl bg-brand-blue hover:bg-brand-blueDark text-white text-xs font-semibold shadow-blue-glow transition-smooth"
              >
                + Simpan Alias Nama Petugas
              </button>
            </div>
          )}

          <StickyPinnedDock
            id="atur-alias-sticky-pinned"
            items={pinnedAliasDock}
            judul="Alias Petugas Disematkan"
            variant="sticky-page"
            onUnpin={pinAlias.togglePin}
            onClearAll={pinAlias.clearPins}
          />

          <div className="overflow-x-auto border border-slate-100 dark:border-slate-800 rounded-2xl">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#F7F9FC] dark:bg-[#162038] border-b border-slate-200/70 dark:border-slate-700/60 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  <th className="py-3 px-4">Tulisan Excel</th>
                  <th className="py-3 px-4">Nama Standar</th>
                  <th className="py-3 px-4 text-right">Hapus</th>
                </tr>
              </thead>
              <tbody id="tbody-nama-petugas" className="divide-y divide-slate-100 dark:divide-slate-800 text-[13px]">
                {aliasTerpin.map(({ row, origIdx }) => {
                  const disematkan = pinAlias.isPinned(row.mentah);
                  return (
                    <tr
                      key={`${row.mentah}-${origIdx}`}
                      data-pinned-row={disematkan ? 'true' : undefined}
                      className={disematkan ? 'bg-amber-50/75 dark:bg-amber-500/15' : ''}
                    >
                      <td className="py-3 px-4 font-semibold text-slate-700 dark:text-slate-200">
                        <div className="flex items-center gap-2">
                          <PinRowButton
                            pinned={disematkan}
                            itemKey={row.mentah}
                            label={row.mentah}
                            size="xs"
                            onToggle={() => pinAlias.togglePin(row.mentah)}
                          />
                          <span>{row.mentah}</span>
                        </div>
                      </td>
                      <td className="py-3 px-4 font-bold text-brand-blue">{row.standar}</td>
                      <td className="py-3 px-4 text-right">
                        {adalahAdmin ? (
                          <button
                            type="button"
                            onClick={() => onHapusAliasNama(origIdx)}
                            className="text-xs font-semibold text-rose-600 dark:text-rose-400 hover:underline"
                          >
                            Hapus
                          </button>
                        ) : (
                          <span className="text-xs text-slate-400">-</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
