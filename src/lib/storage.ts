import {
  DEFAULT_IZIN_KETERANGAN,
  DEFAULT_NAMA_PETUGAS,
  DEFAULT_PEMETAAN_STATUS,
  DEFAULT_PETUGAS_DIKENAL,
  IDB_NAME,
  IDB_STORE,
  STORAGE_CONFIG_KEY,
} from '@/data/constants';
import { evaluasiSemuaBerkas, hidrasiDataOpname } from '@/lib/berkas-engine';
import type {
  AliasPetugas,
  BerkasRecord,
  IzinKeterangan,
  PemetaanStatus,
  PersistedAppState,
  RiwayatUnggahanItem,
  SimonConfig,
} from '@/types/simon';

function bukaDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !window.indexedDB) {
      reject(new Error('IndexedDB tidak tersedia'));
      return;
    }
    const req = indexedDB.open(IDB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(IDB_STORE)) {
        db.createObjectStore(IDB_STORE);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export function buatDefaultConfig(): SimonConfig {
  return {
    izinKeterangan: { ...DEFAULT_IZIN_KETERANGAN },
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

export async function simpanStateKeBrowserDanServer(payload: {
  izinKeterangan: IzinKeterangan;
  tabelPemetaanStatus: PemetaanStatus[];
  tabelNamaPetugas: AliasPetugas[];
  petugasDikenal: string[];
  versiUnggahanAktif: string;
  daftarBerkas: BerkasRecord[];
  riwayatUnggahan: RiwayatUnggahanItem[];
}): Promise<{ serverSaved: boolean; status?: number }> {
  const config: SimonConfig = {
    izinKeterangan: payload.izinKeterangan,
    tabelPemetaanStatus: payload.tabelPemetaanStatus,
    tabelNamaPetugas: payload.tabelNamaPetugas,
    petugasDikenal: payload.petugasDikenal,
    versiUnggahanAktif: payload.versiUnggahanAktif,
  };

  try {
    localStorage.setItem(STORAGE_CONFIG_KEY, JSON.stringify(config));
  } catch {
    // ignore storage quota errors
  }

  try {
    const db = await bukaDB();
    const tx = db.transaction(IDB_STORE, 'readwrite');
    const store = tx.objectStore(IDB_STORE);
    store.put(payload.daftarBerkas, 'daftarBerkas');
    store.put(payload.riwayatUnggahan, 'riwayatUnggahan');
    await new Promise<void>((res, rej) => {
      tx.oncomplete = () => res();
      tx.onerror = () => rej(tx.error);
    });
  } catch {
    // ignore IDB errors
  }

  // Sinkronisasi ke backend API (/api/state -> Cloudflare KV / PostgreSQL) dengan sesi Admin
  try {
    const res = await fetch('/api/state', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        config,
        daftarBerkas: payload.daftarBerkas,
        riwayatUnggahan: payload.riwayatUnggahan,
      }),
    });
    return { serverSaved: res.ok, status: res.status };
  } catch {
    return { serverSaved: false };
  }
}

export async function muatStateDariBrowserAtauServer(): Promise<PersistedAppState> {
  const config = buatDefaultConfig();

  // 1. Coba muat dari server terlebih dahulu jika sudah pernah disimpan secara terpusat
  try {
    const res = await fetch('/api/state', { cache: 'no-store' });
    if (res.ok) {
      const serverData = (await res.json()) as {
        initialized?: boolean;
        config?: Partial<SimonConfig>;
        daftarBerkas?: BerkasRecord[];
        riwayatUnggahan?: RiwayatUnggahanItem[];
      };
      if (
        serverData.initialized &&
        Array.isArray(serverData.daftarBerkas) &&
        serverData.daftarBerkas.length > 0
      ) {
        if (serverData.config) {
          if (serverData.config.izinKeterangan) {
            config.izinKeterangan = migrasiIzinKeterangan(serverData.config.izinKeterangan);
          }
          if (
            Array.isArray(serverData.config.tabelPemetaanStatus) &&
            serverData.config.tabelPemetaanStatus.length > 0
          ) {
            config.tabelPemetaanStatus = migrasiConfigPemetaan(
              serverData.config.tabelPemetaanStatus
            );
          }
          if (Array.isArray(serverData.config.tabelNamaPetugas)) {
            config.tabelNamaPetugas = serverData.config.tabelNamaPetugas;
          }
          if (Array.isArray(serverData.config.petugasDikenal)) {
            config.petugasDikenal = serverData.config.petugasDikenal;
          }
          if (serverData.config.versiUnggahanAktif) {
            config.versiUnggahanAktif = serverData.config.versiUnggahanAktif;
          }
        }
        const ctx = {
          tabelPemetaanStatus: config.tabelPemetaanStatus,
          tabelNamaPetugas: config.tabelNamaPetugas,
          petugasDikenal: new Set(config.petugasDikenal),
        };
        const daftarBerkas = evaluasiSemuaBerkas(serverData.daftarBerkas, ctx);
        const riwayatUnggahan =
          Array.isArray(serverData.riwayatUnggahan) && serverData.riwayatUnggahan.length > 0
            ? serverData.riwayatUnggahan
            : [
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
    }
  } catch {
    // lanjut fallback ke localStorage + IndexedDB
  }

  // 2. Fallback ke localStorage + IndexedDB (1:1 dengan sistem_monitor.html)
  try {
    const cfgStr = localStorage.getItem(STORAGE_CONFIG_KEY);
    if (cfgStr) {
      const cfg = JSON.parse(cfgStr) as Partial<SimonConfig>;
      if (cfg.izinKeterangan) {
        config.izinKeterangan = migrasiIzinKeterangan(cfg.izinKeterangan);
      }
      if (Array.isArray(cfg.tabelPemetaanStatus) && cfg.tabelPemetaanStatus.length > 0) {
        config.tabelPemetaanStatus = migrasiConfigPemetaan(cfg.tabelPemetaanStatus);
      }
      if (Array.isArray(cfg.tabelNamaPetugas)) config.tabelNamaPetugas = cfg.tabelNamaPetugas;
      if (Array.isArray(cfg.petugasDikenal)) config.petugasDikenal = cfg.petugasDikenal;
      if (cfg.versiUnggahanAktif) config.versiUnggahanAktif = cfg.versiUnggahanAktif;
    }
  } catch {
    // ignore
  }

  let berkasTersimpan: BerkasRecord[] | null = null;
  let riwayatTersimpan: RiwayatUnggahanItem[] | null = null;
  try {
    const db = await bukaDB();
    const tx = db.transaction(IDB_STORE, 'readonly');
    const store = tx.objectStore(IDB_STORE);
    berkasTersimpan = await new Promise((res) => {
      const r = store.get('daftarBerkas');
      r.onsuccess = () => res((r.result as BerkasRecord[]) || null);
      r.onerror = () => res(null);
    });
    riwayatTersimpan = await new Promise((res) => {
      const r = store.get('riwayatUnggahan');
      r.onsuccess = () => res((r.result as RiwayatUnggahanItem[]) || null);
      r.onerror = () => res(null);
    });
  } catch {
    // ignore
  }

  const ctx = {
    tabelPemetaanStatus: config.tabelPemetaanStatus,
    tabelNamaPetugas: config.tabelNamaPetugas,
    petugasDikenal: new Set(config.petugasDikenal),
  };

  const daftarBerkas =
    Array.isArray(berkasTersimpan) && berkasTersimpan.length > 0
      ? evaluasiSemuaBerkas(berkasTersimpan, ctx)
      : hidrasiDataOpname(ctx);

  const riwayatUnggahan =
    Array.isArray(riwayatTersimpan) && riwayatTersimpan.length > 0
      ? riwayatTersimpan
      : [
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
