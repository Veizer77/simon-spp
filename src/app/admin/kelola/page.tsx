'use client';

import React, { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAppShell, type ShellMeta } from '@/components/AppShell';
import BerkasFormModal from '@/components/BerkasFormModal';
import KelolaView from '@/components/KelolaView';
import SimonDatePicker, { type DatePickerState } from '@/components/SimonDatePicker';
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
  eksporKeExcelOpname,
  formatTanggalTeks,
  hitungStatistikData,
  normalisasiNamaTeks,
} from '@/lib/berkas-engine';
import type {
  AliasPetugas,
  BerkasRecord,
  KelolaTab,
  ModeKolom,
  PemetaanStatus,
  RiwayatUnggahanItem,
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

  const syncShellMeta = useCallback(
    (
      nextList: BerkasRecord[],
      versiObj: Omit<RiwayatUnggahanItem, 'daftarBerkasSnapshot'> | undefined = versiAktifRef.current
    ) => {
      versiAktifRef.current = versiObj;
      setShellMeta({
        jumlahBerkas: nextList.length,
        stats: hitungStatistikData(nextList),
        versiAktifObj: versiObj,
      });
    },
    [setShellMeta]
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
      });
    } finally {
      setLoading(false);
    }
  }, [setShellMeta]);

  useEffect(() => {
    muatData();
  }, [muatData]);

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
      const ada = daftarBerkas.some((b) => b.id === editId);
      if (ada) {
        tutupDatePicker();
        setEditingBerkasId(editId);
        setFormModalOpen(true);
      } else {
        showToast('Berkas yang dipilih tidak ditemukan.');
      }
      router.replace('/admin/kelola');
    }
  }, [searchParams, loading, daftarBerkas, router, showToast, tutupDatePicker]);

  useEffect(() => {
    if (!datePickerState.terbuka && !formModalOpen) return;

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
      if (datePickerState.terbuka) {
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
  }, [datePickerState.terbuka, formModalOpen, tutupDatePicker]);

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

    daftarBerkas.forEach((b) => {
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
    const adaData = daftarBerkas.length > 0;

    return {
      dlKecamatan: adaData ? sortId(setKec) : [...MASTER_KECAMATAN].sort(),
      dlPermohonan: adaData ? sortId(setPerm) : [...MASTER_PERMOHONAN].sort(),
      dlNamaPU: adaData ? sortId(setPU) : [...MASTER_NAMA_PU].sort(),
      dlNamaPG: adaData ? sortId(setPG) : [...MASTER_NAMA_PG].sort(),
      dlPosisi: dlPos.size > 0 ? sortId(dlPos) : [...MASTER_POSISI].sort(),
    };
  }, [daftarBerkas, tabelPemetaanStatus]);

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

  const handleQuickUpdatePosisi = async (idBerkas: string, posisiBaru: string) => {
    const res = await fetch(`/api/admin/berkas/${encodeURIComponent(idBerkas)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mode: 'quick_posisi', posisiAsli: posisiBaru }),
    });
    const data = (await res.json().catch(() => ({}))) as {
      ok?: boolean;
      berkas?: BerkasRecord;
      message?: string;
    };
    if (!res.ok || !data.ok || !data.berkas) {
      showToast(data.message || 'Gagal memperbarui posisi.');
      return;
    }
    const nextList = daftarBerkas.map((b) => (b.id === idBerkas ? data.berkas! : b));
    setDaftarBerkas(nextList);
    syncShellMeta(nextList);
    showToast(
      `Posisi ${data.berkas.berkas} diperbarui ke ${
        posisiBaru || '(Kosong)'
      } (${formatTanggalTeks(data.berkas.tanggalPosisiISO || '')}).`
    );
  };

  const handleQuickUpdateTanggalPosisi = async (idBerkas: string, tglBaru: string) => {
    const res = await fetch(`/api/admin/berkas/${encodeURIComponent(idBerkas)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mode: 'quick_tanggal', tanggalPosisiISO: tglBaru }),
    });
    const data = (await res.json().catch(() => ({}))) as {
      ok?: boolean;
      berkas?: BerkasRecord;
      message?: string;
    };
    if (!res.ok || !data.ok || !data.berkas) {
      showToast(data.message || 'Gagal memperbarui tanggal posisi.');
      return;
    }
    const nextList = daftarBerkas.map((b) => (b.id === idBerkas ? data.berkas! : b));
    setDaftarBerkas(nextList);
    syncShellMeta(nextList);
    showToast(`Tanggal posisi ${data.berkas.berkas} diperbarui.`);
  };

  const handleQuickUpdateKeterangan = async (idBerkas: string, ketBaru: string) => {
    const res = await fetch(`/api/admin/berkas/${encodeURIComponent(idBerkas)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mode: 'quick_keterangan', keterangan: ketBaru }),
    });
    const data = (await res.json().catch(() => ({}))) as {
      ok?: boolean;
      berkas?: BerkasRecord;
      message?: string;
    };
    if (!res.ok || !data.ok || !data.berkas) {
      showToast(data.message || 'Gagal menyimpan keterangan.');
      return;
    }
    const nextList = daftarBerkas.map((b) => (b.id === idBerkas ? data.berkas! : b));
    setDaftarBerkas(nextList);
    syncShellMeta(nextList);
    showToast(`Keterangan ${data.berkas.berkas} disimpan.`);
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
      setShellMeta(data.shellMeta);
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
    const url = editingBerkasId
      ? `/api/admin/berkas/${encodeURIComponent(editingBerkasId)}`
      : '/api/admin/berkas';
    const method = editingBerkasId ? 'PATCH' : 'POST';

    const res = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = (await res.json().catch(() => ({}))) as {
      ok?: boolean;
      berkas?: BerkasRecord;
      petugasDikenal?: string[];
      message?: string;
    };
    if (!res.ok || !data.ok || !data.berkas) {
      showToast(data.message || 'Gagal menyimpan berkas.');
      return false;
    }

    if (data.petugasDikenal) setPetugasDikenal(data.petugasDikenal);
    const nextList = editingBerkasId
      ? daftarBerkas.map((b) => (b.id === editingBerkasId ? data.berkas! : b))
      : [data.berkas!, ...daftarBerkas];
    setDaftarBerkas(nextList);
    syncShellMeta(nextList);

    if (tambahLagi && !editingBerkasId) {
      showToast(
        `Berkas ${data.berkas.berkas} tersimpan. Silakan lanjut input berkas berikutnya.`
      );
    } else {
      tutupDatePicker();
      setFormModalOpen(false);
      setEditingBerkasId(null);
      showToast(`Berkas ${data.berkas.berkas} berhasil disimpan.`);
    }
    return true;
  };

  const handleHapusBerkasAktif = async (id: string) => {
    const target = daftarBerkas.find((b) => b.id === id);
    const res = await fetch(`/api/admin/berkas/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
    if (!res.ok) {
      showToast('Gagal menghapus berkas.');
      return;
    }
    tutupDatePicker();
    setFormModalOpen(false);
    setEditingBerkasId(null);
    const nextList = daftarBerkas.filter((b) => b.id !== id);
    setDaftarBerkas(nextList);
    syncShellMeta(nextList);
    showToast(
      `Berkas ${target?.berkas || id} dihapus (cadangan tersimpan di Riwayat Versi).`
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
        daftarBerkas={daftarBerkas}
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
