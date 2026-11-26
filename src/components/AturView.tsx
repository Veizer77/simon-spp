'use client';

import React, { useState } from 'react';
import { STATUS_STANDAR_LIST } from '@/data/constants';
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

  const adalahSpp = peran === 'SPP';

  const handleTambahPemetaan = () => {
    onTambahPemetaanStatus(kode, statusStandar, ket);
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
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={onKembaliPantau}
          className="text-[13px] font-semibold text-brand-blue hover:underline"
        >
          ← Kembali ke Pantau Berkas
        </button>
        <span id="atur-mode-note" className="text-xs font-medium text-slate-500">
          {adalahSpp
            ? 'Perubahan langsung diterapkan ke seluruh berkas yang cocok'
            : 'Mode Baca Saja (hanya Petugas SPP yang dapat mengubah aturan)'}
        </span>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <div className="xl:col-span-7 bg-white rounded-[20px] p-7 shadow-card space-y-5">
          <div>
            <h2 className="text-[17px] font-bold text-slate-900">
              Pemetaan Nilai Kolom Posisi
            </h2>
            <p className="text-[12.5px] text-slate-500 mt-1">
              Nilai asli kolom <code>Posisi</code> tetap disimpan, lalu dipetakan ke 7 status
              standar berikut (untuk posisi <code>SELESAI</code> / <code>LOKET</code>: permohonan{' '}
              <strong>Pengukuran dan Pemetaan Kadastral</strong> dan{' '}
              <strong>Pengembalian Batas</strong> masuk <strong>LOKET</strong>, selainnya masuk{' '}
              <strong>PHP</strong>). Nilai yang belum tercantum di tabel ini otomatis dianggap nama
              petugas (<strong>Diproses SPP</strong>).
            </p>
          </div>

          {adalahSpp && (
            <div
              id="form-tambah-pemetaan-status"
              className="p-4 rounded-2xl bg-[#F7F9FC] border border-slate-200/70 space-y-3"
            >
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">
                    Nilai Kolom Posisi
                  </label>
                  <input
                    id="input-posisi-kode"
                    type="text"
                    value={kode}
                    onChange={(e) => setKode(e.target.value)}
                    placeholder="Contoh: SP BA"
                    className="w-full h-10 px-3 rounded-xl bg-white border border-slate-200 text-xs font-semibold uppercase"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">
                    Status Standar
                  </label>
                  <select
                    id="input-posisi-status"
                    value={statusStandar}
                    onChange={(e) => setStatusStandar(e.target.value)}
                    className="select-clean w-full py-[11px] px-3 rounded-xl bg-white border border-slate-200 text-xs leading-4 font-semibold text-slate-800 focus:outline-none focus:border-brand-blue cursor-pointer"
                  >
                    <option value="PHP">PHP</option>
                    <option value="LOKET">LOKET</option>
                    <option value="Disurati">Disurati</option>
                    <option value="Ditutup">Ditutup</option>
                    <option value="Bermasalah">Bermasalah</option>
                    <option value="Diproses SPP">Diproses SPP</option>
                    <option value="Lainnya">Lainnya</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">
                    Catatan Arti
                  </label>
                  <input
                    id="input-posisi-ket"
                    type="text"
                    value={ket}
                    onChange={(e) => setKet(e.target.value)}
                    placeholder="Keterangan singkat..."
                    className="w-full h-10 px-3 rounded-xl bg-white border border-slate-200 text-xs"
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

          <div className="overflow-x-auto border border-slate-100 rounded-2xl">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#F7F9FC] border-b border-slate-200/70 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="py-3 px-4">Tulisan di Excel</th>
                  <th className="py-3 px-4">Status Standar</th>
                  <th className="py-3 px-4">Catatan Arti</th>
                  <th className="py-3 px-4 text-right">Hapus</th>
                </tr>
              </thead>
              <tbody id="tbody-pemetaan-status" className="divide-y divide-slate-100 text-[13px]">
                {tabelPemetaanStatus.map((row, idx) => (
                  <tr key={`${row.kodeExcel}-${idx}`}>
                    <td className="py-3 px-4 font-bold text-slate-900">{row.kodeExcel}</td>
                    <td className="py-3 px-4">
                      <select
                        disabled={!adalahSpp}
                        value={row.statusStandar}
                        onChange={(e) => onUbahPemetaanStatus(idx, e.target.value)}
                        className="select-clean w-full min-w-[144px] py-2 px-3 rounded-xl bg-[#F7F9FC] border border-slate-200 text-xs leading-4 font-semibold text-slate-800 focus:outline-none focus:border-brand-blue cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                      >
                        {STATUS_STANDAR_LIST.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-500">{row.keterangan}</td>
                    <td className="py-3 px-4 text-right">
                      {adalahSpp ? (
                        <button
                          type="button"
                          onClick={() => onHapusPemetaanStatus(idx)}
                          className="text-xs font-semibold text-rose-600 hover:underline"
                        >
                          Hapus
                        </button>
                      ) : (
                        <span className="text-xs text-slate-400">-</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="xl:col-span-5 bg-white rounded-[20px] p-7 shadow-card space-y-5">
          <div>
            <h2 className="text-[17px] font-bold text-slate-900">Tabel Alias Nama Petugas</h2>
            <p className="text-[12.5px] text-slate-500 mt-1">
              Seragamkan perbedaan ejaan nama petugas (misalnya SOEKARNO menjadi SUKARNO).
            </p>
          </div>

          {adalahSpp && (
            <div
              id="form-tambah-nama-petugas"
              className="p-4 rounded-2xl bg-[#F7F9FC] border border-slate-200/70 space-y-3"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">
                    Tulisan di Excel
                  </label>
                  <input
                    id="input-nama-mentah"
                    type="text"
                    value={namaMentah}
                    onChange={(e) => setNamaMentah(e.target.value)}
                    placeholder="Contoh: PK KARNO"
                    className="w-full h-10 px-3 rounded-xl bg-white border border-slate-200 text-xs font-semibold uppercase"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">
                    Disamakan Menjadi
                  </label>
                  <input
                    id="input-nama-standar"
                    type="text"
                    value={namaStandar}
                    onChange={(e) => setNamaStandar(e.target.value)}
                    placeholder="Contoh: SUKARNO"
                    className="w-full h-10 px-3 rounded-xl bg-white border border-slate-200 text-xs font-semibold uppercase"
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

          <div className="overflow-x-auto border border-slate-100 rounded-2xl">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#F7F9FC] border-b border-slate-200/70 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="py-3 px-4">Tulisan Excel</th>
                  <th className="py-3 px-4">Nama Standar</th>
                  <th className="py-3 px-4 text-right">Hapus</th>
                </tr>
              </thead>
              <tbody id="tbody-nama-petugas" className="divide-y divide-slate-100 text-[13px]">
                {tabelNamaPetugas.map((row, idx) => (
                  <tr key={`${row.mentah}-${idx}`}>
                    <td className="py-3 px-4 font-semibold text-slate-700">{row.mentah}</td>
                    <td className="py-3 px-4 font-bold text-brand-blue">{row.standar}</td>
                    <td className="py-3 px-4 text-right">
                      {adalahSpp ? (
                        <button
                          type="button"
                          onClick={() => onHapusAliasNama(idx)}
                          className="text-xs font-semibold text-rose-600 hover:underline"
                        >
                          Hapus
                        </button>
                      ) : (
                        <span className="text-xs text-slate-400">-</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
