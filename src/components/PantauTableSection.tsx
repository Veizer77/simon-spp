'use client';

import React, { useMemo, useRef, useState } from 'react';
import PeriodeBulanFilter from '@/components/PeriodeBulanFilter';
import {
  PinRowButton,
  StickyPinnedDock,
  type StickyPinnedItem,
} from '@/components/PinControls';
import { STATUS_STANDAR_LIST, UKURAN_HALAMAN } from '@/data/constants';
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
import { urutkanDenganPin, usePinDaftar } from '@/lib/pin-store';
import type { BerkasRecord, ModeKolom, UrutanBerkas } from '@/types/simon';

interface PantauTableSectionProps {
  hasil: BerkasRecord[];
  totalSemuaBerkas: number;
  bolehLihatKet: boolean;
  modeKolomPantau: ModeKolom;
  halamanTabel: number;
  kataKunci: string;
  statusFilter: string;
  kecamatan: string;
  desaFilter: string;
  permohonan: string;
  petugas: string;
  namaPUFilter: string;
  namaPGFilter: string;
  kondisiKhusus: string;
  modeUrut: UrutanBerkas;
  kartuKpiAktif: string | null;
  irisanDonatAktif: string | null;
  bulanPosisiFilter: string | null;
  periodeBulanDari: string;
  periodeBulanSampai: string;
  tahunTersedia: number[];
  opsiKecamatan: string[];
  opsiDesa: string[];
  opsiPermohonan: string[];
  opsiPetugas: string[];
  opsiNamaPU: [string, number][];
  jumlahTanpaPU: number;
  opsiNamaPG: [string, number][];
  jumlahTanpaPG: number;
  onUbahModeKolom: (mode: ModeKolom) => void;
  onHapusSemuaPilihan: () => void;
  onEksporExcel: () => void;
  onKataKunciChange: (val: string) => void;
  onStatusChange: (val: string) => void;
  onKecamatanChange: (val: string) => void;
  onDesaChange: (val: string) => void;
  onPermohonanChange: (val: string) => void;
  onPetugasChange: (val: string) => void;
  onNamaPUChange: (val: string) => void;
  onNamaPGChange: (val: string) => void;
  onKondisiKhususChange: (val: string) => void;
  onUbahUrutan: (val: UrutanBerkas) => void;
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
  desaFilter,
  permohonan,
  petugas,
  namaPUFilter,
  namaPGFilter,
  kondisiKhusus,
  modeUrut,
  kartuKpiAktif,
  irisanDonatAktif,
  bulanPosisiFilter,
  periodeBulanDari,
  periodeBulanSampai,
  tahunTersedia,
  opsiKecamatan,
  opsiDesa,
  opsiPermohonan,
  opsiPetugas,
  opsiNamaPU,
  jumlahTanpaPU,
  opsiNamaPG,
  jumlahTanpaPG,
  onUbahModeKolom,
  onHapusSemuaPilihan,
  onEksporExcel,
  onKataKunciChange,
  onStatusChange,
  onKecamatanChange,
  onDesaChange,
  onPermohonanChange,
  onPetugasChange,
  onNamaPUChange,
  onNamaPGChange,
  onKondisiKhususChange,
  onUbahUrutan,
  onPeriodeBulanChange,
  onUbahHalaman,
  onBukaRincian,
}: PantauTableSectionProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [filterLanjutanTerbuka, setFilterLanjutanTerbuka] = useState(false);
  const { pinnedIds, isPinned, togglePin, clearPins } = usePinDaftar('berkas');

  const jumlahFilterLanjutan =
    (kecamatan !== 'ALL' ? 1 : 0) +
    (desaFilter !== 'ALL' ? 1 : 0) +
    (permohonan !== 'ALL' ? 1 : 0) +
    (petugas !== 'ALL' ? 1 : 0) +
    (kondisiKhusus !== 'ALL' ? 1 : 0) +
    (periodeBulanDari || periodeBulanSampai ? 1 : 0);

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
    SP_BA_307: 'SP BA & 307',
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
  if (desaFilter !== 'ALL') bagianKet.push(`Desa: ${desaFilter}`);
  if (permohonan !== 'ALL') bagianKet.push(permohonan);
  if (petugas !== 'ALL') bagianKet.push(`Petugas: ${petugas}`);
  if (namaPUFilter !== 'ALL') {
    bagianKet.push(namaPUFilter === 'TANPA_PU' ? 'PU: Belum Ada' : `PU: ${namaPUFilter}`);
  }
  if (namaPGFilter !== 'ALL') {
    bagianKet.push(namaPGFilter === 'TANPA_PG' ? 'PG: Belum Ada' : `PG: ${namaPGFilter}`);
  }
  const namaKondisiMap: Record<string, string> = {
    SELESAI_LOKET_PHP: 'Selesai (LOKET & PHP)',
    BELUM_SELESAI_NON_LOKET_PHP: 'Belum Selesai (Selain LOKET & PHP)',
    LEBIH_14_HARI: 'Tertahan > 14 Hari',
    DATA_JANGGAL: 'Tahun / Tanggal Janggal',
    TIDAK_DI_UNGGAHAN: 'Tidak Ada di Unggahan Terakhir',
    BERKAS_GANDA: 'Berkas Ganda',
    BELUM_SETOR_PU: 'Belum Setor PU',
    ANTRE_KORSUB: 'Antre Korsub',
    ANTRE_KASI: 'Antre Kasi',
    KASI_BELUM_SELESAI: 'Sudah Kasi, Belum Serah',
  };
  if (kondisiKhusus !== 'ALL') {
    bagianKet.push(namaKondisiMap[kondisiKhusus] || 'Kondisi Khusus');
  }

  const hasilTerpin = useMemo(
    () => urutkanDenganPin(hasil, (b) => b.id, pinnedIds),
    [hasil, pinnedIds]
  );

  const pinnedDockItems = useMemo<StickyPinnedItem[]>(
    () =>
      hasilTerpin
        .filter((b) => isPinned(b.id))
        .map((b) => {
          const noTampil = b.noBerkasUkur || b.nonUkur || b.berkas;
          const hari = hitungLamaHari(b.tanggalPosisiISO);
          const metaHari =
            hari === null
              ? 'Tgl invalid'
              : adalahStatusTuntas(b.statusStandar)
              ? 'Tuntas'
              : `${hari} hari`;
          return {
            id: b.id,
            judul: `${noTampil} — ${b.nama}`,
            subjudul: `${b.desa ? `${b.desa}, ` : ''}Kec. ${b.kecamatan}`,
            badgeText: teksLencanaPosisi(b),
            badgeClass: gayaLencanaStatus(b.statusStandar),
            metaKanan: metaHari,
            onClick: () => onBukaRincian(b.id),
          };
        }),
    [hasilTerpin, isPinned, onBukaRincian]
  );

  const totalHalaman = Math.max(1, Math.ceil(hasilTerpin.length / UKURAN_HALAMAN));
  const pageSafe = Math.min(Math.max(1, halamanTabel), totalHalaman);
  const mulai = (pageSafe - 1) * UKURAN_HALAMAN;
  const selesaiIdx = Math.min(mulai + UKURAN_HALAMAN, hasilTerpin.length);
  const irisan = hasilTerpin.slice(mulai, selesaiIdx);
  const modeOpname = modeKolomPantau === 'opname';

  const handleModeChange = (mode: ModeKolom) => {
    if (scrollRef.current) {
      scrollRef.current.scrollLeft = 0;
      scrollRef.current.scrollTop = 0;
    }
    onUbahModeKolom(mode);
  };

  const handlePageDelta = (delta: number) => {
    if (scrollRef.current) {
      scrollRef.current.scrollLeft = 0;
      scrollRef.current.scrollTop = 0;
    }
    onUbahHalaman(delta);
  };

  return (
    <section
      id="section-daftar-monitoring"
      aria-label="Daftar Monitoring Berkas"
      className="bg-white rounded-[20px] p-6 shadow-card space-y-5"
    >
      <div className="flex flex-col 2xl:flex-row 2xl:items-center justify-between gap-3">
        <div className="min-w-0">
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
          <select
            id="saring-urutan"
            value={modeUrut}
            onChange={(e) => onUbahUrutan(e.target.value as UrutanBerkas)}
            aria-label="Urutkan Daftar Berkas"
            className="select-clean py-[11px] px-3 leading-4 rounded-xl bg-[#F4F7FB] border border-slate-200/80 text-xs font-semibold text-slate-700 focus:outline-none focus:border-brand-blue focus:bg-white cursor-pointer"
          >
            <option value="DEFAULT">Urutan Bawaan</option>
            <option value="TERLAMA_POSISI">Urut: Terlama Tertahan</option>
            <option value="TGL_POSISI_TERBARU">Urut: Tgl Posisi Terbaru</option>
            <option value="TGL_POSISI_TERLAMA">Urut: Tgl Posisi Terlama</option>
            <option value="TGL_SPK_TERLAMA">Urut: Tgl SPK Terlama</option>
            <option value="NO_BERKAS_ASC">Urut: No. Berkas (A–Z)</option>
          </select>

          <div className="inline-flex items-center h-10 rounded-xl bg-[#F7F9FC] p-1 border border-slate-200/80">
            <button
              type="button"
              id="btn-mode-ringkas"
              onClick={() => handleModeChange('ringkas')}
              className={
                modeKolomPantau === 'ringkas'
                  ? 'h-8 inline-flex items-center px-3 rounded-lg text-xs font-bold bg-white text-brand-blue shadow-2xs transition-smooth whitespace-nowrap'
                  : 'h-8 inline-flex items-center px-3 rounded-lg text-xs font-semibold text-slate-600 hover:text-slate-900 transition-smooth whitespace-nowrap'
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
                  ? 'h-8 inline-flex items-center px-3 rounded-lg text-xs font-bold bg-white text-brand-blue shadow-2xs transition-smooth whitespace-nowrap'
                  : 'h-8 inline-flex items-center px-3 rounded-lg text-xs font-semibold text-slate-600 hover:text-slate-900 transition-smooth whitespace-nowrap'
              }
            >
              15 Kolom OPNAME
            </button>
          </div>

          <button
            type="button"
            onClick={onHapusSemuaPilihan}
            className="h-10 px-3.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-[12.5px] font-semibold text-slate-600 transition-smooth whitespace-nowrap"
          >
            Hapus Pilihan
          </button>
          <button
            type="button"
            onClick={onEksporExcel}
            className="h-10 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-[12.5px] font-semibold flex items-center gap-2 shadow-xs transition-smooth whitespace-nowrap"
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

      {/* Bilah Saring Utama (Ringkas & Cepat) */}
      <div className="space-y-3 pt-1">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-2.5 items-center">
          <div className="lg:col-span-4 relative flex items-center h-11 bg-[#F4F7FB] rounded-xl px-3.5 border border-slate-200/70 focus-within:border-brand-blue focus-within:bg-white transition-smooth">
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
              placeholder="Saring no berkas, nama, desa, PU, PG..."
              className="w-full bg-transparent text-[13px] text-slate-700 placeholder-slate-400 focus:outline-none"
            />
          </div>

          <div className="lg:col-span-2">
            <select
              id="saring-status"
              value={statusFilter}
              onChange={(e) => onStatusChange(e.target.value)}
              aria-label="Saring berdasarkan Status"
              className="select-clean w-full py-[11px] px-3 rounded-xl bg-[#F4F7FB] border border-slate-200/70 text-[13px] leading-5 font-medium text-slate-700 focus:outline-none focus:border-brand-blue focus:bg-white transition-smooth cursor-pointer"
            >
              <option value="ALL">Semua Status</option>
              {STATUS_STANDAR_LIST.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-2">
            <select
              id="saring-nama-pu"
              value={namaPUFilter}
              onChange={(e) => onNamaPUChange(e.target.value)}
              aria-label="Saring berdasarkan Nama PU"
              className="select-clean w-full py-[11px] px-3 rounded-xl bg-[#F4F7FB] border border-slate-200/70 text-[13px] leading-5 font-medium text-slate-700 focus:outline-none focus:border-brand-blue focus:bg-white transition-smooth cursor-pointer"
            >
              <option value="ALL">Semua Nama PU</option>
              {opsiNamaPU.map(([namaPu, jml]) => (
                <option key={namaPu} value={namaPu}>
                  {`${namaPu} (${jml.toLocaleString('id-ID')})`}
                </option>
              ))}
              {jumlahTanpaPU > 0 && (
                <option value="TANPA_PU">
                  {`Belum Ada Nama PU (${jumlahTanpaPU.toLocaleString('id-ID')})`}
                </option>
              )}
            </select>
          </div>

          <div className="lg:col-span-2">
            <select
              id="saring-nama-pg"
              value={namaPGFilter}
              onChange={(e) => onNamaPGChange(e.target.value)}
              aria-label="Saring berdasarkan Nama PG"
              className="select-clean w-full py-[11px] px-3 rounded-xl bg-[#F4F7FB] border border-slate-200/70 text-[13px] leading-5 font-medium text-slate-700 focus:outline-none focus:border-brand-blue focus:bg-white transition-smooth cursor-pointer"
            >
              <option value="ALL">Semua Nama PG</option>
              {opsiNamaPG.map(([namaPg, jml]) => (
                <option key={namaPg} value={namaPg}>
                  {`${namaPg} (${jml.toLocaleString('id-ID')})`}
                </option>
              ))}
              {jumlahTanpaPG > 0 && (
                <option value="TANPA_PG">
                  {`Belum Ada Nama PG (${jumlahTanpaPG.toLocaleString('id-ID')})`}
                </option>
              )}
            </select>
          </div>

          <div className="lg:col-span-2">
            <button
              type="button"
              id="btn-toggle-filter-lanjutan"
              onClick={() => setFilterLanjutanTerbuka((v) => !v)}
              className={`w-full h-11 px-3.5 rounded-xl border text-[12.5px] font-semibold flex items-center justify-center gap-2 transition-smooth ${
                filterLanjutanTerbuka || jumlahFilterLanjutan > 0
                  ? 'bg-blue-50 border-brand-blue/40 text-brand-blue'
                  : 'bg-[#F4F7FB] hover:bg-slate-100 border-slate-200/70 text-slate-700'
              }`}
            >
              <svg
                className="w-4 h-4 shrink-0"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth="2"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z"
                />
              </svg>
              <span>Filter Lanjutan</span>
              {jumlahFilterLanjutan > 0 && (
                <span className="px-1.5 py-0.5 rounded-full bg-brand-blue text-white text-[10.5px] font-bold leading-none tabular-nums">
                  {jumlahFilterLanjutan}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Panel Filter Lanjutan (Collapsible agar tampilan tetap ringkas) */}
        {filterLanjutanTerbuka && (
          <div
            id="panel-filter-lanjutan"
            className="p-4 rounded-2xl bg-[#F7F9FC] border border-slate-200/70 space-y-3"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
              <div>
                <select
                  id="saring-kecamatan"
                  value={kecamatan}
                  onChange={(e) => onKecamatanChange(e.target.value)}
                  aria-label="Saring berdasarkan Kecamatan"
                  className="select-clean w-full py-[10px] px-3 rounded-xl bg-white border border-slate-200/80 text-[12.5px] leading-5 font-medium text-slate-700 focus:outline-none focus:border-brand-blue transition-smooth cursor-pointer"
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
                  id="saring-desa"
                  value={desaFilter}
                  onChange={(e) => onDesaChange(e.target.value)}
                  aria-label="Saring berdasarkan Nama Desa"
                  className="select-clean w-full py-[10px] px-3 rounded-xl bg-white border border-slate-200/80 text-[12.5px] leading-5 font-medium text-slate-700 focus:outline-none focus:border-brand-blue transition-smooth cursor-pointer"
                >
                  <option value="ALL">
                    {kecamatan !== 'ALL' ? `Semua Desa (${kecamatan})` : 'Semua Desa'}
                  </option>
                  {opsiDesa.map((v) => (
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
                  className="select-clean w-full py-[10px] px-3 rounded-xl bg-white border border-slate-200/80 text-[12.5px] leading-5 font-medium text-slate-700 focus:outline-none focus:border-brand-blue transition-smooth cursor-pointer"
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
                  className="select-clean w-full py-[10px] px-3 rounded-xl bg-white border border-slate-200/80 text-[12.5px] leading-5 font-medium text-slate-700 focus:outline-none focus:border-brand-blue transition-smooth cursor-pointer"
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
                  className="select-clean w-full py-[10px] px-3 rounded-xl bg-white border border-slate-200/80 text-[12.5px] leading-5 font-medium text-slate-700 focus:outline-none focus:border-brand-blue transition-smooth cursor-pointer"
                >
                  <option value="ALL">Semua Kondisi</option>
                  <option value="SELESAI_LOKET_PHP">Selesai (LOKET &amp; PHP)</option>
                  <option value="BELUM_SELESAI_NON_LOKET_PHP">
                    Belum Selesai (Selain LOKET &amp; PHP)
                  </option>
                  <option value="LEBIH_14_HARI">Tertahan &gt; 14 Hari</option>
                  <option value="BELUM_SETOR_PU">Belum Setor PU (Sudah SPK)</option>
                  <option value="ANTRE_KORSUB">Antre Korsub (Sudah Setor PU)</option>
                  <option value="ANTRE_KASI">Antre Kasi (Sudah Korsub)</option>
                  <option value="KASI_BELUM_SELESAI">Sudah Kasi, Belum Serah</option>
                  <option value="DATA_JANGGAL">Tahun / Tanggal Janggal</option>
                  <option value="TIDAK_DI_UNGGAHAN">Tidak Ada di Unggahan Terakhir</option>
                  <option value="BERKAS_GANDA">Berkas Ganda</option>
                </select>
              </div>
            </div>

            <div className="pt-2.5 border-t border-slate-200/70">
              <PeriodeBulanFilter
                bulanDari={periodeBulanDari}
                bulanSampai={periodeBulanSampai}
                tahunTersedia={tahunTersedia}
                onChangePeriode={onPeriodeBulanChange}
              />
            </div>
          </div>
        )}

        {/* Strip chip filter aktif agar mudah dipantau dan di-reset */}
        {bagianKet.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2 rounded-xl bg-blue-50/70 border border-blue-200/70 text-xs">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="font-bold text-slate-600 mr-1">Filter aktif:</span>
              {bagianKet.map((item) => (
                <span
                  key={item}
                  className="px-2.5 py-0.5 rounded-full bg-white border border-blue-200 text-brand-blue font-semibold text-[11.5px]"
                >
                  {item}
                </span>
              ))}
            </div>
            <button
              type="button"
              onClick={onHapusSemuaPilihan}
              className="text-[11.5px] font-bold text-rose-600 hover:underline shrink-0"
            >
              Reset Semua
            </button>
          </div>
        )}
      </div>

      {/* Bilah Berkas Disematkan (tetap tampil di atas saat digeser ke bawah) */}
      <StickyPinnedDock
        id="pantau-sticky-pinned"
        items={pinnedDockItems}
        judul="Berkas Disematkan"
        variant="sticky-page"
        onUnpin={togglePin}
        onClearAll={clearPins}
      />

      {/* Tabel Daftar Berkas */}
      <div
        ref={scrollRef}
        id="pantau-table-scroll"
        className="overflow-auto max-h-[68vh] sm:max-h-[72vh] border border-slate-200/80 rounded-2xl bg-white"
      >
        <table className="w-full text-left border-collapse table-freeze-header">
          <thead id="thead-berkas">
            {modeOpname ? (
              <tr className="bg-[#F7F9FC] text-[11px] font-bold uppercase tracking-wider text-slate-500 whitespace-nowrap">
                <th
                  scope="col"
                  className="py-3 px-3 min-w-[126px] align-middle sticky-col-left bg-[#F7F9FC] border-b border-r border-slate-200 text-slate-600"
                >
                  No. Berkas
                </th>
                <th scope="col" className="py-3 px-3 align-middle border-b border-slate-200">
                  NAMA PEMOHON
                </th>
                <th scope="col" className="py-3 px-3 align-middle border-b border-slate-200">
                  DESA
                </th>
                <th scope="col" className="py-3 px-3 align-middle border-b border-slate-200">
                  KECAMATAN
                </th>
                <th scope="col" className="py-3 px-3 align-middle border-b border-slate-200">
                  JENIS PERMOHONAN
                </th>
                <th scope="col" className="py-3 px-3 align-middle border-b border-slate-200">
                  Nama PU
                </th>
                <th scope="col" className="py-3 px-3 align-middle border-b border-slate-200">
                  Tanggal SPK
                </th>
                <th scope="col" className="py-3 px-3 align-middle border-b border-slate-200">
                  TGL Setor PU
                </th>
                <th scope="col" className="py-3 px-3 align-middle border-b border-slate-200">
                  Nama PG &amp; Entry SU
                </th>
                <th scope="col" className="py-3 px-3 align-middle border-b border-slate-200">
                  Korsub Tematik
                </th>
                <th scope="col" className="py-3 px-3 align-middle border-b border-slate-200">
                  Korsub Survei
                </th>
                <th scope="col" className="py-3 px-3 align-middle border-b border-slate-200">
                  Kasi
                </th>
                <th scope="col" className="py-3 px-3 align-middle border-b border-slate-200">
                  Posisi
                </th>
                <th scope="col" className="py-3 px-3 align-middle border-b border-slate-200">
                  TANGGAL POSISI
                </th>
                {bolehLihatKet && (
                  <th scope="col" className="py-3 px-3 align-middle border-b border-slate-200">
                    KETERANGAN
                  </th>
                )}
                <th
                  scope="col"
                  className="py-3 px-3 align-middle sticky-col-right bg-[#F7F9FC] border-l border-b border-slate-200 text-right"
                >
                  Rincian
                </th>
              </tr>
            ) : (
              <tr className="bg-[#F7F9FC] text-[11.5px] font-bold uppercase tracking-wider text-slate-500">
                <th
                  scope="col"
                  className="py-3 px-3 min-w-[126px] align-middle whitespace-nowrap border-b border-r border-slate-200 text-slate-600"
                >
                  No. Berkas
                </th>
                <th scope="col" className="py-3 px-3 align-middle border-b border-slate-200">
                  Nama Pemohon
                </th>
                <th scope="col" className="py-3 px-3 align-middle border-b border-slate-200">
                  Jenis Permohonan &amp; Wilayah
                </th>
                <th
                  scope="col"
                  className="py-3 px-3 align-middle whitespace-nowrap border-b border-slate-200"
                >
                  Tgl Setor PU
                </th>
                <th
                  scope="col"
                  className="py-3 px-3 align-middle whitespace-nowrap border-b border-slate-200"
                >
                  Nama PG
                </th>
                <th scope="col" className="py-3 px-3 align-middle border-b border-slate-200">
                  Status &amp; Posisi
                </th>
                <th
                  scope="col"
                  className="py-3 px-3 align-middle whitespace-nowrap border-b border-slate-200"
                >
                  Lama di Posisi
                </th>
                {bolehLihatKet && (
                  <th scope="col" className="py-3 px-3 align-middle border-b border-slate-200">
                    Keterangan
                  </th>
                )}
                <th
                  scope="col"
                  className="py-3 px-3 align-middle text-right whitespace-nowrap sticky-col-right bg-[#F7F9FC] border-l border-b border-slate-200"
                >
                  Rincian
                </th>
              </tr>
            )}
          </thead>
          <tbody id="tbody-berkas" className="divide-y divide-slate-100 text-[13px] text-slate-800">
            {hasilTerpin.length > 0 &&
              irisan.map((b) => {
                const badgeClass = gayaLencanaStatus(b.statusStandar);
                const noBerkasTampil = b.noBerkasUkur || b.nonUkur || b.berkas;
                const disematkan = isPinned(b.id);

                if (modeOpname) {
                  return (
                    <tr
                      key={b.id}
                      data-pinned-row={disematkan ? 'true' : undefined}
                      onClick={() => onBukaRincian(b.id)}
                      className={`cursor-pointer transition-smooth group text-[12px] ${
                        disematkan
                          ? 'bg-amber-50/75 hover:bg-amber-100/60'
                          : 'hover:bg-blue-50/40'
                      }`}
                    >
                      <td
                        className={`py-3 px-3 min-w-[156px] sticky-col-left border-r border-slate-100 font-bold ${
                          disematkan
                            ? 'bg-[#FFFBEB] group-hover:bg-[#FEF3C7]'
                            : 'bg-white group-hover:bg-[#F5F9FF]'
                        } ${
                          b.tahunJanggal ? 'text-amber-700' : 'text-slate-900'
                        } tabular-nums whitespace-nowrap`}
                      >
                        <div className="flex items-center gap-1.5">
                          <PinRowButton
                            pinned={disematkan}
                            itemKey={b.id}
                            label={noBerkasTampil}
                            size="xs"
                            onToggle={() => togglePin(b.id)}
                          />
                          <span>{noBerkasTampil}</span>
                          {b.tahunJanggal && (
                            <span
                              className="text-[10px] text-amber-600 font-bold"
                              title="Tahun Janggal"
                            >
                              ●
                            </span>
                          )}
                        </div>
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
                          title={b.posisiAsli || '-'}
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
                      <td
                        className={`py-3 px-3 sticky-col-right border-l border-slate-100 text-right whitespace-nowrap ${
                          disematkan
                            ? 'bg-[#FFFBEB] group-hover:bg-[#FEF3C7]'
                            : 'bg-white group-hover:bg-[#F5F9FF]'
                        }`}
                      >
                        <span className="text-xs font-semibold text-brand-blue">Lihat →</span>
                      </td>
                    </tr>
                  );
                }

                const hari = hitungLamaHari(b.tanggalPosisiISO);
                const infoPosisi =
                  b.statusStandar === 'Diproses SPP'
                    ? `Dipegang oleh ${b.petugas}`
                    : b.posisiAsli || '(Kosong)';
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

                const lencanaAnomali =
                  b.tahunJanggal ||
                  b.tanggalJanggal ||
                  b.berkasGanda ||
                  b.tidakDiUnggahanTerakhir ? (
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
                  ) : null;

                return (
                  <tr
                    key={b.id}
                    data-pinned-row={disematkan ? 'true' : undefined}
                    onClick={() => onBukaRincian(b.id)}
                    className={`cursor-pointer transition-smooth group ${
                      disematkan
                        ? 'bg-amber-50/75 hover:bg-amber-100/60'
                        : 'hover:bg-blue-50/40'
                    }`}
                  >
                    <td className="py-3.5 px-3 align-top whitespace-nowrap border-r border-slate-100">
                      <div className="flex items-center gap-2">
                        <PinRowButton
                          pinned={disematkan}
                          itemKey={b.id}
                          label={noBerkasTampil}
                          onToggle={() => togglePin(b.id)}
                        />
                        <div>
                          <div className="flex items-center gap-1.5 font-bold text-slate-900 tabular-nums group-hover:text-brand-blue transition-smooth">
                            <span>{noBerkasTampil}</span>
                            {disematkan && (
                              <span className="px-1.5 py-0.5 rounded bg-amber-100 border border-amber-300 text-[9.5px] font-extrabold text-amber-800 uppercase tracking-wide">
                                Pin
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                      {lencanaAnomali}
                    </td>
                    <td className="py-3.5 px-3 align-top min-w-[145px]">
                      <div className="font-bold text-slate-900">{b.nama}</div>
                      <div className="text-[11.5px] text-slate-400 mt-0.5">
                        {`Sejak ${b.tanggalPosisiTeks}`}
                      </div>
                    </td>
                    <td className="py-3.5 px-3 align-top max-w-[220px]">
                      <div className="font-medium text-slate-800 line-clamp-2">{b.permohonan}</div>
                      <div className="text-[11.5px] font-semibold text-slate-500 mt-0.5">
                        {wilayahTeks}
                      </div>
                    </td>
                    <td className="py-3.5 px-3 align-top whitespace-nowrap">
                      <div className="font-semibold text-slate-800">
                        {renderSelTanggalTeks(b.tglSetorPUISO)}
                      </div>
                      {b.namaPU && (
                        <div className="text-[11.5px] font-medium text-slate-500 mt-0.5">
                          {`PU: ${b.namaPU}`}
                        </div>
                      )}
                    </td>
                    <td className="py-3.5 px-3 align-top whitespace-nowrap">
                      {b.namaPG ? (
                        <span className="font-semibold text-slate-800">{b.namaPG}</span>
                      ) : (
                        <span className="text-slate-300">-</span>
                      )}
                    </td>
                    <td className="py-3.5 px-3 align-top">
                      <span
                        className={`inline-flex items-center px-2.5 py-1 rounded-full text-[11.5px] font-bold border ${badgeClass}`}
                      >
                        {b.statusStandar}
                      </span>
                      <div className="text-[11.5px] font-medium text-slate-500 mt-1">
                        {infoPosisi}
                      </div>
                    </td>
                    <td className="py-3.5 px-3 align-top whitespace-nowrap">{badgeHari}</td>
                    {bolehLihatKet && (
                      <td className="py-3.5 px-3 align-top max-w-[180px]">
                        <p className="text-[12.5px] text-slate-600 leading-relaxed line-clamp-2">
                          {b.keterangan || '-'}
                        </p>
                      </td>
                    )}
                    <td
                      className={`py-3.5 px-3 align-top text-right whitespace-nowrap sticky-col-right border-l border-slate-100 ${
                        disematkan
                          ? 'bg-[#FFFBEB] group-hover:bg-[#FEF3C7]'
                          : 'bg-white group-hover:bg-[#F5F9FF]'
                      }`}
                    >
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
