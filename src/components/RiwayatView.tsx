'use client';

import React, { useMemo, useState } from 'react';
import {
  PinRowButton,
  StickyPinnedDock,
  type StickyPinnedItem,
} from '@/components/PinControls';
import { urutkanDenganPin, usePinDaftar } from '@/lib/pin-store';
import type { Peran, RiwayatUnggahanItem } from '@/types/simon';

interface RiwayatViewProps {
  peran: Peran;
  riwayatUnggahan: RiwayatUnggahanItem[];
  versiUnggahanAktif: string;
  onKembaliPantau: () => void;
  onPulihkanVersi: (id: string) => void;
}

export default function RiwayatView({
  peran,
  riwayatUnggahan,
  versiUnggahanAktif,
  onKembaliPantau,
  onPulihkanVersi,
}: RiwayatViewProps) {
  const [konfirmasiPulihkanId, setKonfirmasiPulihkanId] = useState<string | null>(null);
  const { pinnedIds, isPinned, togglePin, clearPins } = usePinDaftar('riwayat');
  const adalahAdmin = peran === 'ADMIN';

  const riwayatTerpin = useMemo(
    () => urutkanDenganPin(riwayatUnggahan, (item) => item.id, pinnedIds),
    [riwayatUnggahan, pinnedIds]
  );

  const pinnedDockItems = useMemo<StickyPinnedItem[]>(
    () =>
      riwayatTerpin
        .filter((item) => isPinned(item.id))
        .map((item) => ({
          id: item.id,
          judul: item.namaFile,
          subjudul: `${item.waktu} • ${item.pengunggah}`,
          badgeText:
            item.id === versiUnggahanAktif
              ? 'Versi Dipakai'
              : `${Number(item.jumlahValid || 0).toLocaleString('id-ID')} berkas`,
          badgeClass:
            item.id === versiUnggahanAktif
              ? 'bg-blue-50 dark:bg-blue-500/15 text-brand-blue border-blue-200 dark:border-blue-400/30'
              : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700/70',
        })),
    [riwayatTerpin, isPinned, versiUnggahanAktif]
  );

  return (
    <div id="view-riwayat" className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 sm:gap-3">
        <button
          type="button"
          onClick={onKembaliPantau}
          className="text-[13px] font-semibold text-brand-blue hover:underline w-fit"
        >
          ← Kembali ke Pantau Berkas
        </button>
        <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
          Cadangan Snapshot Versi Data OPNAME
        </span>
      </div>

      <div className="bg-white dark:bg-[#10172A] rounded-[20px] p-4 sm:p-7 shadow-card space-y-5">
        <div>
          <h2 className="text-[18px] font-bold text-slate-900 dark:text-slate-100">
            Riwayat Versi &amp; Cadangan Snapshot
          </h2>
          <p className="text-[13px] text-slate-500 dark:text-slate-400 mt-1">
            Setiap impor Excel atau penyimpanan cadangan di <em>Kelola Berkas</em> tercatat di
            sini. Apabila terjadi kekeliruan input atau impor, Admin dapat mengembalikan seluruh
            data ke versi sebelumnya kapan saja.
          </p>
        </div>

        <StickyPinnedDock
          id="riwayat-sticky-pinned"
          items={pinnedDockItems}
          judul="Versi Disematkan"
          variant="sticky-page"
          onUnpin={togglePin}
          onClearAll={clearPins}
        />

        <div className="overflow-x-auto border border-slate-100 dark:border-slate-800 rounded-2xl">
          <table className="w-full min-w-[680px] text-left border-collapse">
            <thead>
              <tr className="bg-[#F7F9FC] dark:bg-[#162038] border-b border-slate-200/70 dark:border-slate-700/60 text-[11.5px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                <th className="py-3.5 px-4">Waktu Simpan / Unggah</th>
                <th className="py-3.5 px-4">Sumber / Keterangan Versi</th>
                <th className="py-3.5 px-4">Petugas</th>
                <th className="py-3.5 px-4">Jumlah Berkas</th>
                <th className="py-3.5 px-4 text-right">Tindakan</th>
              </tr>
            </thead>
            <tbody id="tbody-riwayat-unggulan" className="divide-y divide-slate-100 dark:divide-slate-800 text-[13px] text-slate-800 dark:text-slate-100">
              {riwayatTerpin.map((item) => {
                const aktif = item.id === versiUnggahanAktif;
                const sedangKonfirmasi = item.id === konfirmasiPulihkanId;
                const punyaSnapshot =
                  item.punyaSnapshot ??
                  (Array.isArray(item.daftarBerkasSnapshot) &&
                    item.daftarBerkasSnapshot.length > 0);
                const disematkan = isPinned(item.id);

                return (
                  <tr
                    key={item.id}
                    data-pinned-row={disematkan ? 'true' : undefined}
                    className={
                      disematkan
                        ? 'bg-amber-50/75 dark:bg-amber-500/15'
                        : aktif
                        ? 'bg-blue-50/40 dark:bg-blue-500/12'
                        : 'bg-white dark:bg-[#10172A]'
                    }
                  >
                    <td className="py-4 px-4 font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                      <div className="flex items-center gap-2">
                        <PinRowButton
                          pinned={disematkan}
                          itemKey={item.id}
                          label={item.namaFile}
                          size="xs"
                          onToggle={() => togglePin(item.id)}
                        />
                        <span>{item.waktu}</span>
                      </div>
                    </td>
                    <td className="py-4 px-4 font-medium text-slate-800 dark:text-slate-100">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span>{item.namaFile}</span>
                        {aktif && (
                          <span className="inline-flex px-2.5 py-0.5 rounded-full bg-brand-blue text-white text-[10.5px] font-bold whitespace-nowrap shrink-0">
                            Versi Dipakai
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-4 px-4 text-slate-600 dark:text-slate-300">{item.pengunggah}</td>
                    <td className="py-4 px-4 font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                      {`${Number(item.jumlahValid || 0).toLocaleString('id-ID')} berkas`}
                    </td>
                    <td className="py-4 px-4 text-right">
                      {aktif ? (
                        <span className="text-xs font-semibold text-brand-blue">
                          Aktif Saat Ini
                        </span>
                      ) : !adalahAdmin ? (
                        <span className="text-xs text-slate-400">Hanya Admin</span>
                      ) : !punyaSnapshot ? (
                        <span className="text-xs text-slate-400">Snapshot tidak tersedia</span>
                      ) : sedangKonfirmasi ? (
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setKonfirmasiPulihkanId(null);
                              onPulihkanVersi(item.id);
                            }}
                            className="px-3 py-1.5 rounded-lg bg-brand-blue text-white text-xs font-semibold"
                          >
                            Ya, Kembalikan
                          </button>
                          <button
                            type="button"
                            onClick={() => setKonfirmasiPulihkanId(null)}
                            className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-semibold"
                          >
                            Batal
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setKonfirmasiPulihkanId(item.id)}
                          className="px-3.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700/70 hover:border-brand-blue hover:text-brand-blue text-xs font-semibold text-slate-700 dark:text-slate-200 transition-smooth"
                        >
                          Kembalikan ke Versi Ini
                        </button>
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
  );
}
