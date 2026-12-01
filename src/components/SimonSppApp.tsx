'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import AturView from '@/components/AturView';
import BerkasDetailDrawer from '@/components/BerkasDetailDrawer';
import BerkasFormModal from '@/components/BerkasFormModal';
import ChartsSection from '@/components/ChartsSection';
import KelolaView from '@/components/KelolaView';
import KolomView from '@/components/KolomView';
import KpiCardsSection from '@/components/KpiCardsSection';
import KpiListModal from '@/components/KpiListModal';
import LandingPageView from '@/components/LandingPageView';
import LoginOverlay from '@/components/LoginOverlay';
import PantauTableSection from '@/components/PantauTableSection';
import RekapView from '@/components/RekapView';
import RiwayatView from '@/components/RiwayatView';
import Sidebar from '@/components/Sidebar';
import SimonDatePicker, { type DatePickerState } from '@/components/SimonDatePicker';
import TopHeader from '@/components/TopHeader';
import UnggahView from '@/components/UnggahView';
import VerifikasiModal from '@/components/VerifikasiModal';
import {
  AKUN_PERAN,
  BULAN_ID,
  BULAN_PANJANG,
  DEFAULT_IZIN_KETERANGAN,
  DEFAULT_NAMA_PETUGAS,
  DEFAULT_PEMETAAN_STATUS,
  DEFAULT_PETUGAS_DIKENAL,
  MASTER_KECAMATAN,
  MASTER_NAMA_PG,
  MASTER_NAMA_PU,
  MASTER_PERMOHONAN,
  MASTER_POSISI,
  MAX_SNAPSHOTS,
  STATUS_STANDAR_LIST,
} from '@/data/constants';
import {
  adalahAntreKasi,
  adalahAntreKorsub,
  adalahBelumSetorPU,
  adalahKasiBelumSelesai,
  adalahStatusTuntas,
  adalahTanggalISOValid,
  analisisMatrixSheet,
  cocokRentangBulan,
  eksporKeExcelOpname,
  evaluasiBerkasDenganAturan,
  evaluasiSemuaBerkas,
  formatRentangBulanTeks,
  formatTanggalTeks,
  hidrasiDataOpname,
  hitungLamaHari,
  hitungStatistikData,
  normalisasiNamaTeks,
  normalisasiRentangBulan,
  tanggalHariIniISO,
  urutkanDaftarBerkas,
} from '@/lib/berkas-engine';
import {
  buatDefaultState,
  muatStateDariBrowserAtauServer,
  simpanStateKeBrowserDanServer,
} from '@/lib/storage';
import {
  berkasKePayloadSheets,
  gabungkanDaftarDenganDraf,
  hitungDiffBerkas,
  STORAGE_DRAF_KEY,
  terapkanDrafKeDaftarUtama,
} from '@/lib/verifikasi-engine';
import type {
  AliasPetugas,
  BerkasRecord,
  DrafPerubahanItem,
  HalamanAktif,
  IzinKeterangan,
  KelolaTab,
  ModeImpor,
  ModeKolom,
  PemetaanStatus,
  Peran,
  PratinjauImport,
  RentangGrafik,
  RiwayatUnggahanItem,
  SheetsSyncConfigPublic,
  SheetsSyncPullResult,
  SheetsSyncPushResult,
  SheetsSyncTestResult,
  UrutanBerkas,
} from '@/types/simon';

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

export default function SimonSppApp() {
  const quickSearchRef = useRef<HTMLInputElement>(null);
  const heroSearchRef = useRef<HTMLInputElement>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const datePickerAnchorRef = useRef<HTMLElement | null>(null);

  // Autentikasi & Halaman (langsung tampil Landing Page Beranda; Login hanya untuk Admin)
  const [peran, setPeran] = useState<Peran>('USER');
  const [loginModalOpen, setLoginModalOpen] = useState(false);
  const [halamanAktif, setHalamanAktif] = useState<HalamanAktif>('beranda');
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  // Data Utama & Pengaturan
  const [daftarBerkas, setDaftarBerkas] = useState<BerkasRecord[]>([]);
  const [riwayatUnggahan, setRiwayatUnggahan] = useState<RiwayatUnggahanItem[]>([]);
  const [versiUnggahanAktif, setVersiUnggahanAktif] = useState<string>('opname-bawaan');
  const [izinKeterangan, setIzinKeterangan] = useState<IzinKeterangan>(DEFAULT_IZIN_KETERANGAN);
  const [tabelPemetaanStatus, setTabelPemetaanStatus] = useState<PemetaanStatus[]>(() =>
    structuredClone(DEFAULT_PEMETAAN_STATUS)
  );
  const [tabelNamaPetugas, setTabelNamaPetugas] = useState<AliasPetugas[]>(() =>
    structuredClone(DEFAULT_NAMA_PETUGAS)
  );
  const [petugasDikenal, setPetugasDikenal] = useState<string[]>(() => [...DEFAULT_PETUGAS_DIKENAL]);

  // Filter & Visualisasi Pantau
  const [modeKolomPantau, setModeKolomPantau] = useState<ModeKolom>('ringkas');
  const [kartuKpiAktif, setKartuKpiAktif] = useState<string | null>(null);
  const [irisanDonatAktif, setIrisanDonatAktif] = useState<string | null>(null);
  const [donatSegmenDipilih, setDonatSegmenDipilih] = useState<string>('SPP');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [grafikTampil, setGrafikTampil] = useState(true);
  const [garisTotalTampil, setGarisTotalTampil] = useState(true);
  const [garisSelesaiTampil, setGarisSelesaiTampil] = useState(true);
  const [garisAktifTampil, setGarisAktifTampil] = useState(true);
  const [rentangGrafikTren, setRentangGrafikTren] = useState<RentangGrafik>('6B');
  const [bulanPosisiFilter, setBulanPosisiFilter] = useState<string | null>(null);
  const [periodeBulanDari, setPeriodeBulanDari] = useState<string>('');
  const [periodeBulanSampai, setPeriodeBulanSampai] = useState<string>('');
  const [kataKunci, setKataKunci] = useState('');
  const [kecamatan, setKecamatan] = useState('ALL');
  const [desaFilter, setDesaFilter] = useState('ALL');
  const [permohonan, setPermohonan] = useState('ALL');
  const [petugas, setPetugas] = useState('ALL');
  const [namaPUFilter, setNamaPUFilter] = useState('ALL');
  const [namaPGFilter, setNamaPGFilter] = useState('ALL');
  const [kondisiKhusus, setKondisiKhusus] = useState('ALL');
  const [modeUrutPantau, setModeUrutPantau] = useState<UrutanBerkas>('DEFAULT');
  const [halamanTabel, setHalamanTabel] = useState(1);

  // Filter Kelola Berkas
  const [modeKolomKelola, setModeKolomKelola] = useState<ModeKolom>('opname');
  const [kelolaTab, setKelolaTab] = useState<KelolaTab>('ALL');
  const [kelolaKataKunci, setKelolaKataKunci] = useState('');
  const [kelolaStatus, setKelolaStatus] = useState('ALL');
  const [kelolaNamaPU, setKelolaNamaPU] = useState('ALL');
  const [kelolaNamaPG, setKelolaNamaPG] = useState('ALL');
  const [kelolaHalaman, setKelolaHalaman] = useState(1);

  // Overlay, Modal, Drawer, DatePicker, Popover & Toast
  const [anomaliOpen, setAnomaliOpen] = useState(false);
  const [kpiModalKunci, setKpiModalKunci] = useState<string | null>(null);
  const [kpiModalSubFilter, setKpiModalSubFilter] = useState<string>('SEMUA');
  const [kpiModalCari, setKpiModalCari] = useState('');
  const [kpiModalHalaman, setKpiModalHalaman] = useState(1);
  const [drawerBerkasId, setDrawerBerkasId] = useState<string | null>(null);
  const [formModalOpen, setFormModalOpen] = useState(false);
  const [editingBerkasId, setEditingBerkasId] = useState<string | null>(null);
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
  const [toastMsg, setToastMsg] = useState('');
  const [toastVisible, setToastVisible] = useState(false);

  const [datePickerState, setDatePickerState] = useState<DatePickerState>({
    terbuka: false,
    targetId: null,
    anchorRect: null,
    selectedIso: '',
    viewYear: new Date().getFullYear(),
    viewMonth: new Date().getMonth(),
    onCommit: null,
  });

  const tampilkanPesan = useCallback((teks: string) => {
    setToastMsg(teks);
    setToastVisible(true);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => {
      setToastVisible(false);
    }, 3000);
  }, []);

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

  // Muat state awal dari Server / IndexedDB / localStorage dan cek sessionStorage role
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const loaded = await muatStateDariBrowserAtauServer();
        if (!active) return;
        setIzinKeterangan(loaded.config.izinKeterangan);
        setTabelPemetaanStatus(loaded.config.tabelPemetaanStatus);
        setTabelNamaPetugas(loaded.config.tabelNamaPetugas);
        setPetugasDikenal(loaded.config.petugasDikenal);
        setVersiUnggahanAktif(loaded.config.versiUnggahanAktif);
        setDaftarBerkas(loaded.daftarBerkas);
        setRiwayatUnggahan(loaded.riwayatUnggahan);
      } catch {
        if (!active) return;
        const def = buatDefaultState();
        setDaftarBerkas(def.daftarBerkas);
        setRiwayatUnggahan(def.riwayatUnggahan);
      }

      try {
        const authRes = await fetch('/api/auth', {
          cache: 'no-store',
          credentials: 'same-origin',
        });
        if (!active) return;
        if (authRes.ok) {
          const authData = (await authRes.json()) as { authenticated?: boolean };
          if (authData.authenticated) {
            setPeran('ADMIN');
            setHalamanAktif('pantau');
            try {
              sessionStorage.setItem('simon_spp_session_role', 'ADMIN');
            } catch {
              // ignore
            }
          } else {
            try {
              sessionStorage.removeItem('simon_spp_session_role');
            } catch {
              // ignore
            }
          }
        }
      } catch {
        // ignore
      }
    })();

    return () => {
      active = false;
    };
  }, [tampilkanPesan]);

  // Muat draf verifikasi dari localStorage (khusus sesi Admin di browser ini)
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
  }, [drafPerubahan, drafLoaded]);

  // Muat status koneksi Google Sheets OPNAME saat login Admin
  useEffect(() => {
    if (peran !== 'ADMIN') {
      setVerifikasiModalOpen(false);
      return;
    }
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
  }, [peran]);

  const daftarBerkasKelola = useMemo(
    () => gabungkanDaftarDenganDraf(daftarBerkas, drafPerubahan),
    [daftarBerkas, drafPerubahan]
  );
  const jumlahDrafVerifikasi = useMemo(() => Object.keys(drafPerubahan).length, [drafPerubahan]);

  // Global keyboard shortcuts (Ctrl+K, Escape) dan outside click handler
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (!loginModalOpen) {
          const targetSearch = heroSearchRef.current || quickSearchRef.current;
          if (targetSearch) targetSearch.focus();
        }
      } else if (e.key === 'Escape') {
        if (loginModalOpen) {
          setLoginModalOpen(false);
        } else if (verifikasiModalOpen && !sedangVerifikasi) {
          setVerifikasiModalOpen(false);
        } else if (datePickerState.terbuka) {
          tutupDatePicker();
        } else if (formModalOpen) {
          tutupDatePicker();
          setFormModalOpen(false);
          setEditingBerkasId(null);
        } else if (drawerBerkasId) {
          setDrawerBerkasId(null);
        } else if (kpiModalKunci) {
          setKpiModalKunci(null);
        }
        setAnomaliOpen(false);
      }
    };

    const onDocClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target) return;
      if (
        !target.closest('#anomali-popover') &&
        !target.closest('button[aria-label="Pemeriksaan Kondisi Data"]')
      ) {
        setAnomaliOpen(false);
      }
      if (
        datePickerState.terbuka &&
        !target.closest('#simon-date-picker') &&
        !target.closest('.dp-field-wrap')
      ) {
        tutupDatePicker();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    document.addEventListener('click', onDocClick);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('click', onDocClick);
    };
  }, [
    loginModalOpen,
    verifikasiModalOpen,
    sedangVerifikasi,
    datePickerState.terbuka,
    formModalOpen,
    drawerBerkasId,
    kpiModalKunci,
    tutupDatePicker,
  ]);

  const aturanCtx = useMemo(
    () => ({
      tabelPemetaanStatus,
      tabelNamaPetugas,
      petugasDikenal: new Set(petugasDikenal),
    }),
    [tabelPemetaanStatus, tabelNamaPetugas, petugasDikenal]
  );

  const persistAll = useCallback(
    async (overrides?: {
      izinKeterangan?: IzinKeterangan;
      tabelPemetaanStatus?: PemetaanStatus[];
      tabelNamaPetugas?: AliasPetugas[];
      petugasDikenal?: string[];
      versiUnggahanAktif?: string;
      daftarBerkas?: BerkasRecord[];
      riwayatUnggahan?: RiwayatUnggahanItem[];
    }): Promise<boolean> => {
      const syncRes = await simpanStateKeBrowserDanServer({
        izinKeterangan: overrides?.izinKeterangan ?? izinKeterangan,
        tabelPemetaanStatus: overrides?.tabelPemetaanStatus ?? tabelPemetaanStatus,
        tabelNamaPetugas: overrides?.tabelNamaPetugas ?? tabelNamaPetugas,
        petugasDikenal: overrides?.petugasDikenal ?? petugasDikenal,
        versiUnggahanAktif: overrides?.versiUnggahanAktif ?? versiUnggahanAktif,
        daftarBerkas: overrides?.daftarBerkas ?? daftarBerkas,
        riwayatUnggahan: overrides?.riwayatUnggahan ?? riwayatUnggahan,
      });
      if (!syncRes.serverSaved && syncRes.status === 401) {
        setPeran('USER');
        try {
          sessionStorage.removeItem('simon_spp_session_role');
        } catch {
          // ignore
        }
        setLoginModalOpen(true);
        tampilkanPesan('Sesi Admin telah berakhir. Silakan login ulang agar data tersimpan ke server.');
      }
      return syncRes.serverSaved;
    },
    [
      izinKeterangan,
      tabelPemetaanStatus,
      tabelNamaPetugas,
      petugasDikenal,
      versiUnggahanAktif,
      daftarBerkas,
      riwayatUnggahan,
      tampilkanPesan,
    ]
  );

  const buatSnapshotBaru = useCallback(
    (namaSumber: string, dataSnapshot: BerkasRecord[]) => {
      const sekarang = new Date();
      const waktu = `${String(sekarang.getDate()).padStart(2, '0')} ${
        BULAN_ID[sekarang.getMonth()]
      } ${sekarang.getFullYear()}, ${String(sekarang.getHours()).padStart(2, '0')}:${String(
        sekarang.getMinutes()
      ).padStart(2, '0')} WIB`;
      const idBaru = `v-${Date.now()}`;
      const nextRiwayat = [
        {
          id: idBaru,
          waktu,
          namaFile: namaSumber,
          pengunggah: `${AKUN_PERAN.ADMIN.nama} (Admin)`,
          jumlahValid: dataSnapshot.length,
          daftarBerkasSnapshot: structuredClone(dataSnapshot),
        },
        ...riwayatUnggahan,
      ].slice(0, MAX_SNAPSHOTS);
      return { idBaru, nextRiwayat };
    },
    [riwayatUnggahan]
  );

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

  // Login & Logout Admin
  const handleLoginBerhasil = (_role: Peran) => {
    setPeran('ADMIN');
    setLoginModalOpen(false);
    setHalamanAktif((prev) => (prev === 'beranda' ? 'pantau' : prev));
    try {
      sessionStorage.setItem('simon_spp_session_role', 'ADMIN');
    } catch {
      // ignore
    }
    tampilkanPesan('Berhasil masuk ke Dashboard Admin');
  };

  const handleKeluarSesi = () => {
    setPeran('USER');
    setHalamanAktif('beranda');
    tutupDatePicker();
    setKpiModalKunci(null);
    setDrawerBerkasId(null);
    setFormModalOpen(false);
    setEditingBerkasId(null);
    setMobileSidebarOpen(false);
    try {
      sessionStorage.removeItem('simon_spp_session_role');
    } catch {
      // ignore
    }
    fetch('/api/auth', { method: 'DELETE', credentials: 'same-origin' }).catch(() => {});
    tampilkanPesan('Keluar dari Dashboard Admin');
  };

  const handlePindahHalaman = (halaman: HalamanAktif) => {
    if ((halaman === 'unggah' || halaman === 'kelola' || halaman === 'kolom') && peran !== 'ADMIN') {
      tampilkanPesan('Hanya Admin yang berwenang mengakses halaman ini.');
      setHalamanAktif('pantau');
      setMobileSidebarOpen(false);
      return;
    }
    setHalamanAktif(halaman);
    setMobileSidebarOpen(false);
  };

  const handleHapusSemuaPilihan = (tanpaToast = false) => {
    setKartuKpiAktif(null);
    setIrisanDonatAktif(null);
    setBulanPosisiFilter(null);
    setPeriodeBulanDari('');
    setPeriodeBulanSampai('');
    setStatusFilter('ALL');
    setKataKunci('');
    setKecamatan('ALL');
    setDesaFilter('ALL');
    setPermohonan('ALL');
    setPetugas('ALL');
    setNamaPUFilter('ALL');
    setNamaPGFilter('ALL');
    setKondisiKhusus('ALL');
    setModeUrutPantau('DEFAULT');
    setHalamanTabel(1);
    if (!tanpaToast) tampilkanPesan('Semua pilihan saring data telah dihapus');
  };

  const handleKembaliKeUtama = () => {
    handleHapusSemuaPilihan(true);
    handlePindahHalaman(peran === 'ADMIN' ? 'pantau' : 'beranda');
  };

  // Opsi dropdown filter dinamis & datalist (100% mengikuti berkas OPNAME aktif)
  const {
    opsiKecamatan,
    opsiDesa,
    opsiPermohonan,
    opsiPetugas,
    opsiNamaPU,
    jumlahTanpaPU,
    opsiNamaPG,
    jumlahTanpaPG,
    opsiTahunPosisi,
    dlKecamatan,
    dlPermohonan,
    dlNamaPU,
    dlNamaPG,
    dlPosisi,
  } = useMemo(() => {
    const setKec = new Set<string>();
    const setDesa = new Set<string>();
    const setPerm = new Set<string>();
    const setPet = new Set<string>();
    const mapPU = new Map<string, number>();
    const mapPG = new Map<string, number>();
    let tanpaPU = 0;
    let tanpaPG = 0;
    const setThn = new Set<number>();
    const dlPos = new Set<string>();

    daftarBerkas.forEach((b) => {
      if (b.kecamatan && b.kecamatan !== '-') {
        setKec.add(b.kecamatan);
      }
      const desaNorm = normalisasiNamaTeks(b.desa || '');
      if (desaNorm && desaNorm !== '-' && (kecamatan === 'ALL' || b.kecamatan === kecamatan)) {
        setDesa.add(desaNorm);
      }
      if (b.permohonan && b.permohonan !== '-') setPerm.add(b.permohonan);
      if (b.petugas && b.petugas !== '-' && !/^ALIH\s*MEDIA\b/i.test(b.petugas)) {
        setPet.add(b.petugas);
        dlPos.add(b.petugas);
      }
      const posNorm = normalisasiNamaTeks(b.posisiAsli || '');
      if (posNorm && !/^ALIH\s*MEDIA\b/i.test(posNorm)) {
        dlPos.add(posNorm);
      }

      const adalahBerkasUkur = Boolean(b.noBerkasUkur || !b.nonUkur);
      const puNorm = normalisasiNamaTeks(b.namaPU || '');
      if (!puNorm) {
        tanpaPU += 1;
      } else if (adalahBerkasUkur) {
        mapPU.set(puNorm, (mapPU.get(puNorm) || 0) + 1);
      }

      const pgNorm = normalisasiNamaTeks(b.namaPG || '');
      if (!pgNorm) {
        tanpaPG += 1;
      } else {
        mapPG.set(pgNorm, (mapPG.get(pgNorm) || 0) + 1);
      }

      if (adalahTanggalISOValid(b.tanggalPosisiISO)) {
        setThn.add(Number(b.tanggalPosisiISO.slice(0, 4)));
      }
    });
    tabelPemetaanStatus.forEach((m) => {
      const k = normalisasiNamaTeks(m.kodeExcel);
      if (k && !/^ALIH\s*MEDIA\b/i.test(k)) dlPos.add(k);
    });

    const sortId = (s: Set<string>) =>
      Array.from(s)
        .filter((v) => v && v !== '-')
        .sort((a, b) => a.localeCompare(b, 'id'));

    const kecSorted = sortId(setKec);
    const permSorted = sortId(setPerm);
    const puEntries = Array.from(mapPU.entries()).sort((a, b) => a[0].localeCompare(b[0], 'id'));
    const pgEntries = Array.from(mapPG.entries()).sort((a, b) => a[0].localeCompare(b[0], 'id'));
    const adaData = daftarBerkas.length > 0;

    return {
      opsiKecamatan: kecSorted,
      opsiDesa: sortId(setDesa),
      opsiPermohonan: permSorted,
      opsiPetugas: sortId(setPet),
      opsiNamaPU: puEntries,
      jumlahTanpaPU: tanpaPU,
      opsiNamaPG: pgEntries,
      jumlahTanpaPG: tanpaPG,
      opsiTahunPosisi: Array.from(setThn).sort((a, b) => a - b),
      dlKecamatan: adaData ? kecSorted : [...MASTER_KECAMATAN].sort(),
      dlPermohonan: adaData ? permSorted : [...MASTER_PERMOHONAN].sort(),
      dlNamaPU: adaData ? puEntries.map(([n]) => n) : [...MASTER_NAMA_PU].sort(),
      dlNamaPG: adaData ? pgEntries.map(([n]) => n) : [...MASTER_NAMA_PG].sort(),
      dlPosisi:
        dlPos.size > 0
          ? Array.from(dlPos).sort((a, b) => a.localeCompare(b, 'id'))
          : [...MASTER_POSISI].sort(),
    };
  }, [daftarBerkas, tabelPemetaanStatus, kecamatan]);

  // Statistik
  const stats = useMemo(() => hitungStatistikData(daftarBerkas), [daftarBerkas]);

  // Penyaringan data (untuk tabel utama & tren bulanan)
  const filterDataPantau = useCallback(
    (abaikanBulan: boolean) => {
      const q = kataKunci.trim().toLowerCase();
      return daftarBerkas.filter((b) => {
        const nomorGabung = `${b.noBerkas}/${b.tahun}`.toLowerCase();
        const cocokCari =
          !q ||
          nomorGabung.includes(q) ||
          String(b.noBerkas).toLowerCase().includes(q) ||
          String(b.noBerkasUkur || '').toLowerCase().includes(q) ||
          String(b.nonUkur || '').toLowerCase().includes(q) ||
          String(b.nama).toLowerCase().includes(q) ||
          String(b.namaPU || '').toLowerCase().includes(q) ||
          String(b.namaPG || '').toLowerCase().includes(q) ||
          String(b.desa || '').toLowerCase().includes(q) ||
          String(b.statusStandar || '').toLowerCase().includes(q);

        let cocokKpi = true;
        if (kartuKpiAktif === 'SPP') cocokKpi = b.statusStandar === 'Diproses SPP';
        else if (kartuKpiAktif === 'DISURATI_TUTUP') {
          cocokKpi = b.statusStandar === 'Disurati' || b.statusStandar === 'Ditutup';
        } else if (kartuKpiAktif === 'SELESAI_GROUP') {
          cocokKpi = b.statusStandar === 'LOKET' || b.statusStandar === 'PHP';
        } else if (kartuKpiAktif === 'BELUM_SELESAI') {
          cocokKpi = !adalahStatusTuntas(b.statusStandar);
        }

        let cocokDonat = true;
        if (irisanDonatAktif === 'SPP') cocokDonat = b.statusStandar === 'Diproses SPP';
        else if (irisanDonatAktif === 'PHP') cocokDonat = b.statusStandar === 'PHP';
        else if (irisanDonatAktif === 'LOKET') cocokDonat = b.statusStandar === 'LOKET';
        else if (irisanDonatAktif === 'DISURATI_TUTUP') {
          cocokDonat = b.statusStandar === 'Disurati' || b.statusStandar === 'Ditutup';
        } else if (irisanDonatAktif === 'SP_BA_307') {
          cocokDonat = b.statusStandar === 'SP BA' || b.statusStandar === '307';
        } else if (irisanDonatAktif === 'MASALAH_LAIN') {
          cocokDonat = b.statusStandar === 'Bermasalah' || b.statusStandar === 'Lainnya';
        }

        const cocokStatus = statusFilter === 'ALL' || b.statusStandar === statusFilter;
        const cocokKec = kecamatan === 'ALL' || b.kecamatan === kecamatan;
        const desaNorm = normalisasiNamaTeks(b.desa || '');
        const cocokDesa = desaFilter === 'ALL' || desaNorm === desaFilter;
        const cocokPerm = permohonan === 'ALL' || b.permohonan === permohonan;
        const cocokPet = petugas === 'ALL' || b.petugas === petugas;

        const puNorm = normalisasiNamaTeks(b.namaPU || '');
        const adalahBerkasUkur = Boolean(b.noBerkasUkur || !b.nonUkur);
        const cocokPU =
          namaPUFilter === 'ALL'
            ? true
            : namaPUFilter === 'TANPA_PU'
            ? !puNorm
            : adalahBerkasUkur && puNorm === namaPUFilter;

        const pgNorm = normalisasiNamaTeks(b.namaPG || '');
        const cocokPG =
          namaPGFilter === 'ALL'
            ? true
            : namaPGFilter === 'TANPA_PG'
            ? !pgNorm
            : pgNorm === namaPGFilter;

        const cocokPeriode = cocokRentangBulan(
          b.tanggalPosisiISO,
          periodeBulanDari,
          periodeBulanSampai
        );
        const cocokBulan =
          abaikanBulan ||
          !bulanPosisiFilter ||
          (adalahTanggalISOValid(b.tanggalPosisiISO) &&
            b.tanggalPosisiISO.slice(0, 7) === bulanPosisiFilter);

        let cocokKhusus = true;
        const hari = hitungLamaHari(b.tanggalPosisiISO);
        if (kondisiKhusus === 'SELESAI_LOKET_PHP') {
          cocokKhusus = b.statusStandar === 'LOKET' || b.statusStandar === 'PHP';
        } else if (kondisiKhusus === 'BELUM_SELESAI_NON_LOKET_PHP') {
          cocokKhusus = b.statusStandar !== 'LOKET' && b.statusStandar !== 'PHP';
        } else if (kondisiKhusus === 'LEBIH_14_HARI') {
          cocokKhusus = hari !== null && hari > 14 && !adalahStatusTuntas(b.statusStandar);
        } else if (kondisiKhusus === 'BELUM_SETOR_PU') {
          cocokKhusus = adalahBelumSetorPU(b);
        } else if (kondisiKhusus === 'ANTRE_KORSUB') {
          cocokKhusus = adalahAntreKorsub(b);
        } else if (kondisiKhusus === 'ANTRE_KASI') {
          cocokKhusus = adalahAntreKasi(b);
        } else if (kondisiKhusus === 'KASI_BELUM_SELESAI') {
          cocokKhusus = adalahKasiBelumSelesai(b);
        } else if (kondisiKhusus === 'DATA_JANGGAL') {
          cocokKhusus = b.tahunJanggal === true || b.tanggalJanggal === true;
        } else if (kondisiKhusus === 'TIDAK_DI_UNGGAHAN') {
          cocokKhusus = b.tidakDiUnggahanTerakhir === true;
        } else if (kondisiKhusus === 'BERKAS_GANDA') {
          cocokKhusus = b.berkasGanda === true;
        }

        return (
          cocokCari &&
          cocokKpi &&
          cocokDonat &&
          cocokStatus &&
          cocokKec &&
          cocokDesa &&
          cocokPerm &&
          cocokPet &&
          cocokPU &&
          cocokPG &&
          cocokPeriode &&
          cocokBulan &&
          cocokKhusus
        );
      });
    },
    [
      daftarBerkas,
      kataKunci,
      kartuKpiAktif,
      irisanDonatAktif,
      statusFilter,
      kecamatan,
      desaFilter,
      permohonan,
      petugas,
      namaPUFilter,
      namaPGFilter,
      periodeBulanDari,
      periodeBulanSampai,
      bulanPosisiFilter,
      kondisiKhusus,
    ]
  );

  const dataTersaringTanpaBulan = useMemo(() => filterDataPantau(true), [filterDataPantau]);
  const dataTersaringPenuh = useMemo(() => filterDataPantau(false), [filterDataPantau]);
  const dataTersaringTerurut = useMemo(
    () => urutkanDaftarBerkas(dataTersaringPenuh, modeUrutPantau),
    [dataTersaringPenuh, modeUrutPantau]
  );

  const bolehLihatKet = peran ? izinKeterangan[peran] === true : true;
  const versiAktifObj = riwayatUnggahan.find((r) => r.id === versiUnggahanAktif);
  const drawerBerkas = drawerBerkasId
    ? daftarBerkas.find((b) => b.id === drawerBerkasId) || null
    : null;

  // Date picker helpers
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
    if (datePickerState.terbuka && datePickerState.targetId === targetId && adalahTanggalISOValid(iso)) {
      const [y, m] = iso.split('-');
      setDatePickerState((prev) => ({
        ...prev,
        selectedIso: iso,
        viewYear: Number(y),
        viewMonth: Number(m) - 1,
      }));
    }
  };

  // Handler aksi-aksi utama
  const handlePilihKartuKpi = (kunci: string) => {
    setKpiModalKunci(kunci);
    setKpiModalSubFilter('SEMUA');
    setKpiModalCari('');
    setKpiModalHalaman(1);
  };

  const handleTerapkanKpiModalKeTabel = () => {
    if (!kpiModalKunci) return;
    const kunci = kpiModalKunci;
    const sub = kpiModalSubFilter;
    const cari = kpiModalCari;
    setKpiModalKunci(null);

    setIrisanDonatAktif(null);
    setBulanPosisiFilter(null);
    setKataKunci(cari);
    setHalamanTabel(1);

    if (sub === 'SP_BA_307') {
      setKartuKpiAktif(null);
      setStatusFilter('ALL');
      setIrisanDonatAktif('SP_BA_307');
      setKondisiKhusus('ALL');
    } else if (sub === 'MASALAH_LAIN') {
      setKartuKpiAktif(null);
      setStatusFilter('ALL');
      setIrisanDonatAktif('MASALAH_LAIN');
      setKondisiKhusus('ALL');
    } else if (sub === 'AKTIF') {
      setKartuKpiAktif('BELUM_SELESAI');
      setStatusFilter('ALL');
      setKondisiKhusus('ALL');
    } else if ((STATUS_STANDAR_LIST as string[]).includes(sub)) {
      setKartuKpiAktif(null);
      setStatusFilter(sub);
      setKondisiKhusus('ALL');
    } else {
      setKartuKpiAktif(kunci);
      setStatusFilter('ALL');
      setKondisiKhusus(sub === 'LEBIH_14' ? 'LEBIH_14_HARI' : 'ALL');
    }

    const sec = document.getElementById('section-daftar-monitoring');
    if (sec && sec.scrollIntoView) {
      sec.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    tampilkanPesan('Daftar tabel utama disaring ke kelompok kartu yang dipilih.');
  };

  const handleEksporExcel = (data: BerkasRecord[]) => {
    if (data.length === 0) {
      tampilkanPesan('Tidak ada data berkas untuk diekspor');
      return;
    }
    const count = eksporKeExcelOpname(data, bolehLihatKet);
    tampilkanPesan(
      `Berhasil mengekspor ${count.toLocaleString('id-ID')} berkas ke format Excel OPNAME (.xlsx).`
    );
  };

  // Quick update Kelola Berkas (masuk antrean draf, belum tayang ke publik sebelum Verifikasi)
  const handleQuickUpdatePosisi = (idBerkas: string, posisiBaru: string) => {
    if (peran !== 'ADMIN') return;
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
    tampilkanPesan(
      `Posisi ${recordBaru.berkas} diubah ke ${
        posisiBaru || '(Kosong)'
      } (${formatTanggalTeks(tglHariIni)}) — tersimpan sebagai draf, menunggu Verifikasi.`
    );
  };

  const handleQuickUpdateTanggalPosisi = (idBerkas: string, tglBaru: string) => {
    if (peran !== 'ADMIN') return;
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
    tampilkanPesan(
      `Tanggal posisi ${recordBaru.berkas} diubah — tersimpan sebagai draf, menunggu Verifikasi.`
    );
  };

  const handleQuickUpdateKeterangan = (idBerkas: string, ketBaru: string) => {
    if (peran !== 'ADMIN') return;
    const basis = daftarBerkasKelola.find((b) => b.id === idBerkas);
    if (!basis) return;
    const nilaiBaru = String(ketBaru || '').trim();
    if (nilaiBaru === (basis.keterangan || '').trim()) return;

    const recordBaru: BerkasRecord = {
      ...basis,
      keterangan: nilaiBaru,
    };
    simpanKeDraf(recordBaru);
    tampilkanPesan(
      `Keterangan ${recordBaru.berkas} diubah — tersimpan sebagai draf, menunggu Verifikasi.`
    );
  };

  const handleSimpanSnapshotManual = async () => {
    if (peran !== 'ADMIN') return;
    const { idBaru, nextRiwayat } = buatSnapshotBaru(
      'Simpan Cadangan Manual (Dashboard Admin)',
      daftarBerkas
    );
    setRiwayatUnggahan(nextRiwayat);
    setVersiUnggahanAktif(idBaru);
    await persistAll({ riwayatUnggahan: nextRiwayat, versiUnggahanAktif: idBaru });
    tampilkanPesan('Cadangan versi terbaru berhasil disimpan ke Riwayat Versi.');
  };

  // Simpan dari Modal Form Tambah / Edit Berkas (masuk antrean draf, menunggu Verifikasi)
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
    if (peran !== 'ADMIN') return false;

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
      tampilkanPesan(
        `Berkas ${finalRecord.berkas} masuk antrean draf — menunggu Verifikasi. Silakan lanjut input berkas berikutnya.`
      );
    } else {
      tutupDatePicker();
      setFormModalOpen(false);
      setEditingBerkasId(null);
      tampilkanPesan(
        `Perubahan ${finalRecord.berkas} masuk antrean draf — menunggu Verifikasi.`
      );
    }
    return true;
  };

  const handleHapusBerkasAktif = async (id: string) => {
    if (peran !== 'ADMIN') return;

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
      tampilkanPesan(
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
    tampilkanPesan(`Berkas ${asli.berkas} ditandai untuk dihapus — menunggu Verifikasi.`);
  };

  // Antrean Draf, Verifikasi Utama & Koneksi Google Sheets
  const handleBatalSatuDraf = (id: string) => {
    if (peran !== 'ADMIN') return;
    const item = drafPerubahan[id];
    const label = item?.berkasBaru?.berkas || item?.berkasLama?.berkas || '';
    setDrafPerubahan((prev) => {
      const next = { ...prev };
      delete next[id];
      return next;
    });
    tampilkanPesan(`Draf perubahan ${label} dibatalkan.`);
  };

  const handleBatalSemuaDraf = () => {
    if (peran !== 'ADMIN') return;
    setDrafPerubahan({});
    tampilkanPesan('Semua draf yang menunggu verifikasi dibatalkan.');
  };

  const handleKonfirmasiVerifikasi = async (opsi: {
    catatan: string;
    kirimKeSheets: boolean;
    unduhExcel: boolean;
  }) => {
    if (peran !== 'ADMIN' || Object.keys(drafPerubahan).length === 0) return;

    setSedangVerifikasi(true);
    const prevState = {
      daftarBerkas,
      riwayatUnggahan,
      versiUnggahanAktif,
    };

    try {
      const { nextList, upserts, deletes, ringkasan } = terapkanDrafKeDaftarUtama(
        daftarBerkas,
        drafPerubahan
      );
      const evaluated = evaluasiSemuaBerkas(nextList, aturanCtx);
      const { idBaru, nextRiwayat } = buatSnapshotBaru(
        `Verifikasi Admin (${ringkasan.total} perubahan)${
          opsi.catatan ? ` — ${opsi.catatan}` : ''
        }`,
        evaluated
      );

      setDaftarBerkas(evaluated);
      setRiwayatUnggahan(nextRiwayat);
      setVersiUnggahanAktif(idBaru);

      const ok = await persistAll({
        daftarBerkas: evaluated,
        riwayatUnggahan: nextRiwayat,
        versiUnggahanAktif: idBaru,
        petugasDikenal,
      });

      if (!ok) {
        setDaftarBerkas(prevState.daftarBerkas);
        setRiwayatUnggahan(prevState.riwayatUnggahan);
        setVersiUnggahanAktif(prevState.versiUnggahanAktif);
        tampilkanPesan('Gagal menyimpan ke server, draf tetap aman.');
        return;
      }

      let sheetsResult: SheetsSyncPushResult | null = null;
      if (opsi.kirimKeSheets) {
        try {
          const res = await fetch('/api/sheets-sync', {
            method: 'POST',
            credentials: 'same-origin',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              action: 'push',
              upserts: upserts.map((u) => berkasKePayloadSheets(u.record, u.kunciLama)),
              deletes: deletes.map((d) => berkasKePayloadSheets(d)),
            }),
          });
          const data = (await res.json()) as SheetsSyncPushResult & {
            config?: SheetsSyncConfigPublic;
          };
          if (data.config) setSheetsConfig(data.config);
          sheetsResult = {
            ok: Boolean(res.ok && data.ok),
            message: data.message,
            updated: data.updated,
            inserted: data.inserted,
            deleted: data.deleted,
            spreadsheetName: data.spreadsheetName,
            sheetName: data.sheetName,
            syncedAt: data.syncedAt,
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
        eksporKeExcelOpname(evaluated, bolehLihatKet);
      }

      setDrafPerubahan({});
      if (kelolaTab === 'DRAF') {
        setKelolaTab('ALL');
        setKelolaHalaman(1);
      }
      setHasilVerifikasiTerakhir({
        waktu: new Date().toLocaleString('id-ID'),
        totalBerkas: ringkasan.total,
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
      tampilkanPesan(
        `Verifikasi berhasil: ${ringkasan.total} perubahan diterapkan ke Berkas Utama.${pesanSheets}`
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
      if (saveData.config) {
        setSheetsConfig(saveData.config);
      }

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
        tampilkanPesan('Koneksi Google Sheets diputuskan.');
      } else {
        tampilkanPesan(data.message || 'Gagal memutuskan koneksi Google Sheets.');
      }
    } catch {
      tampilkanPesan('Gagal menghubungi server.');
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
      tampilkanPesan(res.alasan);
      return;
    }
    setVerifikasiModalOpen(false);
    await handleTerapkanUnggahan(res.pratinjau, 'GABUNG');
  };

  // Impor Excel & Reset Bawaan
  const handleResetOpnameBawaan = async () => {
    if (peran !== 'ADMIN') return;
    const nextPemetaan = structuredClone(DEFAULT_PEMETAAN_STATUS);
    const nextAlias = structuredClone(DEFAULT_NAMA_PETUGAS);
    const nextDikenal = [...DEFAULT_PETUGAS_DIKENAL];
    const nextBerkas = hidrasiDataOpname({
      tabelPemetaanStatus: nextPemetaan,
      tabelNamaPetugas: nextAlias,
      petugasDikenal: new Set(nextDikenal),
    });
    const nextRiwayat: RiwayatUnggahanItem[] = [
      {
        id: 'opname-bawaan',
        waktu: 'Data Awal Sheet OPNAME',
        namaFile: 'Opname Berkas SP 2026.xlsx (Sheet OPNAME)',
        pengunggah: 'Data Bawaan Excel',
        jumlahValid: nextBerkas.length,
        daftarBerkasSnapshot: structuredClone(nextBerkas),
      },
    ];

    setTabelPemetaanStatus(nextPemetaan);
    setTabelNamaPetugas(nextAlias);
    setPetugasDikenal(nextDikenal);
    setDaftarBerkas(nextBerkas);
    setRiwayatUnggahan(nextRiwayat);
    setVersiUnggahanAktif('opname-bawaan');
    setDrafPerubahan({});

    await persistAll({
      tabelPemetaanStatus: nextPemetaan,
      tabelNamaPetugas: nextAlias,
      petugasDikenal: nextDikenal,
      daftarBerkas: nextBerkas,
      riwayatUnggahan: nextRiwayat,
      versiUnggahanAktif: 'opname-bawaan',
    });
    tampilkanPesan(
      `Data berhasil direset ke ${nextBerkas.length.toLocaleString('id-ID')} berkas bawaan OPNAME.`
    );
  };

  const handleTerapkanUnggahan = async (info: PratinjauImport, modeImpor: ModeImpor) => {
    if (peran !== 'ADMIN') return;
    const sumberData =
      modeImpor === 'GANTI_PENUH' ? info.hasilBerkasBaruOnly : info.hasilBerkas;
    const cloned = structuredClone(sumberData);
    const evaluated = evaluasiSemuaBerkas(cloned, aturanCtx);
    const setDikenal =
      modeImpor === 'GANTI_PENUH' ? new Set<string>() : new Set<string>(petugasDikenal);
    evaluated.forEach((b) => {
      if (b.statusStandar === 'Diproses SPP') {
        if (b.petugas && b.petugas !== '-') setDikenal.add(normalisasiNamaTeks(b.petugas));
        if (b.posisiAsli) setDikenal.add(normalisasiNamaTeks(b.posisiAsli));
      }
    });
    const nextDikenal = Array.from(setDikenal);
    const labelSnapshot =
      modeImpor === 'GANTI_PENUH' ? `${info.namaFile} (Ganti Penuh)` : `${info.namaFile} (Gabung)`;
    const { idBaru, nextRiwayat } = buatSnapshotBaru(labelSnapshot, evaluated);

    setPetugasDikenal(nextDikenal);
    setDaftarBerkas(evaluated);
    setRiwayatUnggahan(nextRiwayat);
    setVersiUnggahanAktif(idBaru);
    setDrafPerubahan({});
    setKelolaNamaPU('ALL');
    setKelolaNamaPG('ALL');
    setKelolaStatus('ALL');
    setKelolaKataKunci('');
    setKelolaHalaman(1);

    await persistAll({
      petugasDikenal: nextDikenal,
      daftarBerkas: evaluated,
      riwayatUnggahan: nextRiwayat,
      versiUnggahanAktif: idBaru,
    });

    handleHapusSemuaPilihan(true);
    setHalamanAktif('pantau');
    tampilkanPesan(
      `Data dari "${info.namaFile}" (${evaluated.length.toLocaleString('id-ID')} berkas • ${
        modeImpor === 'GANTI_PENUH' ? 'Ganti Penuh' : 'Gabung'
      }) berhasil diterapkan.`
    );
  };

  const handlePulihkanVersi = async (id: string) => {
    if (peran !== 'ADMIN') return;
    const target = riwayatUnggahan.find((r) => r.id === id);
    if (!target || !Array.isArray(target.daftarBerkasSnapshot)) {
      tampilkanPesan('Snapshot versi tersebut tidak ditemukan.');
      return;
    }
    const restored = evaluasiSemuaBerkas(structuredClone(target.daftarBerkasSnapshot), aturanCtx);
    setDaftarBerkas(restored);
    setVersiUnggahanAktif(target.id);
    setDrafPerubahan({});
    await persistAll({ daftarBerkas: restored, versiUnggahanAktif: target.id });
    tampilkanPesan(
      `Data lengkap dikembalikan ke versi ${target.waktu} (${restored.length.toLocaleString('id-ID')} berkas).`
    );
  };

  // Atur Status & Nama
  const reEvaluasiDenganAturanBaru = async (
    nextPemetaan: PemetaanStatus[],
    nextAlias: AliasPetugas[],
    pesanToast: string
  ) => {
    const evaluated = evaluasiSemuaBerkas(daftarBerkas, {
      tabelPemetaanStatus: nextPemetaan,
      tabelNamaPetugas: nextAlias,
      petugasDikenal: new Set(petugasDikenal),
    });
    setTabelPemetaanStatus(nextPemetaan);
    setTabelNamaPetugas(nextAlias);
    setDaftarBerkas(evaluated);
    await persistAll({
      tabelPemetaanStatus: nextPemetaan,
      tabelNamaPetugas: nextAlias,
      daftarBerkas: evaluated,
    });
    tampilkanPesan(pesanToast);
  };

  const handleUbahPemetaanStatus = async (idx: number, statusBaru: string) => {
    if (peran !== 'ADMIN') return;
    const target = tabelPemetaanStatus[idx];
    if (!target) return;
    if (normalisasiNamaTeks(target.kodeExcel) === 'LOKET' && statusBaru === 'PHP') {
      tampilkanPesan('Status standar PHP tidak tersedia untuk tulisan LOKET.');
      return;
    }
    const nextPemetaan = tabelPemetaanStatus.map((row, i) =>
      i === idx ? { ...row, statusStandar: statusBaru } : row
    );
    await reEvaluasiDenganAturanBaru(
      nextPemetaan,
      tabelNamaPetugas,
      `Tulisan "${target.kodeExcel}" sekarang dipetakan ke "${statusBaru}"`
    );
  };

  const handleTambahPemetaanStatus = async (
    kodeRaw: string,
    statusStandarRaw: string,
    ketRaw: string
  ) => {
    if (peran !== 'ADMIN') return;
    const kodeExcel = normalisasiNamaTeks(kodeRaw);
    if (!kodeExcel) {
      tampilkanPesan('Isi nilai kolom Posisi terlebih dahulu.');
      return;
    }
    const statusStandar =
      kodeExcel === 'LOKET' && statusStandarRaw === 'PHP' ? 'LOKET' : statusStandarRaw;
    const keterangan = ketRaw.trim() || `Dipetakan ke ${statusStandar}`;
    const existingIdx = tabelPemetaanStatus.findIndex(
      (m) => normalisasiNamaTeks(m.kodeExcel) === kodeExcel
    );
    const nextPemetaan =
      existingIdx !== -1
        ? tabelPemetaanStatus.map((m, i) =>
            i === existingIdx ? { ...m, statusStandar, keterangan } : m
          )
        : [{ kodeExcel, statusStandar, keterangan }, ...tabelPemetaanStatus];

    await reEvaluasiDenganAturanBaru(
      nextPemetaan,
      tabelNamaPetugas,
      `Aturan pemetaan "${kodeExcel}" → "${statusStandar}" disimpan.`
    );
  };

  const handleHapusPemetaanStatus = async (idx: number) => {
    if (peran !== 'ADMIN') return;
    const removed = tabelPemetaanStatus[idx];
    const nextPemetaan = tabelPemetaanStatus.filter((_, i) => i !== idx);
    await reEvaluasiDenganAturanBaru(
      nextPemetaan,
      tabelNamaPetugas,
      `Aturan pemetaan "${removed ? removed.kodeExcel : ''}" dihapus.`
    );
  };

  const handleTambahAliasNama = async (mentahRaw: string, standarRaw: string) => {
    if (peran !== 'ADMIN') return;
    const mentah = normalisasiNamaTeks(mentahRaw);
    const standar = normalisasiNamaTeks(standarRaw);
    if (!mentah || !standar) {
      tampilkanPesan('Isi kedua kolom nama petugas terlebih dahulu');
      return;
    }
    const existingIdx = tabelNamaPetugas.findIndex(
      (a) => normalisasiNamaTeks(a.mentah) === mentah
    );
    const nextAlias =
      existingIdx !== -1
        ? tabelNamaPetugas.map((a, i) => (i === existingIdx ? { ...a, standar } : a))
        : [{ mentah, standar }, ...tabelNamaPetugas];

    await reEvaluasiDenganAturanBaru(
      tabelPemetaanStatus,
      nextAlias,
      `Alias nama disimpan: "${mentah}" menjadi "${standar}"`
    );
  };

  const handleHapusAliasNama = async (idx: number) => {
    if (peran !== 'ADMIN') return;
    const nextAlias = tabelNamaPetugas.filter((_, i) => i !== idx);
    await reEvaluasiDenganAturanBaru(
      tabelPemetaanStatus,
      nextAlias,
      'Aturan alias nama dihapus dan data diperbarui ulang.'
    );
  };

  const handleToggleIzinKolom = async (role: 'USER') => {
    if (peran !== 'ADMIN') {
      tampilkanPesan('Hanya Admin yang berwenang mengubah visibilitas kolom.');
      return;
    }
    const nextIzin = { ...izinKeterangan, [role]: !izinKeterangan[role] };
    setIzinKeterangan(nextIzin);
    await persistAll({ izinKeterangan: nextIzin });
    tampilkanPesan(
      nextIzin[role]
        ? 'Kolom KETERANGAN ditampilkan untuk Dashboard User'
        : 'Kolom KETERANGAN disembunyikan untuk Dashboard User'
    );
  };

  return (
    <>
      {/* Watermark Logo Resmi ATR/BPN — stay di tengah layar dengan efek gradasi halus */}
      <div
        id="atrbpn-center-watermark"
        aria-hidden="true"
        className={`pointer-events-none select-none fixed inset-y-0 right-0 z-[25] flex items-center justify-center overflow-hidden ${
          peran === 'ADMIN' ? 'left-0 lg:left-[248px]' : 'left-0'
        }`}
      >
        <div className="relative flex items-center justify-center">
          <div
            className="absolute w-[440px] h-[440px] sm:w-[540px] sm:h-[540px] rounded-full opacity-35 blur-3xl"
            style={{
              background:
                'radial-gradient(circle, rgba(37, 124, 255, 0.18) 0%, rgba(229, 160, 0, 0.14) 48%, rgba(255, 255, 255, 0) 74%)',
            }}
          />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/assets/logo-atrbpn.png"
            alt=""
            className="atrbpn-watermark-img relative w-[290px] sm:w-[370px] lg:w-[430px] h-auto object-contain opacity-[0.095] drop-shadow-[0_12px_28px_rgba(10,37,71,0.12)]"
          />
        </div>
      </div>

      <div id="app-shell" className="relative z-10 flex min-h-screen w-full">
        <Sidebar
          peran={peran}
          desktopFixed={peran === 'ADMIN'}
          halamanAktif={halamanAktif}
          jumlahDrafVerifikasi={peran === 'ADMIN' ? jumlahDrafVerifikasi : 0}
          mobileOpen={mobileSidebarOpen}
          onCloseMobile={() => setMobileSidebarOpen(false)}
          onPindahHalaman={handlePindahHalaman}
          onKembaliKeUtama={handleKembaliKeUtama}
          onBukaLoginAdmin={() => {
            setMobileSidebarOpen(false);
            setLoginModalOpen(true);
          }}
          onKeluarSesi={handleKeluarSesi}
        />

        <div className="flex-1 flex flex-col min-w-0">
          <TopHeader
            peran={peran}
            halamanAktif={halamanAktif}
            jumlahBerkas={daftarBerkas.length}
            versiAktifObj={versiAktifObj}
            kataKunci={kataKunci}
            stats={stats}
            anomaliOpen={anomaliOpen}
            quickSearchRef={quickSearchRef}
            onOpenMobileSidebar={() => setMobileSidebarOpen(true)}
            onPindahHalaman={handlePindahHalaman}
            onKembaliKeUtama={handleKembaliKeUtama}
            onQuickSearchChange={(val) => {
              setKataKunci(val);
              setHalamanTabel(1);
              if (halamanAktif !== 'pantau') handlePindahHalaman('pantau');
            }}
            onToggleAnomali={() => setAnomaliOpen((o) => !o)}
            onSelectKondisiAnomali={(kode) => {
              setAnomaliOpen(false);
              handlePindahHalaman('pantau');
              setKondisiKhusus(kode);
              setHalamanTabel(1);
            }}
            onTambahBerkas={() => {
              tutupDatePicker();
              setEditingBerkasId(null);
              setFormModalOpen(true);
            }}
            onBukaLoginAdmin={() => setLoginModalOpen(true)}
          />

          <main
            className={`${
              peran === 'ADMIN'
                ? 'px-5 sm:px-7 max-w-[1480px]'
                : 'px-4 sm:px-6 lg:px-8 max-w-[1380px]'
            } py-5 sm:py-6 w-full mx-auto flex-1`}
          >
            {halamanAktif === 'beranda' && (
              <LandingPageView
                peran={peran}
                daftarBerkas={daftarBerkas}
                stats={stats}
                versiAktifObj={versiAktifObj}
                kataKunci={kataKunci}
                heroSearchRef={heroSearchRef}
                onKataKunciChange={(val) => {
                  setKataKunci(val);
                  setHalamanTabel(1);
                }}
                onCariKePantau={() => {
                  setHalamanAktif('pantau');
                  setHalamanTabel(1);
                }}
                onBukaRincian={(id) => setDrawerBerkasId(id)}
                onPindahHalaman={handlePindahHalaman}
                onPilihStatusKePantau={(st) => {
                  handleHapusSemuaPilihan(true);
                  if (st === 'SP_BA_307') {
                    setIrisanDonatAktif('SP_BA_307');
                  } else {
                    setStatusFilter(st);
                  }
                  setHalamanAktif('pantau');
                }}
                onPilihTahapanKePantau={(kodeTahapan) => {
                  handleHapusSemuaPilihan(true);
                  setKondisiKhusus(kodeTahapan);
                  setModeUrutPantau('TERLAMA_POSISI');
                  setHalamanAktif('pantau');
                }}
                onBukaGrafikPantau={() => {
                  setGrafikTampil(true);
                  setHalamanAktif('pantau');
                  setTimeout(() => {
                    const el = document.getElementById('bar-kontrol-grafik');
                    if (el && el.scrollIntoView) {
                      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
                    }
                  }, 120);
                }}
                onBukaLoginAdmin={() => setLoginModalOpen(true)}
              />
            )}

            {halamanAktif === 'pantau' && (
              <div id="view-pantau" className="space-y-5">
                <KpiCardsSection
                  stats={stats}
                  kartuKpiAktif={kartuKpiAktif}
                  onPilihKartu={handlePilihKartuKpi}
                />

                <PantauTableSection
                  hasil={dataTersaringTerurut}
                  totalSemuaBerkas={daftarBerkas.length}
                  bolehLihatKet={bolehLihatKet}
                  modeKolomPantau={modeKolomPantau}
                  halamanTabel={halamanTabel}
                  kataKunci={kataKunci}
                  statusFilter={statusFilter}
                  kecamatan={kecamatan}
                  desaFilter={desaFilter}
                  permohonan={permohonan}
                  petugas={petugas}
                  namaPUFilter={namaPUFilter}
                  namaPGFilter={namaPGFilter}
                  kondisiKhusus={kondisiKhusus}
                  modeUrut={modeUrutPantau}
                  kartuKpiAktif={kartuKpiAktif}
                  irisanDonatAktif={irisanDonatAktif}
                  bulanPosisiFilter={bulanPosisiFilter}
                  periodeBulanDari={periodeBulanDari}
                  periodeBulanSampai={periodeBulanSampai}
                  tahunTersedia={opsiTahunPosisi}
                  opsiKecamatan={opsiKecamatan}
                  opsiDesa={opsiDesa}
                  opsiPermohonan={opsiPermohonan}
                  opsiPetugas={opsiPetugas}
                  opsiNamaPU={opsiNamaPU}
                  jumlahTanpaPU={jumlahTanpaPU}
                  opsiNamaPG={opsiNamaPG}
                  jumlahTanpaPG={jumlahTanpaPG}
                  onUbahModeKolom={setModeKolomPantau}
                  onHapusSemuaPilihan={() => handleHapusSemuaPilihan(false)}
                  onEksporExcel={() => handleEksporExcel(dataTersaringTerurut)}
                  onKataKunciChange={(val) => {
                    setKataKunci(val);
                    setHalamanTabel(1);
                  }}
                  onStatusChange={(val) => {
                    setStatusFilter(val);
                    if (val !== 'ALL') {
                      setKartuKpiAktif(null);
                      setIrisanDonatAktif(null);
                    }
                    setHalamanTabel(1);
                  }}
                  onKecamatanChange={(val) => {
                    setKecamatan(val);
                    setDesaFilter('ALL');
                    setHalamanTabel(1);
                  }}
                  onDesaChange={(val) => {
                    setDesaFilter(val);
                    setHalamanTabel(1);
                  }}
                  onPermohonanChange={(val) => {
                    setPermohonan(val);
                    setHalamanTabel(1);
                  }}
                  onPetugasChange={(val) => {
                    setPetugas(val);
                    setHalamanTabel(1);
                  }}
                  onNamaPUChange={(val) => {
                    setNamaPUFilter(val);
                    setHalamanTabel(1);
                  }}
                  onNamaPGChange={(val) => {
                    setNamaPGFilter(val);
                    setHalamanTabel(1);
                  }}
                  onKondisiKhususChange={(val) => {
                    setKondisiKhusus(val);
                    setHalamanTabel(1);
                  }}
                  onUbahUrutan={(val) => {
                    setModeUrutPantau(val);
                    setHalamanTabel(1);
                  }}
                  onPeriodeBulanChange={(dari, sampai) => {
                    const [nDari, nSampai] = normalisasiRentangBulan(dari, sampai);
                    const tertukar = Boolean(dari && sampai && dari > sampai);
                    setPeriodeBulanDari(nDari);
                    setPeriodeBulanSampai(nSampai);
                    setBulanPosisiFilter(null);
                    setHalamanTabel(1);
                    if (tertukar) {
                      tampilkanPesan(
                        `Rentang periode disesuaikan: ${formatRentangBulanTeks(nDari, nSampai)}`
                      );
                    }
                  }}
                  onUbahHalaman={(delta) => setHalamanTabel((p) => p + delta)}
                  onBukaRincian={(id) => setDrawerBerkasId(id)}
                />

                <ChartsSection
                  stats={stats}
                  dataUntukTren={dataTersaringTanpaBulan}
                  grafikTampil={grafikTampil}
                  statusFilter={statusFilter}
                  kartuKpiAktif={kartuKpiAktif}
                  irisanDonatAktif={irisanDonatAktif}
                  donatSegmenDipilih={donatSegmenDipilih}
                  bulanPosisiFilter={bulanPosisiFilter}
                  periodeBulanDari={periodeBulanDari}
                  periodeBulanSampai={periodeBulanSampai}
                  rentangGrafikTren={rentangGrafikTren}
                  garisTotalTampil={garisTotalTampil}
                  garisSelesaiTampil={garisSelesaiTampil}
                  garisAktifTampil={garisAktifTampil}
                  onToggleGrafik={() => setGrafikTampil((g) => !g)}
                  onPilihStatusStrip={(st) => {
                    setKartuKpiAktif(null);
                    setIrisanDonatAktif(null);
                    setStatusFilter((prev) => (prev === st ? 'ALL' : st));
                    setHalamanTabel(1);
                  }}
                  onUbahRentangTren={(r) => setRentangGrafikTren(r)}
                  onToggleGarisTren={(jenis) => {
                    if (jenis === 'total') {
                      const next = !garisTotalTampil;
                      if (!next && !garisSelesaiTampil && !garisAktifTampil) return;
                      setGarisTotalTampil(next);
                    } else if (jenis === 'selesai') {
                      const next = !garisSelesaiTampil;
                      if (!garisTotalTampil && !next && !garisAktifTampil) {
                        setGarisTotalTampil(true);
                      }
                      setGarisSelesaiTampil(next);
                    } else {
                      const next = !garisAktifTampil;
                      if (!garisTotalTampil && !garisSelesaiTampil && !next) {
                        setGarisTotalTampil(true);
                      }
                      setGarisAktifTampil(next);
                    }
                  }}
                  onKlikBulanTren={(ym) => {
                    const next = bulanPosisiFilter === ym ? null : ym;
                    setBulanPosisiFilter(next);
                    setHalamanTabel(1);
                    if (next) {
                      const [th, bl] = ym.split('-');
                      const nm = `${BULAN_PANJANG[Number(bl) - 1] || bl} ${th}`;
                      tampilkanPesan(`Menampilkan berkas dengan TGL POSISI bulan ${nm}.`);
                    } else {
                      tampilkanPesan('Filter bulan grafik dihapus.');
                    }
                  }}
                  onHapusFocusTren={() => {
                    if (bulanPosisiFilter) {
                      setBulanPosisiFilter(null);
                    } else if (periodeBulanDari || periodeBulanSampai) {
                      setPeriodeBulanDari('');
                      setPeriodeBulanSampai('');
                    } else {
                      setKartuKpiAktif(null);
                      setIrisanDonatAktif(null);
                      setStatusFilter('ALL');
                    }
                    setHalamanTabel(1);
                  }}
                  onPilihIrisanDonat={(kode) => {
                    setDonatSegmenDipilih(kode);
                    setIrisanDonatAktif((prev) => (prev === kode ? null : kode));
                    setKartuKpiAktif(null);
                    setStatusFilter('ALL');
                    setHalamanTabel(1);
                  }}
                />
              </div>
            )}

              {halamanAktif === 'rekap' && (
                <RekapView
                  daftarBerkas={daftarBerkas}
                  onKembaliPantau={() => handlePindahHalaman('pantau')}
                  onLihatBerkasPU={(namaPU) => {
                    handleHapusSemuaPilihan(true);
                    setNamaPUFilter(namaPU);
                    setModeUrutPantau('TERLAMA_POSISI');
                    setHalamanAktif('pantau');
                    tampilkanPesan(`Menampilkan berkas ukur milik PU ${namaPU} (diurutkan terlama tertahan).`);
                  }}
                  onLihatBerkasPG={(namaPG) => {
                    handleHapusSemuaPilihan(true);
                    setNamaPGFilter(namaPG);
                    setModeUrutPantau('TERLAMA_POSISI');
                    setHalamanAktif('pantau');
                    tampilkanPesan(`Menampilkan berkas milik PG ${namaPG} (diurutkan terlama tertahan).`);
                  }}
                  onLihatBerkasPermohonan={(perm) => {
                    handleHapusSemuaPilihan(true);
                    setPermohonan(perm);
                    setModeUrutPantau('TERLAMA_POSISI');
                    setHalamanAktif('pantau');
                    tampilkanPesan(`Menampilkan berkas jenis ${perm}.`);
                  }}
                  onLihatBerkasWilayah={(kec, desa) => {
                    handleHapusSemuaPilihan(true);
                    if (kec && kec !== 'TANPA KECAMATAN') {
                      setKecamatan(kec);
                    }
                    if (desa && desa !== 'TANPA DESA') {
                      setDesaFilter(desa);
                    }
                    setModeUrutPantau('TERLAMA_POSISI');
                    setHalamanAktif('pantau');
                    tampilkanPesan(
                      desa && desa !== 'TANPA DESA'
                        ? `Menampilkan berkas Desa ${desa}, Kec. ${kec} (terlama tertahan).`
                        : `Menampilkan berkas Kecamatan ${kec} (terlama tertahan).`
                    );
                  }}
                  onLihatTahapan={(kodeTahapan) => {
                    handleHapusSemuaPilihan(true);
                    setKondisiKhusus(kodeTahapan);
                    setModeUrutPantau('TERLAMA_POSISI');
                    setHalamanAktif('pantau');
                    tampilkanPesan('Menampilkan berkas pada tahapan antrean yang dipilih.');
                  }}
                  onToast={tampilkanPesan}
                />
              )}

              {halamanAktif === 'kelola' && peran === 'ADMIN' && (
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
                  onKembaliPantau={() => handlePindahHalaman('pantau')}
                  onSimpanSnapshotManual={handleSimpanSnapshotManual}
                  onEksporExcelKelola={handleEksporExcel}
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
                  onToast={tampilkanPesan}
                />
              )}

              {halamanAktif === 'unggah' && (
                <UnggahView
                  peran={peran}
                  daftarBerkasLama={daftarBerkas}
                  aturanCtx={aturanCtx}
                  onKembaliPantau={() => handlePindahHalaman('pantau')}
                  onResetOpnameBawaan={handleResetOpnameBawaan}
                  onTerapkanUnggahan={handleTerapkanUnggahan}
                  onToast={tampilkanPesan}
                />
              )}

              {halamanAktif === 'riwayat' && (
                <RiwayatView
                  peran={peran}
                  riwayatUnggahan={riwayatUnggahan}
                  versiUnggahanAktif={versiUnggahanAktif}
                  onKembaliPantau={() => handlePindahHalaman('pantau')}
                  onPulihkanVersi={handlePulihkanVersi}
                />
              )}

              {halamanAktif === 'atur' && (
                <AturView
                  peran={peran}
                  tabelPemetaanStatus={tabelPemetaanStatus}
                  tabelNamaPetugas={tabelNamaPetugas}
                  onKembaliPantau={() => handlePindahHalaman('pantau')}
                  onUbahPemetaanStatus={handleUbahPemetaanStatus}
                  onTambahPemetaanStatus={handleTambahPemetaanStatus}
                  onHapusPemetaanStatus={handleHapusPemetaanStatus}
                  onTambahAliasNama={handleTambahAliasNama}
                  onHapusAliasNama={handleHapusAliasNama}
                />
              )}

              {halamanAktif === 'kolom' && (
                <KolomView
                  peran={peran}
                  izinKeterangan={izinKeterangan}
                  onKembaliPantau={() => handlePindahHalaman('pantau')}
                  onToggleIzin={handleToggleIzinKolom}
                />
              )}
          </main>

          <footer className="border-t border-slate-200/70 bg-white/70 mt-6">
            <div
              className={`${
                peran === 'ADMIN'
                  ? 'px-5 sm:px-7 max-w-[1480px]'
                  : 'px-4 sm:px-6 lg:px-8 max-w-[1380px]'
              } mx-auto py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-[11.5px] text-slate-500`}
            >
              <span className="font-semibold text-slate-600">
                SIMON SPP — Sistem Monitoring Berkas OPNAME ATR/BPN Kab. Jombang
              </span>
              <span className="tabular-nums">
                {`${daftarBerkas.length.toLocaleString('id-ID')} berkas terpantau`}
              </span>
            </div>
          </footer>
        </div>
      </div>

      {/* Modal Login Admin */}
      <LoginOverlay
        open={loginModalOpen}
        onTutup={() => setLoginModalOpen(false)}
        onLoginBerhasil={handleLoginBerhasil}
      />

      {/* Modal Daftar Cepat Kartu KPI */}
      <KpiListModal
        kpiModalKunci={kpiModalKunci}
        kpiModalSubFilter={kpiModalSubFilter}
        kpiModalCari={kpiModalCari}
        kpiModalHalaman={kpiModalHalaman}
        daftarBerkas={daftarBerkas}
        bolehLihatKet={bolehLihatKet}
        onTutup={() => setKpiModalKunci(null)}
        onSetSubFilter={(sub) => {
          setKpiModalSubFilter(sub);
          setKpiModalHalaman(1);
        }}
        onCariChange={(val) => {
          setKpiModalCari(val);
          setKpiModalHalaman(1);
        }}
        onUbahHalaman={(delta) => setKpiModalHalaman((p) => p + delta)}
        onTerapkanKeTabel={handleTerapkanKpiModalKeTabel}
        onBukaRincian={(id) => setDrawerBerkasId(id)}
      />

      {/* Modal Form Terpandu Tambah & Edit Berkas */}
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
        onToast={tampilkanPesan}
      />

      {peran === 'ADMIN' && (
        <VerifikasiModal
          open={verifikasiModalOpen}
          initialTab={verifikasiModalTab}
          drafMap={drafPerubahan}
          sheetsConfig={sheetsConfig}
          sedangVerifikasi={sedangVerifikasi}
          hasilTerakhir={hasilVerifikasiTerakhir}
          onTutup={() => setVerifikasiModalOpen(false)}
          onBatalSatuDraf={handleBatalSatuDraf}
          onBatalSemuaDraf={handleBatalSemuaDraf}
          onKonfirmasiVerifikasi={handleKonfirmasiVerifikasi}
          onSimpanDanUjiSheets={handleSimpanDanUjiSheets}
          onPutusSheets={handlePutusSheets}
          onTarikDariSheets={handleTarikDariSheets}
          onTerapkanTarikSheets={handleTerapkanTarikSheets}
          onToast={tampilkanPesan}
        />
      )}

      {/* Datalist Dinamis Mengikuti Berkas OPNAME Aktif */}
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

      {/* Panel Samping Rincian Berkas */}
      <BerkasDetailDrawer
        berkas={drawerBerkas}
        daftarBerkas={daftarBerkas}
        peran={peran}
        bolehLihatKet={bolehLihatKet}
        tabelPemetaanStatus={tabelPemetaanStatus}
        onTutup={() => setDrawerBerkasId(null)}
        onPilihBerkasLain={(id) => setDrawerBerkasId(id)}
        onEditDariDrawer={(id) => {
          setDrawerBerkasId(null);
          if (peran === 'ADMIN') {
            tutupDatePicker();
            setEditingBerkasId(id);
            setFormModalOpen(true);
          }
        }}
      />

      {/* Kotak Pesan Pemberitahuan Halus */}
      <div
        id="toast-notification"
        role="status"
        aria-live="polite"
        className={`fixed bottom-6 right-6 z-[90] pointer-events-none transition-smooth bg-navy-950 text-white px-4 py-3 rounded-xl shadow-tooltip flex items-center gap-3 text-[13px] font-medium border border-white/10 max-w-md ${
          toastVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-2'
        }`}
      >
        <span className="w-2 h-2 rounded-full bg-brand-blue shrink-0" />
        <span id="toast-message">{toastMsg || 'Informasi diperbarui'}</span>
      </div>

      {/* Popover Kalender Fleksibel */}
      <SimonDatePicker
        state={datePickerState}
        onGeserBulan={(delta) => {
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
          });
        }}
        onUbahBulanTahun={(month, year) => {
          setDatePickerState((prev) => ({
            ...prev,
            viewMonth: Number.isNaN(month) ? prev.viewMonth : month,
            viewYear: Number.isNaN(year) ? prev.viewYear : year,
          }));
        }}
        onPilihTanggal={(iso) => {
          const val = iso && adalahTanggalISOValid(iso) ? iso : '';
          if (typeof datePickerState.onCommit === 'function') {
            datePickerState.onCommit(val);
          }
          tutupDatePicker();
        }}
        onTutup={tutupDatePicker}
      />
    </>
  );
}
