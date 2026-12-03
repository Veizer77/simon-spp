import {
  DEFAULT_IZIN_KETERANGAN,
  DEFAULT_NAMA_PETUGAS,
  DEFAULT_PEMETAAN_STATUS,
  DEFAULT_TAMPILAN_KOLOM_USER,
} from '@/data/constants';
import { DEFAULT_PETUGAS_DIKENAL } from '@/data/opname-seed';
import { hidrasiDataOpname } from '@/lib/opname-seed-loader';
import type {
  GoogleSheetConfig,
  GoogleSheetSyncMode,
  IzinKeterangan,
  PemetaanStatus,
  PersistedAppState,
  RiwayatUnggahanItem,
  SimonConfig,
  TampilanKolomUser,
} from '@/types/simon';

export function buatDefaultConfig(): SimonConfig {
  return {
    izinKeterangan: { ...DEFAULT_IZIN_KETERANGAN },
    tampilanKolomUser: { ...DEFAULT_TAMPILAN_KOLOM_USER },
    tabelPemetaanStatus: structuredClone(DEFAULT_PEMETAAN_STATUS),
    tabelNamaPetugas: structuredClone(DEFAULT_NAMA_PETUGAS),
    petugasDikenal: [...DEFAULT_PETUGAS_DIKENAL],
    versiUnggahanAktif: 'opname-bawaan',
  };
}

export function migrasiIzinKeterangan(raw: unknown): IzinKeterangan {
  if (!raw || typeof raw !== 'object') return { ...DEFAULT_IZIN_KETERANGAN };
  const r = raw as Record<string, unknown>;
  const userVal =
    typeof r.USER === 'boolean'
      ? r.USER
      : typeof r.LOKET === 'boolean' || typeof r.PHP === 'boolean'
      ? Boolean(r.LOKET ?? true) && Boolean(r.PHP ?? true)
      : true;
  return {
    ADMIN: true,
    USER: userVal,
  };
}

export function migrasiTampilanKolomUser(
  raw: unknown,
  fallbackKeterangan = true
): TampilanKolomUser {
  if (!raw || typeof raw !== 'object') {
    return {
      ...DEFAULT_TAMPILAN_KOLOM_USER,
      keterangan: fallbackKeterangan,
    };
  }
  const r = raw as Record<string, unknown>;
  return {
    keterangan: typeof r.keterangan === 'boolean' ? r.keterangan : fallbackKeterangan,
    lamaDiPosisiTerakhir:
      typeof r.lamaDiPosisiTerakhir === 'boolean'
        ? r.lamaDiPosisiTerakhir
        : DEFAULT_TAMPILAN_KOLOM_USER.lamaDiPosisiTerakhir,
    statusStandar:
      typeof r.statusStandar === 'boolean'
        ? r.statusStandar
        : DEFAULT_TAMPILAN_KOLOM_USER.statusStandar,
    tulisanAsliPosisi:
      typeof r.tulisanAsliPosisi === 'boolean'
        ? r.tulisanAsliPosisi
        : DEFAULT_TAMPILAN_KOLOM_USER.tulisanAsliPosisi,
  };
}

export function migrasiGoogleSheetConfig(raw: unknown): GoogleSheetConfig | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const r = raw as Record<string, unknown>;
  const url = typeof r.url === 'string' ? r.url.trim().slice(0, 500) : '';
  const appsScriptUrl =
    typeof r.appsScriptUrl === 'string' && r.appsScriptUrl.trim()
      ? r.appsScriptUrl.trim().slice(0, 500)
      : undefined;
  if (!url && !appsScriptUrl) return undefined;

  const namaSheet = typeof r.namaSheet === 'string' ? r.namaSheet.trim().slice(0, 120) : '';
  const terakhirTarik =
    typeof r.terakhirTarik === 'string' && r.terakhirTarik.trim()
      ? r.terakhirTarik.trim().slice(0, 80)
      : undefined;
  const mode: GoogleSheetSyncMode =
    r.mode === 'TWO_WAY_APPS_SCRIPT' || (!url && Boolean(appsScriptUrl))
      ? 'TWO_WAY_APPS_SCRIPT'
      : 'ONE_WAY_URL';
  const bridgeToken =
    typeof r.bridgeToken === 'string' && r.bridgeToken.trim()
      ? r.bridgeToken.trim().slice(0, 160)
      : undefined;
  const autoPushKelola =
    typeof r.autoPushKelola === 'boolean' ? r.autoPushKelola : true;
  const terakhirKirim =
    typeof r.terakhirKirim === 'string' && r.terakhirKirim.trim()
      ? r.terakhirKirim.trim().slice(0, 80)
      : undefined;
  const statusSinkronTerakhir =
    typeof r.statusSinkronTerakhir === 'string' && r.statusSinkronTerakhir.trim()
      ? r.statusSinkronTerakhir.trim().slice(0, 240)
      : undefined;

  return {
    url,
    namaSheet,
    mode,
    autoPushKelola,
    ...(terakhirTarik ? { terakhirTarik } : {}),
    ...(appsScriptUrl ? { appsScriptUrl } : {}),
    ...(bridgeToken ? { bridgeToken } : {}),
    ...(terakhirKirim ? { terakhirKirim } : {}),
    ...(statusSinkronTerakhir ? { statusSinkronTerakhir } : {}),
  };
}

export function migrasiConfigPemetaan(rawList: PemetaanStatus[]): PemetaanStatus[] {
  return rawList
    .filter((m) => {
      const kodeNorm = String(m.kodeExcel || '').trim().toUpperCase().replace(/\s+/g, ' ');
      return !/^ALIH\s*MEDIA\b/.test(kodeNorm);
    })
    .map((m) => {
      const kodeNorm = String(m.kodeExcel || '').trim().toUpperCase().replace(/\s+/g, ' ');
      if (
        kodeNorm === 'SP BA' &&
        m.statusStandar === 'Lainnya' &&
        (!m.keterangan || /menunggu konfirmasi/i.test(m.keterangan))
      ) {
        return {
          ...m,
          statusStandar: 'SP BA',
          keterangan: 'Surat Pernyataan dan Berita Acara',
        };
      }
      if (
        kodeNorm === '307' &&
        m.statusStandar === 'Lainnya' &&
        (!m.keterangan || /menunggu konfirmasi/i.test(m.keterangan))
      ) {
        return {
          ...m,
          statusStandar: '307',
          keterangan: 'Proses selesai dari SPP sebelum ke LOKET dan PHP',
        };
      }
      if (kodeNorm === 'LOKET' && m.statusStandar === 'PHP') {
        return { ...m, statusStandar: 'LOKET' };
      }
      if (m.statusStandar === 'Selesai' || m.statusStandar === 'Selesai PHP') {
        return { ...m, statusStandar: 'PHP' };
      }
      if (m.statusStandar === 'Di Loket') {
        return { ...m, statusStandar: 'LOKET' };
      }
      return m;
    });
}

export function buatDefaultState(): PersistedAppState {
  const config = buatDefaultConfig();
  const ctx = {
    tabelPemetaanStatus: config.tabelPemetaanStatus,
    tabelNamaPetugas: config.tabelNamaPetugas,
    petugasDikenal: new Set(config.petugasDikenal),
  };
  const daftarBerkas = hidrasiDataOpname(ctx);
  const riwayatUnggahan: RiwayatUnggahanItem[] = [
    {
      id: 'opname-bawaan',
      waktu: 'Data Awal Sheet OPNAME',
      namaFile: 'Opname Berkas SP 2026.xlsx (Sheet OPNAME)',
      pengunggah: 'Data Bawaan Excel',
      jumlahValid: daftarBerkas.length,
      daftarBerkasSnapshot: structuredClone(daftarBerkas),
    },
  ];
  return { config, daftarBerkas, riwayatUnggahan };
}
