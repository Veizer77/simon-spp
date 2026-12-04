'use client';

import React, { useEffect, useState } from 'react';
import SimonLogoMark from '@/components/SimonLogoMark';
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
  const [username, setUsername] = useState<string>('');
  const [pin, setPin] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [submitting, setSubmitting] = useState<boolean>(false);

  useEffect(() => {
    if (open) {
      setUsername('');
      setPin('');
      setErrorMsg('');
      setSubmitting(false);
    }
  }, [open]);

  if (!open) return null;

  const prosesLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    const u = username.trim().toLowerCase();
    const p = pin.trim();
    if (!u || !p) {
      setErrorMsg('Masukkan username dan password terlebih dahulu.');
      return;
    }

    setSubmitting(true);
    setErrorMsg('');

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: u, pin: p }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        peran?: Peran;
        message?: string;
      };
      if (res.ok && data.ok && data.peran === 'ADMIN') {
        setErrorMsg('');
        setPin('');
        onLoginBerhasil('ADMIN');
        return;
      }
      setErrorMsg(data.message || 'Username atau password salah.');
    } catch {
      setErrorMsg('Tidak dapat terhubung ke server autentikasi.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      id="login-overlay"
      role="dialog"
      aria-modal="true"
      aria-label="Login Admin SIMON SPP"
      onClick={(e) => {
        if (e.target === e.currentTarget) onTutup();
      }}
      className="fixed inset-0 z-50 bg-navy-950/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
    >
      <div className="w-full max-w-md bg-white dark:bg-[#131C33] rounded-[24px] shadow-2xl p-7 sm:p-8 space-y-6 border border-slate-100 dark:border-slate-700/70 relative">
        <button
          type="button"
          id="btn-close-login-modal"
          onClick={onTutup}
          aria-label="Tutup Login Admin"
          className="absolute top-5 right-5 w-9 h-9 rounded-xl bg-[#F7F9FC] dark:bg-[#162038] hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-600 dark:text-slate-300 transition-smooth"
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
          Masuk ke <strong>Dashboard Admin</strong> untuk menambah, mengedit, menghapus berkas,
          impor Excel, serta mengatur status dan kolom.
        </div>

        <form id="login-form" onSubmit={prosesLogin} className="space-y-4">
          <div>
            <label htmlFor="login-username" className="block text-[12px] font-bold text-slate-700 dark:text-slate-200 mb-1.5">
              Username
            </label>
            <input
              id="login-username"
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Masukkan username admin..."
              required
              autoFocus
              autoComplete="username"
              className="w-full h-11 px-3.5 rounded-xl bg-[#F7F9FC] dark:bg-[#162038] border border-slate-200 dark:border-slate-700 text-[13px] font-semibold text-slate-800 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:border-brand-blue focus:bg-white dark:focus:bg-[#10172A] transition-smooth"
            />
          </div>

          <div>
            <label htmlFor="login-pin" className="block text-[12px] font-bold text-slate-700 dark:text-slate-200 mb-1.5">
              Password
            </label>
            <input
              id="login-pin"
              type="password"
              value={pin}
              onChange={(e) => setPin(e.target.value)}
              placeholder="Masukkan password admin..."
              required
              autoComplete="current-password"
              className="w-full h-11 px-3.5 rounded-xl bg-[#F7F9FC] dark:bg-[#162038] border border-slate-200 dark:border-slate-700 text-[13px] font-semibold text-slate-800 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:border-brand-blue focus:bg-white dark:focus:bg-[#10172A] transition-smooth"
            />
          </div>

          {errorMsg && (
            <p
              id="login-error-msg"
              className="text-xs font-semibold text-rose-600 dark:text-rose-300 bg-rose-50 dark:bg-rose-500/15 border border-rose-200 dark:border-rose-400/30 px-3 py-2 rounded-xl"
            >
              {errorMsg}
            </p>
          )}

          <div className="flex items-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={onTutup}
              className="h-11 px-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#162038] hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-[13px] font-semibold transition-smooth"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="flex-1 h-11 rounded-xl bg-brand-blue hover:bg-brand-blueDark disabled:opacity-60 text-white text-[13.5px] font-bold shadow-blue-glow transition-smooth"
            >
              {submitting ? 'Memverifikasi...' : 'Masuk Admin'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
