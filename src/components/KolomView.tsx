'use client';

import React from 'react';
import type { IzinKeterangan, Peran } from '@/types/simon';

interface KolomViewProps {
  peran: Peran;
  izinKeterangan: IzinKeterangan;
  onKembaliPantau: () => void;
  onToggleIzin: (role: 'LOKET' | 'PHP') => void;
}

export default function KolomView({
  peran,
  izinKeterangan,
  onKembaliPantau,
  onToggleIzin,
}: KolomViewProps) {
  const adalahSpp = peran === 'SPP';

  const getBtnProps = (role: 'LOKET' | 'PHP') => {
    const aktif = izinKeterangan[role];
    const text = aktif
      ? adalahSpp
        ? 'Ditampilkan'
        : 'Ditampilkan (Terkunci)'
      : adalahSpp
      ? 'Disembunyikan'
      : 'Disembunyikan (Terkunci)';

    const cls = aktif
      ? `px-4 py-2 rounded-xl text-xs font-semibold transition-smooth bg-emerald-50 text-emerald-700 border border-emerald-200 ${
          !adalahSpp ? 'opacity-65 cursor-not-allowed' : ''
        }`
      : `px-4 py-2 rounded-xl text-xs font-semibold transition-smooth bg-slate-100 text-slate-600 border border-slate-200 ${
          !adalahSpp ? 'opacity-65 cursor-not-allowed' : ''
        }`;

    return { text, cls };
  };

  const loketBtn = getBtnProps('LOKET');
  const phpBtn = getBtnProps('PHP');

  return (
    <div id="view-kolom" className="space-y-4">
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={onKembaliPantau}
          className="text-[13px] font-semibold text-brand-blue hover:underline"
        >
          ← Kembali ke Pantau Berkas
        </button>
        <span id="kolom-mode-note" className="text-xs font-medium text-slate-500">
          {adalahSpp
            ? 'Kebijakan Tampilan Informasi (Dapat diubah SPP)'
            : 'Mode Baca Saja (Hanya Petugas SPP yang dapat mengubah kebijakan kolom)'}
        </span>
      </div>

      <div className="bg-white rounded-[20px] p-7 shadow-card max-w-3xl space-y-6">
        <div>
          <h2 className="text-[18px] font-bold text-slate-900">
            Pengaturan Tampilan Kolom KETERANGAN
          </h2>
          <p className="text-[13px] text-slate-500 mt-1">
            Atur apakah kolom <strong>KETERANGAN</strong> ditampilkan atau disembunyikan untuk
            Petugas Loket dan Petugas PHP sesuai arahan pimpinan. Hanya Petugas SPP yang dapat
            mengubah aturan ini.
          </p>
        </div>

        <div className="divide-y divide-slate-100 border border-slate-100 rounded-2xl overflow-hidden">
          <div className="p-5 flex items-center justify-between gap-4 bg-[#F7F9FC]/60">
            <div>
              <p className="text-[14px] font-bold text-slate-900">Petugas SPP</p>
              <p className="text-[12px] text-slate-500">
                Selalu dapat melihat seluruh kolom sebagai pengelola berkas OPNAME.
              </p>
            </div>
            <span className="px-3 py-1 rounded-full bg-blue-50 text-brand-blue text-xs font-bold">
              Selalu Tampil
            </span>
          </div>

          <div className="p-5 flex items-center justify-between gap-4">
            <div>
              <p className="text-[14px] font-bold text-slate-900">Petugas Loket</p>
              <p className="text-[12px] text-slate-500">
                Membantu petugas loket menjawab pertanyaan pemohon yang datang ke kantor.
              </p>
            </div>
            <button
              type="button"
              id="toggle-ket-LOKET"
              disabled={!adalahSpp}
              onClick={() => onToggleIzin('LOKET')}
              className={loketBtn.cls}
            >
              {loketBtn.text}
            </button>
          </div>

          <div className="p-5 flex items-center justify-between gap-4">
            <div>
              <p className="text-[14px] font-bold text-slate-900">Petugas PHP</p>
              <p className="text-[12px] text-slate-500">
                Penetapan Hak dan Pendaftaran yang memantau berkas siap tindak lanjut.
              </p>
            </div>
            <button
              type="button"
              id="toggle-ket-PHP"
              disabled={!adalahSpp}
              onClick={() => onToggleIzin('PHP')}
              className={phpBtn.cls}
            >
              {phpBtn.text}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
