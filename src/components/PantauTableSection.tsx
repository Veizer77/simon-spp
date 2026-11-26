'use client';

import React, { useRef } from 'react';
import PeriodeBulanFilter from '@/components/PeriodeBulanFilter';
import { UKURAN_HALAMAN } from '@/data/constants';
import {
  adalahStatusTuntas,
  adalahTanggalISOValid,
  formatBulanTahunTeks,
  formatRentangBulanTeks,
  formatTanggalTeks,
  gayaLencanaStatus,
  hitungLamaHari,
  teksLencanaPosisi,
} from '@/lib/berkas-engine';
import type { BerkasRecord, ModeKolom } from '@/types/simon';

interface PantauTableSectionProps {
  hasil: BerkasRecord[];
  totalSemuaBerkas: number;
  bolehLihatKet: boolean;
  modeKolomPantau: ModeKolom;
  halamanTabel: number;
  kataKunci: string;
  statusFilter: string;
  kecamatan: string;
  permohonan: string;
  petugas: string;
  kondisiKhusus: string;
  kartuKpiAktif: string | null;
  irisanDonatAktif: string | null;
  bulanPosisiFilter: string | null;
  periodeBulanDari: string;
  periodeBulanSampai: string;
  tahunTersedia: number[];
  opsiKecamatan: string[];
  opsiPermohonan: string[];
  opsiPetugas: string[];
  onUbahModeKolom: (mode: ModeKolom) => void;
  onHapusSemuaPilihan: () => void;
  onEksporExcel: () => void;
  onKataKunciChange: (val: string) => void;
  onStatusChange: (val: string) => void;
  onKecamatanChange: (val: string) => void;
  onPermohonanChange: (val: string) => void;
  onPetugasChange: (val: string) => void;
  onKondisiKhususChange: (val: string) => void;
  onPeriodeBulanChange: (dari: string, sampai: string) => void;
  onUbahHalaman: (delta: number) => void;
  onBukaRincian: (id: string) => void;
}

function renderSelTanggalTeks(val: string | null | undefined) {
  if (!val) return <span className="text-slate-300">-</span>;
  if (adalahTanggalISOValid(val)) {
    return <span className="tabular-nums whitespace-nowrap">{formatTanggalTeks(val)}</span>;
  }
  return <span className="text-orange-600 font-semibold whitespace-nowrap">{val}</span>;
}

export default function PantauTableSection({
  hasil,
  totalSemuaBerkas,
  bolehLihatKet,
  modeKolomPantau,
  halamanTabel,
  kataKunci,
  statusFilter,
  kecamatan,
  permohonan,
  petugas,
  kondisiKhusus,
  kartuKpiAktif,
  irisanDonatAktif,
  bulanPosisiFilter,
  periodeBulanDari,
  periodeBulanSampai,
  tahunTersedia,
  opsiKecamatan,
  opsiPermohonan,
  opsiPetugas,
  onUbahModeKolom,
  onHapusSemuaPilihan,
  onEksporExcel,
  onKataKunciChange,
  onStatusChange,
  onKecamatanChange,
  onPermohonanChange,
  onPetugasChange,
  onKondisiKhususChange,
  onPeriodeBulanChange,
  onUbahHalaman,
  onBukaRincian,
}: PantauTableSectionProps) {
  const scrollRef = useRef<HTMLDivElement>(null);

  const bagianKet: string[] = [];
  const namaKpiMap: Record<string, string> = {
    SPP: 'Diproses SPP',
    DISURATI_TUTUP: 'Disurati & Ditutup',
    SELESAI_GROUP: 'Selesai',
    BELUM_SELESAI: 'Belum Selesai',
  };
  const namaDonatMap: Record<string, string> = {
    SPP: 'Diproses SPP',
    PHP: 'PHP',
    LOKET: 'LOKET',
    DISURATI_TUTUP: 'Disurati & Ditutup',
    MASALAH_LAIN: 'Bermasalah & Lainnya',
  };
  if (statusFilter !== 'ALL') bagianKet.push(`Status: ${statusFilter}`);
  if (kartuKpiAktif && kartuKpiAktif !== 'ALL') {
    bagianKet.push(`Kartu: ${namaKpiMap[kartuKpiAktif] || kartuKpiAktif}`);
  }
  if (irisanDonatAktif) {
    bagianKet.push(`Grafik: ${namaDonatMap[irisanDonatAktif] || irisanDonatAktif}`);
  }
  if (bulanPosisiFilter) {
    bagianKet.push(
      `Bulan Posisi: ${formatBulanTahunTeks(bulanPosisiFilter) || bulanPosisiFilter}`
    );
  }
  const teksPeriode = formatRentangBulanTeks(periodeBulanDari, periodeBulanSampai);
  if (teksPeriode) bagianKet.push(`Periode: ${teksPeriode}`);
  if (kataKunci) bagianKet.push(`Cari: "${kataKunci}"`);
  if (kecamatan !== 'ALL') bagianKet.push(`Kec. ${kecamatan}`);
  if (permohonan !== 'ALL') bagianKet.push(permohonan);
  if (petugas !== 'ALL') bagianKet.push(`Petugas: ${petugas}`);
  if (kondisiKhusus !== 'ALL') bagianKet.push('Kondisi Khusus');

  const totalHalaman = Math.max(1, Math.ceil(hasil.length / UKURAN_HALAMAN));
  const pageSafe = Math.min(Math.max(1, halamanTabel), totalHalaman);
  const mulai = (pageSafe - 1) * UKURAN_HALAMAN;
  const selesaiIdx = Math.min(mulai + UKURAN_HALAMAN, hasil.length);
  const irisan = hasil.slice(mulai, selesaiIdx);
  const modeOpname = modeKolomPantau === 'opname';

  const handleModeChange = (mode: ModeKolom) => {
    if (scrollRef.current) scrollRef.current.scrollLeft = 0;
    onUbahModeKolom(mode);
  };

  const handlePageDelta = (delta: number) => {
    if (scrollRef.current) scrollRef.current.scrollLeft = 0;
    onUbahHalaman(delta);
  };

  return (
    <section
      id="section-daftar-monitoring"
      aria-label="Daftar Monitoring Berkas"
      className="bg-white rounded-[20px] p-6 shadow-card space-y-5"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="text-[18px] font-bold text-slate-900">Daftar Monitoring Berkas</h2>
            <span
              id="badge-jumlah-tampil"
              className="px-2.5 py-0.5 rounded-full bg-blue-50 text-brand-blue text-[12px] font-bold tabular-nums"
            >
              {`${hasil.length.toLocaleString('id-ID')} berkas ditemukan`}
            </span>
          </div>
          <p id="ringkasan-saring-aktif" className="text-[12.5px] text-slate-500 mt-0.5">
            {bagianKet.length > 0
              ? `Menampilkan hasil saring (${bagianKet.join(' • ')})`
              : `Menampilkan seluruh ${totalSemuaBerkas.toLocaleString('id-ID')} berkas OPNAME.`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl bg-[#F7F9FC] p-1 border border-slate-200/80">
            <button
              type="button"
              id="btn-mode-ringkas"
              onClick={() => handleModeChange('ringkas')}
              className={
                modeKolomPantau === 'ringkas'
                  ? 'px-3 py-1.5 rounded-lg text-xs font-bold bg-white text-brand-blue shadow-2xs transition-smooth'
                  : 'px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-600 hover:text-slate-900 transition-smooth'
              }
            >
              Ringkas
            </button>
            <button
              type="button"
              id="btn-mode-opname"
              onClick={() => handleModeChange('opname')}
              className={
                modeKolomPantau === 'opname'
                  ? 'px-3 py-1.5 rounded-lg text-xs font-bold bg-white text-brand-blue shadow-2xs transition-smooth'
                  : 'px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-600 hover:text-slate-900 transition-smooth'
              }
            >
              17 Kolom OPNAME
            </button>
          </div>

          <button
            type="button"
            onClick={onHapusSemuaPilihan}
            className="h-10 px-3.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-[12.5px] font-semibold text-slate-600 transition-smooth"
          >
            Hapus Pilihan
          </button>
          <button
            type="button"
            onClick={onEksporExcel}
            className="h-10 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-[12.5px] font-semibold flex items-center gap-2 shadow-xs transition-smooth"
          >
            <svg
              className="w-4 h-4 shrink-0"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth="2.2"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M4 16v2a2 2 0 002 2h12a2 2 0 002-2v-2M7 10l5 5m0 0l5-5m-5 5V4"
              />
            </svg>
            <span>Ekspor Excel (.xlsx)</span>
          </button>
        </div>
      </div>

      {/* Bilah Saring Data */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-6 gap-3 pt-1">
        <div className="relative flex items-center h-11 bg-[#F7F9FC] rounded-xl px-3.5 border border-slate-200/70 focus-within:border-brand-blue focus-within:bg-white transition-smooth">
          <svg
            className="w-4 h-4 text-slate-400 mr-2.5 shrink-0"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth="2"
          >
            <circle cx="11" cy="11" r="7" />
            <path strokeLinecap="round" d="M20 20l-3.5-3.5" />
          </svg>
          <input
            type="text"
            id="table-search-input"
            value={kataKunci}
            onChange={(e) => onKataKunciChange(e.target.value)}
            placeholder="Cari no berkas / nama..."
            className="w-full bg-transparent text-[13px] text-slate-700 placeholder-slate-400 focus:outline-none"
          />
        </div>

        <div>
          <select
            id="saring-status"
            value={statusFilter}
            onChange={(e) => onStatusChange(e.target.value)}
            aria-label="Saring berdasarkan Status"
            className="select-clean w-full py-[11px] px-3 rounded-xl bg-[#F7F9FC] border border-slate-200/70 text-[13px] leading-5 font-medium text-slate-700 focus:outline-none focus:border-brand-blue focus:bg-white transition-smooth cursor-pointer"
          >
            <option value="ALL">Semua Status</option>
            <option value="Diproses SPP">Diproses SPP</option>
            <option value="LOKET">LOKET</option>
            <option value="PHP">PHP</option>
            <option value="Disurati">Disurati</option>
            <option value="Ditutup">Ditutup</option>
            <option value="Bermasalah">Bermasalah</option>
            <option value="Lainnya">Lainnya</option>
          </select>
        </div>

        <div>
          <select
            id="saring-kecamatan"
            value={kecamatan}
            onChange={(e) => onKecamatanChange(e.target.value)}
            aria-label="Saring berdasarkan Kecamatan"
            className="select-clean w-full py-[11px] px-3 rounded-xl bg-[#F7F9FC] border border-slate-200/70 text-[13px] leading-5 font-medium text-slate-700 focus:outline-none focus:border-brand-blue focus:bg-white transition-smooth cursor-pointer"
          >
            <option value="ALL">Semua Kecamatan</option>
            {opsiKecamatan.map((v) => (
              <option key={v} value={v}>
                {v}
              </option>
            ))}
          </select>
        </div>

        <div>
          <select
            id="saring-permohonan"
            value={permohonan}
            onChange={(e) => onPermohonanChange(e.target.value)}
            aria-label="Saring berdasarkan Jenis Permohonan"
            className="select-clean w-full py-[11px] px-3 rounded-xl bg-[#F7F9FC] border border-slate-200/70 text-[13px] leading-5 font-medium text-slate-700 focus:outline-none focus:border-brand-blue focus:bg-white transition-smooth cursor-pointer"
          >
            <option value="ALL">Semua Jenis Permohonan</option>
            {opsiPermohonan.map((v) => (
              <option key={v} value={v}>
                {v}
              </option>
            ))}
          </select>
        </div>

        <div>
          <select
            id="saring-petugas"
            value={petugas}
            onChange={(e) => onPetugasChange(e.target.value)}
            aria-label="Saring berdasarkan Nama Petugas"
            className="select-clean w-full py-[11px] px-3 rounded-xl bg-[#F7F9FC] border border-slate-200/70 text-[13px] leading-5 font-medium text-slate-700 focus:outline-none focus:border-brand-blue focus:bg-white transition-smooth cursor-pointer"
          >
            <option value="ALL">Semua Petugas</option>
            {opsiPetugas.map((v) => (
              <option key={v} value={v}>
                {v}
              </option>
            ))}
          </select>
        </div>

        <div>
          <select
            id="saring-khusus"
            value={kondisiKhusus}
            onChange={(e) => onKondisiKhususChange(e.target.value)}
            aria-label="Saring berdasarkan Kondisi Khusus"
            className="select-clean w-full py-[11px] px-3 rounded-xl bg-[#F7F9FC] border border-slate-200/70 text-[13px] leading-5 font-medium text-slate-700 focus:outline-none focus:border-brand-blue focus:bg-white transition-smooth cursor-pointer"
          >
            <option value="ALL">Semua Kondisi</option>
            <option value="LEBIH_14_HARI">Tertahan &gt; 14 Hari</option>
            <option value="DATA_JANGGAL">Tahun / Tanggal Janggal</option>
            <option value="TIDAK_DI_UNGGAHAN">Tidak Ada di Unggahan Terakhir</option>
            <option value="BERKAS_GANDA">Berkas Ganda</option>
          </select>
        </div>
      </div>

      {/* Filter Periode Bulan & Tahun (tanpa tanggal harian) */}
      <div className="pt-2 border-t border-slate-100">
        <PeriodeBulanFilter
          bulanDari={periodeBulanDari}
          bulanSampai={periodeBulanSampai}
          tahunTersedia={tahunTersedia}
          onChangePeriode={onPeriodeBulanChange}
        />
      </div>

      {/* Tabel Daftar Berkas */}
      <div
        ref={scrollRef}
        id="pantau-table-scroll"
        className="overflow-x-auto border border-slate-200/80 rounded-2xl"
      >
        <table className="w-full text-left border-collapse">
          <thead id="thead-berkas">
            {modeOpname ? (
              <>
                <tr className="bg-[#F7F9FC] text-[11px] font-bold uppercase tracking-wider text-slate-500 whitespace-nowrap">
                  <th
                    rowSpan={2}
                    scope="col"
                    className="py-3 px-3 align-middle sticky-col-left bg-[#F7F9FC] border-r border-b border-slate-200"
                  >
                    BERKAS
                  </th>
                  <th
                    colSpan={2}
                    scope="colgroup"
                    className="py-1.5 px-3 text-center align-middle border-b border-x border-slate-300 text-slate-600"
                  >
                    No. Berkas
                  </th>
                  <th
                    rowSpan={2}
                    scope="col"
                    className="py-3 px-3 align-middle border-b border-slate-200"
                  >
                    NAMA PEMOHON
                  </th>
                  <th
                    rowSpan={2}
                    scope="col"
                    className="py-3 px-3 align-middle border-b border-slate-200"
                  >
                    DESA
                  </th>
                  <th
                    rowSpan={2}
                    scope="col"
                    className="py-3 px-3 align-middle border-b border-slate-200"
                  >
                    KECAMATAN
                  </th>
                  <th
                    rowSpan={2}
                    scope="col"
                    className="py-3 px-3 align-middle border-b border-slate-200"
                  >
                    JENIS PERMOHONAN
                  </th>
                  <th
                    rowSpan={2}
                    scope="col"
                    className="py-3 px-3 align-middle border-b border-slate-200"
                  >
                    Nama PU
                  </th>
                  <th
                    rowSpan={2}
                    scope="col"
                    className="py-3 px-3 align-middle border-b border-slate-200"
                  >
                    Tanggal SPK
                  </th>
                  <th
                    rowSpan={2}
                    scope="col"
                    className="py-3 px-3 align-middle border-b border-slate-200"
                  >
                    TGL Setor PU
                  </th>
                  <th
                    rowSpan={2}
                    scope="col"
                    className="py-3 px-3 align-middle border-b border-slate-200"
                  >
                    Nama PG &amp; Entry SU
                  </th>
                  <th
                    rowSpan={2}
                    scope="col"
                    className="py-3 px-3 align-middle border-b border-slate-200"
                  >
                    Korsub Tematik
                  </th>
                  <th
                    rowSpan={2}
                    scope="col"
                    className="py-3 px-3 align-middle border-b border-slate-200"
                  >
                    Korsub Survei
                  </th>
                  <th
                    rowSpan={2}
                    scope="col"
                    className="py-3 px-3 align-middle border-b border-slate-200"
                  >
                    Kasi
                  </th>
                  <th
                    rowSpan={2}
                    scope="col"
                    className="py-3 px-3 align-middle border-b border-slate-200"
                  >
                    Posisi
                  </th>
                  <th
                    rowSpan={2}
                    scope="col"
                    className="py-3 px-3 align-middle border-b border-slate-200"
                  >
                    TANGGAL POSISI
                  </th>
                  {bolehLihatKet && (
                    <th
                      rowSpan={2}
                      scope="col"
                      className="py-3 px-3 align-middle border-b border-slate-200"
                    >
                      KETERANGAN
                    </th>
                  )}
                  <th
                    rowSpan={2}
                    scope="col"
                    className="py-3 px-3 align-middle sticky-col-right bg-[#F7F9FC] border-l border-b border-slate-200 text-right"
                  >
                    Rincian
                  </th>
                </tr>
                <tr className="bg-[#F7F9FC] text-[10.5px] font-bold uppercase tracking-wider text-slate-500 whitespace-nowrap">
                  <th
                    scope="col"
                    className="py-1.5 px-3 w-[96px] min-w-[96px] text-center align-middle border-b border-x border-slate-300"
                  >
                    Ukur
                  </th>
                  <th
                    scope="col"
                    className="py-1.5 px-3 w-[96px] min-w-[96px] text-center align-middle border-b border-r border-slate-300"
                  >
                    Non Ukur
                  </th>
                </tr>
              </>
            ) : (
              <>
                <tr className="bg-[#F7F9FC] text-[11.5px] font-bold uppercase tracking-wider text-slate-500">
                  <th
                    rowSpan={2}
                    scope="col"
                    className="py-3 px-4 align-middle whitespace-nowrap border-b border-slate-200"
                  >
                    Berkas
                  </th>
                  <th
                    colSpan={2}
                    scope="colgroup"
                    className="py-2 px-3 text-center align-middle whitespace-nowrap border-b border-x border-slate-300 text-slate-600"
                  >
                    No. Berkas
                  </th>
                  <th
                    rowSpan={2}
                    scope="col"
                    className="py-3 px-4 align-middle border-b border-slate-200"
                  >
                    Nama Pemohon
                  </th>
                  <th
                    rowSpan={2}
                    scope="col"
                    className="py-3 px-4 align-middle border-b border-slate-200"
                  >
                    Jenis Permohonan &amp; Wilayah
                  </th>
                  <th
                    rowSpan={2}
                    scope="col"
                    className="py-3 px-4 align-middle border-b border-slate-200"
                  >
                    Status &amp; Posisi
                  </th>
                  <th
                    rowSpan={2}
                    scope="col"
                    className="py-3 px-4 align-middle whitespace-nowrap border-b border-slate-200"
                  >
                    Lama di Posisi
                  </th>
                  {bolehLihatKet && (
                    <th
                      rowSpan={2}
                      scope="col"
                      className="py-3 px-4 align-middle border-b border-slate-200"
                    >
                      Keterangan
                    </th>
                  )}
                  <th
                    rowSpan={2}
                    scope="col"
                    className="py-3 px-4 align-middle text-right whitespace-nowrap border-b border-slate-200"
                  >
                    Rincian
                  </th>
                </tr>
                <tr className="bg-[#F7F9FC] text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <th
                    scope="col"
                    className="py-2 px-3 w-[104px] min-w-[104px] text-center align-middle whitespace-nowrap border-b border-x border-slate-300"
                  >
                    Ukur
                  </th>
                  <th
                    scope="col"
                    className="py-2 px-3 w-[104px] min-w-[104px] text-center align-middle whitespace-nowrap border-b border-r border-slate-300"
                  >
                    Non Ukur
                  </th>
                </tr>
              </>
            )}
          </thead>
          <tbody id="tbody-berkas" className="divide-y divide-slate-100 text-[13px] text-slate-800">
            {hasil.length > 0 &&
              irisan.map((b) => {
                const badgeClass = gayaLencanaStatus(b.statusStandar);
                if (modeOpname) {
                  return (
                    <tr
                      key={b.id}
                      onClick={() => onBukaRincian(b.id)}
                      className="cursor-pointer hover:bg-blue-50/40 transition-smooth group text-[12px]"
                    >
                      <td
                        className={`py-3 px-3 sticky-col-left bg-white group-hover:bg-[#F5F9FF] border-r border-slate-100 font-bold ${
                          b.tahunJanggal ? 'text-amber-700' : 'text-slate-900'
                        } tabular-nums whitespace-nowrap`}
                      >
                        {b.berkas}
                        {b.tahunJanggal && (
                          <span
                            className="ml-1 text-[10px] text-amber-600 font-bold"
                            title="Tahun Janggal"
                          >
                            ●
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-3 text-center tabular-nums whitespace-nowrap text-slate-700 border-r border-slate-100">
                        {b.noBerkasUkur || ''}
                      </td>
                      <td className="py-3 px-3 text-center tabular-nums whitespace-nowrap text-slate-700 border-r border-slate-100">
                        {b.nonUkur || ''}
                      </td>
                      <td className="py-3 px-3 font-semibold text-slate-900 min-w-[180px]">
                        {b.nama}
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">{b.desa || '-'}</td>
                      <td className="py-3 px-3 whitespace-nowrap">{b.kecamatan}</td>
                      <td className="py-3 px-3 min-w-[200px] max-w-xs">
                        <span className="line-clamp-2">{b.permohonan}</span>
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">{b.namaPU || '-'}</td>
                      <td className="py-3 px-3">{renderSelTanggalTeks(b.tglSPKISO)}</td>
                      <td className="py-3 px-3">{renderSelTanggalTeks(b.tglSetorPUISO)}</td>
                      <td className="py-3 px-3 whitespace-nowrap">{b.namaPG || '-'}</td>
                      <td className="py-3 px-3">{renderSelTanggalTeks(b.korsubTematikISO)}</td>
                      <td className="py-3 px-3">{renderSelTanggalTeks(b.korsubSurveiISO)}</td>
                      <td className="py-3 px-3">{renderSelTanggalTeks(b.kasiISO)}</td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-bold border ${badgeClass}`}
                          title={`Tulisan asli Excel: ${b.posisiAsli || '-'}`}
                        >
                          {teksLencanaPosisi(b)}
                        </span>
                      </td>
                      <td className="py-3 px-3">{renderSelTanggalTeks(b.tanggalPosisiISO)}</td>
                      {bolehLihatKet && (
                        <td className="py-3 px-3 min-w-[200px] max-w-xs text-slate-600">
                          <span className="line-clamp-2">{b.keterangan || '-'}</span>
                        </td>
                      )}
                      <td className="py-3 px-3 sticky-col-right bg-white group-hover:bg-[#F5F9FF] border-l border-slate-100 text-right whitespace-nowrap">
                        <span className="text-xs font-semibold text-brand-blue">Lihat →</span>
                      </td>
                    </tr>
                  );
                }

                const hari = hitungLamaHari(b.tanggalPosisiISO);
                const infoPosisi =
                  b.statusStandar === 'Diproses SPP'
                    ? `Dipegang oleh ${b.petugas}`
                    : `Tulisan Excel: ${b.posisiAsli || '(Kosong)'}`;
                const wilayahTeks = b.desa
                  ? `${b.desa} • Kec. ${b.kecamatan}`
                  : `Kec. ${b.kecamatan}`;

                let badgeHari: React.ReactNode;
                if (hari === null) {
                  badgeHari = (
                    <span className="inline-flex items-center px-2.5 py-1 rounded-lg text-[12px] font-semibold bg-orange-50 text-orange-700 border border-orange-200">
                      Tgl tidak valid
                    </span>
                  );
                } else if (hari < 0) {
                  badgeHari = (
                    <span className="inline-flex items-center px-2.5 py-1 rounded-lg text-[12px] font-semibold bg-orange-50 text-orange-700 border border-orange-200">
                      Tgl mendatang
                    </span>
                  );
                } else {
                  const warning = hari > 14 && !adalahStatusTuntas(b.statusStandar);
                  badgeHari = (
                    <span
                      className={`inline-flex items-center px-2.5 py-1 rounded-lg text-[12px] font-bold tabular-nums ${
                        warning
                          ? 'bg-amber-50 text-amber-700 border border-amber-200'
                          : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {`${hari} hari`}
                    </span>
                  );
                }

                return (
                  <tr
                    key={b.id}
                    onClick={() => onBukaRincian(b.id)}
                    className="cursor-pointer hover:bg-blue-50/40 transition-smooth group"
                  >
                    <td className="py-4 px-4 align-top whitespace-nowrap">
                      <div className="font-bold text-slate-900 tabular-nums group-hover:text-brand-blue transition-smooth">
                        {b.berkas}
                      </div>
                      {(b.tahunJanggal ||
                        b.tanggalJanggal ||
                        b.berkasGanda ||
                        b.tidakDiUnggahanTerakhir) && (
                        <div className="flex flex-col items-start gap-1 mt-1.5">
                          {b.tahunJanggal && (
                            <span className="inline-block px-2 py-0.5 rounded-md text-[10.5px] font-bold bg-amber-50 text-amber-800 border border-amber-200">
                              Tahun Janggal
                            </span>
                          )}
                          {b.tanggalJanggal && (
                            <span className="inline-block px-2 py-0.5 rounded-md text-[10.5px] font-bold bg-orange-50 text-orange-800 border border-orange-200">
                              Tanggal Janggal
                            </span>
                          )}
                          {b.berkasGanda && (
                            <span className="inline-block px-2 py-0.5 rounded-md text-[10.5px] font-bold bg-blue-50 text-blue-700 border border-blue-200">
                              Berkas Ganda
                            </span>
                          )}
                          {b.tidakDiUnggahanTerakhir && (
                            <span className="inline-block px-2 py-0.5 rounded-md text-[10.5px] font-bold bg-slate-100 text-slate-600 border border-slate-200">
                              Tidak ada di unggahan terakhir
                            </span>
                          )}
                        </div>
                      )}
                    </td>
                    <td className="py-4 px-3 align-top text-center tabular-nums whitespace-nowrap text-slate-700 border-x border-slate-100">
                      {b.noBerkasUkur || ''}
                    </td>
                    <td className="py-4 px-3 align-top text-center tabular-nums whitespace-nowrap text-slate-700 border-r border-slate-100">
                      {b.nonUkur || ''}
                    </td>
                    <td className="py-4 px-4 align-top">
                      <div className="font-bold text-slate-900">{b.nama}</div>
                      <div className="text-[11.5px] text-slate-400 mt-0.5">
                        {`Sejak ${b.tanggalPosisiTeks}`}
                      </div>
                    </td>
                    <td className="py-4 px-4 align-top max-w-xs">
                      <div className="font-medium text-slate-800 line-clamp-2">{b.permohonan}</div>
                      <div className="text-[11.5px] font-semibold text-slate-500 mt-0.5">
                        {wilayahTeks}
                      </div>
                    </td>
                    <td className="py-4 px-4 align-top">
                      <span
                        className={`inline-flex items-center px-2.5 py-1 rounded-full text-[11.5px] font-bold border ${badgeClass}`}
                      >
                        {b.statusStandar}
                      </span>
                      <div className="text-[11.5px] font-medium text-slate-500 mt-1">
                        {infoPosisi}
                      </div>
                    </td>
                    <td className="py-4 px-4 align-top whitespace-nowrap">{badgeHari}</td>
                    {bolehLihatKet && (
                      <td className="py-4 px-4 align-top max-w-xs">
                        <p className="text-[12.5px] text-slate-600 leading-relaxed line-clamp-2">
                          {b.keterangan || '-'}
                        </p>
                      </td>
                    )}
                    <td className="py-4 px-4 align-top text-right whitespace-nowrap">
                      <span className="inline-flex items-center gap-1 text-[12px] font-semibold text-brand-blue group-hover:translate-x-0.5 transition-smooth">
                        <span>Lihat</span>
                        <svg
                          className="w-4 h-4"
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                          strokeWidth="2"
                        >
                          <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                        </svg>
                      </span>
                    </td>
                  </tr>
                );
              })}
          </tbody>
        </table>
      </div>

      {/* Paginasi */}
      {hasil.length > UKURAN_HALAMAN && (
        <div
          id="pagination-bar"
          className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1 text-xs text-slate-600"
        >
          <p id="pagination-info" className="font-medium tabular-nums">
            {`Menampilkan ${(mulai + 1).toLocaleString('id-ID')}–${selesaiIdx.toLocaleString(
              'id-ID'
            )} dari ${hasil.length.toLocaleString('id-ID')} berkas`}
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              id="btn-prev-page"
              onClick={() => handlePageDelta(-1)}
              disabled={pageSafe <= 1}
              className="px-3.5 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 font-semibold disabled:opacity-40 disabled:cursor-not-allowed transition-smooth"
            >
              ← Sebelumnya
            </button>
            <span
              id="pagination-page-label"
              className="px-3 py-1.5 rounded-lg bg-[#F7F9FC] font-bold text-slate-800 tabular-nums"
            >
              {`${pageSafe} / ${totalHalaman}`}
            </span>
            <button
              type="button"
              id="btn-next-page"
              onClick={() => handlePageDelta(1)}
              disabled={pageSafe >= totalHalaman}
              className="px-3.5 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 font-semibold disabled:opacity-40 disabled:cursor-not-allowed transition-smooth"
            >
              Berikutnya →
            </button>
          </div>
        </div>
      )}

      {hasil.length === 0 && (
        <div id="empty-state-berkas" className="py-12 text-center space-y-3">
          <p className="text-[16px] font-bold text-slate-900">
            Tidak ada berkas yang sesuai dengan pilihan saring Anda
          </p>
          <p className="text-[13px] text-slate-500 max-w-md mx-auto">
            Coba ubah kata kunci pencarian atau tekan tombol di bawah untuk menampilkan kembali
            seluruh daftar berkas.
          </p>
          <button
            type="button"
            onClick={onHapusSemuaPilihan}
            className="px-4 py-2 rounded-xl bg-brand-blue text-white text-xs font-semibold shadow-blue-glow"
          >
            Tampilkan Semua Berkas
          </button>
        </div>
      )}
    </section>
  );
}
