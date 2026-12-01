'use client';

import React, { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAppShell, type ShellMeta } from '@/components/AppShell';
import BerkasFormModal from '@/components/BerkasFormModal';
import KelolaView from '@/components/KelolaView';
import SimonDatePicker, { type DatePickerState } from '@/components/SimonDatePicker';
import VerifikasiModal from '@/components/VerifikasiModal';
import {
  DEFAULT_NAMA_PETUGAS,
  DEFAULT_PEMETAAN_STATUS,
  DEFAULT_PETUGAS_DIKENAL,
  MASTER_KECAMATAN,
  MASTER_NAMA_PG,
  MASTER_NAMA_PU,
  MASTER_PERMOHONAN,
  MASTER_POSISI,
} from '@/data/constants';
import {
  adalahTanggalISOValid,
  analisisMatrixSheet,
  eksporKeExcelOpname,
  evaluasiBerkasDenganAturan,
  formatTanggalTeks,
  hitungStatistikData,
  normalisasiNamaTeks,
  tanggalHariIniISO,
} from '@/lib/berkas-engine';
import {
  berkasKePayloadSheets,
  gabungkanDaftarDenganDraf,
  hitungDiffBerkas,
  STORAGE_DRAF_KEY,
} from '@/lib/verifikasi-engine';
import type {
  AliasPetugas,
  BerkasRecord,
  DrafPerubahanItem,
  KelolaTab,
  ModeKolom,
  PemetaanStatus,
  RiwayatUnggahanItem,
  SheetsSyncConfigPublic,
  SheetsSyncPullResult,
  SheetsSyncPushResult,
  SheetsSyncTestResult,
  StatistikData,
} from '@/types/simon';

const EMPTY_STATS: StatistikData = {
  total: 0,
  perStatus: {},
  ganda: 0,
  janggal: 0,
  lebih14: 0,
  tidakDiUnggahan: 0,
};

const DEFAULT_SHEETS_CONFIG: SheetsSyncConfigPublic = {
  configured: false,
  webAppUrl: '',
  sheetName: 'OPNAME',
  hasToken: false,
  tokenPreview: '',
  managedByEnv: false,
  lastSyncAt: null,
  lastSyncSummary: null,
};

function KelolaContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { showToast, setShellMeta, registerTambahBerkas } = useAppShell();
  const datePickerAnchorRef = useRef<HTMLElement | null>(null);
  const versiAktifRef = useRef<Omit<RiwayatUnggahanItem, 'daftarBerkasSnapshot'> | undefined>(
    undefined
  );

  const [daftarBerkas, setDaftarBerkas] = useState<BerkasRecord[]>([]);
  const [tabelPemetaanStatus, setTabelPemetaanStatus] = useState<PemetaanStatus[]>(
    DEFAULT_PEMETAAN_STATUS
  );
  const [tabelNamaPetugas, setTabelNamaPetugas] = useState<AliasPetugas[]>(
    DEFAULT_NAMA_PETUGAS
  );
  const [petugasDikenal, setPetugasDikenal] = useState<string[]>(
    DEFAULT_PETUGAS_DIKENAL
  );
  const [loading, setLoading] = useState(true);

  const [drafPerubahan, setDrafPerubahan] = useState<Record<string, DrafPerubahanItem>>({});
  const [drafLoaded, setDrafLoaded] = useState(false);
  const [verifikasiModalOpen, setVerifikasiModalOpen] = useState(false);
  const [verifikasiModalTab, setVerifikasiModalTab] = useState<'verifikasi' | 'koneksi'>('verifikasi');
  const [sedangVerifikasi, setSedangVerifikasi] = useState(false);
  const [hasilVerifikasiTerakhir, setHasilVerifikasiTerakhir] = useState<{
    waktu: string;
    totalBerkas: number;
    webTersimpan: boolean;
    sheetsResult?: SheetsSyncPushResult | null;
  } | null>(null);
  const [sheetsConfig, setSheetsConfig] = useState<SheetsSyncConfigPublic>(DEFAULT_SHEETS_CONFIG);

  const [modeKolomKelola, setModeKolomKelola] = useState<ModeKolom>('opname');
  const [kelolaTab, setKelolaTab] = useState<KelolaTab>('ALL');
  const [kelolaKataKunci, setKelolaKataKunci] = useState('');
  const [kelolaStatus, setKelolaStatus] = useState('ALL');
  const [kelolaNamaPU, setKelolaNamaPU] = useState('ALL');
  const [kelolaNamaPG, setKelolaNamaPG] = useState('ALL');
  const [kelolaHalaman, setKelolaHalaman] = useState(1);

  const [formModalOpen, setFormModalOpen] = useState(false);
  const [editingBerkasId, setEditingBerkasId] = useState<string | null>(null);
  const [datePickerState, setDatePickerState] = useState<DatePickerState>({
    terbuka: false,
    targetId: null,
    anchorRect: null,
    selectedIso: '',
    viewYear: new Date().getFullYear(),
    viewMonth: new Date().getMonth(),
    onCommit: null,
  });

  const tutupDatePicker = useCallback(() => {
    datePickerAnchorRef.current = null;
    setDatePickerState((prev) => ({
      ...prev,
      terbuka: false,
      targetId: null,
      anchorRect: null,
      onCommit: null,
    }));
  }, []);

  const jumlahDrafVerifikasi = useMemo(() => Object.keys(drafPerubahan).length, [drafPerubahan]);

  const daftarBerkasKelola = useMemo(
    () => gabungkanDaftarDenganDraf(daftarBerkas, drafPerubahan),
    [daftarBerkas, drafPerubahan]
  );

  const syncShellMeta = useCallback(
    (
      nextList: BerkasRecord[],
      versiObj: Omit<RiwayatUnggahanItem, 'daftarBerkasSnapshot'> | undefined = versiAktifRef.current,
      drafCount = jumlahDrafVerifikasi
    ) => {
      versiAktifRef.current = versiObj;
      setShellMeta({
        jumlahBerkas: nextList.length,
        stats: hitungStatistikData(nextList),
        versiAktifObj: versiObj,
        jumlahDrafVerifikasi: drafCount,
      });
    },
    [setShellMeta, jumlahDrafVerifikasi]
  );

  const muatData = useCallback(async () => {
    try {
      const res = await fetch('/api/admin/berkas', { cache: 'no-store' });
      if (!res.ok) return;
      const data = (await res.json()) as {
        daftarBerkas: BerkasRecord[];
        tabelPemetaanStatus: PemetaanStatus[];
        tabelNamaPetugas: AliasPetugas[];
        petugasDikenal: string[];
        stats: StatistikData;
        versiAktifObj?: Omit<RiwayatUnggahanItem, 'daftarBerkasSnapshot'>;
      };
      setDaftarBerkas(data.daftarBerkas || []);
      if (data.tabelPemetaanStatus) setTabelPemetaanStatus(data.tabelPemetaanStatus);
      if (data.tabelNamaPetugas) setTabelNamaPetugas(data.tabelNamaPetugas);
      if (data.petugasDikenal) setPetugasDikenal(data.petugasDikenal);
      versiAktifRef.current = data.versiAktifObj;
      setShellMeta({
        jumlahBerkas: (data.daftarBerkas || []).length,
        stats: data.stats || EMPTY_STATS,
        versiAktifObj: data.versiAktifObj,
        jumlahDrafVerifikasi,
      });
    } finally {
      setLoading(false);
    }
  }, [setShellMeta, jumlahDrafVerifikasi]);

  useEffect(() => {
    muatData();
  }, [muatData]);

  // Muat draf verifikasi dari localStorage
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_DRAF_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Record<string, DrafPerubahanItem>;
        if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
          setDrafPerubahan(parsed);
        }
      }
    } catch {
      // ignore storage errors
    } finally {
      setDrafLoaded(true);
    }
  }, []);

  useEffect(() => {
    if (!drafLoaded) return;
    try {
      if (Object.keys(drafPerubahan).length === 0) {
        localStorage.removeItem(STORAGE_DRAF_KEY);
      } else {
        localStorage.setItem(STORAGE_DRAF_KEY, JSON.stringify(drafPerubahan));
      }
    } catch {
      // ignore quota errors
    }
    syncShellMeta(daftarBerkas, versiAktifRef.current, Object.keys(drafPerubahan).length);
  }, [drafPerubahan, drafLoaded, daftarBerkas, syncShellMeta]);

  // Muat status koneksi Google Sheets OPNAME
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await fetch('/api/sheets-sync', {
          cache: 'no-store',
          credentials: 'same-origin',
        });
        if (!active || !res.ok) return;
        const data = (await res.json()) as { ok?: boolean; config?: SheetsSyncConfigPublic };
        if (data.ok && data.config) {
          setSheetsConfig(data.config);
        }
      } catch {
        // ignore network errors
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    registerTambahBerkas(() => {
      tutupDatePicker();
      setEditingBerkasId(null);
      setFormModalOpen(true);
    });
    return () => registerTambahBerkas(null);
  }, [registerTambahBerkas, tutupDatePicker]);

  useEffect(() => {
    if (searchParams.get('tambah') === '1') {
      tutupDatePicker();
      setEditingBerkasId(null);
      setFormModalOpen(true);
      router.replace('/admin/kelola');
      return;
    }
    const editId = searchParams.get('edit');
    if (editId && !loading) {
      const ada = daftarBerkasKelola.some((b) => b.id === editId);
      if (ada) {
        tutupDatePicker();
        setEditingBerkasId(editId);
        setFormModalOpen(true);
      } else {
        showToast('Berkas yang dipilih tidak ditemukan.');
      }
      router.replace('/admin/kelola');
    }
  }, [searchParams, loading, daftarBerkasKelola, router, showToast, tutupDatePicker]);

  useEffect(() => {
    if (!datePickerState.terbuka && !formModalOpen && !verifikasiModalOpen) return;

    const onDocPointerDown = (e: MouseEvent) => {
      if (!datePickerState.terbuka) return;
      const target = e.target as HTMLElement | null;
      if (!target) return;
      if (
        !target.closest('#simon-date-picker') &&
        !target.closest('.dp-field-wrap')
      ) {
        tutupDatePicker();
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (verifikasiModalOpen && !sedangVerifikasi) {
        setVerifikasiModalOpen(false);
      } else if (datePickerState.terbuka) {
        e.stopPropagation();
        tutupDatePicker();
      } else if (formModalOpen) {
        tutupDatePicker();
        setFormModalOpen(false);
        setEditingBerkasId(null);
      }
    };

    document.addEventListener('mousedown', onDocPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onDocPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [datePickerState.terbuka, formModalOpen, verifikasiModalOpen, sedangVerifikasi, tutupDatePicker]);

  const aturanCtx = useMemo(
    () => ({
      tabelPemetaanStatus,
      tabelNamaPetugas,
      petugasDikenal: new Set(petugasDikenal),
    }),
    [tabelPemetaanStatus, tabelNamaPetugas, petugasDikenal]
  );

  const { dlKecamatan, dlPermohonan, dlNamaPU, dlNamaPG, dlPosisi } = useMemo(() => {
    const setKec = new Set<string>();
    const setPerm = new Set<string>();
    const setPU = new Set<string>();
    const setPG = new Set<string>();
    const dlPos = new Set<string>();

    daftarBerkasKelola.forEach((b) => {
      if (b.kecamatan && b.kecamatan !== '-') setKec.add(b.kecamatan);
      if (b.permohonan && b.permohonan !== '-') setPerm.add(b.permohonan);
      if (b.petugas && b.petugas !== '-' && !/^ALIH\s*MEDIA\b/i.test(b.petugas)) {
        dlPos.add(b.petugas);
      }
      const posNorm = normalisasiNamaTeks(b.posisiAsli || '');
      if (posNorm && !/^ALIH\s*MEDIA\b/i.test(posNorm)) dlPos.add(posNorm);
      const puNorm = normalisasiNamaTeks(b.namaPU || '');
      if (puNorm) setPU.add(puNorm);
      const pgNorm = normalisasiNamaTeks(b.namaPG || '');
      if (pgNorm) setPG.add(pgNorm);
    });
    tabelPemetaanStatus.forEach((m) => {
      const k = normalisasiNamaTeks(m.kodeExcel);
      if (k && !/^ALIH\s*MEDIA\b/i.test(k)) dlPos.add(k);
    });

    const sortId = (s: Set<string>) =>
      Array.from(s).sort((a, b) => a.localeCompare(b, 'id'));
    const adaData = daftarBerkasKelola.length > 0;

    return {
      dlKecamatan: adaData ? sortId(setKec) : [...MASTER_KECAMATAN].sort(),
      dlPermohonan: adaData ? sortId(setPerm) : [...MASTER_PERMOHONAN].sort(),
      dlNamaPU: adaData ? sortId(setPU) : [...MASTER_NAMA_PU].sort(),
      dlNamaPG: adaData ? sortId(setPG) : [...MASTER_NAMA_PG].sort(),
      dlPosisi: dlPos.size > 0 ? sortId(dlPos) : [...MASTER_POSISI].sort(),
    };
  }, [daftarBerkasKelola, tabelPemetaanStatus]);

  const bukaDatePicker = (
    targetId: string | null,
    anchorEl: HTMLElement,
    adalahToggle: boolean,
    presetIso: string,
    onCommit: (iso: string) => void
  ) => {
    if (
      adalahToggle &&
      datePickerState.terbuka &&
      datePickerAnchorRef.current === anchorEl
    ) {
      tutupDatePicker();
      return;
    }
    datePickerAnchorRef.current = anchorEl;
    const validIso = adalahTanggalISOValid(presetIso) ? presetIso : '';
    const now = new Date();
    let vy = now.getFullYear();
    let vm = now.getMonth();
    if (validIso) {
      const [y, m] = validIso.split('-');
      vy = Number(y);
      vm = Number(m) - 1;
    }
    const rect = anchorEl.getBoundingClientRect();
    setDatePickerState({
      terbuka: true,
      targetId,
      anchorRect: { left: rect.left, top: rect.top, bottom: rect.bottom },
      selectedIso: validIso,
      viewYear: vy,
      viewMonth: vm,
      onCommit,
    });
  };

  const syncOpenDatePicker = (targetId: string, iso: string) => {
    if (
      datePickerState.terbuka &&
      datePickerState.targetId === targetId &&
      adalahTanggalISOValid(iso)
    ) {
      const [y, m] = iso.split('-');
      setDatePickerState((prev) => ({
        ...prev,
        selectedIso: iso,
        viewYear: Number(y),
        viewMonth: Number(m) - 1,
      }));
    }
  };

  const simpanKeDraf = useCallback(
    (recordBaru: BerkasRecord) => {
      setDrafPerubahan((prev) => {
        const next = { ...prev };
        const asli = daftarBerkas.find((b) => b.id === recordBaru.id);
        if (!asli) {
          next[recordBaru.id] = {
            id: recordBaru.id,
            aksi: 'TAMBAH',
            waktuDiubah: new Date().toISOString(),
            berkasBaru: recordBaru,
            bidangBerubah: [],
          };
          return next;
        }
        const diff = hitungDiffBerkas(asli, recordBaru);
        if (diff.length === 0) {
          delete next[recordBaru.id];
          return next;
        }
        next[recordBaru.id] = {
          id: recordBaru.id,
          aksi: 'UBAH',
          waktuDiubah: new Date().toISOString(),
          berkasLama: asli,
          berkasBaru: recordBaru,
          bidangBerubah: diff,
        };
        return next;
      });
    },
    [daftarBerkas]
  );

  const handleQuickUpdatePosisi = (idBerkas: string, posisiBaru: string) => {
    const basis = daftarBerkasKelola.find((b) => b.id === idBerkas);
    if (!basis) return;
    const tglHariIni = tanggalHariIniISO();
    const recordBaru = evaluasiBerkasDenganAturan(
      {
        ...basis,
        posisiAsli: normalisasiNamaTeks(posisiBaru),
        tanggalPosisiISO: tglHariIni,
      },
      aturanCtx
    );
    simpanKeDraf(recordBaru);
    showToast(
      `Posisi ${recordBaru.berkas} diubah ke ${
        posisiBaru || '(Kosong)'
      } (${formatTanggalTeks(tglHariIni)}) — tersimpan sebagai draf, menunggu Verifikasi.`
    );
  };

  const handleQuickUpdateTanggalPosisi = (idBerkas: string, tglBaru: string) => {
    const basis = daftarBerkasKelola.find((b) => b.id === idBerkas);
    if (!basis) return;
    const nilaiBaru = String(tglBaru || '').trim();
    const nilaiLama = basis.tanggalPosisiISO || '';
    if (nilaiBaru === nilaiLama) return;

    const recordBaru = evaluasiBerkasDenganAturan(
      {
        ...basis,
        tanggalPosisiISO: nilaiBaru,
      },
      aturanCtx
    );
    simpanKeDraf(recordBaru);
    showToast(
      `Tanggal posisi ${recordBaru.berkas} diubah — tersimpan sebagai draf, menunggu Verifikasi.`
    );
  };

  const handleQuickUpdateKeterangan = (idBerkas: string, ketBaru: string) => {
    const basis = daftarBerkasKelola.find((b) => b.id === idBerkas);
    if (!basis) return;
    const nilaiBaru = String(ketBaru || '').trim();
    if (nilaiBaru === (basis.keterangan || '').trim()) return;

    const recordBaru: BerkasRecord = {
      ...basis,
      keterangan: nilaiBaru,
    };
    simpanKeDraf(recordBaru);
    showToast(
      `Keterangan ${recordBaru.berkas} diubah — tersimpan sebagai draf, menunggu Verifikasi.`
    );
  };

  const handleSimpanSnapshotManual = async () => {
    const res = await fetch('/api/admin/riwayat/snapshot', { method: 'POST' });
    if (!res.ok) {
      showToast('Gagal menyimpan cadangan snapshot.');
      return;
    }
    const data = (await res.json().catch(() => ({}))) as { shellMeta?: ShellMeta };
    if (data.shellMeta) {
      versiAktifRef.current = data.shellMeta.versiAktifObj;
      setShellMeta({ ...data.shellMeta, jumlahDrafVerifikasi });
    }
    showToast('Cadangan versi terbaru berhasil disimpan ke Riwayat Versi.');
  };

  const handleSimpanFormBerkas = async (
    payload: {
      noBerkas: string;
      tahun: string;
      noBerkasUkur: string;
      nonUkur: string;
      nama: string;
      desa: string;
      kecamatanAsli: string;
      permohonan: string;
      namaPU: string;
      tglSPKISO: string;
      tglSetorPUISO: string;
      namaPG: string;
      korsubTematikISO: string;
      korsubSurveiISO: string;
      kasiISO: string;
      posisiAsli: string;
      tanggalPosisiISO: string;
      keterangan: string;
    },
    tambahLagi: boolean
  ): Promise<boolean> => {
    const existing = editingBerkasId
      ? daftarBerkasKelola.find((b) => b.id === editingBerkasId)
      : undefined;
    const nomorBerubah = Boolean(
      existing && (existing.noBerkas !== payload.noBerkas || existing.tahun !== payload.tahun)
    );

    const recordBaru = evaluasiBerkasDenganAturan(
      {
        id: editingBerkasId || `web-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        noBerkas: payload.noBerkas,
        tahun: payload.tahun,
        noBerkasUkur: payload.noBerkasUkur,
        nonUkur: payload.nonUkur,
        nama: payload.nama,
        desa: payload.desa,
        kecamatanAsli: payload.kecamatanAsli,
        permohonan: payload.permohonan,
        namaPU: payload.namaPU,
        tglSPKISO: payload.tglSPKISO,
        tglSetorPUISO: payload.tglSetorPUISO,
        namaPG: payload.namaPG,
        korsubTematikISO: payload.korsubTematikISO,
        korsubSurveiISO: payload.korsubSurveiISO,
        kasiISO: payload.kasiISO,
        posisiAsli: payload.posisiAsli,
        tanggalPosisiISO: payload.tanggalPosisiISO,
        keterangan: payload.keterangan,
        alihmediaSU: existing?.alihmediaSU || '',
        catatanTahunJanggal: '',
        catatanTanggalJanggal: '',
        berkasGanda: nomorBerubah ? false : Boolean(existing?.berkasGanda),
        catatanGanda: nomorBerubah ? '' : existing?.catatanGanda || '',
        kemunculanGanda: nomorBerubah ? undefined : existing?.kemunculanGanda,
        tidakDiUnggahanTerakhir: Boolean(existing?.tidakDiUnggahanTerakhir),
      },
      aturanCtx
    );

    if (recordBaru.statusStandar === 'Diproses SPP' && recordBaru.petugas !== '-') {
      if (!petugasDikenal.includes(recordBaru.petugas)) {
        setPetugasDikenal((prev) =>
          prev.includes(recordBaru.petugas) ? prev : [...prev, recordBaru.petugas]
        );
      }
    }

    const finalRecord =
      editingBerkasId && existing ? { ...existing, ...recordBaru } : recordBaru;
    simpanKeDraf(finalRecord);

    if (tambahLagi && !editingBerkasId) {
      showToast(
        `Berkas ${finalRecord.berkas} masuk antrean draf — menunggu Verifikasi. Silakan lanjut input berkas berikutnya.`
      );
    } else {
      tutupDatePicker();
      setFormModalOpen(false);
      setEditingBerkasId(null);
      showToast(
        `Perubahan ${finalRecord.berkas} masuk antrean draf — menunggu Verifikasi.`
      );
    }
    return true;
  };

  const handleHapusBerkasAktif = async (id: string) => {
    if (drafPerubahan[id]?.aksi === 'TAMBAH') {
      const targetDraf = drafPerubahan[id]?.berkasBaru;
      setDrafPerubahan((prev) => {
        const next = { ...prev };
        delete next[id];
        return next;
      });
      tutupDatePicker();
      setFormModalOpen(false);
      setEditingBerkasId(null);
      showToast(
        `Draf berkas baru ${targetDraf?.berkas || ''} dibatalkan dari antrean verifikasi.`
      );
      return;
    }

    const asli = daftarBerkas.find((b) => b.id === id);
    if (!asli) return;

    setDrafPerubahan((prev) => ({
      ...prev,
      [id]: {
        id,
        aksi: 'HAPUS',
        waktuDiubah: new Date().toISOString(),
        berkasLama: asli,
        bidangBerubah: [],
      },
    }));
    tutupDatePicker();
    setFormModalOpen(false);
    setEditingBerkasId(null);
    showToast(`Berkas ${asli.berkas} ditandai untuk dihapus — menunggu Verifikasi.`);
  };

  const handleBatalSatuDraf = (id: string) => {
    const item = drafPerubahan[id];
    const label = item?.berkasBaru?.berkas || item?.berkasLama?.berkas || '';
    setDrafPerubahan((prev) => {
      const next = { ...prev };
      delete next[id];
      return next;
    });
    showToast(`Draf perubahan ${label} dibatalkan.`);
  };

  const handleBatalSemuaDraf = () => {
    setDrafPerubahan({});
    showToast('Semua draf yang menunggu verifikasi dibatalkan.');
  };

  const handleKonfirmasiVerifikasi = async (opsi: {
    catatan: string;
    kirimKeSheets: boolean;
    unduhExcel: boolean;
  }) => {
    if (Object.keys(drafPerubahan).length === 0) return;
    setSedangVerifikasi(true);
    try {
      const res = await fetch('/api/admin/verifikasi', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          drafMap: drafPerubahan,
          catatan: opsi.catatan,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        message?: string;
        daftarBerkas?: BerkasRecord[];
        petugasDikenal?: string[];
        ringkasan?: { ubah: number; tambah: number; hapus: number; total: number };
        upserts?: { record: BerkasRecord; kunciLama?: string }[];
        deletes?: BerkasRecord[];
        shellMeta?: ShellMeta;
      };

      if (!res.ok || !data.ok || !data.daftarBerkas) {
        showToast(data.message || 'Gagal menyimpan ke server, draf tetap aman.');
        return;
      }

      const evaluated = data.daftarBerkas;
      setDaftarBerkas(evaluated);
      if (data.petugasDikenal) setPetugasDikenal(data.petugasDikenal);
      if (data.shellMeta) {
        versiAktifRef.current = data.shellMeta.versiAktifObj;
        setShellMeta({ ...data.shellMeta, jumlahDrafVerifikasi: 0 });
      } else {
        syncShellMeta(evaluated, versiAktifRef.current, 0);
      }

      let sheetsResult: SheetsSyncPushResult | null = null;
      if (opsi.kirimKeSheets) {
        try {
          const sheetsRes = await fetch('/api/sheets-sync', {
            method: 'POST',
            credentials: 'same-origin',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              action: 'push',
              upserts: (data.upserts || []).map((u) =>
                berkasKePayloadSheets(u.record, u.kunciLama)
              ),
              deletes: (data.deletes || []).map((d) => berkasKePayloadSheets(d)),
            }),
          });
          const sheetsData = (await sheetsRes.json()) as SheetsSyncPushResult & {
            config?: SheetsSyncConfigPublic;
          };
          if (sheetsData.config) setSheetsConfig(sheetsData.config);
          sheetsResult = {
            ok: Boolean(sheetsRes.ok && sheetsData.ok),
            message: sheetsData.message,
            updated: sheetsData.updated,
            inserted: sheetsData.inserted,
            deleted: sheetsData.deleted,
            spreadsheetName: sheetsData.spreadsheetName,
            sheetName: sheetsData.sheetName,
            syncedAt: sheetsData.syncedAt,
          };
        } catch (err) {
          sheetsResult = {
            ok: false,
            message:
              err instanceof Error ? err.message : 'Gagal menghubungi endpoint Google Sheets.',
          };
        }
      }

      if (opsi.unduhExcel) {
        eksporKeExcelOpname(evaluated, true);
      }

      setDrafPerubahan({});
      if (kelolaTab === 'DRAF') {
        setKelolaTab('ALL');
        setKelolaHalaman(1);
      }
      const totalChanges = data.ringkasan?.total ?? Object.keys(drafPerubahan).length;
      setHasilVerifikasiTerakhir({
        waktu: new Date().toLocaleString('id-ID'),
        totalBerkas: totalChanges,
        webTersimpan: true,
        sheetsResult,
      });

      const pesanSheets = sheetsResult
        ? sheetsResult.ok
          ? ` Google Sheets tersinkron (${sheetsResult.updated || 0} diubah, ${
              sheetsResult.inserted || 0
            } ditambah).`
          : ` Catatan Sheets: ${sheetsResult.message || 'Gagal sinkron.'}`
        : '';
      showToast(
        `Verifikasi berhasil: ${totalChanges} perubahan diterapkan ke Berkas Utama.${pesanSheets}`
      );
    } finally {
      setSedangVerifikasi(false);
    }
  };

  const handleSimpanDanUjiSheets = async (input: {
    webAppUrl: string;
    sheetName: string;
    syncToken: string;
  }): Promise<{ ok: boolean; testResult?: SheetsSyncTestResult; message?: string }> => {
    try {
      const saveRes = await fetch('/api/sheets-sync', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'save_config',
          webAppUrl: input.webAppUrl,
          sheetName: input.sheetName,
          syncToken: input.syncToken,
        }),
      });
      const saveData = (await saveRes.json()) as {
        ok?: boolean;
        message?: string;
        config?: SheetsSyncConfigPublic;
      };
      if (!saveRes.ok || !saveData.ok) {
        return { ok: false, message: saveData.message || 'Gagal menyimpan konfigurasi.' };
      }
      if (saveData.config) setSheetsConfig(saveData.config);

      const testRes = await fetch('/api/sheets-sync', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'test' }),
      });
      const testData = (await testRes.json()) as SheetsSyncTestResult;
      return {
        ok: Boolean(testRes.ok && testData.ok),
        testResult: testData,
        message: testData.message,
      };
    } catch (err) {
      return {
        ok: false,
        message: err instanceof Error ? err.message : 'Gagal menghubungi server.',
      };
    }
  };

  const handlePutusSheets = async () => {
    try {
      const res = await fetch('/api/sheets-sync', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'clear_config' }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        message?: string;
        config?: SheetsSyncConfigPublic;
      };
      if (res.ok && data.ok && data.config) {
        setSheetsConfig(data.config);
        showToast('Koneksi Google Sheets diputuskan.');
      } else {
        showToast(data.message || 'Gagal memutuskan koneksi Google Sheets.');
      }
    } catch {
      showToast('Gagal menghubungi server.');
    }
  };

  const handleTarikDariSheets = async (): Promise<SheetsSyncPullResult> => {
    try {
      const res = await fetch('/api/sheets-sync', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'pull' }),
      });
      const data = (await res.json()) as SheetsSyncPullResult & {
        config?: SheetsSyncConfigPublic;
      };
      if (data.config) setSheetsConfig(data.config);
      return data;
    } catch (err) {
      return {
        ok: false,
        message: err instanceof Error ? err.message : 'Gagal menarik data dari Google Sheets.',
      };
    }
  };

  const handleTerapkanTarikSheets = async (matrix: unknown[][], namaSumber: string) => {
    const res = analisisMatrixSheet(matrix, namaSumber, daftarBerkas, aturanCtx);
    if (!res.ok) {
      showToast(res.alasan);
      return;
    }
    const unggahRes = await fetch('/api/admin/unggah', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        namaFile: namaSumber,
        modeImpor: 'GABUNG',
        daftarBerkas: res.pratinjau.hasilBerkas,
      }),
    });
    const unggahData = (await unggahRes.json().catch(() => ({}))) as {
      ok?: boolean;
      jumlah?: number;
      message?: string;
    };
    if (!unggahRes.ok || !unggahData.ok) {
      showToast(unggahData.message || 'Gagal menerapkan data dari Google Sheets.');
      return;
    }
    setDrafPerubahan({});
    setVerifikasiModalOpen(false);
    await muatData();
    showToast(
      `Data dari Google Sheets berhasil diterapkan (${(
        unggahData.jumlah || res.pratinjau.hasilBerkas.length
      ).toLocaleString('id-ID')} berkas).`
    );
  };

  if (loading && daftarBerkas.length === 0) {
    return (
      <div className="bg-white rounded-[20px] p-8 shadow-card text-sm text-slate-500">
        Memuat data Kelola Berkas...
      </div>
    );
  }

  return (
    <>
      <KelolaView
        daftarBerkas={daftarBerkasKelola}
        drafMap={drafPerubahan}
        sheetsConfig={sheetsConfig}
        tabelPemetaanStatus={tabelPemetaanStatus}
        kelolaTab={kelolaTab}
        kelolaKataKunci={kelolaKataKunci}
        kelolaStatus={kelolaStatus}
        kelolaNamaPU={kelolaNamaPU}
        kelolaNamaPG={kelolaNamaPG}
        kelolaHalaman={kelolaHalaman}
        modeKolomKelola={modeKolomKelola}
        onKembaliPantau={() => router.push('/admin/pantau')}
        onSimpanSnapshotManual={handleSimpanSnapshotManual}
        onEksporExcelKelola={(filtered) => {
          if (filtered.length === 0) {
            showToast('Tidak ada data berkas untuk diekspor');
            return;
          }
          const count = eksporKeExcelOpname(filtered, true);
          showToast(
            `Berhasil mengekspor ${count.toLocaleString('id-ID')} berkas ke format Excel OPNAME (.xlsx).`
          );
        }}
        onBukaModalForm={(id) => {
          tutupDatePicker();
          setEditingBerkasId(id);
          setFormModalOpen(true);
        }}
        onBukaVerifikasi={(tab = 'verifikasi') => {
          tutupDatePicker();
          setVerifikasiModalTab(tab);
          setVerifikasiModalOpen(true);
        }}
        onBatalSatuDraf={handleBatalSatuDraf}
        onSetKelolaTab={(tab) => {
          setKelolaTab(tab);
          setKelolaHalaman(1);
        }}
        onUbahModeKolom={setModeKolomKelola}
        onUbahKataKunci={(val) => {
          setKelolaKataKunci(val);
          setKelolaHalaman(1);
        }}
        onUbahStatusFilter={(val) => {
          setKelolaStatus(val);
          setKelolaHalaman(1);
        }}
        onUbahNamaPUFilter={(val) => {
          setKelolaNamaPU(val);
          setKelolaHalaman(1);
        }}
        onUbahNamaPGFilter={(val) => {
          setKelolaNamaPG(val);
          setKelolaHalaman(1);
        }}
        onUbahHalaman={(delta) => setKelolaHalaman((p) => p + delta)}
        onQuickUpdatePosisi={handleQuickUpdatePosisi}
        onQuickUpdateTanggalPosisi={handleQuickUpdateTanggalPosisi}
        onQuickUpdateKeterangan={handleQuickUpdateKeterangan}
        onBukaDatePicker={(anchorEl, adalahToggle, presetIso, onCommit) =>
          bukaDatePicker(null, anchorEl, adalahToggle, presetIso, onCommit)
        }
        onScrollCloseDatePicker={() => {
          if (datePickerState.terbuka) tutupDatePicker();
        }}
        onToast={showToast}
      />

      <BerkasFormModal
        open={formModalOpen}
        editingBerkasId={editingBerkasId}
        daftarBerkas={daftarBerkasKelola}
        aturanCtx={aturanCtx}
        onTutup={() => {
          tutupDatePicker();
          setFormModalOpen(false);
          setEditingBerkasId(null);
        }}
        onPindahEdit={(id) => {
          tutupDatePicker();
          setEditingBerkasId(id);
        }}
        onSimpan={handleSimpanFormBerkas}
        onHapusBerkas={handleHapusBerkasAktif}
        onBukaDatePicker={(targetId, anchorEl, adalahToggle, currentIso, onCommit) =>
          bukaDatePicker(targetId, anchorEl, adalahToggle, currentIso, onCommit)
        }
        onSyncOpenDatePicker={syncOpenDatePicker}
        onScrollCloseDatePicker={() => {
          if (datePickerState.terbuka) tutupDatePicker();
        }}
        onToast={showToast}
      />

      <VerifikasiModal
        open={verifikasiModalOpen}
        initialTab={verifikasiModalTab}
        drafMap={drafPerubahan}
        sheetsConfig={sheetsConfig}
        sedangVerifikasi={sedangVerifikasi}
        hasilTerakhir={hasilVerifikasiTerakhir}
        onTutup={() => {
          if (!sedangVerifikasi) setVerifikasiModalOpen(false);
        }}
        onBatalSatuDraf={handleBatalSatuDraf}
        onBatalSemuaDraf={handleBatalSemuaDraf}
        onKonfirmasiVerifikasi={handleKonfirmasiVerifikasi}
        onSimpanDanUjiSheets={handleSimpanDanUjiSheets}
        onPutusSheets={handlePutusSheets}
        onTarikDariSheets={handleTarikDariSheets}
        onTerapkanTarikSheets={handleTerapkanTarikSheets}
        onToast={showToast}
      />

      <datalist id="dl-kecamatan">
        {dlKecamatan.map((v) => (
          <option key={v} value={v} />
        ))}
      </datalist>
      <datalist id="dl-permohonan">
        {dlPermohonan.map((v) => (
          <option key={v} value={v} />
        ))}
      </datalist>
      <datalist id="dl-nama-pu">
        {dlNamaPU.map((v) => (
          <option key={v} value={v} />
        ))}
      </datalist>
      <datalist id="dl-nama-pg">
        {dlNamaPG.map((v) => (
          <option key={v} value={v} />
        ))}
      </datalist>
      <datalist id="dl-posisi">
        {dlPosisi.map((v) => (
          <option key={v} value={v} />
        ))}
      </datalist>

      <SimonDatePicker
        state={datePickerState}
        onGeserBulan={(delta) =>
          setDatePickerState((prev) => {
            let m = prev.viewMonth + delta;
            let y = prev.viewYear;
            if (m < 0) {
              m = 11;
              y -= 1;
            } else if (m > 11) {
              m = 0;
              y += 1;
            }
            return { ...prev, viewMonth: m, viewYear: y };
          })
        }
        onUbahBulanTahun={(month, year) =>
          setDatePickerState((prev) => ({ ...prev, viewMonth: month, viewYear: year }))
        }
        onPilihTanggal={(iso) => {
          const cb = datePickerState.onCommit;
          tutupDatePicker();
          if (cb) cb(iso);
        }}
        onTutup={tutupDatePicker}
      />
    </>
  );
}

export default function AdminKelolaPage() {
  return (
    <Suspense
      fallback={
        <div className="bg-white rounded-[20px] p-8 shadow-card text-sm text-slate-500">
          Memuat data Kelola Berkas...
        </div>
      }
    >
      <KelolaContent />
    </Suspense>
  );
}
