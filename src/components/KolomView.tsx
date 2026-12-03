'use client';

import React from 'react';
import type { Peran, TampilanKolomUser } from '@/types/simon';

interface KolomViewProps {
  peran: Peran;
  tampilanKolomUser: TampilanKolomUser;
  saving?: boolean;
  onKembaliPantau: () => void;
  onToggleField: (field: keyof TampilanKolomUser) => void;
  onSetAll: (visible: boolean) => void;
}

const ITEM_PENGATURAN: {
  key: keyof TampilanKolomUser;
  judul: string;
  lokasi: string;
  deskripsi: string;
}[] = [
  {
    key: 'keterangan',
    judul: 'Kolom KETERANGAN',
    lokasi: 'Tabel & Rincian',
    deskripsi:
      'Menampilkan kolom keterangan di tabel monitoring, ekspor Excel user, dan kartu KETERANGAN pada rincian berkas.',
  },
  {
    key: 'lamaDiPosisiTerakhir',
    judul: 'Lama di Posisi Terakhir',
    lokasi: 'Rincian Berkas',
    deskripsi:
      'Menampilkan jumlah hari sejak tanggal posisi terakhir saat user membuka panel rincian berkas.',
  },
  {
    key: 'statusStandar',
    judul: 'Status Standar',
    lokasi: 'Rincian Berkas',
    deskripsi:
      'Menampilkan kartu status standar hasil pemetaan beserta penjelasan aturannya pada panel rincian berkas.',
  },
  {
    key: 'tulisanAsliPosisi',
    judul: 'Tulisan Asli Kolom Posisi',
    lokasi: 'Rincian Berkas',
    deskripsi:
      'Menampilkan teks mentah asli dari kolom POSISI Excel pada panel rincian berkas.',
  },
];

export default function KolomView({
  peran,
  tampilanKolomUser,
  saving = false,
  onKembaliPantau,
  onToggleField,
  onSetAll,
}: KolomViewProps) {
  const adalahAdmin = peran === 'ADMIN';
  const semuaTampil = ITEM_PENGATURAN.every((it) => tampilanKolomUser[it.key]);
  const semuaSembunyi = ITEM_PENGATURAN.every((it) => !tampilanKolomUser[it.key]);

  return (
    <div id="view-kolom" className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 sm:gap-3">
        <button
          type="button"
          onClick={onKembaliPantau}
          className="text-[13px] font-semibold text-brand-blue hover:underline w-fit"
        >
          ← Kembali ke Pantau Berkas
        </button>
        <span id="kolom-mode-note" className="text-xs font-medium text-slate-500">
          {adalahAdmin
            ? 'Kebijakan Tampilan Informasi (Dapat diubah Admin)'
            : 'Hanya Admin yang dapat mengubah kebijakan kolom'}
        </span>
      </div>

      <div className="bg-white rounded-[20px] p-4 sm:p-7 shadow-card max-w-3xl space-y-6">
        <div>
          <h2 className="text-[18px] font-bold text-slate-900">
            Pengaturan Tampilan Kolom &amp; Rincian Berkas
          </h2>
          <p className="text-[13px] text-slate-500 mt-1">
            Atur bagian mana saja yang ditampilkan atau disembunyikan untuk{' '}
            <strong>Dashboard User</strong> (pada tabel monitoring dan panel rincian berkas).{' '}
            <strong>Dashboard Admin</strong> selalu melihat seluruh kolom dan rincian secara lengkap.
          </p>
        </div>

        <div className="border border-slate-100 rounded-2xl overflow-hidden">
          <div className="p-5 flex items-center justify-between gap-4 bg-[#F7F9FC]/80">
            <div>
              <p className="text-[14px] font-bold text-slate-900">Dashboard Admin</p>
              <p className="text-[12px] text-slate-500">
                Selalu dapat melihat dan mengelola seluruh kolom dan rincian berkas OPNAME.
              </p>
            </div>
            <span className="px-3 py-1 rounded-full bg-blue-50 text-brand-blue text-xs font-bold shrink-0">
              Selalu Tampil
            </span>
          </div>
        </div>

        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-[14px] font-bold text-slate-900">
                Visibilitas di Dashboard User
              </p>
              <p className="text-[12px] text-slate-500">
                Pilih elemen yang boleh dilihat oleh pengguna umum saat memantau berkas.
              </p>
            </div>
            {adalahAdmin && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  id="btn-kolom-show-all"
                  disabled={saving || semuaTampil}
                  onClick={() => onSetAll(true)}
                  className="px-3 py-1.5 rounded-xl border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-semibold transition-smooth disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Tampilkan Semua
                </button>
                <button
                  type="button"
                  id="btn-kolom-hide-all"
                  disabled={saving || semuaSembunyi}
                  onClick={() => onSetAll(false)}
                  className="px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-semibold transition-smooth disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Sembunyikan Semua
                </button>
              </div>
            )}
          </div>

          <div className="divide-y divide-slate-100 border border-slate-100 rounded-2xl overflow-hidden">
            {ITEM_PENGATURAN.map((item) => {
              const aktif = tampilanKolomUser[item.key];
              const btnText = aktif
                ? adalahAdmin
                  ? 'Ditampilkan'
                  : 'Ditampilkan (Terkunci)'
                : adalahAdmin
                ? 'Disembunyikan'
                : 'Disembunyikan (Terkunci)';
              const btnCls = aktif
                ? `px-4 py-2 rounded-xl text-xs font-semibold transition-smooth bg-emerald-50 text-emerald-700 border border-emerald-200 shrink-0 ${
                    !adalahAdmin || saving ? 'opacity-65 cursor-not-allowed' : 'hover:bg-emerald-100'
                  }`
                : `px-4 py-2 rounded-xl text-xs font-semibold transition-smooth bg-slate-100 text-slate-600 border border-slate-200 shrink-0 ${
                    !adalahAdmin || saving ? 'opacity-65 cursor-not-allowed' : 'hover:bg-slate-200/70'
                  }`;

              return (
                <div
                  key={item.key}
                  className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-[14px] font-bold text-slate-900">{item.judul}</p>
                      <span className="px-2 py-0.5 rounded-md bg-[#F4F7FB] border border-slate-200/70 text-[10.5px] font-semibold text-slate-600">
                        {item.lokasi}
                      </span>
                    </div>
                    <p className="text-[12px] text-slate-500 mt-1 leading-relaxed">
                      {item.deskripsi}
                    </p>
                  </div>
                  <button
                    type="button"
                    id={`toggle-kolom-${item.key}`}
                    disabled={!adalahAdmin || saving}
                    onClick={() => onToggleField(item.key)}
                    className={btnCls}
                  >
                    {btnText}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
