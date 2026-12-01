'use client';

import React, { useEffect, useState } from 'react';
import SimonLogoMark from '@/components/SimonLogoMark';
import { AKUN_PERAN } from '@/data/constants';
import type { Peran } from '@/types/simon';

interface LoginOverlayProps {
  open: boolean;
  onTutup: () => void;
  onLoginBerhasil: (peran: Peran) => void;
}

export default function LoginOverlay({
  open,
  onTutup,
  onLoginBerhasil,
}: LoginOverlayProps) {
  const [username, setUsername] = useState<string>(AKUN_PERAN.ADMIN.username);
  const [pin, setPin] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string>('');

  useEffect(() => {
    if (open) {
      setUsername(AKUN_PERAN.ADMIN.username);
      setPin('');
      setErrorMsg('');
    }
  }, [open]);

  if (!open) return null;

  const prosesLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    const u = username.trim().toLowerCase();
    const p = pin.trim();

    // Verifikasi terhadap endpoint server + fallback klien yang identik
    try {
      const res = await fetch('/api/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: u, pin: p }),
      });
      if (res.ok) {
        const data = (await res.json()) as { ok: boolean; peran?: Peran };
        if (data.ok && data.peran === 'ADMIN') {
          setErrorMsg('');
          setPin('');
          onLoginBerhasil('ADMIN');
          return;
        }
      }
      if (res.status === 401) {
        setErrorMsg('ID Admin atau PIN salah. Periksa kredensial di bawah.');
        return;
      }
    } catch {
      // Fallback jika offline / tidak terjangkau
    }

    const adminInfo = AKUN_PERAN.ADMIN;
    if (u !== adminInfo.username || p !== adminInfo.pin) {
      setErrorMsg('ID Admin atau PIN salah. Periksa kredensial di bawah.');
      return;
    }

    setErrorMsg('');
    setPin('');
    onLoginBerhasil('ADMIN');
  };

  return (
    <div
      id="login-overlay"
      onClick={(e) => {
        if (e.target === e.currentTarget) onTutup();
      }}
      className="fixed inset-0 z-50 bg-navy-950/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
    >
      <div className="w-full max-w-md bg-white rounded-[24px] shadow-2xl p-7 sm:p-8 space-y-6 border border-slate-100 relative">
        <button
          type="button"
          id="btn-close-login-modal"
          onClick={onTutup}
          aria-label="Tutup Login Admin"
          className="absolute top-5 right-5 w-9 h-9 rounded-xl bg-[#F7F9FC] hover:bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-600 transition-smooth"
        >
          <svg
            className="w-4 h-4"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth="2.2"
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>

        <div className="flex items-center gap-3.5 pr-8">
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
          Masuk ke <strong>Dashboard Admin</strong> untuk menambah, mengedit, menghapus berkas,
          impor Excel, serta mengatur status dan kolom.
        </div>

        <form id="login-form" onSubmit={prosesLogin} className="space-y-4">
          <div>
            <label htmlFor="login-username" className="block text-[12px] font-bold text-slate-700 mb-1.5">
              ID Admin
            </label>
            <input
              id="login-username"
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
              autoComplete="username"
              className="w-full h-11 px-3.5 rounded-xl bg-[#F7F9FC] border border-slate-200 text-[13px] font-semibold text-slate-800 focus:outline-none focus:border-brand-blue focus:bg-white transition-smooth"
            />
          </div>

          <div>
            <label htmlFor="login-pin" className="block text-[12px] font-bold text-slate-700 mb-1.5">
              Kata Sandi / PIN
            </label>
            <input
              id="login-pin"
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
            <p
              id="login-error-msg"
              className="text-xs font-semibold text-rose-600 bg-rose-50 border border-rose-200 px-3 py-2 rounded-xl"
            >
              {errorMsg}
            </p>
          )}

          <div className="flex items-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={onTutup}
              className="h-11 px-4 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-[13px] font-semibold transition-smooth"
            >
              Batal
            </button>
            <button
              type="submit"
              className="flex-1 h-11 rounded-xl bg-brand-blue hover:bg-brand-blueDark text-white text-[13.5px] font-bold shadow-blue-glow transition-smooth"
            >
              Masuk Admin
            </button>
          </div>
        </form>

        <div className="pt-3 border-t border-slate-100 text-[11px] text-slate-500 space-y-1">
          <p className="font-bold text-slate-600">Kredensial Demo Prototipe:</p>
          <p>
            • Admin:{' '}
            <code className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-800">admin</code> / PIN{' '}
            <code className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-800">admin123</code>
          </p>
        </div>
      </div>
    </div>
  );
}
