import React from 'react';

interface SimonLogoMarkProps {
  className?: string;
  variant?: 'dark-bg' | 'light-bg';
}

/** Ikon merek SIMON SPP (folder berkas + alur S + titik aksen emas ATR/BPN). */
export default function SimonLogoMark({
  className = 'w-8 h-8',
  variant = 'dark-bg',
}: SimonLogoMarkProps) {
  const strokeColor = variant === 'dark-bg' ? '#FFFFFF' : '#0A2547';

  return (
    <svg
      className={className}
      viewBox="0 0 288 288"
      fill="none"
      role="img"
      aria-label="Logo SIMON SPP"
    >
      <g
        fill="none"
        stroke={strokeColor}
        strokeWidth="17"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M260 119V237c0 9-7 16-16 16H44c-9 0-16-7-16-16V60c0-5 4-9 9-9h71c5 0 9 2 12 6l16 22h109c9 0 15 6 15 13" />
        <path d="M260 119H111c-11 0-20 9-20 20s9 19 20 19h66c11 0 20 9 20 20s-9 20-20 20H84" />
      </g>
      <circle cx="68.5" cy="198" r="16" fill="#E5A000" />
    </svg>
  );
}
