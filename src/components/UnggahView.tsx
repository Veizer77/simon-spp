'use client';

import React, { useState } from 'react';
import * as XLSX from 'xlsx';
import {
  analisisMatrixSheet,
  AturanPemetaanContext,
  normalisasiNamaTeks,
  parseCsvTeks,
} from '@/lib/berkas-engine';
import type { BerkasRecord, ModeImpor, Peran, PratinjauImport } from '@/types/simon';

interface UnggahViewProps {
  peran: Peran;
  daftarBerkasLama: BerkasRecord[];
  aturanCtx: AturanPemetaanContext;
  onKembaliPantau: () => void;
  onResetOpnameBawaan: () => void;
  onTerapkanUnggahan: (pratinjau: PratinjauImport, modeImpor: ModeImpor) => void;
  onToast: (msg: string) => void;
}

export default function UnggahView({
  peran,
  daftarBerkasLama,
  aturanCtx,
  onKembaliPantau,
  onResetOpnameBawaan,
  onTerapkanUnggahan,
  onToast,
}: UnggahViewProps) {
  const [dragOver, setDragOver] = useState(false);
  const [workbookAktif, setWorkbookAktif] = useState<XLSX.WorkBook | null>(null);
  const [sheetNames, setSheetNames] = useState<string[]>([]);
  const [selectedSheet, setSelectedSheet] = useState<string>('');
  const [namaFileMenunggu, setNamaFileMenunggu] = useState<string>('');
  const [penolakan, setPenolakan] = useState<{
    namaFile: string;
    alasan: string;
    headerDitemukan: string[];
  } | null>(null);
  const [pratinjauImport, setPratinjauImport] = useState<PratinjauImport | null>(null);
  const [modeImpor, setModeImpor] = useState<ModeImpor>('GANTI_PENUH');

  const jalankanAnalisisMatrix = (matrix: unknown[][], namaFile: string) => {
    const res = analisisMatrixSheet(matrix, namaFile, daftarBerkasLama, aturanCtx);
    if (!res.ok) {
      setPratinjauImport(null);
      setPenolakan({
        namaFile: res.namaFile,
        alasan: res.alasan,
        headerDitemukan: res.headerDitemukan,
      });
      onToast('File ditolak karena tidak memenuhi syarat kolom wajib.');
      return;
    }
    setPenolakan(null);
    setPratinjauImport(res.pratinjau);
    onToast('Pemeriksaan file selesai. Silakan periksa laporan sebelum menyimpan.');
  };

  const prosesSheetDariWorkbook = (wb: XLSX.WorkBook, sheetName: string, namaFile: string) => {
    const matrix = XLSX.utils.sheet_to_json(wb.Sheets[sheetName], {
      header: 1,
      raw: true,
      defval: '',
    }) as unknown[][];
    jalankanAnalisisMatrix(matrix, namaFile);
  };

  const bacaFileUpload = (file: File) => {
    const namaFile = file.name;
    const ext = (namaFile.split('.').pop() || '').toLowerCase();
    setNamaFileMenunggu(namaFile);
    setPenolakan(null);
    setPratinjauImport(null);
    setSheetNames([]);
    setWorkbookAktif(null);

    if (!['csv', 'xlsx', 'xls'].includes(ext)) {
      setPenolakan({
        namaFile,
        alasan: 'Format file tidak didukung. Gunakan file CSV, XLSX, atau XLS.',
        headerDitemukan: [],
      });
      onToast('File ditolak karena tidak memenuhi syarat kolom wajib.');
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => onToast('Gagal membaca file dari komputer.');

    if (ext === 'csv') {
      reader.onload = (e) => {
        const text = String(e.target?.result || '');
        jalankanAnalisisMatrix(parseCsvTeks(text), namaFile);
      };
      reader.readAsText(file, 'utf-8');
      return;
    }

    reader.onload = (e) => {
      try {
        const buf = e.target?.result as ArrayBuffer;
        const wb = XLSX.read(new Uint8Array(buf), { type: 'array', cellDates: false });
        const sheets = wb.SheetNames || [];
        if (sheets.length === 0) {
          setPenolakan({
            namaFile,
            alasan: 'Workbook Excel kosong.',
            headerDitemukan: [],
          });
          onToast('File ditolak karena tidak memenuhi syarat kolom wajib.');
          return;
        }

        let targetSheet = sheets.find((s) => s.trim().toUpperCase() === 'OPNAME');
        if (!targetSheet) {
          targetSheet =
            sheets.find((s) => {
              const rows = XLSX.utils.sheet_to_json(wb.Sheets[s], {
                header: 1,
                raw: true,
                defval: '',
              }) as unknown[][];
              const hdr = (rows[0] || []).map((h) => normalisasiNamaTeks(h));
              return (
                (hdr.includes('BERKAS') || hdr.includes('NO BERKAS')) && hdr.includes('POSISI')
              );
            }) || sheets[0];
        }

        setWorkbookAktif(wb);
        setSheetNames(sheets);
        setSelectedSheet(targetSheet);
        prosesSheetDariWorkbook(wb, targetSheet, namaFile);
      } catch (err) {
        setPenolakan({
          namaFile,
          alasan: `Gagal mem-parsing file Excel: ${
            err instanceof Error ? err.message : String(err)
          }`,
          headerDitemukan: [],
        });
        onToast('File ditolak karena tidak memenuhi syarat kolom wajib.');
      }
    };
    reader.readAsArrayBuffer(file);
  };

  const batalPratinjauUnggah = () => {
    setPratinjauImport(null);
    setWorkbookAktif(null);
    setSheetNames([]);
    setPenolakan(null);
  };

  const adalahAdmin = peran === 'ADMIN';

  return (
    <div id="view-unggah" className="space-y-4">
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={onKembaliPantau}
          className="text-[13px] font-semibold text-brand-blue hover:underline flex items-center gap-1.5"
        >
          <span>← Kembali ke Pantau Berkas</span>
        </button>
        <span className="text-xs font-medium text-slate-500">
          Impor Awal / Sinkronisasi Massal dari File Excel
        </span>
      </div>

      {!adalahAdmin ? (
        <div
          id="unggah-non-admin-banner"
          className="bg-amber-50 border border-amber-200 rounded-[20px] p-6"
        >
          <h3 className="text-[16px] font-bold text-amber-950">Akses Khusus Admin</h3>
          <p className="text-[13px] text-amber-800 mt-1">
            Hanya <strong>Admin</strong> yang berwenang mengimpor file rekap Excel.
          </p>
        </div>
      ) : (
        <div id="unggah-spp-workspace" className="space-y-6">
          <div className="bg-white rounded-[20px] p-7 shadow-card space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
              <div>
                <h2 className="text-[18px] font-bold text-slate-900">
                  Impor File Rekap OPNAME (XLSX, XLS, atau CSV)
                </h2>
                <p className="text-[13px] text-slate-500 mt-1">
                  Data awal dari <code>Opname Berkas SP 2026.xlsx</code> (2.453 berkas) sudah
                  dimuat otomatis. Anda dapat mengimpor file OPNAME lain dengan mode{' '}
                  <strong>Ganti Penuh</strong> (seluruh daftar PU, PG, petugas &amp; permohonan
                  100% mengikuti file baru) atau <strong>Gabung</strong> (mempertahankan berkas lama).
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  batalPratinjauUnggah();
                  onResetOpnameBawaan();
                }}
                className="px-3.5 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-600 shrink-0 transition-smooth"
              >
                Reset ke Data OPNAME Bawaan
              </button>
            </div>

            <div
              id="drop-zone-upload"
              onDragOver={(e) => {
                e.preventDefault();
                setDragOver(true);
              }}
              onDragLeave={() => setDragOver(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragOver(false);
                const file = e.dataTransfer?.files?.[0];
                if (file) bacaFileUpload(file);
              }}
              className={`border-2 border-dashed rounded-2xl p-8 text-center space-y-3 transition-smooth ${
                dragOver
                  ? 'border-brand-blue bg-blue-50/40'
                  : 'border-slate-200 hover:border-brand-blue/60 bg-[#F7F9FC]'
              }`}
            >
              <div className="w-12 h-12 rounded-2xl bg-blue-50 text-brand-blue flex items-center justify-center mx-auto">
                <svg
                  className="w-6 h-6"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M4 16v2a2 2 0 002 2h12a2 2 0 002-2v-2M16 8l-4-4m0 0L8 8m4-4v12"
                  />
                </svg>
              </div>
              <div>
                <p className="text-[14px] font-bold text-slate-900">
                  Pilih atau seret file Excel / CSV OPNAME SPP ke sini
                </p>
                <p className="text-[12px] text-slate-500 mt-0.5">
                  Kolom wajib dicocokkan lewat nama header: <strong>BERKAS</strong> (atau{' '}
                  <strong>NO BERKAS</strong> &amp; <strong>TAHUN</strong>),{' '}
                  <strong>NAMA PEMOHON</strong>, <strong>JENIS PERMOHONAN</strong>,{' '}
                  <strong>Posisi</strong>, <strong>TANGGAL POSISI</strong> (kolom tersembunyi{' '}
                  <code>302</code> &amp; <code>305</code> diabaikan otomatis).
                </p>
              </div>
              <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
                <label className="cursor-pointer px-5 py-2.5 rounded-xl bg-brand-blue hover:bg-brand-blueDark text-white text-xs font-semibold shadow-blue-glow transition-smooth">
                  <span>Pilih File (.xlsx / .xls / .csv)</span>
                  <input
                    id="input-file-rekap"
                    type="file"
                    accept=".csv,.xlsx,.xls"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) bacaFileUpload(file);
                      e.target.value = '';
                    }}
                  />
                </label>
              </div>
            </div>

            {sheetNames.length > 1 && workbookAktif && (
              <div
                id="sheet-selector-box"
                className="p-4 rounded-2xl bg-[#F7F9FC] border border-slate-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div>
                  <p className="text-xs font-bold text-slate-800">
                    Pilih Sheet dari Workbook Excel
                  </p>
                  <p className="text-[11.5px] text-slate-500">
                    Sistem otomatis memilih sheet <code>OPNAME</code> jika tersedia.
                  </p>
                </div>
                <select
                  id="select-excel-sheet"
                  value={selectedSheet}
                  onChange={(e) => {
                    const s = e.target.value;
                    setSelectedSheet(s);
                    if (s && workbookAktif) {
                      prosesSheetDariWorkbook(workbookAktif, s, namaFileMenunggu);
                    }
                  }}
                  className="select-clean py-[11px] px-3 rounded-xl bg-white border border-slate-200 text-xs leading-4 font-bold text-slate-800 focus:outline-none focus:border-brand-blue cursor-pointer"
                >
                  {sheetNames.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          {penolakan && (
            <div
              id="laporan-tolak-unggah"
              className="bg-rose-50 border border-rose-200 rounded-[20px] p-6 space-y-2"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-[16px] font-bold text-rose-900">
                  File Ditolak — Kolom Wajib Tidak Lengkap
                </h3>
                <span id="tolak-nama-file" className="text-xs font-semibold text-rose-700">
                  {penolakan.namaFile}
                </span>
              </div>
              <p id="tolak-alasan-teks" className="text-[13px] text-rose-800 leading-relaxed">
                {penolakan.alasan}
              </p>
              {penolakan.headerDitemukan.length > 0 && (
                <p id="tolak-header-ditemukan" className="text-[11.5px] text-rose-700/90">
                  {`Header terbaca: ${penolakan.headerDitemukan.join(', ')}`}
                </p>
              )}
            </div>
          )}

          {pratinjauImport && (
            <div id="laporan-pratinjau-unggah" className="space-y-5">
              <div className="bg-white rounded-[20px] p-7 shadow-card space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-slate-100">
                  <div>
                    <span className="text-[11px] font-bold uppercase tracking-wider text-brand-blue">
                      Laporan Pemeriksaan Nyata Sebelum Simpan
                    </span>
                    <h3 id="pratinjau-nama-file" className="text-[17px] font-bold text-slate-900 mt-0.5">
                      {pratinjauImport.namaFile}
                    </h3>
                  </div>
                  <span className="px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 text-xs font-semibold w-fit">
                    Seluruh Kolom Wajib Lengkap
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="p-5 rounded-2xl bg-[#F7F9FC] border border-slate-200/70 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-emerald-600">
                        BERKAS VALID SIAP MASUK
                      </span>
                      <span
                        id="prev-val-valid"
                        className="text-lg font-extrabold text-slate-900 tabular-nums"
                      >
                        {`${pratinjauImport.jumlahValidBaru.toLocaleString('id-ID')} Berkas`}
                      </span>
                    </div>
                    <p id="prev-desc-valid" className="text-[13px] font-semibold text-slate-800">
                      {`${pratinjauImport.jumlahValidBaru.toLocaleString('id-ID')} berkas unik valid siap diterapkan`}
                    </p>
                    <p id="prev-sub-valid" className="text-[12px] text-slate-500">
                      {pratinjauImport.berkasHilangCount > 0
                        ? `${pratinjauImport.berkasHilangCount.toLocaleString('id-ID')} berkas sebelumnya tidak ada di file ini (tetap disimpan dengan tanda).`
                        : 'Kecamatan dinormalisasi otomatis.'}
                    </p>
                  </div>

                  <div className="p-5 rounded-2xl bg-[#F7F9FC] border border-slate-200/70 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-brand-blue">
                        BERKAS GANDA (DEDUPLIKASI)
                      </span>
                      <span
                        id="prev-val-ganda"
                        className="text-lg font-extrabold text-slate-900 tabular-nums"
                      >
                        {`${pratinjauImport.daftarDuplikat.length} Berkas`}
                      </span>
                    </div>
                    <p id="prev-desc-ganda" className="text-[13px] font-semibold text-slate-800">
                      {pratinjauImport.daftarDuplikat.length > 0
                        ? `${pratinjauImport.daftarDuplikat.length} nomor berkas muncul lebih dari 1 kali`
                        : 'Tidak ditemukan berkas ganda'}
                    </p>
                    <p className="text-[12px] text-slate-500">
                      Diambil dari TANGGAL POSISI terbaru (jika sama, ambil baris paling bawah).
                    </p>
                  </div>

                  <div className="p-5 rounded-2xl bg-[#F7F9FC] border border-slate-200/70 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-brand-purple">
                        NAMA PETUGAS BELUM DIKENAL
                      </span>
                      <span
                        id="prev-val-nama"
                        className="text-lg font-extrabold text-slate-900 tabular-nums"
                      >
                        {`${pratinjauImport.namaBaruList.length} Nama`}
                      </span>
                    </div>
                    <p id="prev-desc-nama" className="text-[13px] font-semibold text-slate-800">
                      {pratinjauImport.namaBaruList.length > 0
                        ? `${pratinjauImport.namaBaruList.length} nama petugas belum dikenal`
                        : 'Semua nama petugas sudah dikenali'}
                    </p>
                    <p id="prev-sub-nama" className="text-[12px] text-slate-500">
                      {pratinjauImport.namaBaruList.length > 0
                        ? `Contoh: ${pratinjauImport.namaBaruList
                            .slice(0, 4)
                            .map(([n]) => n)
                            .join(', ')}`
                        : 'Aturan nama petugas dapat dikelola di menu Atur Status & Nama.'}
                    </p>
                  </div>

                  <div className="p-5 rounded-2xl bg-[#F7F9FC] border border-slate-200/70 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-amber-600">
                        PERHATIAN &amp; BARIS DILEWATI
                      </span>
                      <span
                        id="prev-val-anomali"
                        className="text-lg font-extrabold text-slate-900 tabular-nums"
                      >
                        {`${
                          pratinjauImport.barisKosongDilewati + pratinjauImport.barisErrorDilewati
                        } Dilewati • ${pratinjauImport.daftarAnomaliJanggal.length} Janggal`}
                      </span>
                    </div>
                    <p id="prev-desc-anomali" className="text-[13px] font-semibold text-slate-800">
                      {`${pratinjauImport.barisKosongDilewati} baris kosong & ${pratinjauImport.barisErrorDilewati} baris error dilewati`}
                    </p>
                    <p id="prev-sub-anomali" className="text-[12px] text-slate-500">
                      {pratinjauImport.daftarAnomaliJanggal.length > 0
                        ? `${pratinjauImport.daftarAnomaliJanggal.length} berkas tahun/tanggal janggal tetap diimpor & ditandai.`
                        : 'Tidak ada tahun atau tanggal janggal.'}
                    </p>
                  </div>
                </div>

                <div id="pratinjau-detail-temuan" className="space-y-4">
                  {pratinjauImport.daftarDuplikat.length > 0 && (
                    <div className="border border-slate-200 rounded-2xl overflow-hidden">
                      <div className="px-4 py-3 bg-[#F7F9FC] border-b border-slate-200 flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-800">
                          {`Daftar Berkas Duplikat (${pratinjauImport.daftarDuplikat.length})`}
                        </span>
                        <span className="text-[11px] text-slate-500">Untuk diperiksa SPP</span>
                      </div>
                      <div className="max-h-56 overflow-y-auto divide-y divide-slate-100 text-xs">
                        {pratinjauImport.daftarDuplikat.map((d) => (
                          <div
                            key={d.kunci}
                            className="px-4 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-1"
                          >
                            <div>
                              <span className="font-bold text-slate-900 tabular-nums">
                                {d.kunci}
                              </span>{' '}
                              <span className="text-slate-500 ml-1">{`(${d.jumlah}x)`}</span>
                              <p className="text-[11px] text-slate-500 mt-0.5">{d.detail}</p>
                            </div>
                            <span className="px-2.5 py-1 rounded-lg bg-blue-50 text-brand-blue font-semibold shrink-0 w-fit">
                              {`Dipilih: Baris ${d.terpilihBaris}`}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {pratinjauImport.namaBaruList.length > 0 && (
                    <div className="border border-slate-200 rounded-2xl p-4 space-y-2">
                      <p className="text-xs font-bold text-slate-800">
                        {`Nama Baru Belum Dikenal (${pratinjauImport.namaBaruList.length})`}
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {pratinjauImport.namaBaruList.map(([nama, cnt]) => (
                          <span
                            key={nama}
                            className="px-2.5 py-1 rounded-lg bg-purple-50 border border-purple-200 text-purple-800 text-[11px] font-semibold"
                          >
                            {`${nama} (${cnt})`}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {pratinjauImport.daftarAnomaliJanggal.length > 0 && (
                    <div className="border border-amber-200 rounded-2xl overflow-hidden">
                      <div className="px-4 py-3 bg-amber-50/70 border-b border-amber-200">
                        <span className="text-xs font-bold text-amber-900">
                          {`Tahun / Tanggal Janggal (${pratinjauImport.daftarAnomaliJanggal.length})`}
                        </span>
                      </div>
                      <div className="max-h-44 overflow-y-auto divide-y divide-amber-100 text-xs">
                        {pratinjauImport.daftarAnomaliJanggal.slice(0, 50).map((a, idx) => (
                          <div
                            key={`${a.kunci}-${idx}`}
                            className="px-4 py-2 flex flex-wrap justify-between gap-2"
                          >
                            <span className="font-bold text-slate-900 tabular-nums">
                              {`${a.kunci} (Baris ${a.baris})`}
                            </span>
                            <span className="text-amber-800">{a.alasan}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {/* Pilihan Mode Impor: Ganti Penuh vs Gabung */}
                <div
                  id="pilihan-mode-impor"
                  className="p-4 rounded-2xl bg-[#F7F9FC] border border-slate-200/80 space-y-2.5"
                >
                  <p className="text-xs font-bold text-slate-800">
                    Pilih Mode Penerapan Data &amp; Daftar Nama
                  </p>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <label
                      className={`p-3.5 rounded-xl border-2 cursor-pointer transition-smooth flex items-start gap-3 ${
                        modeImpor === 'GANTI_PENUH'
                          ? 'bg-blue-50/70 border-brand-blue'
                          : 'bg-white border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      <input
                        id="radio-mode-ganti-penuh"
                        type="radio"
                        name="mode-impor"
                        checked={modeImpor === 'GANTI_PENUH'}
                        onChange={() => setModeImpor('GANTI_PENUH')}
                        className="mt-0.5 text-brand-blue focus:ring-brand-blue"
                      />
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-slate-900">
                          {`Ganti Penuh (${pratinjauImport.jumlahValidBaru.toLocaleString('id-ID')} berkas)`}
                        </p>
                        <p className="text-[11.5px] text-slate-500 mt-0.5 leading-snug">
                          100% memakai data &amp; daftar nama (PU, PG, Petugas, Kecamatan,
                          Permohonan) dari file baru ini. Data lama tetap aman di Riwayat Versi.
                        </p>
                      </div>
                    </label>

                    <label
                      className={`p-3.5 rounded-xl border-2 cursor-pointer transition-smooth flex items-start gap-3 ${
                        modeImpor === 'GABUNG'
                          ? 'bg-blue-50/70 border-brand-blue'
                          : 'bg-white border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      <input
                        id="radio-mode-gabung"
                        type="radio"
                        name="mode-impor"
                        checked={modeImpor === 'GABUNG'}
                        onChange={() => setModeImpor('GABUNG')}
                        className="mt-0.5 text-brand-blue focus:ring-brand-blue"
                      />
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-slate-900">
                          {`Gabung dengan Data Lama (${pratinjauImport.totalSetelahGabungHilang.toLocaleString('id-ID')} berkas)`}
                        </p>
                        <p className="text-[11.5px] text-slate-500 mt-0.5 leading-snug">
                          {`Mempertahankan ${pratinjauImport.berkasHilangCount.toLocaleString('id-ID')} berkas lama yang tidak tercantum di file baru (dengan penanda khusus).`}
                        </p>
                      </div>
                    </label>
                  </div>
                </div>

                <div className="pt-3 flex flex-wrap items-center justify-end gap-3 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={batalPratinjauUnggah}
                    className="px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                  >
                    Batal
                  </button>
                  <button
                    id="btn-terapkan-impor"
                    type="button"
                    onClick={() => {
                      const info = pratinjauImport;
                      const modeDipilih = modeImpor;
                      batalPratinjauUnggah();
                      onTerapkanUnggahan(info, modeDipilih);
                    }}
                    className="px-5 py-2.5 rounded-xl bg-brand-blue hover:bg-brand-blueDark text-white text-xs font-semibold shadow-blue-glow transition-smooth"
                  >
                    {modeImpor === 'GANTI_PENUH'
                      ? `Terapkan Ganti Penuh (${pratinjauImport.jumlahValidBaru.toLocaleString('id-ID')} Berkas)`
                      : `Terapkan Gabung (${pratinjauImport.totalSetelahGabungHilang.toLocaleString('id-ID')} Berkas)`}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
