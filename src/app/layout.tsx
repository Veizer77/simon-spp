import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'SIMON SPP — Monitoring & Lembar Kerja Berkas OPNAME',
  description: 'Monitoring & Pengisian Berkas OPNAME SPP ATR/BPN Kabupaten Jombang',
  icons: {
    icon: [
      { url: '/assets/simon-spp-favicon.svg', type: 'image/svg+xml' },
      { url: '/assets/simon-spp-favicon.png', type: 'image/png' },
    ],
    apple: '/assets/simon-spp-favicon.png',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link
          href="https://fonts.googleapis.com/css2?family=Montserrat:wght@700;800;900&family=Orbitron:wght@700;800&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="font-sans antialiased selection:bg-brand-blue selection:text-white">
        {children}
      </body>
    </html>
  );
}
