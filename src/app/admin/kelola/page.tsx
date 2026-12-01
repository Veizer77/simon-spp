'use client';

import React, { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAppShell, type ShellMeta } from '@/components/AppShell';
import BerkasFormModal from '@/components/BerkasFormModal';
import DataLoadErrorCard from '@/components/DataLoadErrorCard';
import KelolaView from '@/components/KelolaView';
import SimonDatePicker, { type DatePickerState } from '@/components/SimonDatePicker';
import {
  DEFAULT_NAMA_PETUGAS,
  DEFAULT_PEMETAAN_STATUS,
} from '@/data/constants';
import {
  ClientFetchError,
  fetchBerkasPayload,
  getCachedBerkasPayload,
  invalidateClientDataCache,
  isCacheStale,
  updateCachedBerkasList,
} from '@/lib/client-data-cache';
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
} from '@/types/simon';

function KelolaContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { showToast, setShellMeta, registerTambahBerkas } = useAppShell();
  const datePickerAnchorRef = useRef<HTMLElement | null>(null);
  const versiAktifRef = useRef<Omit<RiwayatUnggahanItem, 'daftarBerkasSnapshot'> | undefined>(
    getCachedBerkasPayload('admin')?.versiAktifObj
  );

  const [daftarBerkas, setDaftarBerkas] = useState<BerkasRecord[]>(
    () => getCachedBerkasPayload('admin')?.daftarBerkas ?? []
  );
  const [tabelPemetaanStatus, setTabelPemetaanStatus] = useState<PemetaanStatus[]>(
    () => getCachedBerkasPayload('admin')?.tabelPemetaanStatus ?? DEFAULT_PEMETAAN_STATUS
  );
  const [tabelNamaPetugas, setTabelNamaPetugas] = useState<AliasPetugas[]>(
    () => getCachedBerkasPayload('admin')?.tabelNamaPetugas ?? DEFAULT_NAMA_PETUGAS
  );
  const [petugasDikenal, setPetugasDikenal] = useState<string[]>(
    () => getCachedBerkasPayload('admin')?.petugasDikenal ?? []
  );
  const [loading, setLoading] = useState(() => !getCachedBerkasPayload('admin'));
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [errorStatus, setErrorStatus] = useState<number | undefined>(undefined);
  const [reloadTick, setReloadTick] = useState(0);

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
      versiObj: Omit<RiwayatUnggahanItem, 'daftarBerkasSnapshot'> | undefined = versiAktifRef.current,
      nextPetugasDikenal: string[] = petugasDikenal
    ) => {
      versiAktifRef.current = versiObj;
      const nextStats = hitungStatistikData(nextList);
      setShellMeta({
        jumlahBerkas: nextList.length,
        stats: nextStats,
        versiAktifObj: versiObj,
      });
      updateCachedBerkasList('admin', nextList, {
        stats: nextStats,
        versiAktifObj: versiObj,
        tabelPemetaanStatus,
        tabelNamaPetugas,
        petugasDikenal: nextPetugasDikenal,
      });
      invalidateClientDataCache('public');
    },
    [petugasDikenal, setShellMeta, tabelNamaPetugas, tabelPemetaanStatus]
  );

  useEffect(() => {
    let active = true;
    const cachedAny = getCachedBerkasPayload('admin');
    const cachedFull = getCachedBerkasPayload('admin', true);
    if (cachedAny) {
      setDaftarBerkas(cachedAny.daftarBerkas);
      setTabelPemetaanStatus(cachedAny.tabelPemetaanStatus);
      if (cachedAny.tabelNamaPetugas) setTabelNamaPetugas(cachedAny.tabelNamaPetugas);
      if (cachedAny.petugasDikenal) setPetugasDikenal(cachedAny.petugasDikenal);
      versiAktifRef.current = cachedAny.versiAktifObj;
      setShellMeta({
        jumlahBerkas: cachedAny.daftarBerkas.length,
        stats: cachedAny.stats,
        versiAktifObj: cachedAny.versiAktifObj,
      });
      setLoading(false);
      setErrorMsg(null);
      setErrorStatus(undefined);
      if (reloadTick === 0 && cachedFull && !isCacheStale(cachedFull)) {
        return () => {
          active = false;
        };
      }
    } else {
      setLoading(true);
    }

    (async () => {
      try {
        const payload = await fetchBerkasPayload('admin', '/api/admin/berkas', {
          force: reloadTick > 0 || !cachedFull,
          requireAdminConfig: true,
        });
        if (!active) return;
        setDaftarBerkas(payload.daftarBerkas);
        setTabelPemetaanStatus(payload.tabelPemetaanStatus);
        if (payload.tabelNamaPetugas) setTabelNamaPetugas(payload.tabelNamaPetugas);
        if (payload.petugasDikenal) setPetugasDikenal(payload.petugasDikenal);
        versiAktifRef.current = payload.versiAktifObj;
        setShellMeta({
          jumlahBerkas: payload.daftarBerkas.length,
          stats: payload.stats,
          versiAktifObj: payload.versiAktifObj,
        });
        setErrorMsg(null);
        setErrorStatus(undefined);
      } catch (err) {
        if (!active) return;
        const message =
          err instanceof Error ? err.message : 'Gagal memuat data Kelola Berkas.';
        const status = err instanceof ClientFetchError ? err.status : undefined;
        if (!getCachedBerkasPayload('admin')) {
          setErrorMsg(message);
          setErrorStatus(status);
        } else {
          showToast(message);
        }
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [reloadTick, setShellMeta, showToast]);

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
      dlKecamatan: adaData ? sortId(setKec) : [],
      dlPermohonan: adaData ? sortId(setPerm) : [],
      dlNamaPU: adaData ? sortId(setPU) : [],
      dlNamaPG: adaData ? sortId(setPG) : [],
      dlPosisi: sortId(dlPos),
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
      updateCachedBerkasList('admin', daftarBerkas, {
        stats: data.shellMeta.stats,
        versiAktifObj: data.shellMeta.versiAktifObj,
      });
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

    const nextPetugas = data.petugasDikenal || petugasDikenal;
    if (data.petugasDikenal) setPetugasDikenal(data.petugasDikenal);
    const nextList = editingBerkasId
      ? daftarBerkas.map((b) => (b.id === editingBerkasId ? data.berkas! : b))
      : [data.berkas!, ...daftarBerkas];
    setDaftarBerkas(nextList);
    syncShellMeta(nextList, versiAktifRef.current, nextPetugas);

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

  if (errorMsg && daftarBerkas.length === 0) {
    return (
      <DataLoadErrorCard
        title="Gagal memuat data Kelola Berkas"
        message={errorMsg}
        status={errorStatus}
        onRetry={() => {
          setErrorMsg(null);
          setLoading(true);
          setReloadTick((n) => n + 1);
        }}
      />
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
        onEksporExcelKelola={async (filtered) => {
          if (filtered.length === 0) {
            showToast('Tidak ada data berkas untuk diekspor');
            return;
          }
          try {
            const count = await eksporKeExcelOpname(filtered, true);
            showToast(
              `Berhasil mengekspor ${count.toLocaleString('id-ID')} berkas ke format Excel OPNAME (.xlsx).`
            );
          } catch {
            showToast('Gagal mengekspor data ke file Excel.');
          }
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
