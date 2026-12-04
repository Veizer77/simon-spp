'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAppShell, type ShellMeta } from '@/components/AppShell';
import AturView from '@/components/AturView';
import { normalisasiNamaTeks } from '@/lib/berkas-engine';
import { invalidateClientDataCache } from '@/lib/client-data-cache';
import type { AliasPetugas, PemetaanStatus } from '@/types/simon';

export default function AdminAturPage() {
  const router = useRouter();
  const { peran, showToast, setShellMeta } = useAppShell();
  const [tabelPemetaanStatus, setTabelPemetaanStatus] = useState<PemetaanStatus[]>([]);
  const [tabelNamaPetugas, setTabelNamaPetugas] = useState<AliasPetugas[]>([]);
  const [loading, setLoading] = useState(true);

  const muatAturan = useCallback(async () => {
    try {
      const res = await fetch('/api/admin/aturan', { cache: 'no-store' });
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

  const simpanAturan = async (
    nextPemetaan: PemetaanStatus[],
    nextAlias: AliasPetugas[],
    pesanToast: string
  ) => {
    const res = await fetch('/api/admin/aturan', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        tabelPemetaanStatus: nextPemetaan,
        tabelNamaPetugas: nextAlias,
      }),
    });
    if (!res.ok) {
      showToast('Gagal menyimpan aturan ke server.');
      return;
    }
    invalidateClientDataCache();
    const data = (await res.json().catch(() => ({}))) as { shellMeta?: ShellMeta };
    if (data.shellMeta) setShellMeta(data.shellMeta);
    setTabelPemetaanStatus(nextPemetaan);
    setTabelNamaPetugas(nextAlias);
    showToast(pesanToast);
  };

  if (loading && tabelPemetaanStatus.length === 0) {
    return (
      <div className="bg-white dark:bg-[#10172A] dark:border dark:border-slate-700/60 rounded-[20px] p-8 shadow-card text-sm text-slate-500 dark:text-slate-400">
        Memuat pengaturan status &amp; nama...
      </div>
    );
  }

  return (
    <AturView
      peran={peran}
      tabelPemetaanStatus={tabelPemetaanStatus}
      tabelNamaPetugas={tabelNamaPetugas}
      onKembaliPantau={() => router.push('/admin/pantau')}
      onUbahPemetaanStatus={async (idx, statusBaru) => {
        const target = tabelPemetaanStatus[idx];
        if (!target) return;
        if (normalisasiNamaTeks(target.kodeExcel) === 'LOKET' && statusBaru === 'PHP') {
          showToast('Status standar PHP tidak tersedia untuk tulisan LOKET.');
          return;
        }
        const nextPemetaan = tabelPemetaanStatus.map((row, i) =>
          i === idx ? { ...row, statusStandar: statusBaru } : row
        );
        await simpanAturan(
          nextPemetaan,
          tabelNamaPetugas,
          `Tulisan "${target.kodeExcel}" sekarang dipetakan ke "${statusBaru}"`
        );
      }}
      onTambahPemetaanStatus={async (kodeRaw, statusStandarRaw, ketRaw) => {
        const kodeExcel = normalisasiNamaTeks(kodeRaw);
        if (!kodeExcel) {
          showToast('Isi nilai kolom Posisi terlebih dahulu.');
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
        await simpanAturan(
          nextPemetaan,
          tabelNamaPetugas,
          `Aturan pemetaan "${kodeExcel}" → "${statusStandar}" disimpan.`
        );
      }}
      onHapusPemetaanStatus={async (idx) => {
        const removed = tabelPemetaanStatus[idx];
        const nextPemetaan = tabelPemetaanStatus.filter((_, i) => i !== idx);
        await simpanAturan(
          nextPemetaan,
          tabelNamaPetugas,
          `Aturan pemetaan "${removed ? removed.kodeExcel : ''}" dihapus.`
        );
      }}
      onTambahAliasNama={async (mentahRaw, standarRaw) => {
        const mentah = normalisasiNamaTeks(mentahRaw);
        const standar = normalisasiNamaTeks(standarRaw);
        if (!mentah || !standar) {
          showToast('Isi kedua kolom nama petugas terlebih dahulu');
          return;
        }
        const existingIdx = tabelNamaPetugas.findIndex(
          (a) => normalisasiNamaTeks(a.mentah) === mentah
        );
        const nextAlias =
          existingIdx !== -1
            ? tabelNamaPetugas.map((a, i) => (i === existingIdx ? { ...a, standar } : a))
            : [{ mentah, standar }, ...tabelNamaPetugas];
        await simpanAturan(
          tabelPemetaanStatus,
          nextAlias,
          `Alias nama disimpan: "${mentah}" menjadi "${standar}"`
        );
      }}
      onHapusAliasNama={async (idx) => {
        const nextAlias = tabelNamaPetugas.filter((_, i) => i !== idx);
        await simpanAturan(
          tabelPemetaanStatus,
          nextAlias,
          'Aturan alias nama dihapus dan data diperbarui ulang.'
        );
      }}
    />
  );
}
