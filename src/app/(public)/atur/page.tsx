'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAppShell, type ShellMeta } from '@/components/AppShell';
import AturView from '@/components/AturView';
import type { AliasPetugas, PemetaanStatus } from '@/types/simon';

export default function PublicAturPage() {
  const router = useRouter();
  const { showToast, setShellMeta } = useAppShell();
  const [tabelPemetaanStatus, setTabelPemetaanStatus] = useState<PemetaanStatus[]>([]);
  const [tabelNamaPetugas, setTabelNamaPetugas] = useState<AliasPetugas[]>([]);
  const [loading, setLoading] = useState(true);

  const muatAturan = useCallback(async () => {
    try {
      const res = await fetch('/api/aturan', { cache: 'no-store' });
      if (!res.ok) return;
      const data = (await res.json()) as {
        tabelPemetaanStatus: PemetaanStatus[];
        tabelNamaPetugas: AliasPetugas[];
        shellMeta?: ShellMeta;
      };
      setTabelPemetaanStatus(data.tabelPemetaanStatus || []);
      setTabelNamaPetugas(data.tabelNamaPetugas || []);
      if (data.shellMeta) setShellMeta(data.shellMeta);
    } finally {
      setLoading(false);
    }
  }, [setShellMeta]);

  useEffect(() => {
    muatAturan();
  }, [muatAturan]);

  if (loading && tabelPemetaanStatus.length === 0) {
    return (
      <div className="bg-white rounded-[20px] p-8 shadow-card text-sm text-slate-500">
        Memuat pengaturan status &amp; nama...
      </div>
    );
  }

  const tolakUser = () => showToast('Hanya Admin yang dapat mengubah aturan.');

  return (
    <AturView
      peran="USER"
      tabelPemetaanStatus={tabelPemetaanStatus}
      tabelNamaPetugas={tabelNamaPetugas}
      onKembaliPantau={() => router.push('/pantau')}
      onUbahPemetaanStatus={tolakUser}
      onTambahPemetaanStatus={tolakUser}
      onHapusPemetaanStatus={tolakUser}
      onTambahAliasNama={tolakUser}
      onHapusAliasNama={tolakUser}
    />
  );
}
