'use client';

import React, { useId } from 'react';
import { useTheme } from '@/components/ThemeProvider';

interface ThemeToggleButtonProps {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_CLASS: Record<'sm' | 'md' | 'lg', string> = {
  sm: 'w-[66px] h-[28px]',
  md: 'w-[76px] h-[32px]',
  lg: 'w-[86px] h-[36px]',
};

const STAR_PATH =
  'M0,-10 C1.35,-2.3 2.3,-1.35 10,0 C2.3,1.35 1.35,2.3 0,10 C-1.35,2.3 -2.3,1.35 -10,0 C-2.3,-1.35 -1.35,-2.3 0,-10 Z';

interface StarSpec {
  x: number;
  y: number;
  scale: number;
  delay: string;
  opacity?: number;
}

const NIGHT_STARS: StarSpec[] = [
  // 3 bintang rasi (kiri atas)
  { x: 31, y: 25, scale: 0.44, delay: '0.1s', opacity: 0.9 },
  { x: 58, y: 21, scale: 0.84, delay: '0.9s', opacity: 1 },
  { x: 83, y: 33, scale: 0.42, delay: '1.7s', opacity: 0.85 },
  // Bintang terang kanan-atas dekat halo bulan
  { x: 107, y: 23, scale: 0.92, delay: '0.4s', opacity: 1 },
  // Bintang sedang bawah-tengah
  { x: 73, y: 52, scale: 0.72, delay: '1.3s', opacity: 0.98 },
  // Bintang mikro pelengkap langit malam
  { x: 45, y: 51, scale: 0.28, delay: '0.7s', opacity: 0.72 },
  { x: 95, y: 55, scale: 0.28, delay: '2.0s', opacity: 0.72 },
  { x: 121, y: 50, scale: 0.32, delay: '2.5s', opacity: 0.78 },
];

interface CraterSpec {
  cx: number;
  cy: number;
  r: number;
}

const MOON_CRATERS: CraterSpec[] = [
  { cx: 31, cy: 34, r: 6.7 },
  { cx: 43.5, cy: 28.5, r: 3.6 },
  { cx: 47.5, cy: 44.5, r: 5.2 },
];

export default function ThemeToggleButton({
  size = 'md',
  className = '',
}: ThemeToggleButtonProps) {
  const { isDark, mounted, toggleTheme } = useTheme();
  const rawId = useId();
  const uid = rawId.replace(/[^a-zA-Z0-9_-]/g, '');

  const pillClipId = `${uid}-pill-clip`;
  const orbClipId = `${uid}-orb-clip`;
  const skyDayGradId = `${uid}-sky-day`;
  const skyNightGradId = `${uid}-sky-night`;
  const sunGradId = `${uid}-sun-grad`;
  const moonGradId = `${uid}-moon-grad`;
  const cloudShadowId = `${uid}-cloud-shadow`;
  const orbShadowId = `${uid}-orb-shadow`;

  const animEnabled = mounted;
  const orbShiftX = isDark ? 104 : 0;

  const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    toggleTheme({
      x: rect.left + rect.width / 2,
      y: rect.top + rect.height / 2,
    });
  };

  return (
    <button
      type="button"
      role="switch"
      aria-checked={isDark}
      aria-label={isDark ? 'Beralih ke Mode Terang' : 'Beralih ke Mode Gelap'}
      title={isDark ? 'Mode Gelap aktif — klik untuk Mode Terang' : 'Mode Terang aktif — klik untuk Mode Gelap'}
      onClick={handleClick}
      className={`simon-toggle-anim group relative inline-flex items-center justify-center rounded-full shrink-0 cursor-pointer select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-offset-[#0B1121] active:scale-[0.95] transition-transform duration-150 ${SIZE_CLASS[size]} ${className}`}
    >
      <svg
        viewBox="0 0 180 76"
        aria-hidden="true"
        className="w-full h-full block overflow-visible"
      >
        <defs>
          <clipPath id={pillClipId}>
            <rect x="5" y="5" width="170" height="66" rx="33" />
          </clipPath>

          <clipPath id={orbClipId}>
            <circle cx="38" cy="38" r="26.2" />
          </clipPath>

          <linearGradient id={skyDayGradId} x1="0" y1="0" x2="1" y2="0.4">
            <stop offset="0%" stopColor="#5AA1EE" />
            <stop offset="55%" stopColor="#3E86DA" />
            <stop offset="100%" stopColor="#2F72C7" />
          </linearGradient>

          <linearGradient id={skyNightGradId} x1="0" y1="0" x2="1" y2="0.35">
            <stop offset="0%" stopColor="#070E1C" />
            <stop offset="55%" stopColor="#0D162A" />
            <stop offset="100%" stopColor="#16223C" />
          </linearGradient>

          <linearGradient id={sunGradId} x1="0.15" y1="0.1" x2="0.85" y2="0.95">
            <stop offset="0%" stopColor="#FFD426" />
            <stop offset="60%" stopColor="#FFBC00" />
            <stop offset="100%" stopColor="#F59E0B" />
          </linearGradient>

          <linearGradient id={moonGradId} x1="0.15" y1="0.1" x2="0.85" y2="0.95">
            <stop offset="0%" stopColor="#F2F6FB" />
            <stop offset="55%" stopColor="#E4ECF4" />
            <stop offset="100%" stopColor="#D3DDE8" />
          </linearGradient>

          <filter id={cloudShadowId} x="-15%" y="-15%" width="130%" height="135%">
            <feDropShadow dx="-1.5" dy="1.2" stdDeviation="1.6" floodColor="#1D4E89" floodOpacity="0.18" />
          </filter>

          <filter id={orbShadowId} x="-25%" y="-25%" width="150%" height="150%">
            <feDropShadow
              dx="0"
              dy="1.5"
              stdDeviation={isDark ? '3.4' : '2.2'}
              floodColor={isDark ? '#A5C4F3' : '#1E3A5F'}
              floodOpacity={isDark ? '0.32' : '0.22'}
            />
          </filter>
        </defs>

        {/* Bezel kapsul ganda luar */}
        <rect
          x="1"
          y="1"
          width="178"
          height="74"
          rx="37"
          fill={isDark ? '#121B2E' : '#EDF4FB'}
          stroke={isDark ? '#2B3A56' : '#CBD9E8'}
          strokeWidth="1.5"
          style={{
            transition: animEnabled
              ? 'fill 450ms ease, stroke 450ms ease'
              : 'none',
          }}
        />
        <rect
          x="3.6"
          y="3.6"
          width="172.8"
          height="68.8"
          rx="34.4"
          fill="none"
          stroke={isDark ? 'rgba(148, 163, 184, 0.22)' : 'rgba(255, 255, 255, 0.85)'}
          strokeWidth="1.1"
          style={{
            transition: animEnabled ? 'stroke 450ms ease' : 'none',
          }}
        />

        {/* Isi kapsul langit siang / malam */}
        <g clipPath={`url(#${pillClipId})`}>
          {/* Latar langit siang */}
          <rect x="5" y="5" width="170" height="66" rx="33" fill={`url(#${skyDayGradId})`} />

          {/* Latar langit malam (crossfade) */}
          <rect
            x="5"
            y="5"
            width="170"
            height="66"
            rx="33"
            fill={`url(#${skyNightGradId})`}
            style={{
              opacity: isDark ? 1 : 0,
              transition: animEnabled ? 'opacity 480ms ease' : 'none',
            }}
          />

          {/* 3 Lingkaran Halo Atmosfer Konsentris yang ikut meluncur bersama Matahari / Bulan */}
          <g
            style={{
              transform: `translateX(${orbShiftX}px)`,
              transition: animEnabled
                ? 'transform 560ms cubic-bezier(0.34, 1.32, 0.64, 1)'
                : 'none',
            }}
          >
            <circle
              cx="38"
              cy="38"
              r="74"
              fill={isDark ? 'rgba(148, 180, 235, 0.065)' : 'rgba(255, 255, 255, 0.09)'}
              style={{ transition: animEnabled ? 'fill 460ms ease' : 'none' }}
            />
            <circle
              cx="38"
              cy="38"
              r="55"
              fill={isDark ? 'rgba(148, 180, 235, 0.085)' : 'rgba(255, 255, 255, 0.12)'}
              style={{ transition: animEnabled ? 'fill 460ms ease' : 'none' }}
            />
            <circle
              cx="38"
              cy="38"
              r="38"
              fill={isDark ? 'rgba(148, 180, 235, 0.12)' : 'rgba(255, 255, 255, 0.16)'}
              style={{ transition: animEnabled ? 'fill 460ms ease' : 'none' }}
            />
          </g>

          {/* Lapisan Awan Belakang (Mode Terang) */}
          <g
            style={{
              transform: `translateY(${isDark ? 72 : 0}px)`,
              opacity: isDark ? 0 : 1,
              transition: animEnabled
                ? `transform 520ms cubic-bezier(0.22, 1.18, 0.36, 1) ${isDark ? '0ms' : '45ms'}, opacity 360ms ease`
                : 'none',
            }}
          >
            <g className={!isDark && animEnabled ? 'simon-cloud-drift-back' : ''}>
              <circle cx="72" cy="70" r="19" fill="#B8D7F8" fillOpacity="0.65" />
              <circle cx="96" cy="59" r="21" fill="#B8D7F8" fillOpacity="0.65" />
              <circle cx="122" cy="52" r="24" fill="#B8D7F8" fillOpacity="0.68" />
              <circle cx="147" cy="39" r="28" fill="#B8D7F8" fillOpacity="0.7" />
              <circle cx="170" cy="54" r="24" fill="#B8D7F8" fillOpacity="0.68" />
            </g>
          </g>

          {/* Lapisan Awan Depan Putih Empuk (Mode Terang) */}
          <g
            style={{
              transform: `translateY(${isDark ? 78 : 0}px)`,
              opacity: isDark ? 0 : 1,
              transition: animEnabled
                ? `transform 540ms cubic-bezier(0.22, 1.22, 0.36, 1) ${isDark ? '55ms' : '0ms'}, opacity 380ms ease`
                : 'none',
            }}
          >
            <g
              className={!isDark && animEnabled ? 'simon-cloud-drift-front' : ''}
              filter={`url(#${cloudShadowId})`}
            >
              <circle cx="88" cy="69" r="18" fill="#FFFFFF" />
              <circle cx="114" cy="63" r="22" fill="#FFFFFF" />
              <circle cx="142" cy="48" r="26" fill="#FFFFFF" />
              <circle cx="160" cy="64" r="22" fill="#FFFFFF" />
            </g>
          </g>

          {/* Gugusan Rasi Bintang & Bintang 4-Sudut Berkilau (Mode Gelap) */}
          <g
            style={{
              transform: `translateY(${isDark ? 0 : -72}px)`,
              opacity: isDark ? 1 : 0,
              transition: animEnabled
                ? 'transform 540ms cubic-bezier(0.22, 1.18, 0.36, 1), opacity 400ms ease'
                : 'none',
            }}
          >
            {/* Garis tipis penghubung 3 bintang rasi dengan animasi draw-in */}
            <polyline
              points="31,25 58,21 83,33"
              fill="none"
              stroke="rgba(255, 255, 255, 0.34)"
              strokeWidth="0.95"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeDasharray="58"
              style={{
                strokeDashoffset: isDark ? 0 : 58,
                transition: animEnabled
                  ? `stroke-dashoffset 480ms ease ${isDark ? '200ms' : '0ms'}`
                  : 'none',
              }}
            />

            {/* Bintang 4-sudut dengan kelap-kelip bergantian */}
            {NIGHT_STARS.map((star, idx) => (
              <g
                key={idx}
                transform={`translate(${star.x}, ${star.y}) scale(${star.scale})`}
                opacity={star.opacity ?? 1}
              >
                <path
                  d={STAR_PATH}
                  fill="#FFFFFF"
                  className={isDark && animEnabled ? 'simon-star-twinkle' : ''}
                  style={isDark && animEnabled ? { animationDelay: star.delay } : undefined}
                />
              </g>
            ))}
          </g>

          {/* Orb Matahari <-> Bulan yang meluncur elastis dengan efek eclipse slide */}
          <g
            filter={`url(#${orbShadowId})`}
            style={{
              transform: `translateX(${orbShiftX}px)`,
              transition: animEnabled
                ? 'transform 560ms cubic-bezier(0.34, 1.32, 0.64, 1)'
                : 'none',
            }}
          >
            {/* Pendar halus di sekeliling Bulan pada Mode Gelap */}
            <circle
              cx="38"
              cy="38"
              r="28.5"
              fill="rgba(219, 234, 254, 0.16)"
              style={{
                opacity: isDark ? 1 : 0,
                transition: animEnabled ? 'opacity 420ms ease' : 'none',
              }}
            />

            <g clipPath={`url(#${orbClipId})`}>
              {/* Permukaan Matahari Emas */}
              <circle cx="38" cy="38" r="26.2" fill={`url(#${sunGradId})`} />

              {/* Lapisan Bulan Perak + 3 Kawah Two-Tone Bevel (meluncur masuk saat Dark Mode) */}
              <g
                style={{
                  transform: `translateX(${isDark ? 0 : 56}px)`,
                  transition: animEnabled
                    ? 'transform 520ms cubic-bezier(0.34, 1.18, 0.64, 1)'
                    : 'none',
                }}
              >
                <circle cx="38" cy="38" r="26.2" fill={`url(#${moonGradId})`} />

                {MOON_CRATERS.map((c, idx) => (
                  <g key={idx} transform={`translate(${c.cx}, ${c.cy})`}>
                    <circle
                      cx="0"
                      cy="0"
                      r={c.r}
                      fill="#95A4B8"
                      stroke="rgba(255, 255, 255, 0.45)"
                      strokeWidth="0.65"
                    />
                    <path
                      d={`M ${-c.r},0 A ${c.r},${c.r} 0 0 1 ${c.r},0 Z`}
                      fill="#67778D"
                      transform="rotate(-45)"
                    />
                  </g>
                ))}
              </g>

              {/* Kilau melengkung putih di sisi kiri-atas (terlihat pada Matahari & Bulan) */}
              <path
                d="M 16.5 44 A 22.4 22.4 0 0 1 35 15.6"
                fill="none"
                stroke="rgba(255, 255, 255, 0.72)"
                strokeWidth="2.1"
                strokeLinecap="round"
              />
            </g>
          </g>

          {/* Bayangan cekung tipis di sekeliling tepi dalam kapsul */}
          <rect
            x="5"
            y="5"
            width="170"
            height="66"
            rx="33"
            fill="none"
            stroke={isDark ? 'rgba(2, 6, 23, 0.55)' : 'rgba(15, 41, 77, 0.12)'}
            strokeWidth="2.2"
          />
        </g>
      </svg>
    </button>
  );
}
