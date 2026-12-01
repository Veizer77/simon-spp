'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  buatKodeAppsScriptBridge,
  buatTokenSinkronAcak,
} from '@/lib/verifikasi-engine';
import type {
  DrafPerubahanItem,
  SheetsSyncConfigPublic,
  SheetsSyncPullResult,
  SheetsSyncPushResult,
  SheetsSyncTestResult,
} from '@/types/simon';

interface VerifikasiModalProps {
  open: boolean;
  initialTab?: 'verifikasi' | 'koneksi';
  drafMap: Record<string, DrafPerubahanItem>;
  sheetsConfig: SheetsSyncConfigPublic;
  sedangVerifikasi: boolean;
  hasilTerakhir: {
    waktu: string;
    totalBerkas: number;
    webTersimpan: boolean;
    sheetsResult?: SheetsSyncPushResult | null;
  } | null;
  onTutup: () => void;
  onBatalSatuDraf: (id: string) => void;
  onBatalSemuaDraf: () => void;
  onKonfirmasiVerifikasi: (opsi: {
    catatan: string;
    kirimKeSheets: boolean;
    unduhExcel: boolean;
  }) => Promise<void>;
  onSimpanDanUjiSheets: (input: {
    webAppUrl: string;
    sheetName: string;
    syncToken: string;
  }) => Promise<{ ok: boolean; testResult?: SheetsSyncTestResult; message?: string }>;
  onPutusSheets: () => Promise<void>;
  onTarikDariSheets: () => Promise<SheetsSyncPullResult>;
  onTerapkanTarikSheets: (matrix: unknown[][], namaSumber: string) => Promise<void>;
  onToast: (msg: string) => void;
}

export default function VerifikasiModal({
  open,
  initialTab = 'verifikasi',
  drafMap,
  sheetsConfig,
  sedangVerifikasi,
  hasilTerakhir,
  onTutup,
  onBatalSatuDraf,
  onBatalSemuaDraf,
  onKonfirmasiVerifikasi,
  onSimpanDanUjiSheets,
  onPutusSheets,
  onTarikDariSheets,
  onTerapkanTarikSheets,
  onToast,
}: VerifikasiModalProps) {
  const [tabAktif, setTabAktif] = useState<'verifikasi' | 'koneksi'>(initialTab);
  const [catatan, setCatatan] = useState('');
  const [kirimKeSheets, setKirimKeSheets] = useState(true);
  const [unduhExcel, setUnduhExcel] = useState(false);
  const [konfirmBatalSemua, setKonfirmBatalSemua] = useState(false);

  // State tab Koneksi Google Sheets
  const [webAppUrl, setWebAppUrl] = useState(sheetsConfig.webAppUrl || '');
  const [sheetName, setSheetName] = useState(sheetsConfig.sheetName || 'OPNAME');
  const [syncToken, setSyncToken] = useState('');
  const [tampilToken, setTampilToken] = useState(false);
  const [tampilKodeScript, setTampilKodeScript] = useState(true);
  const [sedangUji, setSedangUji] = useState(false);
  const [hasilUji, setHasilUji] = useState<SheetsSyncTestResult | null>(null);
  const [sedangTarik, setSedangTarik] = useState(false);
  const [pratinjauTarik, setPratinjauTarik] = useState<SheetsSyncPullResult | null>(null);

  useEffect(() => {
    if (!open) return;
    setTabAktif(initialTab);
    setKonfirmBatalSemua(false);
    setWebAppUrl(sheetsConfig.webAppUrl || '');
    setSheetName(sheetsConfig.sheetName || 'OPNAME');
    setHasilUji(null);
    setPratinjauTarik(null);
  }, [open, initialTab, sheetsConfig.webAppUrl, sheetsConfig.sheetName]);

  const daftarDraf = useMemo(() => {
    return Object.values(drafMap).sort((a, b) => b.waktuDiubah.localeCompare(a.waktuDiubah));
  }, [drafMap]);

  const ringkasan = useMemo(() => {
    let ubah = 0;
    let tambah = 0;
    let hapus = 0;
    for (const item of daftarDraf) {
      if (item.aksi === 'UBAH') ubah += 1;
      else if (item.aksi === 'TAMBAH') tambah += 1;
      else if (item.aksi === 'HAPUS') hapus += 1;
    }
    return { ubah, tambah, hapus, total: daftarDraf.length };
  }, [daftarDraf]);

  const kodeScriptSiapPakai = useMemo(
    () =>
      buatKodeAppsScriptBridge(
        syncToken.trim() || (sheetsConfig.hasToken ? 'GUNAKAN_TOKEN_YANG_SUDAH_DISIMPAN' : ''),
        sheetName.trim() || 'OPNAME'
      ),
    [syncToken, sheetsConfig.hasToken, sheetName]
  );

  if (!open) return null;

  const handleSalinKode = async () => {
    try {
      await navigator.clipboard.writeText(kodeScriptSiapPakai);
      onToast('Kode Google Apps Script berhasil disalin ke clipboard.');
    } catch {
      onToast('Gagal menyalin otomatis. Silakan blok lalu salin kode secara manual.');
    }
  };

  const handleBuatTokenBaru = () => {
    const tokenBaru = buatTokenSinkronAcak();
    setSyncToken(tokenBaru);
    setTampilToken(true);
    setTampilKodeScript(true);
    onToast('Token keamanan acak dibuat & otomatis dimasukkan ke kode Apps Script.');
  };

  const handleSimpanUji = async () => {
    setSedangUji(true);
    setHasilUji(null);
    try {
      const res = await onSimpanDanUjiSheets({
        webAppUrl,
        sheetName,
        syncToken,
      });
      if (res.testResult) {
        setHasilUji(res.testResult);
      } else {
        setHasilUji({ ok: res.ok, message: res.message });
      }
    } finally {
      setSedangUji(false);
    }
  };

  const handleTarik = async () => {
    setSedangTarik(true);
    setPratinjauTarik(null);
    try {
      const res = await onTarikDariSheets();
      setPratinjauTarik(res);
    } finally {
      setSedangTarik(false);
    }
  };

  const handleSubmitVerifikasi = async () => {
    await onKonfirmasiVerifikasi({
      catatan: catatan.trim(),
      kirimKeSheets: sheetsConfig.configured && kirimKeSheets,
      unduhExcel,
    });
    setCatatan('');
  };

  return (
    <div
      id="verifikasi-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="verifikasi-modal-title"
      className="fixed inset-0 z-[75] bg-slate-900/55 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget && !sedangVerifikasi) onTutup();
      }}
    >
      <div className="bg-white rounded-[22px] shadow-2xl border border-slate-200/80 w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="px-5 sm:px-6 pt-5 pb-4 border-b border-slate-100 flex items-start justify-between gap-4 bg-[#F8FAFD]">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3
                id="verifikasi-modal-title"
                className="text-[17px] font-bold text-slate-900 leading-snug"
              >
                Verifikasi &amp; Sinkron Berkas Utama OPNAME
              </h3>
              {sheetsConfig.configured ? (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[11px] font-bold">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                  Google Sheets Terhubung
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-[11px] font-bold">
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                  Google Sheets Belum Terhubung
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500 mt-1">
              Tinjau seluruh perubahan draf sebelum memperbarui data publik SIMON SPP dan menyinkronkan ke Google Sheets OPNAME.
            </p>
          </div>
          <button
            type="button"
            onClick={onTutup}
            disabled={sedangVerifikasi}
            aria-label="Tutup modal verifikasi"
            className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 transition-smooth disabled:opacity-40"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.2">
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Switch Tabs */}
        <div className="px-5 sm:px-6 pt-3 pb-0 bg-white border-b border-slate-100 flex items-center gap-2">
          <button
            type="button"
            id="tab-modal-verifikasi"
            onClick={() => setTabAktif('verifikasi')}
            className={`px-3.5 py-2.5 text-xs font-bold border-b-2 transition-smooth flex items-center gap-2 ${
              tabAktif === 'verifikasi'
                ? 'border-brand-blue text-brand-blue'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <span>Antrean Verifikasi</span>
            <span
              className={`px-2 py-0.5 rounded-full text-[11px] font-bold tabular-nums ${
                ringkasan.total > 0
                  ? 'bg-amber-100 text-amber-800'
                  : 'bg-slate-100 text-slate-500'
              }`}
            >
              {ringkasan.total}
            </span>
          </button>

          <button
            type="button"
            id="tab-modal-koneksi"
            onClick={() => setTabAktif('koneksi')}
            className={`px-3.5 py-2.5 text-xs font-bold border-b-2 transition-smooth flex items-center gap-2 ${
              tabAktif === 'koneksi'
                ? 'border-brand-blue text-brand-blue'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <span>Koneksi Real-Time Google Sheets</span>
            <span
              className={`w-2 h-2 rounded-full ${
                sheetsConfig.configured ? 'bg-emerald-500' : 'bg-slate-300'
              }`}
            />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-5 sm:px-6 py-4 space-y-4">
          {tabAktif === 'verifikasi' ? (
            <>
              {hasilTerakhir && ringkasan.total === 0 && (
                <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200/80 text-xs text-emerald-900 space-y-1">
                  <p className="font-bold flex items-center gap-1.5">
                    <span className="inline-flex w-4 h-4 items-center justify-center rounded-full bg-emerald-600 text-white text-[10px]">
                      ✓
                    </span>
                    Verifikasi terakhir berhasil ({hasilTerakhir.waktu})
                  </p>
                  <p className="text-emerald-800">
                    {hasilTerakhir.totalBerkas} perubahan telah diterapkan ke Berkas Utama Web &amp; dicadangkan ke Riwayat Versi.
                  </p>
                  {hasilTerakhir.sheetsResult && (
                    <p
                      className={
                        hasilTerakhir.sheetsResult.ok
                          ? 'text-emerald-700 font-semibold'
                          : 'text-amber-800 font-semibold'
                      }
                    >
                      {hasilTerakhir.sheetsResult.ok
                        ? `Google Sheets OPNAME tersinkron: ${hasilTerakhir.sheetsResult.updated || 0} diubah, ${hasilTerakhir.sheetsResult.inserted || 0} ditambah, ${hasilTerakhir.sheetsResult.deleted || 0} dihapus.`
                        : `Catatan Google Sheets: ${hasilTerakhir.sheetsResult.message || 'Gagal sinkron'}`}
                    </p>
                  )}
                </div>
              )}

              {ringkasan.total === 0 ? (
                <div className="py-10 px-6 text-center rounded-2xl border border-dashed border-slate-200 bg-[#FAFBFD] space-y-3">
                  <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 mx-auto flex items-center justify-center">
                    <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.2">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                    </svg>
                  </div>
                  <div>
                    <p className="text-sm font-bold text-slate-900">
                      Tidak ada draf yang menunggu verifikasi
                    </p>
                    <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
                      Semua data di tabel <strong>Kelola Berkas</strong> sudah sama dengan{' '}
                      <strong>Berkas Utama</strong>. Ubah Posisi, Tanggal, Keterangan, atau klik Edit / Tambah Berkas untuk membuat antrean verifikasi.
                    </p>
                  </div>
                  <div className="pt-1 flex flex-wrap items-center justify-center gap-2">
                    <button
                      type="button"
                      onClick={() => setTabAktif('koneksi')}
                      className="px-3.5 py-2 rounded-xl bg-white border border-slate-200 hover:border-brand-blue text-xs font-semibold text-slate-700 hover:text-brand-blue transition-smooth"
                    >
                      Atur Koneksi Google Sheets →
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  {/* Ringkasan Antrean */}
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-3 py-1 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold tabular-nums">
                      Total: {ringkasan.total} berkas
                    </span>
                    {ringkasan.ubah > 0 && (
                      <span className="px-3 py-1 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-bold tabular-nums">
                        {ringkasan.ubah} Diubah
                      </span>
                    )}
                    {ringkasan.tambah > 0 && (
                      <span className="px-3 py-1 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold tabular-nums">
                        {ringkasan.tambah} Berkas Baru
                      </span>
                    )}
                    {ringkasan.hapus > 0 && (
                      <span className="px-3 py-1 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold tabular-nums">
                        {ringkasan.hapus} Akan Dihapus
                      </span>
                    )}
                  </div>

                  {/* Daftar Diff per Berkas */}
                  <div className="space-y-2.5 max-h-[270px] overflow-y-auto pr-1">
                    {daftarDraf.map((item) => {
                      const target = item.berkasBaru || item.berkasLama;
                      if (!target) return null;
                      const badgeStyle =
                        item.aksi === 'TAMBAH'
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : item.aksi === 'HAPUS'
                          ? 'bg-rose-50 text-rose-700 border-rose-200'
                          : 'bg-amber-50 text-amber-800 border-amber-200';
                      const badgeText =
                        item.aksi === 'TAMBAH'
                          ? 'BERKAS BARU'
                          : item.aksi === 'HAPUS'
                          ? 'AKAN DIHAPUS'
                          : 'DIUBAH';

                      return (
                        <div
                          key={item.id}
                          className="p-3.5 rounded-2xl border border-slate-200/80 bg-[#FAFBFD] space-y-2"
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-2">
                                <span
                                  className={`px-2 py-0.5 rounded-md border text-[10px] font-bold tracking-wide ${badgeStyle}`}
                                >
                                  {badgeText}
                                </span>
                                <span className="text-xs font-bold text-slate-900 tabular-nums">
                                  {target.noBerkasUkur || target.nonUkur || target.berkas}
                                </span>
                                <span className="text-xs font-semibold text-slate-700 truncate">
                                  {target.nama}
                                </span>
                              </div>
                              <p className="text-[11px] text-slate-500 mt-0.5">
                                {target.desa ? `${target.desa}, ` : ''}
                                Kec. {target.kecamatan} • {target.permohonan}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => onBatalSatuDraf(item.id)}
                              disabled={sedangVerifikasi}
                              className="shrink-0 px-2.5 py-1 rounded-lg border border-slate-200 bg-white hover:bg-rose-50 hover:border-rose-200 hover:text-rose-700 text-[11px] font-semibold text-slate-600 transition-smooth disabled:opacity-40"
                            >
                              Batalkan
                            </button>
                          </div>

                          {item.aksi === 'UBAH' && item.bidangBerubah.length > 0 && (
                            <div className="grid grid-cols-1 gap-1.5 pt-1 border-t border-slate-200/60">
                              {item.bidangBerubah.map((d) => (
                                <div
                                  key={d.field}
                                  className="text-[11.5px] flex flex-wrap items-center gap-1.5"
                                >
                                  <span className="font-bold text-slate-600 min-w-[104px]">
                                    {d.label}:
                                  </span>
                                  <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-500 line-through">
                                    {d.sebelum}
                                  </span>
                                  <span className="text-slate-400 font-bold">→</span>
                                  <span className="px-2 py-0.5 rounded bg-blue-50 text-brand-blue font-bold">
                                    {d.sesudah}
                                  </span>
                                </div>
                              ))}
                            </div>
                          )}

                          {item.aksi === 'TAMBAH' && (
                            <div className="text-[11.5px] text-emerald-800 bg-emerald-50/70 rounded-xl px-3 py-1.5">
                              Posisi awal: <strong>{target.posisiAsli || '(Kosong)'}</strong> • PU:{' '}
                              <strong>{target.namaPU || '-'}</strong> • PG:{' '}
                              <strong>{target.namaPG || '-'}</strong>
                            </div>
                          )}

                          {item.aksi === 'HAPUS' && (
                            <div className="text-[11.5px] text-rose-700 bg-rose-50/70 rounded-xl px-3 py-1.5">
                              Berkas ini akan dihapus dari Berkas Utama (cadangan sebelum hapus otomatis tersimpan di Riwayat Versi).
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {/* Opsi Verifikasi & Tujuan Update */}
                  <div className="p-4 rounded-2xl bg-[#F7F9FC] border border-slate-200/80 space-y-3">
                    <div>
                      <label
                        htmlFor="input-catatan-verifikasi"
                        className="block text-[11.5px] font-bold text-slate-700 mb-1"
                      >
                        Catatan Verifikasi (Opsional — tercatat di Riwayat Versi)
                      </label>
                      <input
                        id="input-catatan-verifikasi"
                        type="text"
                        value={catatan}
                        onChange={(e) => setCatatan(e.target.value)}
                        placeholder="Contoh: Update setoran PU & serah terima LOKET pagi"
                        className="w-full h-9 px-3 rounded-xl bg-white border border-slate-200 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-brand-blue"
                      />
                    </div>

                    <div className="space-y-2 pt-1">
                      <div className="flex items-start gap-2.5 text-xs text-slate-700">
                        <span className="mt-0.5 inline-flex w-4 h-4 rounded bg-emerald-600 text-white items-center justify-center text-[10px] font-bold shrink-0">
                          ✓
                        </span>
                        <span>
                          <strong>Berkas Utama Web SIMON SPP</strong> langsung diperbarui untuk seluruh pegawai + cadangan otomatis disimpan di <strong>Riwayat Versi</strong>.
                        </span>
                      </div>

                      <label className="flex items-start gap-2.5 text-xs text-slate-700 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={sheetsConfig.configured && kirimKeSheets}
                          disabled={!sheetsConfig.configured}
                          onChange={(e) => setKirimKeSheets(e.target.checked)}
                          className="mt-0.5 rounded border-slate-300 text-brand-blue focus:ring-brand-blue disabled:opacity-50"
                        />
                        <span className="flex-1">
                          <strong>Sinkron Real-Time ke Google Sheets OPNAME</strong>{' '}
                          {sheetsConfig.configured ? (
                            <span className="text-emerald-700 font-semibold">
                              (Terhubung ke sheet &ldquo;{sheetsConfig.sheetName}&rdquo;)
                            </span>
                          ) : (
                            <span className="text-slate-500">
                              — Belum disambungkan.{' '}
                              <button
                                type="button"
                                onClick={() => setTabAktif('koneksi')}
                                className="text-brand-blue font-bold hover:underline"
                              >
                                Atur koneksi sekarang →
                              </button>
                            </span>
                          )}
                        </span>
                      </label>

                      <label className="flex items-start gap-2.5 text-xs text-slate-700 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={unduhExcel}
                          onChange={(e) => setUnduhExcel(e.target.checked)}
                          className="mt-0.5 rounded border-slate-300 text-brand-blue focus:ring-brand-blue"
                        />
                        <span>
                          Sekaligus unduh file arsip <strong>Excel OPNAME (.xlsx)</strong> terbaru ke komputer setelah verifikasi.
                        </span>
                      </label>
                    </div>
                  </div>
                </>
              )}
            </>
          ) : (
            /* TAB 2: KONEKSI GOOGLE SHEETS REAL-TIME */
            <div className="space-y-4">
              {/* Status Koneksi Saat Ini */}
              <div
                className={`p-4 rounded-2xl border text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                  sheetsConfig.configured
                    ? 'bg-emerald-50/70 border-emerald-200 text-emerald-900'
                    : 'bg-slate-50 border-slate-200 text-slate-700'
                }`}
              >
                <div className="space-y-0.5">
                  <p className="font-bold text-[13px]">
                    {sheetsConfig.configured
                      ? `Terhubung ke Sheet "${sheetsConfig.sheetName}"`
                      : 'Google Sheets OPNAME Belum Tersambung'}
                  </p>
                  <p className="text-[11.5px] opacity-85">
                    {sheetsConfig.configured
                      ? sheetsConfig.lastSyncAt
                        ? `Sinkron terakhir: ${new Date(sheetsConfig.lastSyncAt).toLocaleString('id-ID')} (${sheetsConfig.lastSyncSummary || 'Berhasil'})`
                        : 'Siap menyinkronkan setiap perubahan yang diverifikasi secara real-time.'
                      : 'Sambungkan Google Sheets OPNAME lewat Apps Script agar tombol Verifikasi langsung memperbarui spreadsheet Anda.'}
                  </p>
                </div>

                {sheetsConfig.configured && (
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={handleTarik}
                      disabled={sedangTarik}
                      className="px-3 py-2 rounded-xl bg-white border border-emerald-300 hover:bg-emerald-100/60 text-emerald-800 text-xs font-bold transition-smooth disabled:opacity-50"
                    >
                      {sedangTarik ? 'Menarik...' : '↓ Tarik dari Sheets'}
                    </button>
                    {!sheetsConfig.managedByEnv && (
                      <button
                        type="button"
                        onClick={onPutusSheets}
                        className="px-3 py-2 rounded-xl bg-white border border-rose-200 hover:bg-rose-50 text-rose-700 text-xs font-semibold transition-smooth"
                      >
                        Putuskan
                      </button>
                    )}
                  </div>
                )}
              </div>

              {pratinjauTarik && (
                <div
                  className={`p-3.5 rounded-2xl border text-xs space-y-2 ${
                    pratinjauTarik.ok
                      ? 'bg-blue-50/70 border-blue-200 text-slate-800'
                      : 'bg-rose-50 border-rose-200 text-rose-800'
                  }`}
                >
                  {pratinjauTarik.ok && pratinjauTarik.matrix ? (
                    <>
                      <p className="font-bold text-slate-900">
                        Data berhasil ditarik dari &ldquo;{pratinjauTarik.spreadsheetName}&rdquo; (Sheet {pratinjauTarik.sheetName})
                      </p>
                      <p>
                        Ditemukan <strong>{(pratinjauTarik.totalRows || 0).toLocaleString('id-ID')}</strong> baris data. Klik tombol di bawah untuk memperbarui Berkas Utama Web dengan data terbaru dari Google Sheets.
                      </p>
                      <div className="flex items-center gap-2 pt-1">
                        <button
                          type="button"
                          onClick={async () => {
                            await onTerapkanTarikSheets(
                              pratinjauTarik.matrix!,
                              `${pratinjauTarik.spreadsheetName || 'Google Sheets'} (${pratinjauTarik.sheetName || 'OPNAME'})`
                            );
                            setPratinjauTarik(null);
                          }}
                          className="px-3.5 py-2 rounded-xl bg-brand-blue hover:bg-brand-blueDark text-white font-bold text-xs transition-smooth"
                        >
                          Terapkan ke Berkas Utama Web
                        </button>
                        <button
                          type="button"
                          onClick={() => setPratinjauTarik(null)}
                          className="px-3 py-2 rounded-xl bg-white border border-slate-200 text-slate-600 font-semibold text-xs"
                        >
                          Batal
                        </button>
                      </div>
                    </>
                  ) : (
                    <p className="font-semibold">
                      Gagal menarik data: {pratinjauTarik.message || 'Cek koneksi Apps Script.'}
                    </p>
                  )}
                </div>
              )}

              {/* Alur 4 Langkah */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
                {[
                  { no: '1', teks: 'Buka Google Sheets OPNAME → Ekstensi → Apps Script' },
                  { no: '2', teks: 'Buat token acak & tempel kode script di bawah' },
                  { no: '3', teks: 'Deploy → Aplikasi Web (Akses: Siapa saja)' },
                  { no: '4', teks: 'Tempel URL Web App → Simpan & Uji Koneksi' },
                ].map((step) => (
                  <div
                    key={step.no}
                    className="p-2.5 rounded-xl bg-[#F7F9FC] border border-slate-200/70 space-y-1"
                  >
                    <span className="inline-flex w-5 h-5 rounded-full bg-brand-blue text-white text-[10px] font-bold items-center justify-center">
                      {step.no}
                    </span>
                    <p className="text-slate-600 leading-snug font-medium">{step.teks}</p>
                  </div>
                ))}
              </div>

              {/* Form Konfigurasi */}
              <div className="p-4 rounded-2xl bg-[#F7F9FC] border border-slate-200/80 space-y-3">
                <div>
                  <label
                    htmlFor="input-sheets-url"
                    className="block text-[11.5px] font-bold text-slate-700 mb-1"
                  >
                    URL Web App Google Apps Script
                  </label>
                  <input
                    id="input-sheets-url"
                    type="url"
                    value={webAppUrl}
                    disabled={sheetsConfig.managedByEnv}
                    onChange={(e) => setWebAppUrl(e.target.value)}
                    placeholder="https://script.google.com/macros/s/AKfycb.../exec"
                    className="w-full h-9 px-3 rounded-xl bg-white border border-slate-200 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-brand-blue disabled:bg-slate-100"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="input-sheets-name"
                      className="block text-[11.5px] font-bold text-slate-700 mb-1"
                    >
                      Nama Sheet Target
                    </label>
                    <input
                      id="input-sheets-name"
                      type="text"
                      value={sheetName}
                      disabled={sheetsConfig.managedByEnv}
                      onChange={(e) => setSheetName(e.target.value)}
                      placeholder="OPNAME"
                      className="w-full h-9 px-3 rounded-xl bg-white border border-slate-200 text-xs text-slate-800 focus:outline-none focus:border-brand-blue disabled:bg-slate-100"
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label
                        htmlFor="input-sheets-token"
                        className="text-[11.5px] font-bold text-slate-700"
                      >
                        Token Keamanan Sinkron
                      </label>
                      {!sheetsConfig.managedByEnv && (
                        <button
                          type="button"
                          onClick={handleBuatTokenBaru}
                          className="text-[11px] font-bold text-brand-blue hover:underline"
                        >
                          + Buat Token Acak
                        </button>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5">
                      <input
                        id="input-sheets-token"
                        type={tampilToken ? 'text' : 'password'}
                        value={syncToken}
                        disabled={sheetsConfig.managedByEnv}
                        onChange={(e) => setSyncToken(e.target.value)}
                        placeholder={
                          sheetsConfig.hasToken
                            ? `Tersimpan (${sheetsConfig.tokenPreview}) — kosongkan jika tetap`
                            : 'Klik "+ Buat Token Acak" atau ketik min. 8 karakter'
                        }
                        className="w-full h-9 px-3 rounded-xl bg-white border border-slate-200 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-brand-blue disabled:bg-slate-100 font-mono"
                      />
                      <button
                        type="button"
                        onClick={() => setTampilToken((v) => !v)}
                        className="h-9 px-2.5 rounded-xl bg-white border border-slate-200 text-[11px] font-semibold text-slate-600 hover:bg-slate-50 shrink-0"
                      >
                        {tampilToken ? 'Sembunyi' : 'Lihat'}
                      </button>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <span className="text-[11px] text-slate-500">
                    Token hanya disimpan di sisi server (tidak pernah terbuka ke pengguna publik).
                  </span>
                  <button
                    type="button"
                    id="btn-simpan-uji-sheets"
                    onClick={handleSimpanUji}
                    disabled={sedangUji || sheetsConfig.managedByEnv}
                    className="h-9 px-4 rounded-xl bg-brand-blue hover:bg-brand-blueDark text-white text-xs font-bold transition-smooth disabled:opacity-50"
                  >
                    {sedangUji ? 'Menguji Koneksi...' : 'Simpan & Uji Koneksi'}
                  </button>
                </div>

                {hasilUji && (
                  <div
                    className={`p-3 rounded-xl border text-xs font-semibold ${
                      hasilUji.ok
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                        : 'bg-rose-50 border-rose-200 text-rose-700'
                    }`}
                  >
                    {hasilUji.ok
                      ? `✓ Koneksi berhasil! Spreadsheet "${hasilUji.spreadsheetName}" • Sheet "${hasilUji.sheetName}" (${(hasilUji.totalRows || 0).toLocaleString('id-ID')} baris terdeteksi).`
                      : `✗ ${hasilUji.message || 'Gagal terhubung ke Google Sheets.'}`}
                  </div>
                )}
              </div>

              {/* Kode Apps Script Siap Pakai */}
              <div className="rounded-2xl border border-slate-200/80 overflow-hidden">
                <div className="px-4 py-2.5 bg-slate-900 text-white flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setTampilKodeScript((v) => !v)}
                    className="text-xs font-bold flex items-center gap-2 text-left"
                  >
                    <span>Kode Google Apps Script Siap Pakai (Code.gs)</span>
                    <span className="text-[10px] font-normal text-slate-300">
                      {tampilKodeScript ? '▲ Sembunyikan' : '▼ Tampilkan'}
                    </span>
                  </button>
                  <button
                    type="button"
                    id="btn-salin-apps-script"
                    onClick={handleSalinKode}
                    className="px-3 py-1 rounded-lg bg-brand-blue hover:bg-blue-600 text-white text-[11px] font-bold transition-smooth shrink-0"
                  >
                    Salin Kode Apps Script
                  </button>
                </div>
                {tampilKodeScript && (
                  <pre className="p-3.5 bg-[#0F172A] text-slate-200 text-[11px] leading-relaxed font-mono max-h-52 overflow-auto">
                    {kodeScriptSiapPakai}
                  </pre>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 sm:px-6 py-3.5 border-t border-slate-100 bg-[#F8FAFD] flex flex-wrap items-center justify-between gap-3">
          {tabAktif === 'verifikasi' && ringkasan.total > 0 ? (
            <>
              <div>
                {konfirmBatalSemua ? (
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-rose-700">
                      Hapus semua {ringkasan.total} draf?
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        onBatalSemuaDraf();
                        setKonfirmBatalSemua(false);
                      }}
                      className="px-2.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold"
                    >
                      Ya, Batalkan
                    </button>
                    <button
                      type="button"
                      onClick={() => setKonfirmBatalSemua(false)}
                      className="px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 text-xs font-semibold text-slate-600"
                    >
                      Tidak
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setKonfirmBatalSemua(true)}
                    disabled={sedangVerifikasi}
                    className="px-3 py-2 rounded-xl text-xs font-semibold text-rose-600 hover:bg-rose-50 transition-smooth disabled:opacity-40"
                  >
                    Batalkan Semua Draf
                  </button>
                )}
              </div>

              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={onTutup}
                  disabled={sedangVerifikasi}
                  className="h-10 px-4 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 transition-smooth disabled:opacity-40"
                >
                  Tutup
                </button>
                <button
                  type="button"
                  id="btn-konfirmasi-verifikasi-utama"
                  onClick={handleSubmitVerifikasi}
                  disabled={sedangVerifikasi}
                  className="h-10 px-5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-sm flex items-center gap-2 transition-smooth disabled:opacity-60"
                >
                  {sedangVerifikasi ? (
                    <>
                      <span className="w-3.5 h-3.5 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                      <span>Memverifikasi &amp; Menyimpan...</span>
                    </>
                  ) : (
                    <>
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.4">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                      </svg>
                      <span>Verifikasi &amp; Update Berkas Utama ({ringkasan.total})</span>
                    </>
                  )}
                </button>
              </div>
            </>
          ) : (
            <div className="w-full flex items-center justify-end">
              <button
                type="button"
                onClick={onTutup}
                className="h-9 px-4 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 transition-smooth"
              >
                Tutup
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
