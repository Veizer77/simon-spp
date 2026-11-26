'use client';

import React, { useState } from 'react';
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
  const adalahSpp = peran === 'SPP';

  return (
    <div id="view-riwayat" className="space-y-4">
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={onKembaliPantau}
          className="text-[13px] font-semibold text-brand-blue hover:underline"
        >
          ← Kembali ke Pantau Berkas
        </button>
        <span className="text-xs font-medium text-slate-500">
          Cadangan Snapshot Versi Data OPNAME
        </span>
      </div>

      <div className="bg-white rounded-[20px] p-7 shadow-card space-y-5">
        <div>
          <h2 className="text-[18px] font-bold text-slate-900">
            Riwayat Versi &amp; Cadangan Snapshot
          </h2>
          <p className="text-[13px] text-slate-500 mt-1">
            Setiap impor Excel atau penyimpanan cadangan di <em>Kelola Berkas</em> tercatat di
            sini. Apabila terjadi kekeliruan input atau impor, Petugas SPP dapat mengembalikan seluruh
            data ke versi sebelumnya kapan saja.
          </p>
        </div>

        <div className="overflow-x-auto border border-slate-100 rounded-2xl">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#F7F9FC] border-b border-slate-200/70 text-[11.5px] font-bold uppercase tracking-wider text-slate-500">
                <th className="py-3.5 px-4">Waktu Simpan / Unggah</th>
                <th className="py-3.5 px-4">Sumber / Keterangan Versi</th>
                <th className="py-3.5 px-4">Petugas</th>
                <th className="py-3.5 px-4">Jumlah Berkas</th>
                <th className="py-3.5 px-4 text-right">Tindakan</th>
              </tr>
            </thead>
            <tbody id="tbody-riwayat-unggulan" className="divide-y divide-slate-100 text-[13px] text-slate-800">
              {riwayatUnggahan.map((item) => {
                const aktif = item.id === versiUnggahanAktif;
                const sedangKonfirmasi = item.id === konfirmasiPulihkanId;
                const punyaSnapshot = Array.isArray(item.daftarBerkasSnapshot);

                return (
                  <tr key={item.id} className={aktif ? 'bg-blue-50/40' : 'bg-white'}>
                    <td className="py-4 px-4 font-semibold text-slate-900 tabular-nums">
                      {item.waktu}
                    </td>
                    <td className="py-4 px-4 font-medium text-slate-800">
                      {item.namaFile}{' '}
                      {aktif && (
                        <span className="ml-2 px-2.5 py-0.5 rounded-full bg-brand-blue text-white text-[10.5px] font-bold">
                          Versi Dipakai
                        </span>
                      )}
                    </td>
                    <td className="py-4 px-4 text-slate-600">{item.pengunggah}</td>
                    <td className="py-4 px-4 font-bold text-slate-900 tabular-nums">
                      {`${Number(item.jumlahValid || 0).toLocaleString('id-ID')} berkas`}
                    </td>
                    <td className="py-4 px-4 text-right">
                      {aktif ? (
                        <span className="text-xs font-semibold text-brand-blue">
                          Aktif Saat Ini
                        </span>
                      ) : !adalahSpp ? (
                        <span className="text-xs text-slate-400">Hanya Petugas SPP</span>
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
                            className="px-3 py-1.5 rounded-lg bg-slate-100 text-slate-700 text-xs font-semibold"
                          >
                            Batal
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setKonfirmasiPulihkanId(item.id)}
                          className="px-3.5 py-1.5 rounded-xl border border-slate-200 hover:border-brand-blue hover:text-brand-blue text-xs font-semibold text-slate-700 transition-smooth"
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
