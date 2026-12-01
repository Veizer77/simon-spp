'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAppShell } from '@/components/AppShell';
import RekapView from '@/components/RekapView';
import type { BerkasRecord, RiwayatUnggahanItem, StatistikData } from '@/types/simon';

const EMPTY_STATS: StatistikData = {
  total: 0,
  perStatus: {},
  ganda: 0,
  janggal: 0,
  lebih14: 0,
  tidakDiUnggahan: 0,
};

export default function RekapPageClient({
  apiUrl = '/api/rekap',
  pantauBase = '/pantau',
}: {
  apiUrl?: string;
  pantauBase?: string;
}) {
  const router = useRouter();
  const { showToast, setShellMeta } = useAppShell();
  const [daftarBerkas, setDaftarBerkas] = useState<BerkasRecord[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await fetch(apiUrl, { cache: 'no-store' });
        if (!res.ok || !active) return;
        const data = (await res.json()) as {
          daftarBerkas: BerkasRecord[];
          stats: StatistikData;
          versiAktifObj?: RiwayatUnggahanItem;
        };
        if (!active) return;
        setDaftarBerkas(data.daftarBerkas || []);
        setShellMeta({
          jumlahBerkas: (data.daftarBerkas || []).length,
          stats: data.stats || EMPTY_STATS,
          versiAktifObj: data.versiAktifObj,
        });
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [apiUrl, setShellMeta]);

  if (loading && daftarBerkas.length === 0) {
    return (
      <div className="bg-white rounded-[20px] p-8 shadow-card text-sm text-slate-500">
        Memuat data Rekap &amp; Tunggakan...
      </div>
    );
  }

  return (
    <RekapView
      daftarBerkas={daftarBerkas}
      onKembaliPantau={() => router.push(pantauBase)}
      onLihatBerkasPU={(namaPU) => {
        router.push(`${pantauBase}?pu=${encodeURIComponent(namaPU)}&urut=TERLAMA_POSISI`);
      }}
      onLihatBerkasPG={(namaPG) => {
        router.push(`${pantauBase}?pg=${encodeURIComponent(namaPG)}&urut=TERLAMA_POSISI`);
      }}
      onLihatBerkasPermohonan={(perm) => {
        router.push(`${pantauBase}?permohonan=${encodeURIComponent(perm)}&urut=TERLAMA_POSISI`);
      }}
      onLihatBerkasWilayah={(kec, desa) => {
        const params = new URLSearchParams();
        if (kec && kec !== 'TANPA KECAMATAN') params.set('kecamatan', kec);
        if (desa && desa !== 'TANPA DESA') params.set('desa', desa);
        params.set('urut', 'TERLAMA_POSISI');
        router.push(`${pantauBase}?${params.toString()}`);
      }}
      onLihatTahapan={(kodeTahapan) => {
        router.push(
          `${pantauBase}?kondisi=${encodeURIComponent(kodeTahapan)}&urut=TERLAMA_POSISI`
        );
      }}
      onToast={showToast}
    />
  );
}
