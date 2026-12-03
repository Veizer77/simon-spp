import { promises as fs } from 'node:fs';
import path from 'node:path';
import { eq } from 'drizzle-orm';
import { getDb } from '@/db';
import { berkas, berkasRiwayat, pengaturanAplikasi, riwayatSnapshots } from '@/db/schema';
import { evaluasiSemuaBerkas, hitungStatistikData } from '@/lib/berkas-engine';
import {
  buatDefaultConfig,
  buatDefaultState,
  migrasiConfigPemetaan,
  migrasiGoogleSheetConfig,
  migrasiIzinKeterangan,
  migrasiTampilanKolomUser,
} from '@/lib/storage';
import type {
  BerkasRecord,
  PersistedAppState,
  RiwayatUnggahanItem,
  SimonConfig,
  StatistikData,
} from '@/types/simon';

const DATA_DIR = path.join(process.cwd(), 'data');
const STATE_FILE = path.join(DATA_DIR, 'simon-spp-state.json');

const CONFIG_KEY = 'simon_config';
const REV_CONFIG_KEY = 'simon_rev';
const FALLBACK_CACHE_TTL_MS = 5_000;

type PgDb = NonNullable<ReturnType<typeof getDb>>;

export interface LoadedServerState extends PersistedAppState {
  source: 'postgresql' | 'local-file' | 'default';
  snapshotsLoaded?: boolean;
  dbRev?: string | null;
  cachedAt?: number;
}

// Cache in-memory per instance; divalidasi lintas-instance Vercel lewat key `simon_rev` di PostgreSQL
const globalForCache = globalThis as unknown as {
  __simonServerStateCache?: LoadedServerState;
};

const statsWeakCache = new WeakMap<BerkasRecord[], StatistikData>();
const ringkasWeakCache = new WeakMap<BerkasRecord[], BerkasRecord[]>();

function createRevisionToken(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function toBerkasRow(b: BerkasRecord) {
  return {
    id: b.id,
    rowExcel: b.rowExcel ?? null,
    noBerkas: b.noBerkas,
    tahun: b.tahun,
    berkas: b.berkas,
    noBerkasUkur: b.noBerkasUkur || '',
    nonUkur: b.nonUkur || '',
    nama: b.nama,
    desa: b.desa || '',
    kecamatanAsli: b.kecamatanAsli || '',
    kecamatan: b.kecamatan || '-',
    permohonan: b.permohonan || '-',
    namaPU: b.namaPU || '',
    tglSPKISO: b.tglSPKISO || '',
    tglSetorPUISO: b.tglSetorPUISO || '',
    namaPG: b.namaPG || '',
    korsubTematikISO: b.korsubTematikISO || '',
    korsubSurveiISO: b.korsubSurveiISO || '',
    kasiISO: b.kasiISO || '',
    posisiAsli: b.posisiAsli || '',
    statusStandar: b.statusStandar || 'Lainnya',
    petugas: b.petugas || '-',
    tanggalPosisiISO: b.tanggalPosisiISO || null,
    tanggalPosisiTeks: b.tanggalPosisiTeks || '-',
    keterangan: b.keterangan || '',
    alihmediaSU: b.alihmediaSU || '',
    tahunJanggal: Boolean(b.tahunJanggal),
    catatanTahunJanggal: b.catatanTahunJanggal || '',
    tanggalJanggal: Boolean(b.tanggalJanggal),
    catatanTanggalJanggal: b.catatanTanggalJanggal || '',
    berkasGanda: Boolean(b.berkasGanda),
    catatanGanda: b.catatanGanda || '',
    tidakDiUnggahanTerakhir: Boolean(b.tidakDiUnggahanTerakhir),
    tahapan: b.tahapan || [],
  };
}

function buildConfigUpsertOp(db: PgDb, config: SimonConfig) {
  return db
    .insert(pengaturanAplikasi)
    .values({
      key: CONFIG_KEY,
      value: config,
    })
    .onConflictDoUpdate({
      target: pengaturanAplikasi.key,
      set: { value: config, updatedAt: new Date() },
    });
}

function buildRevUpsertOp(db: PgDb, rev: string) {
  return db
    .insert(pengaturanAplikasi)
    .values({
      key: REV_CONFIG_KEY,
      value: { rev },
    })
    .onConflictDoUpdate({
      target: pengaturanAplikasi.key,
      set: { value: { rev }, updatedAt: new Date() },
    });
}

async function readRemoteDbRev(db: PgDb): Promise<string | null> {
  const rows = await db
    .select({ value: pengaturanAplikasi.value })
    .from(pengaturanAplikasi)
    .where(eq(pengaturanAplikasi.key, REV_CONFIG_KEY));
  const raw = rows[0]?.value as { rev?: unknown } | undefined;
  return typeof raw?.rev === 'string' ? raw.rev : null;
}

/**
 * Sinkronisasi snapshot secara inkremental (1 HTTP request per snapshot baru)
 * agar tidak melewati batas 10 MB body request pada Neon HTTP API.
 */
async function prepareSnapshotsInsert(
  db: PgDb,
  riwayatUnggahan: RiwayatUnggahanItem[]
): Promise<Set<string>> {
  const existingRows = await db
    .select({ id: riwayatSnapshots.id })
    .from(riwayatSnapshots);
  const existingIds = new Set(existingRows.map((r) => r.id));

  for (const s of riwayatUnggahan) {
    if (!existingIds.has(s.id)) {
      await db
        .insert(riwayatSnapshots)
        .values({
          id: s.id,
          waktu: s.waktu,
          namaFile: s.namaFile,
          pengunggah: s.pengunggah,
          jumlahValid: s.jumlahValid,
          daftarBerkasSnapshot: s.daftarBerkasSnapshot || [],
        })
        .onConflictDoNothing();
    }
  }

  return existingIds;
}

async function pruneRemovedSnapshots(
  db: PgDb,
  existingIds: Set<string>,
  riwayatUnggahan: RiwayatUnggahanItem[]
): Promise<void> {
  const keepIds = new Set(riwayatUnggahan.map((s) => s.id));
  for (const oldId of existingIds) {
    if (!keepIds.has(oldId)) {
      await db.delete(riwayatSnapshots).where(eq(riwayatSnapshots.id, oldId));
    }
  }
}

export function ringkasDaftarBerkasUntukList(list: BerkasRecord[]): BerkasRecord[] {
  const cached = ringkasWeakCache.get(list);
  if (cached) return cached;
  const ringkas = list.map((b) => (b.tahapan && b.tahapan.length > 0 ? { ...b, tahapan: [] } : b));
  ringkasWeakCache.set(list, ringkas);
  return ringkas;
}

export function getCachedStats(state: PersistedAppState): StatistikData {
  const cached = statsWeakCache.get(state.daftarBerkas);
  if (cached) return cached;
  const computed = hitungStatistikData(state.daftarBerkas);
  statsWeakCache.set(state.daftarBerkas, computed);
  return computed;
}

export function getCachedRingkasBerkas(state: LoadedServerState): BerkasRecord[] {
  return ringkasDaftarBerkasUntukList(state.daftarBerkas);
}

export function invalidateServerStateCache(): void {
  globalForCache.__simonServerStateCache = undefined;
}

function normalizeConfig(rawCfg?: Partial<SimonConfig>): SimonConfig {
  const config = buatDefaultConfig();
  if (!rawCfg) return config;
  if (rawCfg.izinKeterangan) {
    config.izinKeterangan = migrasiIzinKeterangan(rawCfg.izinKeterangan);
  }
  config.tampilanKolomUser = migrasiTampilanKolomUser(
    rawCfg.tampilanKolomUser,
    config.izinKeterangan.USER
  );
  config.izinKeterangan = {
    ADMIN: true,
    USER: config.tampilanKolomUser.keterangan,
  };
  if (Array.isArray(rawCfg.tabelPemetaanStatus) && rawCfg.tabelPemetaanStatus.length > 0) {
    config.tabelPemetaanStatus = migrasiConfigPemetaan(rawCfg.tabelPemetaanStatus);
  }
  if (Array.isArray(rawCfg.tabelNamaPetugas)) {
    config.tabelNamaPetugas = rawCfg.tabelNamaPetugas;
  }
  if (Array.isArray(rawCfg.petugasDikenal)) {
    config.petugasDikenal = rawCfg.petugasDikenal;
  }
  if (rawCfg.versiUnggahanAktif) {
    config.versiUnggahanAktif = rawCfg.versiUnggahanAktif;
  }
  const gs = migrasiGoogleSheetConfig(rawCfg.googleSheet);
  if (gs) {
    config.googleSheet = gs;
  }
  return config;
}

function sortRiwayatUnggahan(items: RiwayatUnggahanItem[]): RiwayatUnggahanItem[] {
  return items.sort((a, b) => {
    const ta = a.id.startsWith('v-') ? Number(a.id.slice(2)) || 0 : 0;
    const tb = b.id.startsWith('v-') ? Number(b.id.slice(2)) || 0 : 0;
    return tb - ta;
  });
}

export async function loadServerState(options?: {
  includeSnapshots?: boolean;
  forceFresh?: boolean;
}): Promise<LoadedServerState> {
  const includeSnapshots = options?.includeSnapshots !== false;
  const forceFresh = Boolean(options?.forceFresh);
  const existingCache = globalForCache.__simonServerStateCache;

  if (
    existingCache &&
    !forceFresh &&
    existingCache.source !== 'postgresql' &&
    (!includeSnapshots || existingCache.snapshotsLoaded !== false)
  ) {
    if (!existingCache.config?.tampilanKolomUser) {
      existingCache.config = normalizeConfig(existingCache.config);
    }
    return existingCache;
  }

  try {
    const db = getDb();
    if (db) {
      if (existingCache && existingCache.source === 'postgresql' && !forceFresh) {
        const remoteRev = await readRemoteDbRev(db);
        const revMatches =
          remoteRev !== null
            ? remoteRev === existingCache.dbRev
            : Date.now() - (existingCache.cachedAt ?? 0) < FALLBACK_CACHE_TTL_MS;

        if (revMatches) {
          if (!includeSnapshots || existingCache.snapshotsLoaded !== false) {
            if (!existingCache.config?.tampilanKolomUser) {
              existingCache.config = normalizeConfig(existingCache.config);
            }
            return existingCache;
          }

          const snapRows = await db.select().from(riwayatSnapshots);
          const riwayatUnggahan = sortRiwayatUnggahan(
            snapRows.map((s) => ({
              id: s.id,
              waktu: s.waktu,
              namaFile: s.namaFile,
              pengunggah: s.pengunggah,
              jumlahValid: s.jumlahValid,
              daftarBerkasSnapshot: Array.isArray(s.daftarBerkasSnapshot)
                ? (s.daftarBerkasSnapshot as BerkasRecord[])
                : [],
            }))
          );
          const upgraded: LoadedServerState = {
            ...existingCache,
            config: normalizeConfig(existingCache.config),
            riwayatUnggahan,
            snapshotsLoaded: true,
            dbRev: remoteRev ?? existingCache.dbRev,
            cachedAt: Date.now(),
          };
          globalForCache.__simonServerStateCache = upgraded;
          return upgraded;
        }
      }

      const [cfgRows, berkasRows, snapRows] = await Promise.all([
        db.select().from(pengaturanAplikasi),
        db.select().from(berkas),
        includeSnapshots
          ? db.select().from(riwayatSnapshots)
          : db
              .select({
                id: riwayatSnapshots.id,
                waktu: riwayatSnapshots.waktu,
                namaFile: riwayatSnapshots.namaFile,
                pengunggah: riwayatSnapshots.pengunggah,
                jumlahValid: riwayatSnapshots.jumlahValid,
              })
              .from(riwayatSnapshots),
      ]);

      if (berkasRows.length > 0) {
        const cfgMap = new Map(cfgRows.map((r) => [r.key, r.value]));
        const config = normalizeConfig(cfgMap.get(CONFIG_KEY) as Partial<SimonConfig> | undefined);
        const revObj = cfgMap.get(REV_CONFIG_KEY) as { rev?: unknown } | undefined;
        const dbRev = typeof revObj?.rev === 'string' ? revObj.rev : null;
        const ctx = {
          tabelPemetaanStatus: config.tabelPemetaanStatus,
          tabelNamaPetugas: config.tabelNamaPetugas,
          petugasDikenal: new Set(config.petugasDikenal),
        };
        const rawBerkas: BerkasRecord[] = berkasRows.map((row) => ({
          id: row.id,
          rowExcel: row.rowExcel ?? undefined,
          noBerkas: row.noBerkas,
          tahun: row.tahun,
          berkas: row.berkas,
          noBerkasUkur: row.noBerkasUkur,
          nonUkur: row.nonUkur,
          nama: row.nama,
          desa: row.desa,
          kecamatanAsli: row.kecamatanAsli,
          kecamatan: row.kecamatan,
          permohonan: row.permohonan,
          namaPU: row.namaPU,
          tglSPKISO: row.tglSPKISO,
          tglSetorPUISO: row.tglSetorPUISO,
          namaPG: row.namaPG,
          korsubTematikISO: row.korsubTematikISO,
          korsubSurveiISO: row.korsubSurveiISO,
          kasiISO: row.kasiISO,
          posisiAsli: row.posisiAsli,
          statusStandar: row.statusStandar,
          petugas: row.petugas,
          tanggalPosisiISO: row.tanggalPosisiISO,
          tanggalPosisiTeks: row.tanggalPosisiTeks,
          keterangan: row.keterangan,
          alihmediaSU: row.alihmediaSU,
          tahunJanggal: row.tahunJanggal,
          catatanTahunJanggal: row.catatanTahunJanggal,
          tanggalJanggal: row.tanggalJanggal,
          catatanTanggalJanggal: row.catatanTanggalJanggal,
          berkasGanda: row.berkasGanda,
          catatanGanda: row.catatanGanda,
          tidakDiUnggahanTerakhir: row.tidakDiUnggahanTerakhir,
          tahapan: Array.isArray(row.tahapan) ? (row.tahapan as BerkasRecord['tahapan']) : [],
        }));
        const daftarBerkas = evaluasiSemuaBerkas(rawBerkas, ctx);
        const riwayatUnggahan: RiwayatUnggahanItem[] = sortRiwayatUnggahan(
          snapRows.map((s) => ({
            id: s.id,
            waktu: s.waktu,
            namaFile: s.namaFile,
            pengunggah: s.pengunggah,
            jumlahValid: s.jumlahValid,
            daftarBerkasSnapshot:
              'daftarBerkasSnapshot' in s && Array.isArray(s.daftarBerkasSnapshot)
                ? (s.daftarBerkasSnapshot as BerkasRecord[])
                : [],
          }))
        );
        const result: LoadedServerState = {
          config,
          daftarBerkas,
          riwayatUnggahan,
          source: 'postgresql',
          snapshotsLoaded: includeSnapshots,
          dbRev,
          cachedAt: Date.now(),
        };
        globalForCache.__simonServerStateCache = result;
        return result;
      }
    }
  } catch (err) {
    console.error('[simon-spp] loadServerState PostgreSQL error, fallback ke storage lokal:', err);
  }

  try {
    const raw = await fs.readFile(STATE_FILE, 'utf8');
    const parsed = JSON.parse(raw) as Partial<PersistedAppState>;
    if (Array.isArray(parsed.daftarBerkas) && parsed.daftarBerkas.length > 0) {
      const config = normalizeConfig(parsed.config);
      const ctx = {
        tabelPemetaanStatus: config.tabelPemetaanStatus,
        tabelNamaPetugas: config.tabelNamaPetugas,
        petugasDikenal: new Set(config.petugasDikenal),
      };
      const daftarBerkas = evaluasiSemuaBerkas(parsed.daftarBerkas, ctx);
      const riwayatUnggahan = Array.isArray(parsed.riwayatUnggahan)
        ? parsed.riwayatUnggahan
        : [];
      const result: LoadedServerState = {
        config,
        daftarBerkas,
        riwayatUnggahan,
        source: 'local-file',
        snapshotsLoaded: true,
        cachedAt: Date.now(),
      };
      globalForCache.__simonServerStateCache = result;
      return result;
    }
  } catch {
    // fallback ke default opname
  }

  const def = buatDefaultState();
  const result: LoadedServerState = {
    ...def,
    source: 'default',
    snapshotsLoaded: true,
    cachedAt: Date.now(),
  };
  globalForCache.__simonServerStateCache = result;
  return result;
}

export async function saveServerState(
  state: PersistedAppState,
  options?: { skipSnapshots?: boolean }
): Promise<'postgresql' | 'local-file'> {
  const prevCache = globalForCache.__simonServerStateCache;
  invalidateServerStateCache();
  const db = getDb();
  if (db) {
    const newRev = createRevisionToken();
    const shouldSyncSnapshots =
      !options?.skipSnapshots && Array.isArray(state.riwayatUnggahan);

    // 1. Insert snapshot baru satu per satu agar aman dari limit 10 MB Neon HTTP
    const existingSnapIds = shouldSyncSnapshots
      ? await prepareSnapshotsInsert(db, state.riwayatUnggahan)
      : null;

    // 2. Replace tabel berkas + config + revision token secara atomik
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const ops: any[] = [];

    if (state.config) {
      ops.push(buildConfigUpsertOp(db, state.config));
    }
    ops.push(buildRevUpsertOp(db, newRev));

    ops.push(db.delete(berkas));
    const chunkSize = 250;
    for (let i = 0; i < state.daftarBerkas.length; i += chunkSize) {
      const chunk = state.daftarBerkas.slice(i, i + chunkSize).map(toBerkasRow);
      if (chunk.length > 0) ops.push(db.insert(berkas).values(chunk));
    }

    await db.batch(ops as [typeof ops[0], ...typeof ops]);

    // 3. Hapus snapshot lama yang sudah keluar dari batas MAX_SNAPSHOTS
    if (existingSnapIds && shouldSyncSnapshots) {
      await pruneRemovedSnapshots(db, existingSnapIds, state.riwayatUnggahan);
    }

    globalForCache.__simonServerStateCache = {
      ...state,
      source: 'postgresql',
      snapshotsLoaded: options?.skipSnapshots ? Boolean(prevCache?.snapshotsLoaded) : true,
      dbRev: newRev,
      cachedAt: Date.now(),
    };
    return 'postgresql';
  }

  await fs.mkdir(DATA_DIR, { recursive: true });
  const tmpFile = `${STATE_FILE}.tmp`;
  await fs.writeFile(tmpFile, JSON.stringify(state), 'utf8');
  await fs.rename(tmpFile, STATE_FILE);
  globalForCache.__simonServerStateCache = {
    ...state,
    source: 'local-file',
    snapshotsLoaded: true,
    cachedAt: Date.now(),
  };
  return 'local-file';
}

/**
 * Simpan perubahan konfigurasi saja tanpa menulis ulang tabel berkas.
 */
export async function saveConfigOnly(
  state: LoadedServerState,
  nextConfig: SimonConfig
): Promise<'postgresql' | 'local-file'> {
  const db = getDb();
  if (db) {
    const newRev = createRevisionToken();
    await db.batch([buildConfigUpsertOp(db, nextConfig), buildRevUpsertOp(db, newRev)]);
    globalForCache.__simonServerStateCache = {
      ...state,
      config: nextConfig,
      source: 'postgresql',
      dbRev: newRev,
      cachedAt: Date.now(),
    };
    return 'postgresql';
  }
  return saveServerState(
    {
      config: nextConfig,
      daftarBerkas: state.daftarBerkas,
      riwayatUnggahan: state.riwayatUnggahan,
    },
    { skipSnapshots: true }
  );
}

/**
 * Tambah atau perbarui 1 baris berkas (UPSERT per id) + config tanpa rewrite seluruh tabel.
 */
export async function upsertSingleBerkas(
  state: LoadedServerState,
  record: BerkasRecord,
  nextConfig: SimonConfig,
  nextList: BerkasRecord[]
): Promise<'postgresql' | 'local-file'> {
  const db = getDb();
  if (db) {
    const newRev = createRevisionToken();
    const row = toBerkasRow(record);
    await db.batch([
      db
        .insert(berkas)
        .values(row)
        .onConflictDoUpdate({
          target: berkas.id,
          set: { ...row, updatedAt: new Date() },
        }),
      buildConfigUpsertOp(db, nextConfig),
      buildRevUpsertOp(db, newRev),
    ]);
    globalForCache.__simonServerStateCache = {
      ...state,
      config: nextConfig,
      daftarBerkas: nextList,
      source: 'postgresql',
      dbRev: newRev,
      cachedAt: Date.now(),
    };
    return 'postgresql';
  }
  return saveServerState(
    {
      config: nextConfig,
      daftarBerkas: nextList,
      riwayatUnggahan: state.riwayatUnggahan,
    },
    { skipSnapshots: true }
  );
}

/**
 * Hapus 1 baris berkas + simpan snapshot cadangan baru tanpa rewrite seluruh tabel berkas.
 */
export async function deleteSingleBerkas(
  state: LoadedServerState,
  targetId: string,
  nextConfig: SimonConfig,
  nextList: BerkasRecord[],
  nextRiwayat: RiwayatUnggahanItem[]
): Promise<'postgresql' | 'local-file'> {
  const db = getDb();
  if (db) {
    const newRev = createRevisionToken();
    const existingSnapIds = await prepareSnapshotsInsert(db, nextRiwayat);
    await db.batch([
      db.delete(berkas).where(eq(berkas.id, targetId)),
      buildConfigUpsertOp(db, nextConfig),
      buildRevUpsertOp(db, newRev),
    ]);
    await pruneRemovedSnapshots(db, existingSnapIds, nextRiwayat);
    globalForCache.__simonServerStateCache = {
      ...state,
      config: nextConfig,
      daftarBerkas: nextList,
      riwayatUnggahan: nextRiwayat,
      source: 'postgresql',
      snapshotsLoaded: true,
      dbRev: newRev,
      cachedAt: Date.now(),
    };
    return 'postgresql';
  }
  return saveServerState({
    config: nextConfig,
    daftarBerkas: nextList,
    riwayatUnggahan: nextRiwayat,
  });
}

/**
 * Simpan snapshot cadangan manual + config tanpa rewrite tabel berkas.
 */
export async function saveSnapshotsAndConfig(
  state: LoadedServerState,
  nextConfig: SimonConfig,
  nextRiwayat: RiwayatUnggahanItem[]
): Promise<'postgresql' | 'local-file'> {
  const db = getDb();
  if (db) {
    const newRev = createRevisionToken();
    const existingSnapIds = await prepareSnapshotsInsert(db, nextRiwayat);
    await db.batch([buildConfigUpsertOp(db, nextConfig), buildRevUpsertOp(db, newRev)]);
    await pruneRemovedSnapshots(db, existingSnapIds, nextRiwayat);
    globalForCache.__simonServerStateCache = {
      ...state,
      config: nextConfig,
      riwayatUnggahan: nextRiwayat,
      source: 'postgresql',
      snapshotsLoaded: true,
      dbRev: newRev,
      cachedAt: Date.now(),
    };
    return 'postgresql';
  }
  return saveServerState({
    config: nextConfig,
    daftarBerkas: state.daftarBerkas,
    riwayatUnggahan: nextRiwayat,
  });
}

export async function logBerkasAudit(entry: {
  berkasId: string;
  diubahOleh: string;
  peran: string;
  posisiLama?: string | null;
  posisiBaru?: string | null;
  statusLama?: string | null;
  statusBaru?: string | null;
  keterangan?: string;
}): Promise<void> {
  try {
    const db = getDb();
    if (!db) return;
    await db.insert(berkasRiwayat).values({
      berkasId: entry.berkasId,
      diubahOleh: entry.diubahOleh,
      peran: entry.peran,
      posisiLama: entry.posisiLama ?? null,
      posisiBaru: entry.posisiBaru ?? null,
      statusLama: entry.statusLama ?? null,
      statusBaru: entry.statusBaru ?? null,
      keterangan: entry.keterangan || '',
    });
  } catch {
    // audit log best-effort
  }
}

export function maskBerkasForPublic(
  list: BerkasRecord[],
  bolehLihatKet: boolean
): BerkasRecord[] {
  if (bolehLihatKet) return list;
  return list.map((b) => ({
    ...b,
    keterangan: '',
  }));
}

export function getVersiAktifMeta(
  riwayat: RiwayatUnggahanItem[],
  versiId: string
): Omit<RiwayatUnggahanItem, 'daftarBerkasSnapshot'> | undefined {
  const found = riwayat.find((r) => r.id === versiId);
  if (!found) return undefined;
  return {
    id: found.id,
    waktu: found.waktu,
    namaFile: found.namaFile,
    pengunggah: found.pengunggah,
    jumlahValid: found.jumlahValid,
  };
}

export function buildShellMeta(state: PersistedAppState) {
  return {
    jumlahBerkas: state.daftarBerkas.length,
    stats: getCachedStats(state),
    versiAktifObj: getVersiAktifMeta(
      state.riwayatUnggahan,
      state.config.versiUnggahanAktif
    ),
  };
}
