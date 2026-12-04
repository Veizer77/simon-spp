'use client';

import React from 'react';
import { useRouter } from 'next/navigation';

interface DataLoadErrorCardProps {
  title: string;
  message: string;
  status?: number;
  onRetry: () => void;
}

export default function DataLoadErrorCard({
  title,
  message,
  status,
  onRetry,
}: DataLoadErrorCardProps) {
  const router = useRouter();

  return (
    <div
      role="alert"
      className="bg-white dark:bg-[#10172A] rounded-[20px] p-6 sm:p-8 shadow-card border border-rose-200/80 dark:border-rose-500/30 space-y-4"
    >
      <div className="flex items-start gap-3.5">
        <div className="w-10 h-10 rounded-xl bg-rose-50 dark:bg-rose-500/15 text-rose-600 dark:text-rose-300 flex items-center justify-center shrink-0">
          <svg
            className="w-5 h-5"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth="2.1"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M12 9v2m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"
            />
          </svg>
        </div>
        <div className="space-y-1 min-w-0">
          <h2 className="text-[16px] font-bold text-slate-900 dark:text-slate-100">{title}</h2>
          <p className="text-[13px] text-slate-600 dark:text-slate-300 leading-relaxed">{message}</p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2.5 pt-1">
        <button
          type="button"
          onClick={onRetry}
          className="h-10 px-4 rounded-xl bg-brand-blue hover:bg-brand-blueDark text-white text-[13px] font-semibold shadow-xs transition-smooth focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue focus-visible:ring-offset-2 dark:focus-visible:ring-offset-[#10172A]"
        >
          Coba Muat Ulang
        </button>
        {status === 401 && (
          <button
            type="button"
            onClick={() => router.push('/login')}
            className="h-10 px-4 rounded-xl bg-navy-950 dark:bg-slate-800 hover:bg-slate-800 dark:hover:bg-slate-700 text-white text-[13px] font-semibold transition-smooth focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-navy-950 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-[#10172A]"
          >
            Login Admin
          </button>
        )}
      </div>
    </div>
  );
}
