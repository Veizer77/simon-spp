'use client';

import React from 'react';
import { hitungLamaHari } from '@/lib/berkas-engine';
import type { BerkasRecord, Peran } from '@/types/simon';

interface BerkasDetailDrawerProps {
  berkas: BerkasRecord | null;
  peran: Peran;
  bolehLihatKet: boolean;
  onTutup: () => void;
  onEditDariDrawer: (id: string) => void;
}

export default function BerkasDetailDrawer({
  berkas,
  peran,
  bolehLihatKet,
  onTutup,
  onEditDariDrawer,
}: BerkasDetailDrawerProps) {
  const terbuka = Boolean(berkas);
  const hari = berkas ? hitungLamaHari(berkas.tanggalPosisiISO) : null;
  const teksHari = !berkas
    ? '-'
    : hari === null
    ? `Tanggal tidak valid (${berkas.tanggalPosisiTeks})`
    : hari < 0
    ? `Tanggal mendatang (${berkas.tanggalPosisiTeks})`
    : `${hari} hari (sejak ${berkas.tanggalPosisiTeks})`;

  return (
    <>
      {terbuka && (
        <div
          id="detail-drawer-backdrop"
          onClick={onTutup}
          className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs z-[55] transition-smooth"
        />
      )}

      <aside
        id="detail-drawer"
        aria-label="Rincian Berkas"
        aria-hidden={!terbuka}
        className={`fixed top-0 right-0 h-screen w-full max-w-xl bg-white shadow-2xl z-[60] transition-smooth flex flex-col border-l border-slate-100 ${
          terbuka ? 'translate-x-0' : 'translate-x-full invisible pointer-events-none'
        }`}
      >
        <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between gap-4 bg-[#F7F9FC]">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-brand-blue">
              Rincian Informasi Berkas
            </span>
            <h3
              id="drawer-nomor-berkas"
              className="text-[20px] font-extrabold text-slate-900 tabular-nums mt-0.5"
            >
              {berkas ? `Berkas No. ${berkas.berkas}` : '-'}
            </h3>
          </div>
          <button
            type="button"
            onClick={onTutup}
            className="w-10 h-10 rounded-xl bg-white hover:bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-600 transition-smooth"
            aria-label="Tutup Rincian Berkas"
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

        <div id="drawer-body-content" className="flex-1 overflow-y-auto p-6 space-y-5 text-[13px]">
          {berkas && (
            <>
              {berkas.tahunJanggal && (
                <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900">
                  <p className="font-bold text-xs uppercase tracking-wider text-amber-700">
                    Perhatian: Tahun Janggal
                  </p>
                  <p className="mt-1 text-[12.5px] leading-relaxed">{berkas.catatanTahunJanggal}</p>
                </div>
              )}

              {berkas.tanggalJanggal && (
                <div className="p-4 rounded-2xl bg-orange-50 border border-orange-200 text-orange-900">
                  <p className="font-bold text-xs uppercase tracking-wider text-orange-700">
                    Perhatian: Tanggal Janggal
                  </p>
                  <p className="mt-1 text-[12.5px] leading-relaxed">
                    {berkas.catatanTanggalJanggal || 'Ada tanggal kosong atau format tidak valid.'}
                  </p>
                </div>
              )}

              {berkas.berkasGanda && (
                <div className="p-4 rounded-2xl bg-blue-50 border border-blue-200 text-blue-900">
                  <p className="font-bold text-xs uppercase tracking-wider text-brand-blue">
                    Informasi Berkas Ganda
                  </p>
                  <p className="mt-1 text-[12.5px] leading-relaxed">{berkas.catatanGanda}</p>
                </div>
              )}

              {berkas.tidakDiUnggahanTerakhir && (
                <div className="p-4 rounded-2xl bg-slate-100 border border-slate-200 text-slate-800">
                  <p className="font-bold text-xs uppercase tracking-wider text-slate-600">
                    Tidak Ada di Unggahan Terakhir
                  </p>
                  <p className="mt-1 text-[12.5px] leading-relaxed">
                    Berkas ini tidak tercantum di file rekap terakhir, namun dipertahankan agar
                    jejak berkas tetap terlacak.
                  </p>
                </div>
              )}

              <div className="p-5 rounded-2xl bg-[#F7F9FC] border border-slate-200/70 space-y-3">
                <div>
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    Nama Pemohon
                  </span>
                  <p className="text-[16px] font-bold text-slate-900 mt-0.5">{berkas.nama}</p>
                </div>
                <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-200/60">
                  <div>
                    <span className="text-[11px] font-semibold text-slate-400">
                      No Berkas Ukur
                    </span>
                    <p className="font-semibold text-slate-800 mt-0.5 tabular-nums">
                      {berkas.noBerkasUkur || '-'}
                    </p>
                  </div>
                  <div>
                    <span className="text-[11px] font-semibold text-slate-400">Non Ukur</span>
                    <p className="font-semibold text-slate-800 mt-0.5 tabular-nums">
                      {berkas.nonUkur || '-'}
                    </p>
                  </div>
                  <div>
                    <span className="text-[11px] font-semibold text-slate-400">
                      Jenis Permohonan
                    </span>
                    <p className="font-semibold text-slate-800 mt-0.5">{berkas.permohonan}</p>
                  </div>
                  <div>
                    <span className="text-[11px] font-semibold text-slate-400">
                      Wilayah (Desa / Kecamatan)
                    </span>
                    <p className="font-semibold text-slate-800 mt-0.5">
                      {`${berkas.desa ? `${berkas.desa}, ` : ''}${berkas.kecamatan}`}{' '}
                      {berkas.kecamatanAsli && berkas.kecamatanAsli !== berkas.kecamatan && (
                        <span className="text-[11px] text-slate-400">
                          {`(Asli: ${berkas.kecamatanAsli})`}
                        </span>
                      )}
                    </p>
                  </div>
                  <div>
                    <span className="text-[11px] font-semibold text-slate-400">
                      Petugas Penanggung Jawab
                    </span>
                    <p className="font-semibold text-slate-800 mt-0.5">{berkas.petugas || '-'}</p>
                  </div>
                  <div>
                    <span className="text-[11px] font-semibold text-slate-400">
                      Lama di Posisi Terakhir
                    </span>
                    <p
                      className={`font-bold tabular-nums mt-0.5 ${
                        hari !== null && hari > 14 ? 'text-amber-600' : 'text-slate-900'
                      }`}
                    >
                      {teksHari}
                    </p>
                  </div>
                  <div>
                    <span className="text-[11px] font-semibold text-slate-400">
                      Petugas Ukur (Nama PU)
                    </span>
                    <p className="font-semibold text-slate-800 mt-0.5">{berkas.namaPU || '-'}</p>
                  </div>
                  <div>
                    <span className="text-[11px] font-semibold text-slate-400">
                      Petugas Gambar (PG &amp; SU)
                    </span>
                    <p className="font-semibold text-slate-800 mt-0.5">{berkas.namaPG || '-'}</p>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-4 rounded-2xl bg-blue-50/70 border border-blue-200/70">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-brand-blue">
                    Status Standar
                  </span>
                  <p className="text-[15px] font-extrabold text-slate-900 mt-1">
                    {berkas.statusStandar}
                  </p>
                </div>
                <div className="p-4 rounded-2xl bg-[#F7F9FC] border border-slate-200/80">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    Tulisan Asli Kolom Posisi
                  </span>
                  <p className="text-[15px] font-extrabold text-slate-900 mt-1">
                    {berkas.posisiAsli || '(Kosong)'}
                  </p>
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-white border border-slate-200/80">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  KETERANGAN
                </span>
                {bolehLihatKet ? (
                  <p className="text-[13px] text-slate-700 mt-1.5 leading-relaxed">
                    {berkas.keterangan || '-'}
                  </p>
                ) : (
                  <p className="text-[12.5px] italic text-slate-400 mt-1.5">
                    Kolom keterangan sedang disembunyikan untuk peran ini sesuai pengaturan tampilan
                    kolom.
                  </p>
                )}
              </div>

              <div className="space-y-3">
                <h4 className="text-[14px] font-bold text-slate-900">
                  Timeline Tahapan (Dari Kolom Tanggal OPNAME)
                </h4>
                <ol className="space-y-3">
                  {(berkas.tahapan || []).map((t, idx) => {
                    const terakhir = idx === berkas.tahapan.length - 1;
                    return (
                      <li
                        key={`${t.judul}-${idx}`}
                        className={`p-4 rounded-2xl border flex items-start gap-3.5 ${
                          terakhir
                            ? 'bg-blue-50/50 border-brand-blue/30'
                            : 'bg-[#F7F9FC] border-slate-200/60'
                        }`}
                      >
                        <span
                          className={`w-7 h-7 rounded-full text-xs font-bold flex items-center justify-center shrink-0 mt-0.5 tabular-nums ${
                            terakhir ? 'bg-brand-blue text-white' : 'bg-slate-200 text-slate-700'
                          }`}
                        >
                          {idx + 1}
                        </span>
                        <div className="flex-1 min-w-0">
                          <div className="flex flex-wrap items-center justify-between gap-1">
                            <p className="font-bold text-slate-900 text-[13px]">{t.judul}</p>
                            <span
                              className={`text-[11px] font-semibold tabular-nums ${
                                t.janggal ? 'text-orange-600' : 'text-slate-500'
                              }`}
                            >
                              {t.tanggal}
                            </span>
                          </div>
                          <p className="text-[12px] text-slate-600 mt-1 leading-relaxed">
                            {t.info}
                          </p>
                        </div>
                      </li>
                    );
                  })}
                </ol>
              </div>
            </>
          )}
        </div>

        <div className="px-6 py-4 border-t border-slate-100 bg-[#F7F9FC] flex justify-end gap-2.5">
          {peran === 'SPP' && berkas && (
            <button
              id="btn-drawer-edit-spp"
              type="button"
              onClick={() => onEditDariDrawer(berkas.id)}
              className="px-4 py-2.5 rounded-xl border border-brand-blue/40 bg-blue-50 text-brand-blue hover:bg-blue-100 text-xs font-bold transition-smooth"
            >
              Edit Berkas Ini
            </button>
          )}
          <button
            type="button"
            onClick={onTutup}
            className="px-5 py-2.5 rounded-xl bg-brand-blue hover:bg-brand-blueDark text-white text-xs font-semibold shadow-blue-glow transition-smooth"
          >
            Tutup Rincian
          </button>
        </div>
      </aside>
    </>
  );
}
