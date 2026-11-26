'use client';

import React, { useEffect, useRef, useState } from 'react';
import { MASTER_POSISI, UKURAN_HALAMAN } from '@/data/constants';
import {
  adalahStatusTuntas,
  adalahTanggalISOValid,
  formatTanggalTeks,
  gayaLencanaStatus,
  hitungLamaHari,
  isoKeDdMmYyyy,
  normalisasiNamaTeks,
  parseInputTanggalFleksibel,
} from '@/lib/berkas-engine';
import type { BerkasRecord, KelolaTab, ModeKolom, PemetaanStatus } from '@/types/simon';

interface KelolaViewProps {
  daftarBerkas: BerkasRecord[];
  tabelPemetaanStatus: PemetaanStatus[];
  kelolaTab: KelolaTab;
  kelolaKataKunci: string;
  kelolaStatus: string;
  kelolaHalaman: number;
  modeKolomKelola: ModeKolom;
  onKembaliPantau: () => void;
  onSimpanSnapshotManual: () => void;
  onEksporExcelKelola: (filtered: BerkasRecord[]) => void;
  onBukaModalForm: (idBerkas: string | null) => void;
  onSetKelolaTab: (tab: KelolaTab) => void;
  onUbahModeKolom: (mode: ModeKolom) => void;
  onUbahKataKunci: (val: string) => void;
  onUbahStatusFilter: (val: string) => void;
  onUbahHalaman: (delta: number) => void;
  onQuickUpdatePosisi: (idBerkas: string, posisiBaru: string) => void;
  onQuickUpdateTanggalPosisi: (idBerkas: string, iso: string) => void;
  onQuickUpdateKeterangan: (idBerkas: string, ket: string) => void;
  onBukaDatePicker: (
    anchorEl: HTMLElement,
    adalahToggle: boolean,
    presetIso: string,
    onCommit: (iso: string) => void
  ) => void;
  onScrollCloseDatePicker: () => void;
  onToast: (msg: string) => void;
}

function renderSelTanggalTeks(val: string | null | undefined) {
  if (!val) return <span className="text-slate-300">-</span>;
  if (adalahTanggalISOValid(val)) {
    return <span className="tabular-nums whitespace-nowrap">{formatTanggalTeks(val)}</span>;
  }
  return <span className="text-orange-600 font-semibold whitespace-nowrap">{val}</span>;
}

function KelolaDateControl({
  tglVal,
  onCommit,
  onBukaDatePicker,
  onToast,
}: {
  tglVal: string;
  onCommit: (iso: string) => void;
  onBukaDatePicker: (
    anchorEl: HTMLElement,
    adalahToggle: boolean,
    presetIso: string,
    onCommit: (iso: string) => void
  ) => void;
  onToast: (msg: string) => void;
}) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const [draft, setDraft] = useState<string>(tglVal ? isoKeDdMmYyyy(tglVal) : '');

  useEffect(() => {
    setDraft(tglVal ? isoKeDdMmYyyy(tglVal) : '');
  }, [tglVal]);

  const commitDraft = () => {
    const txt = draft.trim();
    if (!txt) {
      if (tglVal !== '') onCommit('');
      return;
    }
    const iso = parseInputTanggalFleksibel(txt);
    if (iso) {
      setDraft(isoKeDdMmYyyy(iso));
      onCommit(iso);
    } else {
      setDraft(tglVal ? isoKeDdMmYyyy(tglVal) : '');
      onToast('Format tanggal gunakan dd/mm/yyyy atau pilih lewat kalender.');
    }
  };

  return (
    <div
      ref={wrapRef}
      className="dp-field-wrap relative inline-flex items-center w-[134px] h-8 rounded-lg bg-[#F7F9FC] border border-slate-200 focus-within:border-brand-blue focus-within:bg-white overflow-hidden transition-smooth"
    >
      <input
        type="text"
        inputMode="numeric"
        value={draft}
        placeholder="dd/mm/yyyy"
        onChange={(e) => setDraft(e.target.value)}
        onBlur={commitDraft}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            commitDraft();
          }
        }}
        onClick={() => {
          if (wrapRef.current) onBukaDatePicker(wrapRef.current, false, tglVal, onCommit);
        }}
        className="w-full h-full pl-2.5 pr-1 bg-transparent text-xs font-semibold text-slate-800 placeholder-slate-400 focus:outline-none tabular-nums"
      />
      <button
        type="button"
        onClick={() => {
          if (wrapRef.current) onBukaDatePicker(wrapRef.current, true, tglVal, onCommit);
        }}
        aria-label="Pilih Tanggal Posisi"
        title="Pilih Tanggal, Bulan & Tahun"
        className="h-full px-2 text-brand-blue hover:bg-blue-50 flex items-center justify-center shrink-0 transition-smooth"
      >
        <svg
          className="w-3.5 h-3.5"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth="2"
        >
          <rect x="3" y="4" width="18" height="18" rx="2.5" />
          <path strokeLinecap="round" d="M16 2v4M8 2v4M3 10h18" />
        </svg>
      </button>
    </div>
  );
}

function KelolaKeteranganInput({
  value,
  onCommit,
}: {
  value: string;
  onCommit: (val: string) => void;
}) {
  const [draft, setDraft] = useState<string>(value);

  useEffect(() => {
    setDraft(value);
  }, [value]);

  const handleSave = () => {
    if (draft.trim() !== value.trim()) {
      onCommit(draft);
    }
  };

  return (
    <input
      type="text"
      value={draft}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={handleSave}
      onKeyDown={(e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          handleSave();
        }
      }}
      placeholder="Tambah keterangan..."
      className="w-full min-w-[180px] py-1.5 px-2.5 rounded-lg bg-[#F7F9FC] border border-slate-200 text-xs text-slate-700 focus:outline-none focus:border-brand-blue focus:bg-white"
    />
  );
}

export default function KelolaView({
  daftarBerkas,
  tabelPemetaanStatus,
  kelolaTab,
  kelolaKataKunci,
  kelolaStatus,
  kelolaHalaman,
  modeKolomKelola,
  onKembaliPantau,
  onSimpanSnapshotManual,
  onEksporExcelKelola,
  onBukaModalForm,
  onSetKelolaTab,
  onUbahModeKolom,
  onUbahKataKunci,
  onUbahStatusFilter,
  onUbahHalaman,
  onQuickUpdatePosisi,
  onQuickUpdateTanggalPosisi,
  onQuickUpdateKeterangan,
  onBukaDatePicker,
  onScrollCloseDatePicker,
  onToast,
}: KelolaViewProps) {
  const scrollRef = useRef<HTMLDivElement>(null);

  const q = kelolaKataKunci.trim().toLowerCase();
  const hasil = daftarBerkas.filter((b) => {
    const cocokCari =
      !q ||
      b.berkas.toLowerCase().includes(q) ||
      String(b.noBerkasUkur || '').toLowerCase().includes(q) ||
      String(b.nonUkur || '').toLowerCase().includes(q) ||
      String(b.nama).toLowerCase().includes(q) ||
      String(b.desa || '').toLowerCase().includes(q) ||
      String(b.kecamatan).toLowerCase().includes(q) ||
      String(b.keterangan || '').toLowerCase().includes(q);

    const cocokStatus = kelolaStatus === 'ALL' || b.statusStandar === kelolaStatus;

    let cocokTab = true;
    const hari = hitungLamaHari(b.tanggalPosisiISO);
    if (kelolaTab === 'AKTIF') cocokTab = !adalahStatusTuntas(b.statusStandar);
    else if (kelolaTab === 'LEBIH_14') {
      cocokTab = hari !== null && hari > 14 && !adalahStatusTuntas(b.statusStandar);
    } else if (kelolaTab === 'JANGGAL') {
      cocokTab = b.tahunJanggal || b.tanggalJanggal || b.berkasGanda;
    }

    return cocokCari && cocokStatus && cocokTab;
  });

  const totalHalaman = Math.max(1, Math.ceil(hasil.length / UKURAN_HALAMAN));
  const pageSafe = Math.min(Math.max(1, kelolaHalaman), totalHalaman);
  const mulai = (pageSafe - 1) * UKURAN_HALAMAN;
  const selesaiIdx = Math.min(mulai + UKURAN_HALAMAN, hasil.length);
  const irisan = hasil.slice(mulai, selesaiIdx);
  const modeOpname = modeKolomKelola === 'opname';

  const getPosisiOptions = (nilaiSekarang: string) => {
    const setOpsi = new Set(MASTER_POSISI);
    tabelPemetaanStatus.forEach((m) => setOpsi.add(m.kodeExcel));
    if (nilaiSekarang) setOpsi.add(normalisasiNamaTeks(nilaiSekarang));
    return Array.from(setOpsi).sort();
  };

  const quickTabs: { id: KelolaTab; label: string }[] = [
    { id: 'ALL', label: 'Semua Berkas' },
    { id: 'AKTIF', label: 'Belum Selesai' },
    { id: 'LEBIH_14', label: 'Tertahan > 14 Hari' },
    { id: 'JANGGAL', label: 'Perlu Cek (Janggal / Ganda)' },
  ];

  const handleModeChange = (mode: ModeKolom) => {
    if (scrollRef.current) scrollRef.current.scrollLeft = 0;
    onUbahModeKolom(mode);
  };

  const handlePageDelta = (delta: number) => {
    if (scrollRef.current) scrollRef.current.scrollLeft = 0;
    onUbahHalaman(delta);
  };

  return (
    <div id="view-kelola" className="space-y-4">
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={onKembaliPantau}
          className="text-[13px] font-semibold text-brand-blue hover:underline flex items-center gap-1.5"
        >
          <span>← Kembali ke Pantau Berkas</span>
        </button>
        <span className="text-xs font-medium text-slate-500">
          Pengganti Pengisian Manual Sheet OPNAME (17 Kolom Aktif)
        </span>
      </div>

      <section className="bg-white rounded-[20px] p-6 shadow-card space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="text-[18px] font-bold text-slate-900">
                Lembar Kerja SPP — Input &amp; Update Berkas OPNAME
              </h2>
              <span
                id="kelola-badge-jumlah"
                className="px-2.5 py-0.5 rounded-full bg-blue-50 text-brand-blue text-xs font-bold tabular-nums"
              >
                {`${hasil.length.toLocaleString('id-ID')} berkas`}
              </span>
            </div>
            <p className="text-[12.5px] text-slate-500 mt-1">
              Struktur 17 kolom aktif mengikuti sheet <code>OPNAME</code> di Excel. Ubah langsung{' '}
              <strong>Posisi</strong>, <strong>Tgl Posisi</strong>, atau{' '}
              <strong>Keterangan</strong> di baris tabel, atau klik <strong>Edit</strong> /{' '}
              <strong>+ Tambah Berkas Baru</strong>.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onSimpanSnapshotManual}
              className="h-10 px-3.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 transition-smooth"
            >
              Simpan Cadangan Versi
            </button>
            <button
              type="button"
              onClick={() => onEksporExcelKelola(hasil)}
              className="h-10 px-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition-smooth"
            >
              Ekspor Excel OPNAME (.xlsx)
            </button>
            <button
              type="button"
              onClick={() => onBukaModalForm(null)}
              className="h-10 px-4 rounded-xl bg-brand-blue hover:bg-brand-blueDark text-white text-xs font-bold shadow-blue-glow flex items-center gap-1.5 transition-smooth"
            >
              <span>+ Tambah Berkas Baru</span>
            </button>
          </div>
        </div>

        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3 pt-1">
          <div className="flex flex-wrap items-center gap-2" id="kelola-quick-tabs">
            {quickTabs.map((t) => {
              const aktif = kelolaTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => onSetKelolaTab(t.id)}
                  id={`ktab-${t.id}`}
                  className={
                    aktif
                      ? 'px-3 py-1.5 rounded-xl text-xs font-bold bg-brand-blue text-white transition-smooth'
                      : 'px-3 py-1.5 rounded-xl text-xs font-semibold bg-[#F7F9FC] text-slate-700 border border-slate-200/70 hover:bg-slate-100 transition-smooth'
                  }
                >
                  {t.label}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="inline-flex rounded-xl bg-[#F7F9FC] p-1 border border-slate-200/80">
              <button
                type="button"
                id="btn-kmode-opname"
                onClick={() => handleModeChange('opname')}
                className={
                  modeKolomKelola === 'opname'
                    ? 'px-3 py-1.5 rounded-lg text-xs font-bold bg-white text-brand-blue shadow-2xs transition-smooth'
                    : 'px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-600 hover:text-slate-900 transition-smooth'
                }
              >
                17 Kolom OPNAME
              </button>
              <button
                type="button"
                id="btn-kmode-ringkas"
                onClick={() => handleModeChange('ringkas')}
                className={
                  modeKolomKelola === 'ringkas'
                    ? 'px-3 py-1.5 rounded-lg text-xs font-bold bg-white text-brand-blue shadow-2xs transition-smooth'
                    : 'px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-600 hover:text-slate-900 transition-smooth'
                }
              >
                Ringkas
              </button>
            </div>

            <div className="relative flex items-center w-full sm:w-64 h-10 bg-[#F7F9FC] rounded-xl px-3 border border-slate-200/70 focus-within:border-brand-blue focus-within:bg-white transition-smooth">
              <svg
                className="w-4 h-4 text-slate-400 mr-2 shrink-0"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth="2"
              >
                <circle cx="11" cy="11" r="7" />
                <path strokeLinecap="round" d="M20 20l-3.5-3.5" />
              </svg>
              <input
                id="kelola-search-input"
                type="text"
                value={kelolaKataKunci}
                onChange={(e) => onUbahKataKunci(e.target.value)}
                placeholder="Cari no berkas, nama, desa..."
                className="w-full bg-transparent text-xs text-slate-700 placeholder-slate-400 focus:outline-none"
              />
            </div>

            <select
              id="kelola-filter-status"
              value={kelolaStatus}
              onChange={(e) => onUbahStatusFilter(e.target.value)}
              aria-label="Filter Status Lembar Kerja"
              className="select-clean py-2 px-3 rounded-xl bg-[#F7F9FC] border border-slate-200/70 text-xs leading-4 font-semibold text-slate-700 focus:outline-none focus:border-brand-blue cursor-pointer"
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
        </div>

        <div
          ref={scrollRef}
          id="kelola-table-scroll"
          onScroll={onScrollCloseDatePicker}
          className="overflow-x-auto border border-slate-200/80 rounded-2xl"
        >
          <table className="w-full text-left border-collapse">
            <thead id="thead-kelola">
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
                      Posisi (Ubah Cepat)
                    </th>
                    <th
                      rowSpan={2}
                      scope="col"
                      className="py-3 px-3 align-middle border-b border-slate-200"
                    >
                      TANGGAL POSISI
                    </th>
                    <th
                      rowSpan={2}
                      scope="col"
                      className="py-3 px-3 align-middle border-b border-slate-200"
                    >
                      KETERANGAN
                    </th>
                    <th
                      rowSpan={2}
                      scope="col"
                      className="py-3 px-3 align-middle sticky-col-right bg-[#F7F9FC] border-l border-b border-slate-200 text-right"
                    >
                      Aksi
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
                  <tr className="bg-[#F7F9FC] text-[11px] font-bold uppercase tracking-wider text-slate-500 whitespace-nowrap">
                    <th
                      rowSpan={2}
                      scope="col"
                      className="py-3 px-3 align-middle border-b border-slate-200"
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
                      NAMA PEMOHON &amp; WILAYAH
                    </th>
                    <th
                      rowSpan={2}
                      scope="col"
                      className="py-3 px-3 align-middle border-b border-slate-200"
                    >
                      JENIS PERMOHONAN &amp; PETUGAS
                    </th>
                    <th
                      rowSpan={2}
                      scope="col"
                      className="py-3 px-3 align-middle border-b border-slate-200"
                    >
                      Posisi (Ubah Cepat)
                    </th>
                    <th
                      rowSpan={2}
                      scope="col"
                      className="py-3 px-3 align-middle border-b border-slate-200"
                    >
                      TANGGAL POSISI
                    </th>
                    <th
                      rowSpan={2}
                      scope="col"
                      className="py-3 px-3 align-middle border-b border-slate-200"
                    >
                      KETERANGAN
                    </th>
                    <th
                      rowSpan={2}
                      scope="col"
                      className="py-3 px-3 align-middle border-b border-slate-200 text-right"
                    >
                      Aksi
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
              )}
            </thead>
            <tbody id="tbody-kelola" className="divide-y divide-slate-100 text-[12.5px] text-slate-800">
              {hasil.length === 0 ? (
                <tr>
                  <td
                    colSpan={modeOpname ? 18 : 9}
                    className="py-10 text-center text-slate-500 font-medium"
                  >
                    Tidak ada berkas yang cocok. Gunakan tombol{' '}
                    <strong>+ Tambah Berkas Baru</strong> untuk menginput berkas baru.
                  </td>
                </tr>
              ) : (
                irisan.map((b) => {
                  const badgeClass = gayaLencanaStatus(b.statusStandar);
                  const tglVal = adalahTanggalISOValid(b.tanggalPosisiISO)
                    ? b.tanggalPosisiISO
                    : '';
                  const normNow = normalisasiNamaTeks(b.posisiAsli);
                  const opsiPosisi = getPosisiOptions(b.posisiAsli);

                  const kontrolPosisi = (
                    <div className="space-y-1 min-w-[155px]">
                      <select
                        value={normNow}
                        onChange={(e) => onQuickUpdatePosisi(b.id, e.target.value)}
                        className="select-clean w-full py-1.5 px-2.5 rounded-lg bg-[#F7F9FC] border border-slate-200 text-xs font-bold text-slate-800 focus:outline-none focus:border-brand-blue cursor-pointer"
                      >
                        <option value="">(Kosong)</option>
                        {opsiPosisi.map((p) => (
                          <option key={p} value={normalisasiNamaTeks(p)}>
                            {p}
                          </option>
                        ))}
                      </select>
                      <span
                        className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold border ${badgeClass}`}
                      >
                        {b.statusStandar}
                      </span>
                    </div>
                  );

                  const kontrolTgl = (
                    <KelolaDateControl
                      tglVal={tglVal}
                      onCommit={(iso) => onQuickUpdateTanggalPosisi(b.id, iso)}
                      onBukaDatePicker={onBukaDatePicker}
                      onToast={onToast}
                    />
                  );

                  const kontrolKet = (
                    <KelolaKeteranganInput
                      value={b.keterangan || ''}
                      onCommit={(ket) => onQuickUpdateKeterangan(b.id, ket)}
                    />
                  );

                  if (modeOpname) {
                    return (
                      <tr key={b.id} className="group hover:bg-blue-50/25 transition-smooth">
                        <td
                          className={`py-2.5 px-3 sticky-col-left bg-white group-hover:bg-[#F7FAFF] border-r border-slate-100 font-bold ${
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
                        <td className="py-2.5 px-3 text-center tabular-nums whitespace-nowrap text-slate-700 border-r border-slate-100">
                          {b.noBerkasUkur || ''}
                        </td>
                        <td className="py-2.5 px-3 text-center tabular-nums whitespace-nowrap text-slate-700 border-r border-slate-100">
                          {b.nonUkur || ''}
                        </td>
                        <td className="py-2.5 px-3 font-semibold text-slate-900 min-w-[180px]">
                          {b.nama}
                        </td>
                        <td className="py-2.5 px-3 whitespace-nowrap">{b.desa || '-'}</td>
                        <td className="py-2.5 px-3 whitespace-nowrap">{b.kecamatan}</td>
                        <td className="py-2.5 px-3 min-w-[190px] max-w-xs">
                          <span className="line-clamp-2">{b.permohonan}</span>
                        </td>
                        <td className="py-2.5 px-3 whitespace-nowrap">{b.namaPU || '-'}</td>
                        <td className="py-2.5 px-3">{renderSelTanggalTeks(b.tglSPKISO)}</td>
                        <td className="py-2.5 px-3">{renderSelTanggalTeks(b.tglSetorPUISO)}</td>
                        <td className="py-2.5 px-3 whitespace-nowrap">{b.namaPG || '-'}</td>
                        <td className="py-2.5 px-3">{renderSelTanggalTeks(b.korsubTematikISO)}</td>
                        <td className="py-2.5 px-3">{renderSelTanggalTeks(b.korsubSurveiISO)}</td>
                        <td className="py-2.5 px-3">{renderSelTanggalTeks(b.kasiISO)}</td>
                        <td className="py-2.5 px-3 align-top">{kontrolPosisi}</td>
                        <td className="py-2.5 px-3 align-top">{kontrolTgl}</td>
                        <td className="py-2.5 px-3 align-top">{kontrolKet}</td>
                        <td className="py-2.5 px-3 sticky-col-right bg-white group-hover:bg-[#F7FAFF] border-l border-slate-100 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => onBukaModalForm(b.id)}
                            className="px-3 py-1.5 rounded-lg bg-blue-50 hover:bg-brand-blue text-brand-blue hover:text-white text-xs font-bold transition-smooth"
                          >
                            Edit
                          </button>
                        </td>
                      </tr>
                    );
                  }

                  return (
                    <tr key={b.id} className="hover:bg-blue-50/25 transition-smooth">
                      <td className="py-3 px-3 font-bold text-slate-900 tabular-nums whitespace-nowrap align-top">
                        {b.berkas}
                      </td>
                      <td className="py-3 px-3 align-top text-center tabular-nums whitespace-nowrap text-slate-700 border-x border-slate-100">
                        {b.noBerkasUkur || ''}
                      </td>
                      <td className="py-3 px-3 align-top text-center tabular-nums whitespace-nowrap text-slate-700 border-r border-slate-100">
                        {b.nonUkur || ''}
                      </td>
                      <td className="py-3 px-3 align-top">
                        <div className="font-bold text-slate-900">{b.nama}</div>
                        <div className="text-[11px] text-slate-500 mt-0.5">
                          {`${b.desa ? `${b.desa}, ` : ''}Kec. ${b.kecamatan}`}
                        </div>
                      </td>
                      <td className="py-3 px-3 align-top max-w-xs">
                        <div className="font-medium text-slate-800 line-clamp-2">
                          {b.permohonan}
                        </div>
                        <div className="text-[11px] text-slate-500 mt-0.5">
                          {`PU: ${b.namaPU || '-'} • PG: ${b.namaPG || '-'}`}
                        </div>
                      </td>
                      <td className="py-3 px-3 align-top">{kontrolPosisi}</td>
                      <td className="py-3 px-3 align-top">{kontrolTgl}</td>
                      <td className="py-3 px-3 align-top">{kontrolKet}</td>
                      <td className="py-3 px-3 align-top text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => onBukaModalForm(b.id)}
                          className="px-3 py-1.5 rounded-lg bg-blue-50 hover:bg-brand-blue text-brand-blue hover:text-white text-xs font-bold transition-smooth"
                        >
                          Edit Lengkap
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {hasil.length > UKURAN_HALAMAN && (
          <div
            id="kelola-pagination-bar"
            className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1 text-xs text-slate-600"
          >
            <p id="kelola-pagination-info" className="font-medium tabular-nums">
              {`Menampilkan ${(mulai + 1).toLocaleString('id-ID')}–${selesaiIdx.toLocaleString(
                'id-ID'
              )} dari ${hasil.length.toLocaleString('id-ID')} berkas`}
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                id="btn-kelola-prev"
                onClick={() => handlePageDelta(-1)}
                disabled={pageSafe <= 1}
                className="px-3.5 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 font-semibold disabled:opacity-40 disabled:cursor-not-allowed transition-smooth"
              >
                ← Sebelumnya
              </button>
              <span
                id="kelola-page-label"
                className="px-3 py-1.5 rounded-lg bg-[#F7F9FC] font-bold text-slate-800 tabular-nums"
              >
                {`${pageSafe} / ${totalHalaman}`}
              </span>
              <button
                type="button"
                id="btn-kelola-next"
                onClick={() => handlePageDelta(1)}
                disabled={pageSafe >= totalHalaman}
                className="px-3.5 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 font-semibold disabled:opacity-40 disabled:cursor-not-allowed transition-smooth"
              >
                Berikutnya →
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
