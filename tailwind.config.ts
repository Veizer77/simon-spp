import type { Config } from 'tailwindcss';

const config: Config = {
  darkMode: 'class',
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
    './src/lib/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'sans-serif'],
        display: ['"Orbitron"', 'sans-serif'],
        wordmark: ['"Montserrat"', '"Plus Jakarta Sans"', 'sans-serif'],
      },
      colors: {
        navy: {
          950: '#090C1B',
          900: '#0D1126',
          800: '#161B36',
        },
        brand: {
          blue: '#257CFF',
          blueDark: '#1967E5',
          purple: '#B030F8',
          yellow: '#FACC15',
          amber: '#F59E0B',
          orange: '#FB923C',
          green: '#22C55E',
          red: '#EF4444',
        },
      },
      boxShadow: {
        '2xs': '0 1px 2px 0 rgba(0, 0, 0, 0.05)',
        xs: '0 1px 2px 0 rgba(0, 0, 0, 0.05)',
        card: '0 4px 24px -4px rgba(15, 23, 42, 0.04), 0 2px 8px -2px rgba(15, 23, 42, 0.02)',
        'card-dark': '0 10px 30px -8px rgba(2, 6, 23, 0.55), 0 2px 10px -2px rgba(2, 6, 23, 0.35)',
        'blue-glow': '0 12px 28px -6px rgba(37, 124, 255, 0.38)',
        tooltip: '0 12px 28px -4px rgba(9, 12, 27, 0.45)',
      },
      backdropBlur: {
        xs: '2px',
      },
    },
  },
  plugins: [],
};

export default config;
