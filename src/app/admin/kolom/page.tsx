'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAppShell, type ShellMeta } from '@/components/AppShell';
import KolomView from '@/components/KolomView';
import { DEFAULT_TAMPILAN_KOLOM_USER } from '@/data/constants';
import { invalidateClientDataCache } from '@/lib/client-data-cache';
import type { IzinKeterangan, TampilanKolomUser } from '@/types/simon';

const LABEL_FIELD: Record<keyof TampilanKolomUser, string> = {
  keterangan: 'Kolom KETERANGAN',
  lamaDiPosisiTerakhir: 'Lama di Posisi Terakhir',
  statusStandar: 'Status Standar',
  tulisanAsliPosisi: 'Tulisan Asli Kolom Posisi',
};

export default function AdminKolomPage() {
  const router = useRouter();
  const { peran, showToast, setShellMeta } = useAppShell();
  const [tampilanKolomUser, setTampilanKolomUser] = useState<TampilanKolomUser>(
    DEFAULT_TAMPILAN_KOLOM_USER
  );
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await fetch('/api/admin/kolom', { cache: 'no-store' });
        if (!res.ok || !active) return;
        const data = (await res.json()) as {
          izinKeterangan?: IzinKeterangan;
          tampilanKolomUser?: TampilanKolomUser;
          shellMeta?: ShellMeta;
        };
        if (data.tampilanKolomUser) {
          setTampilanKolomUser(data.tampilanKolomUser);
        } else if (data.izinKeterangan) {
          setTampilanKolomUser({
            ...DEFAULT_TAMPILAN_KOLOM_USER,
            keterangan: data.izinKeterangan.USER !== false,
          });
        }
        if (data.shellMeta) setShellMeta(data.shellMeta);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [setShellMeta]);

  const simpanTampilan = async (
    patch: Partial<TampilanKolomUser>,
    pesanSukses: string
  ) => {
    setSaving(true);
    try {
      const res = await fetch('/api/admin/kolom', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tampilanKolomUser: patch }),
      });
      if (!res.ok) {
        showToast('Gagal memperbarui pengaturan kolom.');
        return;
      }
      invalidateClientDataCache();
      const data = (await res.json()) as {
        tampilanKolomUser?: TampilanKolomUser;
        izinKeterangan?: IzinKeterangan;
      };
      if (data.tampilanKolomUser) {
        setTampilanKolomUser(data.tampilanKolomUser);
      } else {
        setTampilanKolomUser((prev) => ({ ...prev, ...patch }));
      }
      showToast(pesanSukses);
    } finally {
      setSaving(false);
    }
  };

  const handleToggleField = async (field: keyof TampilanKolomUser) => {
    const nextVal = !tampilanKolomUser[field];
    await simpanTampilan(
      { [field]: nextVal },
      nextVal
        ? `${LABEL_FIELD[field]} ditampilkan untuk Dashboard User`
        : `${LABEL_FIELD[field]} disembunyikan untuk Dashboard User`
    );
  };

  const handleSetAll = async (visible: boolean) => {
    await simpanTampilan(
      {
        keterangan: visible,
        lamaDiPosisiTerakhir: visible,
        statusStandar: visible,
        tulisanAsliPosisi: visible,
      },
      visible
        ? 'Seluruh kolom & rincian ditampilkan untuk Dashboard User'
        : 'Seluruh kolom & rincian opsional disembunyikan untuk Dashboard User'
    );
  };

  if (loading) {
    return (
      <div className="bg-white dark:bg-[#10172A] dark:border dark:border-slate-700/60 rounded-[20px] p-8 shadow-card text-sm text-slate-500 dark:text-slate-400">
        Memuat pengaturan kolom...
      </div>
    );
  }

  return (
    <KolomView
      peran={peran}
      tampilanKolomUser={tampilanKolomUser}
      saving={saving}
      onKembaliPantau={() => router.push('/admin/pantau')}
      onToggleField={handleToggleField}
      onSetAll={handleSetAll}
    />
  );
}
