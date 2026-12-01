'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { usePathname, useRouter } from 'next/navigation';
import LoginOverlay from '@/components/LoginOverlay';
import Sidebar from '@/components/Sidebar';
import TopHeader from '@/components/TopHeader';
import { STORAGE_DRAF_KEY } from '@/lib/verifikasi-engine';
import type {
  HalamanAktif,
  Peran,
  RiwayatUnggahanItem,
  StatistikData,
} from '@/types/simon';

const ROUTE_MAP: Record<HalamanAktif, string> = {
  beranda: '/',
  pantau: '/pantau',
  rekap: '/rekap',
  kelola: '/admin/kelola',
  unggah: '/admin/unggah',
  riwayat: '/admin/riwayat',
  atur: '/admin/atur',
  kolom: '/admin/kolom',
};

function pathnameToHalaman(pathname: string): HalamanAktif {
  if (pathname.startsWith('/admin/beranda')) return 'beranda';
  if (pathname.startsWith('/admin/pantau')) return 'pantau';
  if (pathname.startsWith('/admin/rekap')) return 'rekap';
  if (pathname.startsWith('/pantau')) return 'pantau';
  if (pathname.startsWith('/rekap')) return 'rekap';
  if (pathname.startsWith('/admin/kelola')) return 'kelola';
  if (pathname.startsWith('/admin/unggah')) return 'unggah';
  if (pathname.startsWith('/admin/riwayat')) return 'riwayat';
  if (pathname.startsWith('/admin/atur')) return 'atur';
  if (pathname.startsWith('/admin/kolom')) return 'kolom';
  return 'beranda';
}

const EMPTY_STATS: StatistikData = {
  total: 0,
  perStatus: {},
  ganda: 0,
  janggal: 0,
  lebih14: 0,
  tidakDiUnggahan: 0,
};

export interface ShellMeta {
  jumlahBerkas: number;
  stats: StatistikData;
  versiAktifObj?: Omit<RiwayatUnggahanItem, 'daftarBerkasSnapshot'>;
  jumlahDrafVerifikasi?: number;
}

interface AppShellContextValue {
  peran: Peran;
  showToast: (msg: string) => void;
  setShellMeta: (meta: ShellMeta) => void;
  openLoginModal: () => void;
  registerTambahBerkas: (fn: (() => void) | null) => void;
  navigateTo: (halaman: HalamanAktif, query?: string) => void;
}

const AppShellContext = createContext<AppShellContextValue | null>(null);

export function useAppShell(): AppShellContextValue {
  const ctx = useContext(AppShellContext);
  if (!ctx) {
    throw new Error('useAppShell harus digunakan di dalam AppShell');
  }
  return ctx;
}

export default function AppShell({
  initialPeran,
  children,
}: {
  initialPeran: Peran;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const quickSearchRef = useRef<HTMLInputElement>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const quickSearchTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const tambahBerkasHandlerRef = useRef<(() => void) | null>(null);

  const [peran, setPeran] = useState<Peran>(initialPeran);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [loginModalOpen, setLoginModalOpen] = useState(false);
  const [anomaliOpen, setAnomaliOpen] = useState(false);
  const [kataKunci, setKataKunci] = useState('');
  const [toastMsg, setToastMsg] = useState('');
  const [toastVisible, setToastVisible] = useState(false);
  const [meta, setMeta] = useState<ShellMeta>({
    jumlahBerkas: 0,
    stats: EMPTY_STATS,
  });

  useEffect(() => {
    setPeran(initialPeran);
  }, [initialPeran]);

  useEffect(() => {
    if (peran !== 'ADMIN') return;
    try {
      const raw = localStorage.getItem(STORAGE_DRAF_KEY);
      const count = raw ? Object.keys(JSON.parse(raw) as Record<string, unknown>).length : 0;
      setMeta((prev) =>
        prev.jumlahDrafVerifikasi === count ? prev : { ...prev, jumlahDrafVerifikasi: count }
      );
    } catch {
      // ignore storage errors
    }
  }, [peran, pathname]);

  const halamanAktif = useMemo(() => pathnameToHalaman(pathname), [pathname]);

  const showToast = useCallback((teks: string) => {
    setToastMsg(teks);
    setToastVisible(true);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => {
      setToastVisible(false);
    }, 3000);
  }, []);

  const setShellMeta = useCallback((nextMeta: ShellMeta) => {
    setMeta(nextMeta);
  }, []);

  const registerTambahBerkas = useCallback((fn: (() => void) | null) => {
    tambahBerkasHandlerRef.current = fn;
  }, []);

  const navigateTo = useCallback(
    (halaman: HalamanAktif, query?: string) => {
      if (
        (halaman === 'kelola' ||
          halaman === 'unggah' ||
          halaman === 'riwayat' ||
          halaman === 'atur' ||
          halaman === 'kolom') &&
        peran !== 'ADMIN'
      ) {
        showToast('Hanya Admin yang berwenang mengakses halaman ini.');
        setLoginModalOpen(true);
        setMobileSidebarOpen(false);
        return;
      }
      const base =
        peran === 'ADMIN' &&
        (halaman === 'beranda' || halaman === 'pantau' || halaman === 'rekap')
          ? `/admin/${halaman}`
          : ROUTE_MAP[halaman] || '/';
      router.push(query ? `${base}?${query}` : base);
      setMobileSidebarOpen(false);
    },
    [peran, router, showToast]
  );

  const handleKeluarSesi = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
    } catch {
      // ignore
    }
    setMobileSidebarOpen(false);
    showToast('Keluar dari Dashboard Admin');
    router.push('/');
    router.refresh();
  };

  const handleLoginBerhasil = () => {
    setLoginModalOpen(false);
    showToast('Berhasil masuk ke Dashboard Admin');
    router.push('/admin/kelola');
    router.refresh();
  };

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target) return;
      if (
        !target.closest('#anomali-popover') &&
        !target.closest('button[aria-label="Pemeriksaan Kondisi Data"]')
      ) {
        setAnomaliOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        if (!loginModalOpen) {
          const heroInput = document.getElementById(
            'landing-hero-search'
          ) as HTMLInputElement | null;
          const target = heroInput || quickSearchRef.current;
          if (target) {
            e.preventDefault();
            target.focus();
          }
        }
      } else if (e.key === 'Escape') {
        if (loginModalOpen) setLoginModalOpen(false);
        else if (anomaliOpen) setAnomaliOpen(false);
      }
    };
    document.addEventListener('click', onDocClick);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('click', onDocClick);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [loginModalOpen, anomaliOpen]);

  useEffect(() => {
    return () => {
      if (quickSearchTimerRef.current) clearTimeout(quickSearchTimerRef.current);
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  const ctxValue = useMemo<AppShellContextValue>(
    () => ({
      peran,
      showToast,
      setShellMeta,
      openLoginModal: () => setLoginModalOpen(true),
      registerTambahBerkas,
      navigateTo,
    }),
    [peran, showToast, setShellMeta, registerTambahBerkas, navigateTo]
  );

  return (
    <AppShellContext.Provider value={ctxValue}>
      <div
        id="atrbpn-center-watermark"
        aria-hidden="true"
        className={`pointer-events-none select-none fixed inset-y-0 right-0 z-[25] flex items-center justify-center overflow-hidden ${
          peran === 'ADMIN' ? 'left-0 lg:left-[248px]' : 'left-0'
        }`}
      >
        <div className="relative flex items-center justify-center">
          <div
            className="absolute w-[440px] h-[440px] sm:w-[540px] sm:h-[540px] rounded-full opacity-35 blur-3xl"
            style={{
              background:
                'radial-gradient(circle, rgba(37, 124, 255, 0.18) 0%, rgba(229, 160, 0, 0.14) 48%, rgba(255, 255, 255, 0) 74%)',
            }}
          />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/assets/logo-atrbpn.png"
            alt=""
            className="atrbpn-watermark-img relative w-[290px] sm:w-[370px] lg:w-[430px] h-auto object-contain opacity-[0.095] drop-shadow-[0_12px_28px_rgba(10,37,71,0.12)]"
          />
        </div>
      </div>

      <div id="app-shell" className="relative z-10 flex min-h-screen w-full">
        <Sidebar
          peran={peran}
          desktopFixed={peran === 'ADMIN'}
          halamanAktif={halamanAktif}
          jumlahDrafVerifikasi={meta.jumlahDrafVerifikasi ?? 0}
          mobileOpen={mobileSidebarOpen}
          onCloseMobile={() => setMobileSidebarOpen(false)}
          onPindahHalaman={(h) => navigateTo(h)}
          onKembaliKeUtama={() => navigateTo(peran === 'ADMIN' ? 'pantau' : 'beranda')}
          onBukaLoginAdmin={() => {
            setMobileSidebarOpen(false);
            setLoginModalOpen(true);
          }}
          onKeluarSesi={handleKeluarSesi}
        />

        <div className="flex-1 flex flex-col min-w-0">
          <TopHeader
            peran={peran}
            halamanAktif={halamanAktif}
            jumlahBerkas={meta.jumlahBerkas}
            versiAktifObj={meta.versiAktifObj}
            kataKunci={kataKunci}
            stats={meta.stats}
            anomaliOpen={anomaliOpen}
            quickSearchRef={quickSearchRef}
            onOpenMobileSidebar={() => setMobileSidebarOpen(true)}
            onPindahHalaman={(h) => navigateTo(h)}
            onKembaliKeUtama={() => navigateTo(peran === 'ADMIN' ? 'pantau' : 'beranda')}
            onQuickSearchChange={(val) => {
              setKataKunci(val);
              if (quickSearchTimerRef.current) clearTimeout(quickSearchTimerRef.current);
              quickSearchTimerRef.current = setTimeout(() => {
                const q = val.trim();
                const pantauBase = peran === 'ADMIN' ? '/admin/pantau' : '/pantau';
                const dest = q ? `${pantauBase}?q=${encodeURIComponent(q)}` : pantauBase;
                if (pathname === pantauBase) {
                  router.replace(dest);
                } else {
                  router.push(dest);
                }
              }, 250);
            }}
            onToggleAnomali={() => setAnomaliOpen((o) => !o)}
            onSelectKondisiAnomali={(kode) => {
              setAnomaliOpen(false);
              const pantauBase = peran === 'ADMIN' ? '/admin/pantau' : '/pantau';
              router.push(`${pantauBase}?kondisi=${encodeURIComponent(kode)}`);
            }}
            onTambahBerkas={() => {
              if (tambahBerkasHandlerRef.current) {
                tambahBerkasHandlerRef.current();
              } else {
                router.push('/admin/kelola?tambah=1');
              }
            }}
            onBukaLoginAdmin={() => setLoginModalOpen(true)}
          />

          <main
            className={`${
              peran === 'ADMIN'
                ? 'px-5 sm:px-7 max-w-[1480px]'
                : 'px-4 sm:px-6 lg:px-8 max-w-[1380px]'
            } py-5 sm:py-6 w-full mx-auto flex-1`}
          >
            {children}
          </main>

          <footer className="border-t border-slate-200/70 bg-white/70 mt-6">
            <div
              className={`${
                peran === 'ADMIN'
                  ? 'px-5 sm:px-7 max-w-[1480px]'
                  : 'px-4 sm:px-6 lg:px-8 max-w-[1380px]'
              } mx-auto py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-[11.5px] text-slate-500`}
            >
              <span className="font-semibold text-slate-600">
                SIMON SPP — Sistem Monitoring Berkas OPNAME ATR/BPN Kab. Jombang
              </span>
              <span className="tabular-nums">
                {`${meta.jumlahBerkas.toLocaleString('id-ID')} berkas terpantau`}
              </span>
            </div>
          </footer>
        </div>
      </div>

      <LoginOverlay
        open={loginModalOpen}
        onTutup={() => setLoginModalOpen(false)}
        onLoginBerhasil={handleLoginBerhasil}
      />

      <div
        id="toast-msg"
        className={`fixed bottom-6 right-6 z-50 bg-navy-950 text-white text-xs font-semibold px-4 py-3 rounded-xl shadow-xl transition-all duration-300 ${
          toastVisible
            ? 'opacity-100 translate-y-0'
            : 'opacity-0 translate-y-3 pointer-events-none'
        }`}
      >
        {toastMsg}
      </div>
    </AppShellContext.Provider>
  );
}
