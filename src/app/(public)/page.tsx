'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAppShell } from '@/components/AppShell';
import BerkasDetailDrawer from '@/components/BerkasDetailDrawer';
import LandingPageView from '@/components/LandingPageView';
import { DEFAULT_PEMETAAN_STATUS } from '@/data/constants';
import type {
  BerkasRecord,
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

export default function BerandaPage() {
  const router = useRouter();
  const { peran, setShellMeta, openLoginModal, navigateTo } = useAppShell();
  const heroSearchRef = useRef<HTMLInputElement>(null);

  const [daftarBerkas, setDaftarBerkas] = useState<BerkasRecord[]>([]);
  const [stats, setStats] = useState<StatistikData>(EMPTY_STATS);
  const [versiAktifObj, setVersiAktifObj] = useState<RiwayatUnggahanItem | undefined>();
  const [bolehLihatKet, setBolehLihatKet] = useState(true);
  const [tabelPemetaanStatus, setTabelPemetaanStatus] = useState<PemetaanStatus[]>(
    DEFAULT_PEMETAAN_STATUS
  );
  const [kataKunci, setKataKunci] = useState('');
  const [drawerBerkasId, setDrawerBerkasId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await fetch('/api/beranda', { cache: 'no-store' });
        if (!res.ok || !active) return;
        const data = (await res.json()) as {
          daftarBerkas: BerkasRecord[];
          stats: StatistikData;
          versiAktifObj?: RiwayatUnggahanItem;
          bolehLihatKet?: boolean;
          tabelPemetaanStatus?: PemetaanStatus[];
        };
        if (!active) return;
        setDaftarBerkas(data.daftarBerkas || []);
        setStats(data.stats || EMPTY_STATS);
        setVersiAktifObj(data.versiAktifObj);
        setBolehLihatKet(data.bolehLihatKet !== false);
        if (Array.isArray(data.tabelPemetaanStatus)) {
          setTabelPemetaanStatus(data.tabelPemetaanStatus);
        }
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
  }, [setShellMeta]);

  useEffect(() => {
    if (!drawerBerkasId) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setDrawerBerkasId(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [drawerBerkasId]);

  const drawerBerkas = drawerBerkasId
    ? daftarBerkas.find((b) => b.id === drawerBerkasId) || null
    : null;

  if (loading && daftarBerkas.length === 0) {
    return (
      <div className="bg-white rounded-[20px] p-8 shadow-card text-sm text-slate-500">
        Memuat data Beranda SIMON SPP...
      </div>
    );
  }

  return (
    <>
      <LandingPageView
        peran={peran}
        daftarBerkas={daftarBerkas}
        stats={stats}
        versiAktifObj={versiAktifObj}
        kataKunci={kataKunci}
        heroSearchRef={heroSearchRef}
        onKataKunciChange={setKataKunci}
        onCariKePantau={() => {
          const q = kataKunci.trim();
          router.push(q ? `/pantau?q=${encodeURIComponent(q)}` : '/pantau');
        }}
        onBukaRincian={(id) => setDrawerBerkasId(id)}
        onPindahHalaman={(h) => navigateTo(h)}
        onPilihStatusKePantau={(st) => {
          if (st === 'SP_BA_307') {
            router.push('/pantau?donat=SP_BA_307');
          } else {
            router.push(`/pantau?status=${encodeURIComponent(st)}`);
          }
        }}
        onPilihTahapanKePantau={(kodeTahapan) => {
          router.push(
            `/pantau?kondisi=${encodeURIComponent(kodeTahapan)}&urut=TERLAMA_POSISI`
          );
        }}
        onBukaGrafikPantau={() => {
          router.push('/pantau?grafik=1');
        }}
        onBukaLoginAdmin={openLoginModal}
      />

      <BerkasDetailDrawer
        berkas={drawerBerkas}
        daftarBerkas={daftarBerkas}
        peran={peran}
        bolehLihatKet={bolehLihatKet}
        tabelPemetaanStatus={tabelPemetaanStatus}
        onTutup={() => setDrawerBerkasId(null)}
        onEditDariDrawer={(id) => navigateTo('kelola', `edit=${encodeURIComponent(id)}`)}
        onPilihBerkasLain={(id) => setDrawerBerkasId(id)}
      />
    </>
  );
}
