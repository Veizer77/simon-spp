'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAppShell, type ShellMeta } from '@/components/AppShell';
import RiwayatView from '@/components/RiwayatView';
import { invalidateClientDataCache } from '@/lib/client-data-cache';
import type { RiwayatUnggahanItem } from '@/types/simon';

export default function AdminRiwayatPage() {
  const router = useRouter();
  const { peran, showToast, setShellMeta } = useAppShell();
  const [riwayatUnggahan, setRiwayatUnggahan] = useState<RiwayatUnggahanItem[]>([]);
  const [versiUnggahanAktif, setVersiUnggahanAktif] = useState<string>('opname-bawaan');
  const [loading, setLoading] = useState(true);

  const muatRiwayat = useCallback(async () => {
    try {
      const res = await fetch('/api/admin/riwayat', { cache: 'no-store' });
      if (!res.ok) return;
      const data = (await res.json()) as {
        riwayatUnggahan: RiwayatUnggahanItem[];
        versiUnggahanAktif: string;
        shellMeta?: ShellMeta;
      };
      setRiwayatUnggahan(data.riwayatUnggahan || []);
      setVersiUnggahanAktif(data.versiUnggahanAktif || 'opname-bawaan');
      if (data.shellMeta) setShellMeta(data.shellMeta);
    } finally {
      setLoading(false);
    }
  }, [setShellMeta]);

  useEffect(() => {
    muatRiwayat();
  }, [muatRiwayat]);

  const handlePulihkanVersi = async (id: string) => {
    const res = await fetch(`/api/admin/riwayat/${encodeURIComponent(id)}/pulihkan`, {
      method: 'POST',
    });
    const data = (await res.json().catch(() => ({}))) as {
      ok?: boolean;
      waktu?: string;
      jumlah?: number;
      message?: string;
      shellMeta?: ShellMeta;
    };
    if (!res.ok || !data.ok) {
      showToast(data.message || 'Gagal memulihkan versi.');
      return;
    }
    invalidateClientDataCache();
    setVersiUnggahanAktif(id);
    if (data.shellMeta) setShellMeta(data.shellMeta);
    showToast(
      `Data lengkap dikembalikan ke versi ${data.waktu || id} (${Number(
        data.jumlah || 0
      ).toLocaleString('id-ID')} berkas).`
    );
  };

  if (loading && riwayatUnggahan.length === 0) {
    return (
      <div className="bg-white dark:bg-[#10172A] dark:border dark:border-slate-700/60 rounded-[20px] p-8 shadow-card text-sm text-slate-500 dark:text-slate-400">
        Memuat Riwayat Versi...
      </div>
    );
  }

  return (
    <RiwayatView
      peran={peran}
      riwayatUnggahan={riwayatUnggahan}
      versiUnggahanAktif={versiUnggahanAktif}
      onKembaliPantau={() => router.push('/admin/pantau')}
      onPulihkanVersi={handlePulihkanVersi}
    />
  );
}
