import { promises as fs } from 'node:fs';
import path from 'node:path';
import { getDb } from '@/db';
import { berkas, berkasRiwayat, pengaturanAplikasi, riwayatSnapshots } from '@/db/schema';
import { evaluasiSemuaBerkas, hitungStatistikData } from '@/lib/berkas-engine';
import {
  buatDefaultConfig,
  buatDefaultState,
  migrasiConfigPemetaan,
  migrasiIzinKeterangan,
} from '@/lib/storage';
import type {
  BerkasRecord,
  PersistedAppState,
  RiwayatUnggahanItem,
  SimonConfig,
} from '@/types/simon';

const DATA_DIR = path.join(process.cwd(), 'data');
const STATE_FILE = path.join(DATA_DIR, 'simon-spp-state.json');

const KV_KEY_CONFIG = 'simon:config';
const KV_KEY_BERKAS = 'simon:berkas';
const KV_KEY_RIWAYAT = 'simon:riwayat';

interface SimonKvNamespace {
  get(key: string): Promise<string | null>;
  put(key: string, value: string): Promise<void>;
}

async function getCloudflareKv(): Promise<SimonKvNamespace | null> {
  try {
    const modName = 'cloudflare:workers';
    const cfMod = (await import(/* webpackIgnore: true */ /* @vite-ignore */ modName)) as {
      env?: { SIMON_STATE_KV?: SimonKvNamespace };
    };
    return cfMod.env?.SIMON_STATE_KV ?? null;
  } catch {
    return null;
  }
}

export interface LoadedServerState extends PersistedAppState {
  source: 'postgresql' | 'cloudflare-kv' | 'local-file' | 'default';
}

// ponytail: cache in-memory per instance; di-invalidate setiap saveServerState()
const globalForCache = globalThis as unknown as {
  __simonServerStateCache?: LoadedServerState;
};

export function invalidateServerStateCache(): void {
  globalForCache.__simonServerStateCache = undefined;
}

function normalizeConfig(rawCfg?: Partial<SimonConfig>): SimonConfig {
  const config = buatDefaultConfig();
  if (!rawCfg) return config;
  if (rawCfg.izinKeterangan) {
    config.izinKeterangan = migrasiIzinKeterangan(rawCfg.izinKeterangan);
  }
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
  return config;
}

export async function loadServerState(): Promise<LoadedServerState> {
  if (globalForCache.__simonServerStateCache) {
    return globalForCache.__simonServerStateCache;
  }

  try {
    const db = getDb();
    if (db) {
      const [cfgRows, berkasRows, snapRows] = await Promise.all([
        db.select().from(pengaturanAplikasi),
        db.select().from(berkas),
        db.select().from(riwayatSnapshots),
      ]);

      if (berkasRows.length > 0) {
        const cfgMap = new Map(cfgRows.map((r) => [r.key, r.value]));
        const config = normalizeConfig(cfgMap.get('simon_config') as Partial<SimonConfig> | undefined);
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
        const riwayatUnggahan: RiwayatUnggahanItem[] = snapRows
          .map((s) => ({
            id: s.id,
            waktu: s.waktu,
            namaFile: s.namaFile,
            pengunggah: s.pengunggah,
            jumlahValid: s.jumlahValid,
            daftarBerkasSnapshot: Array.isArray(s.daftarBerkasSnapshot)
              ? (s.daftarBerkasSnapshot as BerkasRecord[])
              : [],
          }))
          .sort((a, b) => {
            const ta = a.id.startsWith('v-') ? Number(a.id.slice(2)) || 0 : 0;
            const tb = b.id.startsWith('v-') ? Number(b.id.slice(2)) || 0 : 0;
            return tb - ta;
          });
        const result: LoadedServerState = {
          config,
          daftarBerkas,
          riwayatUnggahan,
          source: 'postgresql',
        };
        globalForCache.__simonServerStateCache = result;
        return result;
      }
    }
  } catch {
    // fallback ke local file
  }

  const kv = await getCloudflareKv();
  if (kv) {
    try {
      const [cfgRaw, berkasRaw, riwayatRaw] = await Promise.all([
        kv.get(KV_KEY_CONFIG),
        kv.get(KV_KEY_BERKAS),
        kv.get(KV_KEY_RIWAYAT),
      ]);
      if (berkasRaw) {
        const parsedBerkas = JSON.parse(berkasRaw) as BerkasRecord[];
        if (Array.isArray(parsedBerkas) && parsedBerkas.length > 0) {
          const parsedCfg = cfgRaw ? (JSON.parse(cfgRaw) as Partial<SimonConfig>) : undefined;
          const config = normalizeConfig(parsedCfg);
          const ctx = {
            tabelPemetaanStatus: config.tabelPemetaanStatus,
            tabelNamaPetugas: config.tabelNamaPetugas,
            petugasDikenal: new Set(config.petugasDikenal),
          };
          const daftarBerkas = evaluasiSemuaBerkas(parsedBerkas, ctx);
          const riwayatUnggahan = riwayatRaw
            ? (JSON.parse(riwayatRaw) as RiwayatUnggahanItem[])
            : [];
          const result: LoadedServerState = {
            config,
            daftarBerkas,
            riwayatUnggahan,
            source: 'cloudflare-kv',
          };
          globalForCache.__simonServerStateCache = result;
          return result;
        }
      }
    } catch {
      // fallback ke local file / default opname
    }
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
      };
      globalForCache.__simonServerStateCache = result;
      return result;
    }
  } catch {
    // fallback ke default opname
  }

  const def = buatDefaultState();
  const result: LoadedServerState = { ...def, source: 'default' };
  globalForCache.__simonServerStateCache = result;
  return result;
}

export async function saveServerState(
  state: PersistedAppState
): Promise<'postgresql' | 'cloudflare-kv' | 'local-file'> {
  invalidateServerStateCache();
  const db = getDb();
  if (db) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const ops: any[] = [];

    if (state.config) {
      ops.push(
        db
          .insert(pengaturanAplikasi)
          .values({
            key: 'simon_config',
            value: state.config,
          })
          .onConflictDoUpdate({
            target: pengaturanAplikasi.key,
            set: { value: state.config, updatedAt: new Date() },
          })
      );
    }

    ops.push(db.delete(berkas));
    const chunkSize = 250;
    for (let i = 0; i < state.daftarBerkas.length; i += chunkSize) {
      const chunk = state.daftarBerkas.slice(i, i + chunkSize).map((b) => ({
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
      }));
      if (chunk.length > 0) ops.push(db.insert(berkas).values(chunk));
    }

    if (Array.isArray(state.riwayatUnggahan)) {
      ops.push(db.delete(riwayatSnapshots));
      for (const s of state.riwayatUnggahan) {
        ops.push(
          db.insert(riwayatSnapshots).values({
            id: s.id,
            waktu: s.waktu,
            namaFile: s.namaFile,
            pengunggah: s.pengunggah,
            jumlahValid: s.jumlahValid,
            daftarBerkasSnapshot: s.daftarBerkasSnapshot || [],
          })
        );
      }
    }

    if (ops.length > 0) {
      await db.batch(ops as [typeof ops[0], ...typeof ops]);
    }

    return 'postgresql';
  }

  const kv = await getCloudflareKv();
  if (kv) {
    const writes: Promise<void>[] = [kv.put(KV_KEY_BERKAS, JSON.stringify(state.daftarBerkas))];
    if (state.config) {
      writes.push(kv.put(KV_KEY_CONFIG, JSON.stringify(state.config)));
    }
    if (Array.isArray(state.riwayatUnggahan)) {
      writes.push(kv.put(KV_KEY_RIWAYAT, JSON.stringify(state.riwayatUnggahan)));
    }
    await Promise.all(writes);
    return 'cloudflare-kv';
  }

  await fs.mkdir(DATA_DIR, { recursive: true });
  const tmpFile = `${STATE_FILE}.tmp`;
  await fs.writeFile(tmpFile, JSON.stringify(state), 'utf8');
  await fs.rename(tmpFile, STATE_FILE);
  return 'local-file';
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
    stats: hitungStatistikData(state.daftarBerkas),
    versiAktifObj: getVersiAktifMeta(
      state.riwayatUnggahan,
      state.config.versiUnggahanAktif
    ),
  };
}
