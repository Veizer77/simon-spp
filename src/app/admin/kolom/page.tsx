'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAppShell, type ShellMeta } from '@/components/AppShell';
import KolomView from '@/components/KolomView';
import { DEFAULT_IZIN_KETERANGAN } from '@/data/constants';
import { invalidateClientDataCache } from '@/lib/client-data-cache';
import type { IzinKeterangan } from '@/types/simon';

export default function AdminKolomPage() {
  const router = useRouter();
  const { peran, showToast, setShellMeta } = useAppShell();
  const [izinKeterangan, setIzinKeterangan] = useState<IzinKeterangan>(
    DEFAULT_IZIN_KETERANGAN
  );
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await fetch('/api/admin/kolom', { cache: 'no-store' });
        if (!res.ok || !active) return;
        const data = (await res.json()) as {
          izinKeterangan?: IzinKeterangan;
          shellMeta?: ShellMeta;
        };
        if (data.izinKeterangan) setIzinKeterangan(data.izinKeterangan);
        if (data.shellMeta) setShellMeta(data.shellMeta);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [setShellMeta]);

  const handleToggleIzin = async () => {
    const nextVal = !izinKeterangan.USER;
    const res = await fetch('/api/admin/kolom', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userVisible: nextVal }),
    });
    if (!res.ok) {
      showToast('Gagal memperbarui pengaturan kolom.');
      return;
    }
    invalidateClientDataCache();
    const data = (await res.json()) as { izinKeterangan: IzinKeterangan };
    setIzinKeterangan(data.izinKeterangan);
    showToast(
      nextVal
        ? 'Kolom KETERANGAN ditampilkan untuk Dashboard User'
        : 'Kolom KETERANGAN disembunyikan untuk Dashboard User'
    );
  };

  if (loading) {
    return (
      <div className="bg-white rounded-[20px] p-8 shadow-card text-sm text-slate-500">
        Memuat pengaturan kolom...
      </div>
    );
  }

  return (
    <KolomView
      peran={peran}
      izinKeterangan={izinKeterangan}
      onKembaliPantau={() => router.push('/admin/pantau')}
      onToggleIzin={handleToggleIzin}
    />
  );
}
