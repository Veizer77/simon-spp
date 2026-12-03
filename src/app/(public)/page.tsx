'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAppShell } from '@/components/AppShell';
import BerkasDetailDrawer from '@/components/BerkasDetailDrawer';
import DataLoadErrorCard from '@/components/DataLoadErrorCard';
import LandingPageView from '@/components/LandingPageView';
import { DEFAULT_PEMETAAN_STATUS, DEFAULT_TAMPILAN_KOLOM_USER } from '@/data/constants';
import {
  ClientFetchError,
  fetchBerkasPayload,
  getCachedBerkasPayload,
  isCacheStale,
} from '@/lib/client-data-cache';
import type {
  BerkasRecord,
  PemetaanStatus,
  RiwayatUnggahanItem,
  StatistikData,
  TampilanKolomUser,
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
  const { peran, showToast, setShellMeta, openLoginModal, navigateTo } = useAppShell();
  const heroSearchRef = useRef<HTMLInputElement>(null);

  const [daftarBerkas, setDaftarBerkas] = useState<BerkasRecord[]>(
    () => getCachedBerkasPayload('public')?.daftarBerkas ?? []
  );
  const [stats, setStats] = useState<StatistikData>(
    () => getCachedBerkasPayload('public')?.stats ?? EMPTY_STATS
  );
  const [versiAktifObj, setVersiAktifObj] = useState<
    Omit<RiwayatUnggahanItem, 'daftarBerkasSnapshot'> | undefined
  >(() => getCachedBerkasPayload('public')?.versiAktifObj);
  const [bolehLihatKet, setBolehLihatKet] = useState(
    () => getCachedBerkasPayload('public')?.bolehLihatKet ?? true
  );
  const [tampilanKolom, setTampilanKolom] = useState<TampilanKolomUser>(
    () => getCachedBerkasPayload('public')?.tampilanKolom ?? DEFAULT_TAMPILAN_KOLOM_USER
  );
  const [tabelPemetaanStatus, setTabelPemetaanStatus] = useState<PemetaanStatus[]>(
    () => getCachedBerkasPayload('public')?.tabelPemetaanStatus ?? DEFAULT_PEMETAAN_STATUS
  );
  const [kataKunci, setKataKunci] = useState('');
  const [drawerBerkasId, setDrawerBerkasId] = useState<string | null>(null);
  const [loading, setLoading] = useState(() => !getCachedBerkasPayload('public'));
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [errorStatus, setErrorStatus] = useState<number | undefined>(undefined);
  const [reloadTick, setReloadTick] = useState(0);

  useEffect(() => {
    let active = true;
    const cached = getCachedBerkasPayload('public');
    if (cached) {
      setDaftarBerkas(cached.daftarBerkas);
      setStats(cached.stats);
      setVersiAktifObj(cached.versiAktifObj);
      setBolehLihatKet(cached.bolehLihatKet);
      setTampilanKolom(cached.tampilanKolom);
      setTabelPemetaanStatus(cached.tabelPemetaanStatus);
      setShellMeta({
        jumlahBerkas: cached.daftarBerkas.length,
        stats: cached.stats,
        versiAktifObj: cached.versiAktifObj,
      });
      setLoading(false);
      setErrorMsg(null);
      setErrorStatus(undefined);
      if (reloadTick === 0 && !isCacheStale(cached)) {
        return () => {
          active = false;
        };
      }
    } else {
      setLoading(true);
    }

    (async () => {
      try {
        const payload = await fetchBerkasPayload('public', '/api/beranda', {
          force: reloadTick > 0,
        });
        if (!active) return;
        setDaftarBerkas(payload.daftarBerkas);
        setStats(payload.stats);
        setVersiAktifObj(payload.versiAktifObj);
        setBolehLihatKet(payload.bolehLihatKet);
        setTampilanKolom(payload.tampilanKolom);
        setTabelPemetaanStatus(payload.tabelPemetaanStatus);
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
          err instanceof Error ? err.message : 'Gagal memuat data Beranda SIMON SPP.';
        const status = err instanceof ClientFetchError ? err.status : undefined;
        if (!getCachedBerkasPayload('public')) {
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

  if (errorMsg && daftarBerkas.length === 0) {
    return (
      <DataLoadErrorCard
        title="Gagal memuat Beranda SIMON SPP"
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
          if (kodeTahapan === 'VERIFIKASI_KORSUB') {
            router.push('/pantau?korsub=SUDAH_KORSUB&urut=TERLAMA_POSISI');
          } else {
            router.push(
              `/pantau?kondisi=${encodeURIComponent(kodeTahapan)}&urut=TERLAMA_POSISI`
            );
          }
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
        tampilanKolom={tampilanKolom}
        tabelPemetaanStatus={tabelPemetaanStatus}
        onTutup={() => setDrawerBerkasId(null)}
        onEditDariDrawer={(id) => navigateTo('kelola', `edit=${encodeURIComponent(id)}`)}
        onPilihBerkasLain={(id) => setDrawerBerkasId(id)}
      />
    </>
  );
}
