'use client';

import React, { Suspense, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import SimonLogoMark from '@/components/SimonLogoMark';
import ThemeToggleButton from '@/components/ThemeToggleButton';
import { AKUN_PERAN } from '@/data/constants';

function LoginFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = searchParams.get('next') || '/admin/kelola';
  const safeNext = nextPath.startsWith('/admin') ? nextPath : '/admin/kelola';

  const [username, setUsername] = useState<string>(AKUN_PERAN.ADMIN.username);
  const [pin, setPin] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [loading, setLoading] = useState(false);

  const prosesLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg('');

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: username.trim().toLowerCase(),
          pin: pin.trim(),
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        message?: string;
      };
      if (res.ok && data.ok) {
        router.push(safeNext);
        router.refresh();
        return;
      }
      setErrorMsg(data.message || 'ID Admin atau PIN salah.');
    } catch {
      setErrorMsg('Gagal terhubung ke server autentikasi.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen bg-navy-950 flex items-center justify-center p-4">
      <div className="fixed top-4 right-4 z-20">
        <ThemeToggleButton size="md" />
      </div>
      <div className="w-full max-w-md bg-white dark:bg-[#131C33] rounded-[24px] shadow-2xl p-7 sm:p-8 space-y-6 border border-slate-100 dark:border-slate-700/70">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-navy-950 dark:bg-[#1A2642] dark:border dark:border-slate-700/70 flex items-center justify-center shrink-0 shadow-sm">
            <SimonLogoMark variant="dark-bg" className="w-7 h-7" />
          </div>
          <div>
            <h1 className="font-wordmark font-black text-[20px] tracking-[0.06em] text-[#0A2547] dark:text-white leading-tight">
              LOGIN ADMIN
            </h1>
            <p className="text-[11.5px] font-semibold text-slate-500 dark:text-slate-400 mt-0.5">
              SIMON SPP •{' '}
              <span className="font-bold text-[#E5A000] dark:text-amber-400">ATR/BPN Kab. Jombang</span>
            </p>
          </div>
        </div>

        <div className="p-3.5 rounded-2xl bg-blue-50/70 dark:bg-blue-500/15 border border-blue-100 dark:border-blue-400/30 text-[12px] text-slate-700 dark:text-slate-200 leading-relaxed">
          Halaman ini khusus untuk <strong>Admin</strong>. Masuk untuk mengelola berkas, impor
          Excel, riwayat versi, dan pengaturan sistem.
        </div>

        <form onSubmit={prosesLogin} className="space-y-4">
          <div>
            <label htmlFor="login-page-username" className="block text-[12px] font-bold text-slate-700 dark:text-slate-200 mb-1.5">
              ID Admin
            </label>
            <input
              id="login-page-username"
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
              autoComplete="username"
              className="w-full h-11 px-3.5 rounded-xl bg-[#F7F9FC] dark:bg-[#162038] border border-slate-200 dark:border-slate-700 text-[13px] font-semibold text-slate-800 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:border-brand-blue focus:bg-white dark:focus:bg-[#10172A] transition-smooth"
            />
          </div>

          <div>
            <label htmlFor="login-page-pin" className="block text-[12px] font-bold text-slate-700 dark:text-slate-200 mb-1.5">
              Kata Sandi / PIN
            </label>
            <input
              id="login-page-pin"
              type="password"
              value={pin}
              onChange={(e) => setPin(e.target.value)}
              placeholder="Masukkan PIN akses admin..."
              required
              autoFocus
              autoComplete="current-password"
              className="w-full h-11 px-3.5 rounded-xl bg-[#F7F9FC] dark:bg-[#162038] border border-slate-200 dark:border-slate-700 text-[13px] font-semibold text-slate-800 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:border-brand-blue focus:bg-white dark:focus:bg-[#10172A] transition-smooth"
            />
          </div>

          {errorMsg && (
            <p className="text-xs font-semibold text-rose-600 dark:text-rose-300 bg-rose-50 dark:bg-rose-500/15 border border-rose-200 dark:border-rose-400/30 px-3 py-2 rounded-xl">
              {errorMsg}
            </p>
          )}

          <div className="flex items-center gap-2.5 pt-1">
            <Link
              href="/"
              className="h-11 px-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#162038] hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-[13px] font-semibold flex items-center justify-center transition-smooth"
            >
              Kembali
            </Link>
            <button
              type="submit"
              disabled={loading}
              className="flex-1 h-11 rounded-xl bg-brand-blue hover:bg-brand-blueDark disabled:opacity-60 text-white text-[13.5px] font-bold shadow-blue-glow transition-smooth"
            >
              {loading ? 'Memverifikasi...' : 'Masuk Admin'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-navy-950" />}>
      <LoginFormContent />
    </Suspense>
  );
}
