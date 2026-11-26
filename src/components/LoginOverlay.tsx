'use client';

import React, { useState } from 'react';
import SimonLogoMark from '@/components/SimonLogoMark';
import { AKUN_PERAN } from '@/data/constants';
import type { Peran } from '@/types/simon';

interface LoginOverlayProps {
  loginRoleTerpilih: Peran;
  onPilihPeran: (peran: Peran) => void;
  onLoginBerhasil: (peran: Peran) => void;
}

export default function LoginOverlay({
  loginRoleTerpilih,
  onPilihPeran,
  onLoginBerhasil,
}: LoginOverlayProps) {
  const [username, setUsername] = useState<string>(AKUN_PERAN[loginRoleTerpilih].username);
  const [pin, setPin] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string>('');

  const handleSelectRole = (peran: Peran) => {
    onPilihPeran(peran);
    setUsername(AKUN_PERAN[peran].username);
    setErrorMsg('');
  };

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
        if (data.ok && data.peran) {
          setErrorMsg('');
          setPin('');
          onLoginBerhasil(data.peran);
          return;
        }
      }
      if (res.status === 401) {
        setErrorMsg('ID Pengguna atau PIN salah. Periksa kredensial demo di bawah.');
        return;
      }
    } catch {
      // Fallback jika offline / tidak terjangkau
    }

    const roleEntry = (Object.entries(AKUN_PERAN) as [Peran, (typeof AKUN_PERAN)[Peran]][]).find(
      ([, info]) => info.username === u && info.pin === p
    );
    if (!roleEntry) {
      setErrorMsg('ID Pengguna atau PIN salah. Periksa kredensial demo di bawah.');
      return;
    }

    setErrorMsg('');
    setPin('');
    onLoginBerhasil(roleEntry[0]);
  };

  const roles: { key: Peran; label: string }[] = [
    { key: 'SPP', label: 'SPP' },
    { key: 'LOKET', label: 'Loket' },
    { key: 'PHP', label: 'PHP' },
  ];

  return (
    <div
      id="login-overlay"
      className="fixed inset-0 z-50 bg-navy-950/95 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
    >
      <div className="w-full max-w-md bg-white rounded-[24px] shadow-2xl p-7 sm:p-8 space-y-6 border border-slate-100">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-navy-950 flex items-center justify-center shrink-0 shadow-sm">
            <SimonLogoMark variant="dark-bg" className="w-7 h-7" />
          </div>
          <div>
            <h1 className="font-wordmark font-black text-[20px] tracking-[0.06em] text-[#0A2547] leading-tight">
              SIMON SPP
            </h1>
            <p className="text-[11.5px] font-semibold text-slate-500 mt-0.5">
              Sistem Monitoring Berkas OPNAME{' '}
              <span className="font-bold text-[#E5A000]">ATR/BPN</span>
            </p>
          </div>
        </div>

        <div className="p-3.5 rounded-2xl bg-blue-50/70 border border-blue-100 text-[12px] text-slate-700 leading-relaxed">
          Data berisi informasi pemohon sesuai sheet <strong>OPNAME</strong>. Silakan masuk sesuai
          peran Anda (<strong>SPP</strong>, <strong>Loket</strong>, atau <strong>PHP</strong>).
        </div>

        <form id="login-form" onSubmit={prosesLogin} className="space-y-4">
          <div>
            <label className="block text-[11.5px] font-bold uppercase tracking-wider text-slate-500 mb-2">
              Pilih Peran
            </label>
            <div className="grid grid-cols-3 gap-2">
              {roles.map((r) => {
                const aktif = loginRoleTerpilih === r.key;
                return (
                  <button
                    key={r.key}
                    type="button"
                    onClick={() => handleSelectRole(r.key)}
                    id={`login-role-btn-${r.key}`}
                    className={
                      aktif
                        ? 'py-2.5 px-2 rounded-xl border-2 border-brand-blue bg-blue-50 text-brand-blue text-xs font-bold transition-smooth'
                        : 'py-2.5 px-2 rounded-xl border border-slate-200 bg-[#F7F9FC] text-slate-600 hover:bg-slate-100 text-xs font-bold transition-smooth'
                    }
                  >
                    {r.label}
                  </button>
                );
              })}
            </div>
            <p id="login-role-desc" className="text-[11.5px] text-slate-500 mt-1.5">
              {AKUN_PERAN[loginRoleTerpilih].deskripsi}
            </p>
          </div>

          <div>
            <label htmlFor="login-username" className="block text-[12px] font-bold text-slate-700 mb-1.5">
              ID Pengguna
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
              placeholder="Masukkan PIN akses..."
              required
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

          <button
            type="submit"
            className="w-full h-11 rounded-xl bg-brand-blue hover:bg-brand-blueDark text-white text-[13.5px] font-bold shadow-blue-glow transition-smooth"
          >
            Masuk ke Aplikasi
          </button>
        </form>

        <div className="pt-3 border-t border-slate-100 text-[11px] text-slate-500 space-y-1">
          <p className="font-bold text-slate-600">Kredensial Demo Prototipe:</p>
          <p>
            • SPP:{' '}
            <code className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-800">spp</code> / PIN{' '}
            <code className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-800">spp123</code>
          </p>
          <p>
            • Loket:{' '}
            <code className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-800">loket</code> / PIN{' '}
            <code className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-800">loket123</code>
          </p>
          <p>
            • PHP:{' '}
            <code className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-800">php</code> / PIN{' '}
            <code className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-800">php123</code>
          </p>
        </div>
      </div>
    </div>
  );
}
