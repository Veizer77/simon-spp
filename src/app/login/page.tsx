'use client';

import React, { Suspense, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import SimonLogoMark from '@/components/SimonLogoMark';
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
    <div className="min-h-screen bg-navy-950 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-[24px] shadow-2xl p-7 sm:p-8 space-y-6 border border-slate-100">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-navy-950 flex items-center justify-center shrink-0 shadow-sm">
            <SimonLogoMark variant="dark-bg" className="w-7 h-7" />
          </div>
          <div>
            <h1 className="font-wordmark font-black text-[20px] tracking-[0.06em] text-[#0A2547] leading-tight">
              LOGIN ADMIN
            </h1>
            <p className="text-[11.5px] font-semibold text-slate-500 mt-0.5">
              SIMON SPP •{' '}
              <span className="font-bold text-[#E5A000]">ATR/BPN Kab. Jombang</span>
            </p>
          </div>
        </div>

        <div className="p-3.5 rounded-2xl bg-blue-50/70 border border-blue-100 text-[12px] text-slate-700 leading-relaxed">
          Halaman ini khusus untuk <strong>Admin</strong>. Masuk untuk mengelola berkas, impor
          Excel, riwayat versi, dan pengaturan sistem.
        </div>

        <form onSubmit={prosesLogin} className="space-y-4">
          <div>
            <label htmlFor="login-page-username" className="block text-[12px] font-bold text-slate-700 mb-1.5">
              ID Admin
            </label>
            <input
              id="login-page-username"
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
              autoComplete="username"
              className="w-full h-11 px-3.5 rounded-xl bg-[#F7F9FC] border border-slate-200 text-[13px] font-semibold text-slate-800 focus:outline-none focus:border-brand-blue focus:bg-white transition-smooth"
            />
          </div>

          <div>
            <label htmlFor="login-page-pin" className="block text-[12px] font-bold text-slate-700 mb-1.5">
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
              className="w-full h-11 px-3.5 rounded-xl bg-[#F7F9FC] border border-slate-200 text-[13px] font-semibold text-slate-800 focus:outline-none focus:border-brand-blue focus:bg-white transition-smooth"
            />
          </div>

          {errorMsg && (
            <p className="text-xs font-semibold text-rose-600 bg-rose-50 border border-rose-200 px-3 py-2 rounded-xl">
              {errorMsg}
            </p>
          )}

          <div className="flex items-center gap-2.5 pt-1">
            <Link
              href="/"
              className="h-11 px-4 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-[13px] font-semibold flex items-center justify-center transition-smooth"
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
