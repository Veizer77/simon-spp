'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAppShell } from '@/components/AppShell';
import ChartsSection from '@/components/ChartsSection';
import DataLoadErrorCard from '@/components/DataLoadErrorCard';
import { BULAN_PANJANG } from '@/data/constants';
import { adalahTanggalISOValid } from '@/lib/berkas-engine';
import {
  ClientFetchError,
  fetchBerkasPayload,
  getCachedBerkasPayload,
  isCacheStale,
  type ClientCacheScope,
} from '@/lib/client-data-cache';
import type { BerkasRecord, RentangGrafik, StatistikData } from '@/types/simon';

const EMPTY_STATS: StatistikData = {
  total: 0,
  perStatus: {},
  ganda: 0,
  janggal: 0,
  lebih14: 0,
  tidakDiUnggahan: 0,
};

function cocokIrisanDonat(b: BerkasRecord, kode: string | null): boolean {
  if (!kode) return true;
  if (kode === 'SPP') return b.statusStandar === 'Diproses SPP';
  if (kode === 'PHP') return b.statusStandar === 'PHP';
  if (kode === 'LOKET') return b.statusStandar === 'LOKET';
  if (kode === 'DISURATI_TUTUP') {
    return b.statusStandar === 'Disurati' || b.statusStandar === 'Ditutup';
  }
  if (kode === 'SP_BA_307') {
    return b.statusStandar === 'SP BA' || b.statusStandar === '307';
  }
  if (kode === 'MASALAH_LAIN') {
    return b.statusStandar === 'Bermasalah' || b.statusStandar === 'Lainnya';
  }
  return true;
}

export default function GrafikPageClient({
  apiUrl = '/api/pantau',
  pantauBase = '/pantau',
}: {
  apiUrl?: string;
  pantauBase?: string;
}) {
  const router = useRouter();
  const { showToast, setShellMeta } = useAppShell();
  const cacheScope: ClientCacheScope = apiUrl.startsWith('/api/admin') ? 'admin' : 'public';

  const [daftarBerkas, setDaftarBerkas] = useState<BerkasRecord[]>(
    () => getCachedBerkasPayload(cacheScope)?.daftarBerkas ?? []
  );
  const [stats, setStats] = useState<StatistikData>(
    () => getCachedBerkasPayload(cacheScope)?.stats ?? EMPTY_STATS
  );
  const [loading, setLoading] = useState(() => !getCachedBerkasPayload(cacheScope));
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [errorStatus, setErrorStatus] = useState<number | undefined>(undefined);
  const [reloadTick, setReloadTick] = useState(0);

  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [irisanDonatAktif, setIrisanDonatAktif] = useState<string | null>(null);
  const [donatSegmenDipilih, setDonatSegmenDipilih] = useState<string>('SPP');
  const [bulanPosisiFilter, setBulanPosisiFilter] = useState<string | null>(null);
  const [rentangGrafikTren, setRentangGrafikTren] = useState<RentangGrafik>('6B');
  const [garisTotalTampil, setGarisTotalTampil] = useState(true);
  const [garisSelesaiTampil, setGarisSelesaiTampil] = useState(true);
  const [garisAktifTampil, setGarisAktifTampil] = useState(true);

  useEffect(() => {
    let active = true;
    const cached = getCachedBerkasPayload(cacheScope);
    if (cached) {
      setDaftarBerkas(cached.daftarBerkas);
      setStats(cached.stats);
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
        const payload = await fetchBerkasPayload(cacheScope, apiUrl, {
          force: reloadTick > 0,
        });
        if (!active) return;
        setDaftarBerkas(payload.daftarBerkas);
        setStats(payload.stats);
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
          err instanceof Error ? err.message : 'Gagal memuat data Grafik & Tren.';
        const status = err instanceof ClientFetchError ? err.status : undefined;
        if (!getCachedBerkasPayload(cacheScope)) {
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
  }, [apiUrl, cacheScope, reloadTick, setShellMeta, showToast]);

  const dataUntukTren = useMemo(() => {
    if (statusFilter === 'ALL' && !irisanDonatAktif) return daftarBerkas;
    return daftarBerkas.filter((b) => {
      const cocokStatus = statusFilter === 'ALL' || b.statusStandar === statusFilter;
      const cocokDonat = cocokIrisanDonat(b, irisanDonatAktif);
      return cocokStatus && cocokDonat;
    });
  }, [daftarBerkas, statusFilter, irisanDonatAktif]);

  const jumlahTersaring = useMemo(() => {
    if (!bulanPosisiFilter) return dataUntukTren.length;
    return dataUntukTren.filter(
      (b) =>
        adalahTanggalISOValid(b.tanggalPosisiISO) &&
        b.tanggalPosisiISO.slice(0, 7) === bulanPosisiFilter
    ).length;
  }, [dataUntukTren, bulanPosisiFilter]);

  const adaFilterAktif =
    statusFilter !== 'ALL' || Boolean(irisanDonatAktif) || Boolean(bulanPosisiFilter);

  const handleResetFilter = () => {
    setStatusFilter('ALL');
    setIrisanDonatAktif(null);
    setBulanPosisiFilter(null);
    showToast('Filter grafik telah direset.');
  };

  const handleBukaDiPantau = () => {
    const params = new URLSearchParams();
    if (statusFilter !== 'ALL') params.set('status', statusFilter);
    if (irisanDonatAktif) params.set('donat', irisanDonatAktif);
    if (bulanPosisiFilter) params.set('bulan', bulanPosisiFilter);
    const qs = params.toString();
    router.push(qs ? `${pantauBase}?${qs}` : pantauBase);
  };

  if (loading && daftarBerkas.length === 0) {
    return (
      <div className="bg-white dark:bg-[#10172A] dark:border dark:border-slate-700/60 rounded-[20px] p-8 shadow-card text-sm text-slate-500 dark:text-slate-400">
        Memuat data Grafik &amp; Tren...
      </div>
    );
  }

  if (errorMsg && daftarBerkas.length === 0) {
    return (
      <DataLoadErrorCard
        title="Gagal memuat data Grafik & Tren"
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
    <div id="view-grafik" className="space-y-5">
      <div className="bg-white dark:bg-[#10172A] rounded-[22px] p-4 sm:px-6 sm:py-5 shadow-card border border-slate-200/60 dark:border-slate-700/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-[19px] sm:text-[21px] font-extrabold text-slate-900 dark:text-slate-100 tracking-tight">
            Grafik Tren &amp; Komposisi Status
          </h1>
          <p className="text-[12.5px] sm:text-[13px] text-slate-500 dark:text-slate-400 mt-0.5">
            Visualisasi pergerakan berkas OPNAME per bulan (Tgl Posisi) dan komposisi status
            secara langsung.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {adaFilterAktif ? (
            <>
              <button
                type="button"
                id="btn-reset-filter-grafik"
                onClick={handleResetFilter}
                className="h-10 px-3.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200/80 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold transition-smooth"
              >
                Reset Filter
              </button>
              <button
                type="button"
                id="btn-lihat-hasil-grafik-pantau"
                onClick={handleBukaDiPantau}
                className="h-10 px-4 rounded-xl bg-brand-blue hover:bg-brand-blueDark text-white text-xs font-bold shadow-blue-glow transition-smooth whitespace-nowrap"
              >
                {`Lihat ${jumlahTersaring.toLocaleString('id-ID')} berkas di Pantau →`}
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => router.push(pantauBase)}
              className="text-[13px] font-semibold text-brand-blue dark:text-sky-400 hover:underline"
            >
              Buka Pantau Berkas →
            </button>
          )}
        </div>
      </div>

      <ChartsSection
        stats={stats}
        dataUntukTren={dataUntukTren}
        grafikTampil={true}
        tampilkanHeaderToggle={false}
        statusFilter={statusFilter}
        kartuKpiAktif={null}
        irisanDonatAktif={irisanDonatAktif}
        donatSegmenDipilih={donatSegmenDipilih}
        bulanPosisiFilter={bulanPosisiFilter}
        periodeBulanDari=""
        periodeBulanSampai=""
        rentangGrafikTren={rentangGrafikTren}
        garisTotalTampil={garisTotalTampil}
        garisSelesaiTampil={garisSelesaiTampil}
        garisAktifTampil={garisAktifTampil}
        onPilihStatusStrip={(st) => {
          setIrisanDonatAktif(null);
          setStatusFilter((prev) => (prev === st ? 'ALL' : st));
        }}
        onUbahRentangTren={(r) => setRentangGrafikTren(r)}
        onToggleGarisTren={(jenis) => {
          if (jenis === 'total') {
            const next = !garisTotalTampil;
            if (!next && !garisSelesaiTampil && !garisAktifTampil) return;
            setGarisTotalTampil(next);
          } else if (jenis === 'selesai') {
            const next = !garisSelesaiTampil;
            if (!garisTotalTampil && !next && !garisAktifTampil) {
              setGarisTotalTampil(true);
            }
            setGarisSelesaiTampil(next);
          } else {
            const next = !garisAktifTampil;
            if (!garisTotalTampil && !garisSelesaiTampil && !next) {
              setGarisTotalTampil(true);
            }
            setGarisAktifTampil(next);
          }
        }}
        onKlikBulanTren={(ym) => {
          const next = bulanPosisiFilter === ym ? null : ym;
          setBulanPosisiFilter(next);
          if (next) {
            const [th, bl] = ym.split('-');
            const nm = `${BULAN_PANJANG[Number(bl) - 1] || bl} ${th}`;
            showToast(`Menyorot berkas dengan TGL POSISI bulan ${nm}.`);
          } else {
            showToast('Fokus bulan grafik dihapus.');
          }
        }}
        onHapusFocusTren={() => {
          if (bulanPosisiFilter) setBulanPosisiFilter(null);
          else {
            setIrisanDonatAktif(null);
            setStatusFilter('ALL');
          }
        }}
        onPilihIrisanDonat={(kode) => {
          setDonatSegmenDipilih(kode);
          setIrisanDonatAktif((prev) => (prev === kode ? null : kode));
          setStatusFilter('ALL');
        }}
      />
    </div>
  );
}
