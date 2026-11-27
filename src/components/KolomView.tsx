'use client';

import React from 'react';
import type { IzinKeterangan, Peran } from '@/types/simon';

interface KolomViewProps {
  peran: Peran;
  izinKeterangan: IzinKeterangan;
  onKembaliPantau: () => void;
  onToggleIzin: (role: 'USER') => void;
}

export default function KolomView({
  peran,
  izinKeterangan,
  onKembaliPantau,
  onToggleIzin,
}: KolomViewProps) {
  const adalahAdmin = peran === 'ADMIN';

  const aktifUser = izinKeterangan.USER;
  const userBtnText = aktifUser
    ? adalahAdmin
      ? 'Ditampilkan'
      : 'Ditampilkan (Terkunci)'
    : adalahAdmin
    ? 'Disembunyikan'
    : 'Disembunyikan (Terkunci)';

  const userBtnCls = aktifUser
    ? `px-4 py-2 rounded-xl text-xs font-semibold transition-smooth bg-emerald-50 text-emerald-700 border border-emerald-200 ${
        !adalahAdmin ? 'opacity-65 cursor-not-allowed' : ''
      }`
    : `px-4 py-2 rounded-xl text-xs font-semibold transition-smooth bg-slate-100 text-slate-600 border border-slate-200 ${
        !adalahAdmin ? 'opacity-65 cursor-not-allowed' : ''
      }`;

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
          {adalahAdmin
            ? 'Kebijakan Tampilan Informasi (Dapat diubah Admin)'
            : 'Hanya Admin yang dapat mengubah kebijakan kolom'}
        </span>
      </div>

      <div className="bg-white rounded-[20px] p-7 shadow-card max-w-3xl space-y-6">
        <div>
          <h2 className="text-[18px] font-bold text-slate-900">
            Pengaturan Tampilan Kolom KETERANGAN
          </h2>
          <p className="text-[13px] text-slate-500 mt-1">
            Atur apakah kolom <strong>KETERANGAN</strong> ditampilkan atau disembunyikan untuk{' '}
            <strong>Dashboard User</strong>. Hanya <strong>Admin</strong> yang dapat mengubah
            aturan ini.
          </p>
        </div>

        <div className="divide-y divide-slate-100 border border-slate-100 rounded-2xl overflow-hidden">
          <div className="p-5 flex items-center justify-between gap-4 bg-[#F7F9FC]/60">
            <div>
              <p className="text-[14px] font-bold text-slate-900">Dashboard Admin</p>
              <p className="text-[12px] text-slate-500">
                Selalu dapat melihat dan mengelola seluruh kolom berkas OPNAME.
              </p>
            </div>
            <span className="px-3 py-1 rounded-full bg-blue-50 text-brand-blue text-xs font-bold">
              Selalu Tampil
            </span>
          </div>

          <div className="p-5 flex items-center justify-between gap-4">
            <div>
              <p className="text-[14px] font-bold text-slate-900">Dashboard User</p>
              <p className="text-[12px] text-slate-500">
                Tampilan umum untuk memantau posisi berkas dan informasi bagi pemohon.
              </p>
            </div>
            <button
              type="button"
              id="toggle-ket-USER"
              disabled={!adalahAdmin}
              onClick={() => onToggleIzin('USER')}
              className={userBtnCls}
            >
              {userBtnText}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
