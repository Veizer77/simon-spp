'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  PinRowButton,
  StickyPinnedDock,
  type StickyPinnedItem,
} from '@/components/PinControls';
import { STATUS_STANDAR_LIST, UKURAN_HALAMAN } from '@/data/constants';
import {
  adalahStatusTuntas,
  adalahTanggalISOValid,
  formatTanggalTeks,
  gayaLencanaStatus,
  hitungLamaHari,
  isoKeDdMmYyyy,
  normalisasiNamaTeks,
  parseInputTanggalFleksibel,
  teksLencanaPosisi,
  urutkanDaftarBerkas,
} from '@/lib/berkas-engine';
import { urutkanDenganPin, usePinDaftar } from '@/lib/pin-store';
import type {
  BerkasRecord,
  DrafPerubahanItem,
  KelolaTab,
  ModeKolom,
  PemetaanStatus,
  SheetsSyncConfigPublic,
  UrutanBerkas,
} from '@/types/simon';

interface KelolaViewProps {
  daftarBerkas: BerkasRecord[];
  drafMap: Record<string, DrafPerubahanItem>;
  sheetsConfig: SheetsSyncConfigPublic;
  tabelPemetaanStatus: PemetaanStatus[];
  kelolaTab: KelolaTab;
  kelolaKataKunci: string;
  kelolaStatus: string;
  kelolaNamaPU: string;
  kelolaNamaPG: string;
  kelolaHalaman: number;
  modeKolomKelola: ModeKolom;
  onKembaliPantau: () => void;
  onSimpanSnapshotManual: () => void;
  onEksporExcelKelola: (filtered: BerkasRecord[]) => void;
  onBukaModalForm: (idBerkas: string | null) => void;
  onBukaVerifikasi: (tab?: 'verifikasi' | 'koneksi') => void;
  onBatalSatuDraf: (idBerkas: string) => void;
  onSetKelolaTab: (tab: KelolaTab) => void;
  onUbahModeKolom: (mode: ModeKolom) => void;
  onUbahKataKunci: (val: string) => void;
  onUbahStatusFilter: (val: string) => void;
  onUbahNamaPUFilter: (val: string) => void;
  onUbahNamaPGFilter: (val: string) => void;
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
      className="w-full min-w-[140px] py-1.5 px-2.5 rounded-lg bg-[#F7F9FC] border border-slate-200 text-xs text-slate-700 focus:outline-none focus:border-brand-blue focus:bg-white"
    />
  );
}

export default function KelolaView({
  daftarBerkas,
  drafMap,
  sheetsConfig,
  tabelPemetaanStatus,
  kelolaTab,
  kelolaKataKunci,
  kelolaStatus,
  kelolaNamaPU,
  kelolaNamaPG,
  kelolaHalaman,
  modeKolomKelola,
  onKembaliPantau,
  onSimpanSnapshotManual,
  onEksporExcelKelola,
  onBukaModalForm,
  onBukaVerifikasi,
  onBatalSatuDraf,
  onSetKelolaTab,
  onUbahModeKolom,
  onUbahKataKunci,
  onUbahStatusFilter,
  onUbahNamaPUFilter,
  onUbahNamaPGFilter,
  onUbahHalaman,
  onQuickUpdatePosisi,
  onQuickUpdateTanggalPosisi,
  onQuickUpdateKeterangan,
  onBukaDatePicker,
  onScrollCloseDatePicker,
  onToast,
}: KelolaViewProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [modeUrutKelola, setModeUrutKelola] = useState<UrutanBerkas>('DEFAULT');
  const { pinnedIds, isPinned, togglePin, clearPins } = usePinDaftar('berkas');

  const ringkasanDraf = useMemo(() => {
    let ubah = 0;
    let tambah = 0;
    let hapus = 0;
    for (const item of Object.values(drafMap)) {
      if (item.aksi === 'UBAH') ubah += 1;
      else if (item.aksi === 'TAMBAH') tambah += 1;
      else if (item.aksi === 'HAPUS') hapus += 1;
    }
    return { ubah, tambah, hapus, total: ubah + tambah + hapus };
  }, [drafMap]);

  // Kumpulkan daftar Nama PU (berkas ukur) & Nama PG yang tercantum di berkas OPNAME
  const jumlahPerPU = new Map<string, number>();
  const jumlahPerPG = new Map<string, number>();
  let jumlahTanpaPU = 0;
  let jumlahTanpaPG = 0;
  daftarBerkas.forEach((b) => {
    const adalahBerkasUkur = Boolean(b.noBerkasUkur || !b.nonUkur);
    const puNorm = normalisasiNamaTeks(b.namaPU || '');
    if (!puNorm) {
      jumlahTanpaPU += 1;
    } else if (adalahBerkasUkur) {
      jumlahPerPU.set(puNorm, (jumlahPerPU.get(puNorm) || 0) + 1);
    }

    const pgNorm = normalisasiNamaTeks(b.namaPG || '');
    if (!pgNorm) {
      jumlahTanpaPG += 1;
    } else {
      jumlahPerPG.set(pgNorm, (jumlahPerPG.get(pgNorm) || 0) + 1);
    }
  });
  const opsiNamaPU = Array.from(jumlahPerPU.entries()).sort((a, b) => a[0].localeCompare(b[0], 'id'));
  const opsiNamaPG = Array.from(jumlahPerPG.entries()).sort((a, b) => a[0].localeCompare(b[0], 'id'));

  const q = kelolaKataKunci.trim().toLowerCase();
  const hasil = daftarBerkas.filter((b) => {
    const cocokCari =
      !q ||
      b.berkas.toLowerCase().includes(q) ||
      String(b.noBerkasUkur || '').toLowerCase().includes(q) ||
      String(b.nonUkur || '').toLowerCase().includes(q) ||
      String(b.nama).toLowerCase().includes(q) ||
      String(b.namaPU || '').toLowerCase().includes(q) ||
      String(b.namaPG || '').toLowerCase().includes(q) ||
      String(b.desa || '').toLowerCase().includes(q) ||
      String(b.kecamatan).toLowerCase().includes(q) ||
      String(b.keterangan || '').toLowerCase().includes(q);

    const cocokStatus = kelolaStatus === 'ALL' || b.statusStandar === kelolaStatus;

    const puNorm = normalisasiNamaTeks(b.namaPU || '');
    const adalahBerkasUkur = Boolean(b.noBerkasUkur || !b.nonUkur);
    const cocokPU =
      kelolaNamaPU === 'ALL'
        ? true
        : kelolaNamaPU === 'TANPA_PU'
        ? !puNorm
        : adalahBerkasUkur && puNorm === kelolaNamaPU;

    const pgNorm = normalisasiNamaTeks(b.namaPG || '');
    const cocokPG =
      kelolaNamaPG === 'ALL'
        ? true
        : kelolaNamaPG === 'TANPA_PG'
        ? !pgNorm
        : pgNorm === kelolaNamaPG;

    let cocokTab = true;
    const hari = hitungLamaHari(b.tanggalPosisiISO);
    if (kelolaTab === 'DRAF') cocokTab = Boolean(drafMap[b.id]);
    else if (kelolaTab === 'AKTIF') cocokTab = !adalahStatusTuntas(b.statusStandar);
    else if (kelolaTab === 'LEBIH_14') {
      cocokTab = hari !== null && hari > 14 && !adalahStatusTuntas(b.statusStandar);
    } else if (kelolaTab === 'JANGGAL') {
      cocokTab = b.tahunJanggal || b.tanggalJanggal || b.berkasGanda;
    }

    return cocokCari && cocokStatus && cocokPU && cocokPG && cocokTab;
  });

  // Ringkasan beban berkas saat filter Nama PU dan/atau Nama PG aktif
  const filterPuAktif = kelolaNamaPU !== 'ALL';
  const filterPgAktif = kelolaNamaPG !== 'ALL';
  const ringkasanPetugas =
    filterPuAktif || filterPgAktif
      ? (() => {
          const basis = daftarBerkas.filter((b) => {
            const puNorm = normalisasiNamaTeks(b.namaPU || '');
            const pgNorm = normalisasiNamaTeks(b.namaPG || '');
            const adalahBerkasUkur = Boolean(b.noBerkasUkur || !b.nonUkur);
            const okPU =
              kelolaNamaPU === 'ALL'
                ? true
                : kelolaNamaPU === 'TANPA_PU'
                ? !puNorm
                : adalahBerkasUkur && puNorm === kelolaNamaPU;
            const okPG =
              kelolaNamaPG === 'ALL'
                ? true
                : kelolaNamaPG === 'TANPA_PG'
                ? !pgNorm
                : pgNorm === kelolaNamaPG;
            return okPU && okPG;
          });
          const belumSetor = basis.filter((b) => !b.tglSetorPUISO).length;
          const belumSelesai = basis.filter((b) => !adalahStatusTuntas(b.statusStandar)).length;
          const selesai = basis.length - belumSelesai;
          return {
            total: basis.length,
            belumSetor,
            belumSelesai,
            selesai,
          };
        })()
      : null;

  const hasilTerurut = urutkanDenganPin(
    urutkanDaftarBerkas(hasil, modeUrutKelola),
    (b) => b.id,
    pinnedIds
  );

  const pinnedDockItems = useMemo<StickyPinnedItem[]>(
    () =>
      hasilTerurut
        .filter((b) => isPinned(b.id))
        .map((b) => ({
          id: b.id,
          judul: `${b.noBerkasUkur || b.nonUkur || b.berkas} — ${b.nama}`,
          subjudul: `${b.desa ? `${b.desa}, ` : ''}Kec. ${b.kecamatan}`,
          badgeText: teksLencanaPosisi(b),
          badgeClass: gayaLencanaStatus(b.statusStandar),
          onClick: () => onBukaModalForm(b.id),
        })),
    [hasilTerurut, isPinned, onBukaModalForm]
  );

  const totalHalaman = Math.max(1, Math.ceil(hasilTerurut.length / UKURAN_HALAMAN));
  const pageSafe = Math.min(Math.max(1, kelolaHalaman), totalHalaman);
  const mulai = (pageSafe - 1) * UKURAN_HALAMAN;
  const selesaiIdx = Math.min(mulai + UKURAN_HALAMAN, hasilTerurut.length);
  const irisan = hasilTerurut.slice(mulai, selesaiIdx);
  const modeOpname = modeKolomKelola === 'opname';

  const posisiAktifSet = new Set<string>();
  tabelPemetaanStatus.forEach((m) => {
    const k = normalisasiNamaTeks(m.kodeExcel);
    if (k && !/^ALIH\s*MEDIA\b/i.test(k)) posisiAktifSet.add(k);
  });
  daftarBerkas.forEach((b) => {
    const pos = normalisasiNamaTeks(b.posisiAsli || '');
    if (pos && !/^ALIH\s*MEDIA\b/i.test(pos)) posisiAktifSet.add(pos);
    const pet = normalisasiNamaTeks(b.petugas || '');
    if (pet && pet !== '-' && !/^ALIH\s*MEDIA\b/i.test(pet)) posisiAktifSet.add(pet);
  });

  const getPosisiOptions = (nilaiSekarang: string) => {
    const setOpsi = new Set(posisiAktifSet);
    const curr = normalisasiNamaTeks(nilaiSekarang || '');
    if (curr) setOpsi.add(curr);
    return Array.from(setOpsi).sort((a, b) => a.localeCompare(b, 'id'));
  };

  const quickTabs: { id: KelolaTab; label: string; badge?: number }[] = [
    { id: 'ALL', label: 'Semua Berkas' },
    { id: 'DRAF', label: 'Menunggu Verifikasi', badge: ringkasanDraf.total },
    { id: 'AKTIF', label: 'Belum Selesai' },
    { id: 'LEBIH_14', label: 'Tertahan > 14 Hari' },
    { id: 'JANGGAL', label: 'Perlu Cek (Janggal / Ganda)' },
  ];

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
          Pengganti Pengisian Manual Sheet OPNAME (15 Kolom Aktif)
        </span>
      </div>

      <section className="bg-white rounded-[20px] p-6 shadow-card space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="text-[18px] font-bold text-slate-900">
                Dashboard Admin — Kelola Berkas OPNAME
              </h2>
              <span
                id="kelola-badge-jumlah"
                className="px-2.5 py-0.5 rounded-full bg-blue-50 text-brand-blue text-xs font-bold tabular-nums"
              >
                {`${hasil.length.toLocaleString('id-ID')} berkas`}
              </span>
            </div>
            <p className="text-[12.5px] text-slate-500 mt-1">
              Struktur 15 kolom aktif mengikuti sheet <code>OPNAME</code> di Excel. Ubah langsung{' '}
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

        {/* Panel Verifikasi & Update Berkas Utama + Koneksi Real-Time Google Sheets */}
        <div
          id="kelola-verifikasi-bar"
          className={`rounded-2xl border px-4 py-3.5 flex flex-col lg:flex-row lg:items-center justify-between gap-3 transition-smooth ${
            ringkasanDraf.total > 0
              ? 'bg-amber-50/85 border-amber-300/90'
              : 'bg-[#F7F9FC] border-slate-200/80'
          }`}
        >
          <div className="flex items-start gap-3 min-w-0">
            <div
              className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                ringkasanDraf.total > 0
                  ? 'bg-amber-500 text-white'
                  : 'bg-emerald-100 text-emerald-700'
              }`}
            >
              {ringkasanDraf.total > 0 ? (
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.2">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
                  />
                </svg>
              ) : (
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.2">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                </svg>
              )}
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                {ringkasanDraf.total > 0 ? (
                  <p className="text-[13px] font-bold text-slate-900">
                    {ringkasanDraf.total.toLocaleString('id-ID')} perubahan menunggu verifikasi ke Berkas Utama
                  </p>
                ) : (
                  <p className="text-[13px] font-bold text-slate-800">
                    Berkas Utama tersinkron — belum ada perubahan draf baru
                  </p>
                )}
                <span
                  className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                    sheetsConfig.configured
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                      : 'bg-white border-slate-200 text-slate-600'
                  }`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      sheetsConfig.configured ? 'bg-emerald-500' : 'bg-slate-400'
                    }`}
                  />
                  {sheetsConfig.configured
                    ? `Google Sheets: ${sheetsConfig.sheetName}`
                    : 'Google Sheets: Belum Terhubung'}
                </span>
              </div>
              <p className="text-[11.5px] text-slate-600 mt-0.5">
                {ringkasanDraf.total > 0 ? (
                  <>
                    Rincian antrean:{' '}
                    {ringkasanDraf.ubah > 0 && (
                      <strong className="text-amber-800">{ringkasanDraf.ubah} diubah</strong>
                    )}
                    {ringkasanDraf.ubah > 0 && (ringkasanDraf.tambah > 0 || ringkasanDraf.hapus > 0)
                      ? ' • '
                      : ''}
                    {ringkasanDraf.tambah > 0 && (
                      <strong className="text-emerald-700">{ringkasanDraf.tambah} berkas baru</strong>
                    )}
                    {ringkasanDraf.tambah > 0 && ringkasanDraf.hapus > 0 ? ' • ' : ''}
                    {ringkasanDraf.hapus > 0 && (
                      <strong className="text-rose-700">{ringkasanDraf.hapus} dihapus</strong>
                    )}
                    . Perubahan belum tayang ke publik sebelum Anda klik tombol Verifikasi.
                  </>
                ) : (
                  'Setiap edit di Kelola Berkas akan masuk antrean draf dulu. Klik Verifikasi untuk memperbarui data publik & Google Sheets OPNAME secara real-time.'
                )}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              id="btn-koneksi-sheets-kelola"
              onClick={() => onBukaVerifikasi('koneksi')}
              className="h-9 px-3.5 rounded-xl bg-white border border-slate-200 hover:border-brand-blue text-xs font-semibold text-slate-700 hover:text-brand-blue transition-smooth"
            >
              {sheetsConfig.configured ? 'Atur / Tarik Google Sheets' : 'Sambungkan Google Sheets'}
            </button>
            <button
              type="button"
              id="btn-verifikasi-berkas-utama"
              onClick={() => onBukaVerifikasi('verifikasi')}
              className={
                ringkasanDraf.total > 0
                  ? 'h-9 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-sm flex items-center gap-1.5 transition-smooth'
                  : 'h-9 px-3.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center gap-1.5 transition-smooth'
              }
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.4">
                <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
              </svg>
              <span>
                {ringkasanDraf.total > 0
                  ? `Verifikasi & Update Berkas Utama (${ringkasanDraf.total})`
                  : 'Verifikasi Berkas Utama'}
              </span>
            </button>
          </div>
        </div>

        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3 pt-1">
          <div className="flex flex-wrap items-center gap-2" id="kelola-quick-tabs">
            {quickTabs.map((t) => {
              const aktif = kelolaTab === t.id;
              const isDrafTab = t.id === 'DRAF';
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => onSetKelolaTab(t.id)}
                  id={`ktab-${t.id}`}
                  className={
                    aktif
                      ? isDrafTab
                        ? 'px-3 py-1.5 rounded-xl text-xs font-bold bg-amber-600 text-white transition-smooth inline-flex items-center gap-1.5'
                        : 'px-3 py-1.5 rounded-xl text-xs font-bold bg-brand-blue text-white transition-smooth inline-flex items-center gap-1.5'
                      : isDrafTab && (t.badge || 0) > 0
                      ? 'px-3 py-1.5 rounded-xl text-xs font-bold bg-amber-50 text-amber-800 border border-amber-300 hover:bg-amber-100 transition-smooth inline-flex items-center gap-1.5'
                      : 'px-3 py-1.5 rounded-xl text-xs font-semibold bg-[#F7F9FC] text-slate-700 border border-slate-200/70 hover:bg-slate-100 transition-smooth inline-flex items-center gap-1.5'
                  }
                >
                  <span>{t.label}</span>
                  {typeof t.badge === 'number' && t.badge > 0 && (
                    <span
                      className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold tabular-nums ${
                        aktif ? 'bg-white/25 text-white' : 'bg-amber-500 text-white'
                      }`}
                    >
                      {t.badge}
                    </span>
                  )}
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
                15 Kolom OPNAME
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
              id="kelola-filter-pu"
              value={kelolaNamaPU}
              onChange={(e) => onUbahNamaPUFilter(e.target.value)}
              aria-label="Filter Berdasarkan Nama PU"
              className="select-clean py-2 px-3 rounded-xl bg-[#F7F9FC] border border-slate-200/70 text-xs leading-4 font-semibold text-slate-700 focus:outline-none focus:border-brand-blue cursor-pointer max-w-[205px]"
            >
              <option value="ALL">Semua Nama PU</option>
              {opsiNamaPU.map(([namaPu, jumlah]) => (
                <option key={namaPu} value={namaPu}>
                  {`${namaPu} (${jumlah.toLocaleString('id-ID')})`}
                </option>
              ))}
              {jumlahTanpaPU > 0 && (
                <option value="TANPA_PU">
                  {`Belum Ada Nama PU (${jumlahTanpaPU.toLocaleString('id-ID')})`}
                </option>
              )}
            </select>

            <select
              id="kelola-filter-pg"
              value={kelolaNamaPG}
              onChange={(e) => onUbahNamaPGFilter(e.target.value)}
              aria-label="Filter Berdasarkan Nama PG"
              className="select-clean py-2 px-3 rounded-xl bg-[#F7F9FC] border border-slate-200/70 text-xs leading-4 font-semibold text-slate-700 focus:outline-none focus:border-brand-blue cursor-pointer max-w-[205px]"
            >
              <option value="ALL">Semua Nama PG</option>
              {opsiNamaPG.map(([namaPg, jumlah]) => (
                <option key={namaPg} value={namaPg}>
                  {`${namaPg} (${jumlah.toLocaleString('id-ID')})`}
                </option>
              ))}
              {jumlahTanpaPG > 0 && (
                <option value="TANPA_PG">
                  {`Belum Ada Nama PG (${jumlahTanpaPG.toLocaleString('id-ID')})`}
                </option>
              )}
            </select>

            <select
              id="kelola-filter-status"
              value={kelolaStatus}
              onChange={(e) => onUbahStatusFilter(e.target.value)}
              aria-label="Filter Status Lembar Kerja"
              className="select-clean py-2 px-3 rounded-xl bg-[#F7F9FC] border border-slate-200/70 text-xs leading-4 font-semibold text-slate-700 focus:outline-none focus:border-brand-blue cursor-pointer"
            >
              <option value="ALL">Semua Status</option>
              {STATUS_STANDAR_LIST.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>

            <select
              id="kelola-urutan"
              value={modeUrutKelola}
              onChange={(e) => setModeUrutKelola(e.target.value as UrutanBerkas)}
              aria-label="Urutkan Lembar Kerja"
              className="select-clean py-2 px-3 rounded-xl bg-[#F7F9FC] border border-slate-200/70 text-xs leading-4 font-semibold text-slate-700 focus:outline-none focus:border-brand-blue cursor-pointer"
            >
              <option value="DEFAULT">Urutan Bawaan</option>
              <option value="TERLAMA_POSISI">Terlama Tertahan</option>
              <option value="TGL_POSISI_TERBARU">Tgl Posisi Terbaru</option>
              <option value="TGL_SPK_TERLAMA">Tgl SPK Terlama</option>
              <option value="NO_BERKAS_ASC">No. Berkas (A–Z)</option>
            </select>
          </div>
        </div>

        {ringkasanPetugas && (
          <div
            id="kelola-ringkasan-pu"
            className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-xl bg-blue-50/70 border border-blue-200/70 text-xs"
          >
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
              {filterPuAktif && (
                <span className="font-bold text-slate-900">
                  {'PU: '}
                  <span className="text-brand-blue">
                    {kelolaNamaPU === 'TANPA_PU' ? 'Belum Ada Nama PU' : kelolaNamaPU}
                  </span>
                </span>
              )}
              {filterPgAktif && (
                <span className="font-bold text-slate-900">
                  {'PG: '}
                  <span className="text-brand-blue">
                    {kelolaNamaPG === 'TANPA_PG' ? 'Belum Ada Nama PG' : kelolaNamaPG}
                  </span>
                </span>
              )}
              <span className="text-slate-600 tabular-nums">
                Total Berkas:{' '}
                <strong className="text-slate-900">
                  {ringkasanPetugas.total.toLocaleString('id-ID')}
                </strong>
              </span>
              <span className="text-slate-600 tabular-nums">
                Belum Setor PU:{' '}
                <strong className="text-amber-700">
                  {ringkasanPetugas.belumSetor.toLocaleString('id-ID')}
                </strong>
              </span>
              <span className="text-slate-600 tabular-nums">
                Belum Selesai:{' '}
                <strong className="text-brand-blue">
                  {ringkasanPetugas.belumSelesai.toLocaleString('id-ID')}
                </strong>
              </span>
              <span className="text-slate-600 tabular-nums">
                Selesai:{' '}
                <strong className="text-emerald-700">
                  {ringkasanPetugas.selesai.toLocaleString('id-ID')}
                </strong>
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                onUbahNamaPUFilter('ALL');
                onUbahNamaPGFilter('ALL');
              }}
              className="px-2.5 py-1 rounded-lg bg-white hover:bg-slate-50 border border-blue-200 text-[11.5px] font-semibold text-slate-700 transition-smooth"
            >
              Reset Filter PU / PG
            </button>
          </div>
        )}

        <StickyPinnedDock
          id="kelola-sticky-pinned"
          items={pinnedDockItems}
          judul="Berkas Disematkan"
          variant="sticky-page"
          onUnpin={togglePin}
          onClearAll={clearPins}
        />

        <div
          ref={scrollRef}
          id="kelola-table-scroll"
          onScroll={onScrollCloseDatePicker}
          className="overflow-auto max-h-[68vh] sm:max-h-[72vh] border border-slate-200/80 rounded-2xl bg-white"
        >
          <table className="w-full text-left border-collapse table-freeze-header">
            <thead id="thead-kelola">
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
                    Posisi (Ubah Cepat)
                  </th>
                  <th scope="col" className="py-3 px-3 align-middle border-b border-slate-200">
                    TANGGAL POSISI
                  </th>
                  <th scope="col" className="py-3 px-3 align-middle border-b border-slate-200">
                    KETERANGAN
                  </th>
                  <th
                    scope="col"
                    className="py-3 px-3 align-middle sticky-col-right bg-[#F7F9FC] border-l border-b border-slate-200 text-right"
                  >
                    Aksi
                  </th>
                </tr>
              ) : (
                <tr className="bg-[#F7F9FC] text-[11px] font-bold uppercase tracking-wider text-slate-500 whitespace-nowrap">
                  <th
                    scope="col"
                    className="py-3 px-3 min-w-[126px] align-middle border-b border-r border-slate-200 text-slate-600"
                  >
                    No. Berkas
                  </th>
                  <th scope="col" className="py-3 px-3 align-middle border-b border-slate-200">
                    NAMA PEMOHON &amp; WILAYAH
                  </th>
                  <th scope="col" className="py-3 px-3 align-middle border-b border-slate-200">
                    JENIS PERMOHONAN &amp; PETUGAS
                  </th>
                  <th scope="col" className="py-3 px-3 align-middle border-b border-slate-200">
                    Posisi (Ubah Cepat)
                  </th>
                  <th scope="col" className="py-3 px-3 align-middle border-b border-slate-200">
                    TANGGAL POSISI
                  </th>
                  <th scope="col" className="py-3 px-3 align-middle border-b border-slate-200">
                    KETERANGAN
                  </th>
                  <th
                    scope="col"
                    className="py-3 px-3 align-middle sticky-col-right bg-[#F7F9FC] border-l border-b border-slate-200 text-right"
                  >
                    Aksi
                  </th>
                </tr>
              )}
            </thead>
            <tbody id="tbody-kelola" className="divide-y divide-slate-100 text-[12.5px] text-slate-800">
              {hasil.length === 0 ? (
                <tr>
                  <td
                    colSpan={modeOpname ? 16 : 7}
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

                  const noBerkasTampil = b.noBerkasUkur || b.nonUkur || b.berkas;
                  const disematkan = isPinned(b.id);
                  const drafItem = drafMap[b.id];
                  const rowBgClass = drafItem
                    ? drafItem.aksi === 'TAMBAH'
                      ? 'bg-emerald-50/60 hover:bg-emerald-100/50'
                      : drafItem.aksi === 'HAPUS'
                      ? 'bg-rose-50/70 hover:bg-rose-100/60 opacity-75'
                      : 'bg-amber-50/65 hover:bg-amber-100/55'
                    : disematkan
                    ? 'bg-amber-50/75 hover:bg-amber-100/60'
                    : 'hover:bg-blue-50/25';
                  const stickyBgClass = drafItem
                    ? drafItem.aksi === 'TAMBAH'
                      ? 'bg-[#F0FDF4] group-hover:bg-[#DCFCE7]'
                      : drafItem.aksi === 'HAPUS'
                      ? 'bg-[#FFF1F2] group-hover:bg-[#FFE4E6]'
                      : 'bg-[#FFFBEB] group-hover:bg-[#FEF3C7]'
                    : disematkan
                    ? 'bg-[#FFFBEB] group-hover:bg-[#FEF3C7]'
                    : 'bg-white group-hover:bg-[#F7FAFF]';

                  const lencanaDraf = drafItem ? (
                    <div className="mt-1 flex items-center gap-1.5">
                      <span
                        className={`inline-block px-1.5 py-0.5 rounded text-[9.5px] font-bold border ${
                          drafItem.aksi === 'TAMBAH'
                            ? 'bg-emerald-100 text-emerald-800 border-emerald-200'
                            : drafItem.aksi === 'HAPUS'
                            ? 'bg-rose-100 text-rose-800 border-rose-200'
                            : 'bg-amber-100 text-amber-800 border-amber-300'
                        }`}
                      >
                        {drafItem.aksi === 'TAMBAH'
                          ? 'Draf Baru'
                          : drafItem.aksi === 'HAPUS'
                          ? 'Akan Dihapus'
                          : 'Draf Diubah'}
                      </span>
                      <button
                        type="button"
                        onClick={() => onBatalSatuDraf(b.id)}
                        className="text-[10px] font-semibold text-slate-500 hover:text-rose-600 underline"
                      >
                        Batal
                      </button>
                    </div>
                  ) : null;

                  if (modeOpname) {
                    return (
                      <tr
                        key={b.id}
                        data-pinned-row={disematkan ? 'true' : undefined}
                        className={`group transition-smooth ${rowBgClass}`}
                      >
                        <td
                          className={`py-2.5 px-3 min-w-[156px] sticky-col-left border-r border-slate-100 font-bold ${stickyBgClass} ${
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
                            <span className={drafItem?.aksi === 'HAPUS' ? 'line-through' : ''}>
                              {noBerkasTampil}
                            </span>
                            {b.tahunJanggal && (
                              <span
                                className="text-[10px] text-amber-600 font-bold"
                                title="Tahun Janggal"
                              >
                                ●
                              </span>
                            )}
                          </div>
                          {lencanaDraf}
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
                        <td
                          className={`py-2.5 px-3 sticky-col-right border-l border-slate-100 text-right whitespace-nowrap ${stickyBgClass}`}
                        >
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
                    <tr
                      key={b.id}
                      data-pinned-row={disematkan ? 'true' : undefined}
                      className={`group transition-smooth ${rowBgClass}`}
                    >
                      <td
                        className={`py-3 px-3 align-top font-bold ${
                          b.tahunJanggal ? 'text-amber-700' : 'text-slate-900'
                        } tabular-nums whitespace-nowrap border-r border-slate-100`}
                      >
                        <div className="flex items-center gap-1.5">
                          <PinRowButton
                            pinned={disematkan}
                            itemKey={b.id}
                            label={noBerkasTampil}
                            size="xs"
                            onToggle={() => togglePin(b.id)}
                          />
                          <span className={drafItem?.aksi === 'HAPUS' ? 'line-through' : ''}>
                            {noBerkasTampil}
                          </span>
                          {b.tahunJanggal && (
                            <span
                              className="text-[10px] text-amber-600 font-bold"
                              title="Tahun Janggal"
                            >
                              ●
                            </span>
                          )}
                        </div>
                        {lencanaDraf}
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
                      <td
                        className={`py-3 px-3 align-top sticky-col-right border-l border-slate-100 text-right whitespace-nowrap ${stickyBgClass}`}
                      >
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
