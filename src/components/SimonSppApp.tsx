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
import LoginOverlay from '@/components/LoginOverlay';
import PantauTableSection from '@/components/PantauTableSection';
import RiwayatView from '@/components/RiwayatView';
import Sidebar from '@/components/Sidebar';
import SimonDatePicker, { type DatePickerState } from '@/components/SimonDatePicker';
import TopHeader from '@/components/TopHeader';
import UnggahView from '@/components/UnggahView';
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
  adalahStatusTuntas,
  adalahTanggalISOValid,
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
} from '@/lib/berkas-engine';
import {
  buatDefaultState,
  muatStateDariBrowserAtauServer,
  simpanStateKeBrowserDanServer,
} from '@/lib/storage';
import type {
  AliasPetugas,
  BerkasRecord,
  HalamanAktif,
  IzinKeterangan,
  KelolaTab,
  ModeKolom,
  PemetaanStatus,
  Peran,
  PratinjauImport,
  RentangGrafik,
  RiwayatUnggahanItem,
} from '@/types/simon';

export default function SimonSppApp() {
  const quickSearchRef = useRef<HTMLInputElement>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const datePickerAnchorRef = useRef<HTMLElement | null>(null);

  // Autentikasi & Halaman
  const [loginRoleTerpilih, setLoginRoleTerpilih] = useState<Peran>('SPP');
  const [peran, setPeran] = useState<Peran | null>(null);
  const [halamanAktif, setHalamanAktif] = useState<HalamanAktif>('pantau');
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
  const [permohonan, setPermohonan] = useState('ALL');
  const [petugas, setPetugas] = useState('ALL');
  const [kondisiKhusus, setKondisiKhusus] = useState('ALL');
  const [halamanTabel, setHalamanTabel] = useState(1);

  // Filter Kelola Berkas
  const [modeKolomKelola, setModeKolomKelola] = useState<ModeKolom>('opname');
  const [kelolaTab, setKelolaTab] = useState<KelolaTab>('ALL');
  const [kelolaKataKunci, setKelolaKataKunci] = useState('');
  const [kelolaStatus, setKelolaStatus] = useState('ALL');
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
        const sesiTersimpan = sessionStorage.getItem('simon_spp_session_role') as Peran | null;
        if (sesiTersimpan && AKUN_PERAN[sesiTersimpan]) {
          setPeran(sesiTersimpan);
          const info = AKUN_PERAN[sesiTersimpan];
          tampilkanPesan(`Masuk sebagai ${info.nama} (${info.label})`);
        }
      } catch {
        // ignore
      }
    })();

    return () => {
      active = false;
    };
  }, [tampilkanPesan]);

  // Global keyboard shortcuts (Ctrl+K, Escape) dan outside click handler
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (peran && quickSearchRef.current) quickSearchRef.current.focus();
      } else if (e.key === 'Escape') {
        if (datePickerState.terbuka) {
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
    peran,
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
    }) => {
      await simpanStateKeBrowserDanServer({
        izinKeterangan: overrides?.izinKeterangan ?? izinKeterangan,
        tabelPemetaanStatus: overrides?.tabelPemetaanStatus ?? tabelPemetaanStatus,
        tabelNamaPetugas: overrides?.tabelNamaPetugas ?? tabelNamaPetugas,
        petugasDikenal: overrides?.petugasDikenal ?? petugasDikenal,
        versiUnggahanAktif: overrides?.versiUnggahanAktif ?? versiUnggahanAktif,
        daftarBerkas: overrides?.daftarBerkas ?? daftarBerkas,
        riwayatUnggahan: overrides?.riwayatUnggahan ?? riwayatUnggahan,
      });
    },
    [
      izinKeterangan,
      tabelPemetaanStatus,
      tabelNamaPetugas,
      petugasDikenal,
      versiUnggahanAktif,
      daftarBerkas,
      riwayatUnggahan,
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
          pengunggah: `${AKUN_PERAN.SPP.nama} (Petugas SPP)`,
          jumlahValid: dataSnapshot.length,
          daftarBerkasSnapshot: structuredClone(dataSnapshot),
        },
        ...riwayatUnggahan,
      ].slice(0, MAX_SNAPSHOTS);
      return { idBaru, nextRiwayat };
    },
    [riwayatUnggahan]
  );

  // Login & Logout
  const handleLoginBerhasil = (role: Peran) => {
    setPeran(role);
    setHalamanAktif('pantau');
    try {
      sessionStorage.setItem('simon_spp_session_role', role);
    } catch {
      // ignore
    }
    const info = AKUN_PERAN[role];
    tampilkanPesan(`Masuk sebagai ${info.nama} (${info.label})`);
  };

  const handleKeluarSesi = () => {
    setPeran(null);
    tutupDatePicker();
    setKpiModalKunci(null);
    setDrawerBerkasId(null);
    setFormModalOpen(false);
    setEditingBerkasId(null);
    setLoginRoleTerpilih('SPP');
    try {
      sessionStorage.removeItem('simon_spp_session_role');
    } catch {
      // ignore
    }
  };

  const handlePindahHalaman = (halaman: HalamanAktif) => {
    if ((halaman === 'unggah' || halaman === 'kelola') && peran !== 'SPP') {
      tampilkanPesan('Hanya Petugas SPP yang berwenang mengakses halaman ini.');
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
    setPermohonan('ALL');
    setPetugas('ALL');
    setKondisiKhusus('ALL');
    setHalamanTabel(1);
    if (!tanpaToast) tampilkanPesan('Semua pilihan saring data telah dihapus');
  };

  const handleKembaliKeUtama = () => {
    handleHapusSemuaPilihan(true);
    handlePindahHalaman('pantau');
    tampilkanPesan('Menampilkan halaman utama Pantau Berkas SPP');
  };

  // Opsi dropdown filter dinamis & datalist
  const {
    opsiKecamatan,
    opsiPermohonan,
    opsiPetugas,
    opsiTahunPosisi,
    dlKecamatan,
    dlPosisi,
  } = useMemo(() => {
    const setKec = new Set<string>();
    const setPerm = new Set<string>();
    const setPet = new Set<string>();
    const setThn = new Set<number>();
    const dlKec = new Set<string>(MASTER_KECAMATAN);
    const dlPos = new Set<string>(MASTER_POSISI);

    daftarBerkas.forEach((b) => {
      if (b.kecamatan && b.kecamatan !== '-') {
        setKec.add(b.kecamatan);
        dlKec.add(b.kecamatan);
      }
      if (b.permohonan) setPerm.add(b.permohonan);
      if (b.petugas && b.petugas !== '-') setPet.add(b.petugas);
      if (adalahTanggalISOValid(b.tanggalPosisiISO)) {
        setThn.add(Number(b.tanggalPosisiISO.slice(0, 4)));
      }
    });
    tabelPemetaanStatus.forEach((m) => dlPos.add(m.kodeExcel));

    const sortId = (s: Set<string>) =>
      Array.from(s)
        .filter((v) => v && v !== '-')
        .sort((a, b) => a.localeCompare(b, 'id'));

    return {
      opsiKecamatan: sortId(setKec),
      opsiPermohonan: sortId(setPerm),
      opsiPetugas: sortId(setPet),
      opsiTahunPosisi: Array.from(setThn).sort((a, b) => a - b),
      dlKecamatan: Array.from(dlKec).sort(),
      dlPosisi: Array.from(dlPos).sort(),
    };
  }, [daftarBerkas, tabelPemetaanStatus]);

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
        } else if (irisanDonatAktif === 'MASALAH_LAIN') {
          cocokDonat = b.statusStandar === 'Bermasalah' || b.statusStandar === 'Lainnya';
        }

        const cocokStatus = statusFilter === 'ALL' || b.statusStandar === statusFilter;
        const cocokKec = kecamatan === 'ALL' || b.kecamatan === kecamatan;
        const cocokPerm = permohonan === 'ALL' || b.permohonan === permohonan;
        const cocokPet = petugas === 'ALL' || b.petugas === petugas;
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
        if (kondisiKhusus === 'LEBIH_14_HARI') {
          cocokKhusus = hari !== null && hari > 14 && !adalahStatusTuntas(b.statusStandar);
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
          cocokPerm &&
          cocokPet &&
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
      permohonan,
      petugas,
      periodeBulanDari,
      periodeBulanSampai,
      bulanPosisiFilter,
      kondisiKhusus,
    ]
  );

  const dataTersaringTanpaBulan = useMemo(() => filterDataPantau(true), [filterDataPantau]);
  const dataTersaringPenuh = useMemo(() => filterDataPantau(false), [filterDataPantau]);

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

    if (sub === 'MASALAH_LAIN') {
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

  // Quick update Kelola Berkas
  const handleQuickUpdatePosisi = async (idBerkas: string, posisiBaru: string) => {
    if (peran !== 'SPP') return;
    const idx = daftarBerkas.findIndex((b) => b.id === idBerkas);
    if (idx === -1) return;

    const tglHariIni = tanggalHariIniISO();
    const updatedList = [...daftarBerkas];
    updatedList[idx] = evaluasiBerkasDenganAturan(
      {
        ...updatedList[idx],
        posisiAsli: normalisasiNamaTeks(posisiBaru),
        tanggalPosisiISO: tglHariIni,
      },
      aturanCtx
    );
    setDaftarBerkas(updatedList);
    await persistAll({ daftarBerkas: updatedList });
    tampilkanPesan(
      `Posisi ${updatedList[idx].berkas} diperbarui ke ${
        posisiBaru || '(Kosong)'
      } (${formatTanggalTeks(tglHariIni)}).`
    );
  };

  const handleQuickUpdateTanggalPosisi = async (idBerkas: string, tglBaru: string) => {
    if (peran !== 'SPP') return;
    const idx = daftarBerkas.findIndex((b) => b.id === idBerkas);
    if (idx === -1) return;
    const nilaiBaru = String(tglBaru || '').trim();
    const nilaiLama = daftarBerkas[idx].tanggalPosisiISO || '';
    if (nilaiBaru === nilaiLama) return;

    const updatedList = [...daftarBerkas];
    updatedList[idx] = evaluasiBerkasDenganAturan(
      {
        ...updatedList[idx],
        tanggalPosisiISO: nilaiBaru,
      },
      aturanCtx
    );
    setDaftarBerkas(updatedList);
    await persistAll({ daftarBerkas: updatedList });
    tampilkanPesan(`Tanggal posisi ${updatedList[idx].berkas} diperbarui.`);
  };

  const handleQuickUpdateKeterangan = async (idBerkas: string, ketBaru: string) => {
    if (peran !== 'SPP') return;
    const idx = daftarBerkas.findIndex((b) => b.id === idBerkas);
    if (idx === -1) return;
    const updatedList = [...daftarBerkas];
    updatedList[idx] = {
      ...updatedList[idx],
      keterangan: String(ketBaru || '').trim(),
    };
    setDaftarBerkas(updatedList);
    await persistAll({ daftarBerkas: updatedList });
    tampilkanPesan(`Keterangan ${updatedList[idx].berkas} disimpan.`);
  };

  const handleSimpanSnapshotManual = async () => {
    if (peran !== 'SPP') return;
    const { idBaru, nextRiwayat } = buatSnapshotBaru(
      'Simpan Cadangan Manual (Lembar Kerja SPP)',
      daftarBerkas
    );
    setRiwayatUnggahan(nextRiwayat);
    setVersiUnggahanAktif(idBaru);
    await persistAll({ riwayatUnggahan: nextRiwayat, versiUnggahanAktif: idBaru });
    tampilkanPesan('Cadangan versi terbaru berhasil disimpan ke Riwayat Versi.');
  };

  // Simpan dari Modal Form Tambah / Edit Berkas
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
    if (peran !== 'SPP') return false;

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
        alihmediaSU: '',
        catatanTahunJanggal: '',
        catatanTanggalJanggal: '',
        berkasGanda: false,
        catatanGanda: '',
        tidakDiUnggahanTerakhir: false,
      },
      aturanCtx
    );

    let nextPetugasDikenal = petugasDikenal;
    if (recordBaru.statusStandar === 'Diproses SPP' && recordBaru.petugas !== '-') {
      if (!petugasDikenal.includes(recordBaru.petugas)) {
        nextPetugasDikenal = [...petugasDikenal, recordBaru.petugas];
        setPetugasDikenal(nextPetugasDikenal);
      }
    }

    let nextList: BerkasRecord[];
    if (editingBerkasId) {
      nextList = daftarBerkas.map((b) =>
        b.id === editingBerkasId ? { ...b, ...recordBaru } : b
      );
    } else {
      nextList = [recordBaru, ...daftarBerkas];
    }

    setDaftarBerkas(nextList);
    await persistAll({ daftarBerkas: nextList, petugasDikenal: nextPetugasDikenal });

    if (tambahLagi && !editingBerkasId) {
      tampilkanPesan(
        `Berkas ${recordBaru.berkas} tersimpan. Silakan lanjut input berkas berikutnya.`
      );
    } else {
      tutupDatePicker();
      setFormModalOpen(false);
      setEditingBerkasId(null);
      tampilkanPesan(`Berkas ${recordBaru.berkas} berhasil disimpan.`);
    }
    return true;
  };

  const handleHapusBerkasAktif = async (id: string) => {
    if (peran !== 'SPP') return;
    const target = daftarBerkas.find((b) => b.id === id);
    if (!target) return;

    const { idBaru, nextRiwayat } = buatSnapshotBaru(
      `Cadangan Sebelum Hapus (${target.berkas})`,
      daftarBerkas
    );
    const nextList = daftarBerkas.filter((b) => b.id !== id);
    tutupDatePicker();
    setFormModalOpen(false);
    setEditingBerkasId(null);
    setDaftarBerkas(nextList);
    setRiwayatUnggahan(nextRiwayat);
    setVersiUnggahanAktif(idBaru);

    await persistAll({
      daftarBerkas: nextList,
      riwayatUnggahan: nextRiwayat,
      versiUnggahanAktif: idBaru,
    });
    tampilkanPesan(`Berkas ${target.berkas} dihapus (cadangan tersimpan di Riwayat Versi).`);
  };

  // Impor Excel & Reset Bawaan
  const handleResetOpnameBawaan = async () => {
    if (peran !== 'SPP') return;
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

  const handleTerapkanUnggahan = async (info: PratinjauImport) => {
    if (peran !== 'SPP') return;
    const cloned = structuredClone(info.hasilBerkas);
    const evaluated = evaluasiSemuaBerkas(cloned, aturanCtx);
    const setDikenal = new Set(petugasDikenal);
    evaluated.forEach((b) => {
      if (b.statusStandar === 'Diproses SPP') {
        if (b.petugas && b.petugas !== '-') setDikenal.add(normalisasiNamaTeks(b.petugas));
        if (b.posisiAsli) setDikenal.add(normalisasiNamaTeks(b.posisiAsli));
      }
    });
    const nextDikenal = Array.from(setDikenal);
    const { idBaru, nextRiwayat } = buatSnapshotBaru(info.namaFile, evaluated);

    setPetugasDikenal(nextDikenal);
    setDaftarBerkas(evaluated);
    setRiwayatUnggahan(nextRiwayat);
    setVersiUnggahanAktif(idBaru);

    await persistAll({
      petugasDikenal: nextDikenal,
      daftarBerkas: evaluated,
      riwayatUnggahan: nextRiwayat,
      versiUnggahanAktif: idBaru,
    });

    handleHapusSemuaPilihan(true);
    setHalamanAktif('pantau');
    tampilkanPesan(
      `Data dari "${info.namaFile}" (${evaluated.length.toLocaleString('id-ID')} berkas) berhasil diterapkan.`
    );
  };

  const handlePulihkanVersi = async (id: string) => {
    if (peran !== 'SPP') return;
    const target = riwayatUnggahan.find((r) => r.id === id);
    if (!target || !Array.isArray(target.daftarBerkasSnapshot)) {
      tampilkanPesan('Snapshot versi tersebut tidak ditemukan.');
      return;
    }
    const restored = evaluasiSemuaBerkas(structuredClone(target.daftarBerkasSnapshot), aturanCtx);
    setDaftarBerkas(restored);
    setVersiUnggahanAktif(target.id);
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
    if (peran !== 'SPP') return;
    const target = tabelPemetaanStatus[idx];
    if (!target) return;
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
    statusStandar: string,
    ketRaw: string
  ) => {
    if (peran !== 'SPP') return;
    const kodeExcel = normalisasiNamaTeks(kodeRaw);
    if (!kodeExcel) {
      tampilkanPesan('Isi nilai kolom Posisi terlebih dahulu.');
      return;
    }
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
    if (peran !== 'SPP') return;
    const removed = tabelPemetaanStatus[idx];
    const nextPemetaan = tabelPemetaanStatus.filter((_, i) => i !== idx);
    await reEvaluasiDenganAturanBaru(
      nextPemetaan,
      tabelNamaPetugas,
      `Aturan pemetaan "${removed ? removed.kodeExcel : ''}" dihapus.`
    );
  };

  const handleTambahAliasNama = async (mentahRaw: string, standarRaw: string) => {
    if (peran !== 'SPP') return;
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
    if (peran !== 'SPP') return;
    const nextAlias = tabelNamaPetugas.filter((_, i) => i !== idx);
    await reEvaluasiDenganAturanBaru(
      tabelPemetaanStatus,
      nextAlias,
      'Aturan alias nama dihapus dan data diperbarui ulang.'
    );
  };

  const handleToggleIzinKolom = async (role: 'LOKET' | 'PHP') => {
    if (peran !== 'SPP') {
      tampilkanPesan('Hanya Petugas SPP yang berwenang mengubah visibilitas kolom.');
      return;
    }
    const nextIzin = { ...izinKeterangan, [role]: !izinKeterangan[role] };
    setIzinKeterangan(nextIzin);
    await persistAll({ izinKeterangan: nextIzin });
    const namaRole = role === 'LOKET' ? 'Petugas Loket' : 'Petugas PHP';
    tampilkanPesan(
      nextIzin[role]
        ? `Kolom KETERANGAN ditampilkan untuk ${namaRole}`
        : `Kolom KETERANGAN disembunyikan untuk ${namaRole}`
    );
  };

  return (
    <>
      {!peran ? (
        <LoginOverlay
          loginRoleTerpilih={loginRoleTerpilih}
          onPilihPeran={setLoginRoleTerpilih}
          onLoginBerhasil={handleLoginBerhasil}
        />
      ) : (
        <div id="app-shell" className="flex min-h-screen w-full">
          <Sidebar
            peran={peran}
            halamanAktif={halamanAktif}
            mobileOpen={mobileSidebarOpen}
            onCloseMobile={() => setMobileSidebarOpen(false)}
            onPindahHalaman={handlePindahHalaman}
            onKembaliKeUtama={handleKembaliKeUtama}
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
            />

            <main className="px-5 sm:px-7 py-5 max-w-[1480px] w-full mx-auto flex-1">
              {halamanAktif === 'pantau' && (
                <div id="view-pantau" className="space-y-6">
                  <KpiCardsSection
                    stats={stats}
                    kartuKpiAktif={kartuKpiAktif}
                    onPilihKartu={handlePilihKartuKpi}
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

                  <PantauTableSection
                    hasil={dataTersaringPenuh}
                    totalSemuaBerkas={daftarBerkas.length}
                    bolehLihatKet={bolehLihatKet}
                    modeKolomPantau={modeKolomPantau}
                    halamanTabel={halamanTabel}
                    kataKunci={kataKunci}
                    statusFilter={statusFilter}
                    kecamatan={kecamatan}
                    permohonan={permohonan}
                    petugas={petugas}
                    kondisiKhusus={kondisiKhusus}
                    kartuKpiAktif={kartuKpiAktif}
                    irisanDonatAktif={irisanDonatAktif}
                    bulanPosisiFilter={bulanPosisiFilter}
                    periodeBulanDari={periodeBulanDari}
                    periodeBulanSampai={periodeBulanSampai}
                    tahunTersedia={opsiTahunPosisi}
                    opsiKecamatan={opsiKecamatan}
                    opsiPermohonan={opsiPermohonan}
                    opsiPetugas={opsiPetugas}
                    onUbahModeKolom={setModeKolomPantau}
                    onHapusSemuaPilihan={() => handleHapusSemuaPilihan(false)}
                    onEksporExcel={() => handleEksporExcel(dataTersaringPenuh)}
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
                    onKondisiKhususChange={(val) => {
                      setKondisiKhusus(val);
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
                </div>
              )}

              {halamanAktif === 'kelola' && peran === 'SPP' && (
                <KelolaView
                  daftarBerkas={daftarBerkas}
                  tabelPemetaanStatus={tabelPemetaanStatus}
                  kelolaTab={kelolaTab}
                  kelolaKataKunci={kelolaKataKunci}
                  kelolaStatus={kelolaStatus}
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
          </div>
        </div>
      )}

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
        daftarBerkas={daftarBerkas}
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

      {/* Datalist Referensi Resmi dari Data Validation OPNAME */}
      <datalist id="dl-kecamatan">
        {dlKecamatan.map((v) => (
          <option key={v} value={v} />
        ))}
      </datalist>
      <datalist id="dl-permohonan">
        {MASTER_PERMOHONAN.map((v) => (
          <option key={v} value={v} />
        ))}
      </datalist>
      <datalist id="dl-nama-pu">
        {MASTER_NAMA_PU.map((v) => (
          <option key={v} value={v} />
        ))}
      </datalist>
      <datalist id="dl-nama-pg">
        {MASTER_NAMA_PG.map((v) => (
          <option key={v} value={v} />
        ))}
      </datalist>
      <datalist id="dl-posisi">
        {dlPosisi.map((v) => (
          <option key={v} value={v} />
        ))}
      </datalist>

      {/* Panel Samping Rincian Berkas */}
      {peran && (
        <BerkasDetailDrawer
          berkas={drawerBerkas}
          peran={peran}
          bolehLihatKet={bolehLihatKet}
          onTutup={() => setDrawerBerkasId(null)}
          onEditDariDrawer={(id) => {
            setDrawerBerkasId(null);
            if (peran === 'SPP') {
              tutupDatePicker();
              setEditingBerkasId(id);
              setFormModalOpen(true);
            }
          }}
        />
      )}

      {/* Kotak Pesan Pemberitahuan Halus */}
      <div
        id="toast-notification"
        className={`fixed bottom-6 right-6 z-50 pointer-events-none transition-smooth bg-navy-950 text-white px-4 py-3 rounded-xl shadow-tooltip flex items-center gap-3 text-[13px] font-medium border border-white/10 max-w-md ${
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
