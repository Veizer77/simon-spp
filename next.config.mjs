import os from 'node:os';

function getLocalLanOrigins() {
  const origins = [
    '127.0.0.1',
    '*.local',
    '10.*.*.*',
    '192.168.*.*',
    ...Array.from({ length: 16 }, (_, idx) => `172.${16 + idx}.*.*`),
  ];

  const interfaces = os.networkInterfaces();
  for (const entries of Object.values(interfaces)) {
    for (const entry of entries ?? []) {
      if (entry.family === 'IPv4' && !entry.internal && entry.address) {
        origins.push(entry.address);
      }
    }
  }

  return Array.from(new Set(origins));
}

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  allowedDevOrigins: getLocalLanOrigins(),
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
        ],
      },
    ];
  },
};

export default nextConfig;
