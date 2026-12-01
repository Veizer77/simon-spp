'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAppShell, type ShellMeta } from '@/components/AppShell';
import UnggahView from '@/components/UnggahView';
import {
  DEFAULT_NAMA_PETUGAS,
  DEFAULT_PEMETAAN_STATUS,
  DEFAULT_PETUGAS_DIKENAL,
} from '@/data/constants';
import type {
  AliasPetugas,
  BerkasRecord,
  ModeImpor,
  PemetaanStatus,
  PratinjauImport,
  RiwayatUnggahanItem,
  StatistikData,
} from '@/types/simon';

export default function AdminUnggahPage() {
  const router = useRouter();
  const { peran, showToast, setShellMeta } = useAppShell();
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

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await fetch('/api/admin/berkas', { cache: 'no-store' });
        if (!res.ok || !active) return;
        const data = (await res.json()) as {
          daftarBerkas: BerkasRecord[];
          tabelPemetaanStatus: PemetaanStatus[];
          tabelNamaPetugas: AliasPetugas[];
          petugasDikenal: string[];
          stats?: StatistikData;
          versiAktifObj?: RiwayatUnggahanItem;
        };
        if (!active) return;
        setDaftarBerkas(data.daftarBerkas || []);
        if (data.tabelPemetaanStatus) setTabelPemetaanStatus(data.tabelPemetaanStatus);
        if (data.tabelNamaPetugas) setTabelNamaPetugas(data.tabelNamaPetugas);
        if (data.petugasDikenal) setPetugasDikenal(data.petugasDikenal);
        if (data.stats) {
          setShellMeta({
            jumlahBerkas: (data.daftarBerkas || []).length,
            stats: data.stats,
            versiAktifObj: data.versiAktifObj,
          });
        }
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [setShellMeta]);

  const aturanCtx = useMemo(
    () => ({
      tabelPemetaanStatus,
      tabelNamaPetugas,
      petugasDikenal: new Set(petugasDikenal),
    }),
    [tabelPemetaanStatus, tabelNamaPetugas, petugasDikenal]
  );

  const handleResetOpnameBawaan = async () => {
    const res = await fetch('/api/admin/unggah/reset', { method: 'POST' });
    const data = (await res.json().catch(() => ({}))) as {
      ok?: boolean;
      jumlah?: number;
      message?: string;
      shellMeta?: ShellMeta;
    };
    if (!res.ok || !data.ok) {
      showToast(data.message || 'Gagal mereset data bawaan.');
      return;
    }
    if (data.shellMeta) setShellMeta(data.shellMeta);
    showToast(
      `Data berhasil direset ke ${Number(data.jumlah || 0).toLocaleString(
        'id-ID'
      )} berkas bawaan OPNAME.`
    );
    router.push('/admin/pantau');
  };

  const handleTerapkanUnggahan = async (
    info: PratinjauImport,
    modeImpor: ModeImpor
  ) => {
    const sumberData =
      modeImpor === 'GANTI_PENUH' ? info.hasilBerkasBaruOnly : info.hasilBerkas;
    const res = await fetch('/api/admin/unggah', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        namaFile: info.namaFile,
        modeImpor,
        daftarBerkas: sumberData,
      }),
    });
    const data = (await res.json().catch(() => ({}))) as {
      ok?: boolean;
      jumlah?: number;
      message?: string;
      shellMeta?: ShellMeta;
    };
    if (!res.ok || !data.ok) {
      showToast(data.message || 'Gagal menerapkan unggahan.');
      return;
    }
    if (data.shellMeta) setShellMeta(data.shellMeta);
    showToast(
      `Data dari "${info.namaFile}" (${Number(data.jumlah || 0).toLocaleString(
        'id-ID'
      )} berkas • ${modeImpor === 'GANTI_PENUH' ? 'Ganti Penuh' : 'Gabung'}) berhasil diterapkan.`
    );
    router.push('/admin/pantau');
  };

  if (loading && daftarBerkas.length === 0) {
    return (
      <div className="bg-white rounded-[20px] p-8 shadow-card text-sm text-slate-500">
        Memuat halaman Impor Excel...
      </div>
    );
  }

  return (
    <UnggahView
      peran={peran}
      daftarBerkasLama={daftarBerkas}
      aturanCtx={aturanCtx}
      onKembaliPantau={() => router.push('/admin/pantau')}
      onResetOpnameBawaan={handleResetOpnameBawaan}
      onTerapkanUnggahan={handleTerapkanUnggahan}
      onToast={showToast}
    />
  );
}
