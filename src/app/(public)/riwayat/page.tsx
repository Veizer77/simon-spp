'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAppShell, type ShellMeta } from '@/components/AppShell';
import RiwayatView from '@/components/RiwayatView';
import type { RiwayatUnggahanItem } from '@/types/simon';

export default function PublicRiwayatPage() {
  const router = useRouter();
  const { showToast, setShellMeta } = useAppShell();
  const [riwayatUnggahan, setRiwayatUnggahan] = useState<RiwayatUnggahanItem[]>([]);
  const [versiUnggahanAktif, setVersiUnggahanAktif] = useState<string>('opname-bawaan');
  const [loading, setLoading] = useState(true);

  const muatRiwayat = useCallback(async () => {
    try {
      const res = await fetch('/api/riwayat', { cache: 'no-store' });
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

  if (loading && riwayatUnggahan.length === 0) {
    return (
      <div className="bg-white rounded-[20px] p-8 shadow-card text-sm text-slate-500">
        Memuat Riwayat Versi...
      </div>
    );
  }

  return (
    <RiwayatView
      peran="USER"
      riwayatUnggahan={riwayatUnggahan}
      versiUnggahanAktif={versiUnggahanAktif}
      onKembaliPantau={() => router.push('/pantau')}
      onPulihkanVersi={() => {
        showToast('Hanya Admin yang dapat memulihkan versi data.');
      }}
    />
  );
}
