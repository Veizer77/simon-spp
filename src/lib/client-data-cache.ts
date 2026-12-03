import { DEFAULT_PEMETAAN_STATUS, DEFAULT_TAMPILAN_KOLOM_USER } from '@/data/constants';
import { hitungStatistikData } from '@/lib/berkas-engine';
import type {
  AliasPetugas,
  BerkasRecord,
  PemetaanStatus,
  RiwayatUnggahanItem,
  StatistikData,
  TampilanKolomUser,
} from '@/types/simon';

export type ClientCacheScope = 'admin' | 'public';

export interface CachedBerkasPayload {
  daftarBerkas: BerkasRecord[];
  stats: StatistikData;
  bolehLihatKet: boolean;
  tampilanKolom: TampilanKolomUser;
  tabelPemetaanStatus: PemetaanStatus[];
  tabelNamaPetugas?: AliasPetugas[];
  petugasDikenal?: string[];
  versiAktifObj?: Omit<RiwayatUnggahanItem, 'daftarBerkasSnapshot'>;
  fetchedAt: number;
  hasAdminConfig: boolean;
}

function normalisasiTampilanKolom(
  rawKolom: Partial<TampilanKolomUser> | undefined,
  fallback: TampilanKolomUser,
  bolehLihatKet: boolean
): TampilanKolomUser {
  return {
    keterangan: typeof rawKolom?.keterangan === 'boolean' ? rawKolom.keterangan : bolehLihatKet,
    lamaDiPosisiTerakhir:
      typeof rawKolom?.lamaDiPosisiTerakhir === 'boolean'
        ? rawKolom.lamaDiPosisiTerakhir
        : fallback.lamaDiPosisiTerakhir,
    statusStandar:
      typeof rawKolom?.statusStandar === 'boolean'
        ? rawKolom.statusStandar
        : fallback.statusStandar,
    tulisanAsliPosisi:
      typeof rawKolom?.tulisanAsliPosisi === 'boolean'
        ? rawKolom.tulisanAsliPosisi
        : fallback.tulisanAsliPosisi,
  };
}

export class ClientFetchError extends Error {
  status?: number;

  constructor(message: string, status?: number) {
    super(message);
    this.name = 'ClientFetchError';
    this.status = status;
  }
}

const DEFAULT_MAX_AGE_MS = 15_000;
const DEFAULT_TIMEOUT_MS = 20_000;

const cacheStore: Partial<Record<ClientCacheScope, CachedBerkasPayload>> = {};
const inFlightStore = new Map<string, Promise<CachedBerkasPayload>>();

export function getCachedBerkasPayload(
  scope: ClientCacheScope,
  requireAdminConfig = false
): CachedBerkasPayload | null {
  if (typeof window === 'undefined') return null;
  const entry = cacheStore[scope];
  if (!entry) return null;
  if (requireAdminConfig && !entry.hasAdminConfig) return null;
  return entry;
}

export function isCacheStale(
  payload: CachedBerkasPayload,
  maxAgeMs = DEFAULT_MAX_AGE_MS
): boolean {
  return Date.now() - payload.fetchedAt > maxAgeMs;
}

export async function fetchBerkasPayload(
  scope: ClientCacheScope,
  url: string,
  options?: {
    force?: boolean;
    requireAdminConfig?: boolean;
    timeoutMs?: number;
  }
): Promise<CachedBerkasPayload> {
  const force = Boolean(options?.force);
  const requireAdminConfig = Boolean(options?.requireAdminConfig);
  const timeoutMs = options?.timeoutMs ?? DEFAULT_TIMEOUT_MS;

  if (!force) {
    const fresh = getCachedBerkasPayload(scope, requireAdminConfig);
    if (fresh && !isCacheStale(fresh)) {
      return fresh;
    }
  }

  const key = `${scope}:${url}`;
  const existingReq = inFlightStore.get(key);
  if (existingReq) {
    return existingReq;
  }

  const reqPromise = (async () => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      let res: Response;
      try {
        res = await fetch(url, {
          cache: 'no-store',
          signal: controller.signal,
        });
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') {
          throw new ClientFetchError(
            'Permintaan data melebihi batas waktu (20 detik). Pastikan server berjalan normal dan coba lagi.',
            408
          );
        }
        throw new ClientFetchError(
          'Tidak dapat terhubung ke server. Periksa koneksi atau status server.'
        );
      }

      if (!res.ok) {
        if (res.status === 401) {
          throw new ClientFetchError('Sesi Admin telah berakhir. Silakan login kembali.', 401);
        }
        if (res.status >= 500) {
          throw new ClientFetchError(
            `Server mengembalikan error (HTTP ${res.status}). Coba muat ulang atau restart server.`,
            res.status
          );
        }
        throw new ClientFetchError(`Gagal memuat data (HTTP ${res.status}).`, res.status);
      }

      const raw = (await res.json()) as {
        daftarBerkas?: BerkasRecord[];
        stats?: StatistikData;
        bolehLihatKet?: boolean;
        tampilanKolom?: Partial<TampilanKolomUser>;
        tabelPemetaanStatus?: PemetaanStatus[];
        tabelNamaPetugas?: AliasPetugas[];
        petugasDikenal?: string[];
        versiAktifObj?: Omit<RiwayatUnggahanItem, 'daftarBerkasSnapshot'>;
      };

      const prev = cacheStore[scope];
      const daftarBerkas = Array.isArray(raw.daftarBerkas) ? raw.daftarBerkas : [];
      const stats = raw.stats || hitungStatistikData(daftarBerkas);
      const tabelPemetaanStatus = Array.isArray(raw.tabelPemetaanStatus)
        ? raw.tabelPemetaanStatus
        : prev?.tabelPemetaanStatus || DEFAULT_PEMETAAN_STATUS;
      const tabelNamaPetugas = Array.isArray(raw.tabelNamaPetugas)
        ? raw.tabelNamaPetugas
        : prev?.tabelNamaPetugas;
      const petugasDikenal = Array.isArray(raw.petugasDikenal)
        ? raw.petugasDikenal
        : prev?.petugasDikenal;
      const hasAdminConfig = Boolean(tabelNamaPetugas && petugasDikenal);
      const bolehLihatKet =
        raw.bolehLihatKet !== undefined
          ? raw.bolehLihatKet !== false
          : typeof raw.tampilanKolom?.keterangan === 'boolean'
          ? raw.tampilanKolom.keterangan
          : prev?.bolehLihatKet ?? true;
      const tampilanKolom = normalisasiTampilanKolom(
        raw.tampilanKolom,
        prev?.tampilanKolom ?? DEFAULT_TAMPILAN_KOLOM_USER,
        bolehLihatKet
      );
      const nextPayload: CachedBerkasPayload = {
        daftarBerkas,
        stats,
        bolehLihatKet,
        tampilanKolom,
        tabelPemetaanStatus,
        tabelNamaPetugas,
        petugasDikenal,
        versiAktifObj:
          raw.versiAktifObj !== undefined ? raw.versiAktifObj : prev?.versiAktifObj,
        fetchedAt: Date.now(),
        hasAdminConfig,
      };
      cacheStore[scope] = nextPayload;
      return nextPayload;
    } finally {
      clearTimeout(timer);
      inFlightStore.delete(key);
    }
  })();

  inFlightStore.set(key, reqPromise);
  return reqPromise;
}

export function updateCachedBerkasList(
  scope: ClientCacheScope,
  nextList: BerkasRecord[],
  extra?: Partial<Omit<CachedBerkasPayload, 'daftarBerkas' | 'fetchedAt'>>
): void {
  const prev = cacheStore[scope];
  const nextStats = extra?.stats ?? hitungStatistikData(nextList);
  const nextTabelNamaPetugas = extra?.tabelNamaPetugas ?? prev?.tabelNamaPetugas;
  const nextPetugasDikenal = extra?.petugasDikenal ?? prev?.petugasDikenal;
  const nextBolehLihatKet =
    extra?.bolehLihatKet ?? extra?.tampilanKolom?.keterangan ?? prev?.bolehLihatKet ?? true;
  const nextTampilanKolom = normalisasiTampilanKolom(
    extra?.tampilanKolom,
    prev?.tampilanKolom ?? DEFAULT_TAMPILAN_KOLOM_USER,
    nextBolehLihatKet
  );
  cacheStore[scope] = {
    daftarBerkas: nextList,
    stats: nextStats,
    bolehLihatKet: nextBolehLihatKet,
    tampilanKolom: nextTampilanKolom,
    tabelPemetaanStatus:
      extra?.tabelPemetaanStatus ?? prev?.tabelPemetaanStatus ?? DEFAULT_PEMETAAN_STATUS,
    tabelNamaPetugas: nextTabelNamaPetugas,
    petugasDikenal: nextPetugasDikenal,
    versiAktifObj:
      extra && 'versiAktifObj' in extra ? extra.versiAktifObj : prev?.versiAktifObj,
    fetchedAt: Date.now(),
    hasAdminConfig:
      extra?.hasAdminConfig ?? Boolean(nextTabelNamaPetugas && nextPetugasDikenal),
  };
}

export function invalidateClientDataCache(scope?: ClientCacheScope): void {
  if (scope) {
    delete cacheStore[scope];
    for (const key of inFlightStore.keys()) {
      if (key.startsWith(`${scope}:`)) {
        inFlightStore.delete(key);
      }
    }
    return;
  }
  delete cacheStore.admin;
  delete cacheStore.public;
  inFlightStore.clear();
}
