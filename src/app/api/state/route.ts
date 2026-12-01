import { promises as fs } from 'node:fs';
import path from 'node:path';
import { NextResponse } from 'next/server';
import { getDb } from '@/db';
import { berkas, pengaturanAplikasi, riwayatSnapshots } from '@/db/schema';
import { isAdminRequest } from '@/lib/admin-auth';
import type { PersistedAppState, RiwayatUnggahanItem, SimonConfig } from '@/types/simon';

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

export async function GET() {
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
        const config = (cfgMap.get('simon_config') as SimonConfig | undefined) || undefined;

        return NextResponse.json({
          initialized: true,
          source: 'postgresql',
          config,
          daftarBerkas: berkasRows.map((row) => ({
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
            tahapan: Array.isArray(row.tahapan) ? row.tahapan : [],
          })),
          riwayatUnggahan: snapRows.map(
            (s): RiwayatUnggahanItem => ({
              id: s.id,
              waktu: s.waktu,
              namaFile: s.namaFile,
              pengunggah: s.pengunggah,
              jumlahValid: s.jumlahValid,
              daftarBerkasSnapshot: Array.isArray(s.daftarBerkasSnapshot)
                ? (s.daftarBerkasSnapshot as PersistedAppState['daftarBerkas'])
                : [],
            })
          ),
        });
      }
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
          const daftarBerkas = JSON.parse(berkasRaw) as PersistedAppState['daftarBerkas'];
          if (Array.isArray(daftarBerkas) && daftarBerkas.length > 0) {
            const config = cfgRaw ? (JSON.parse(cfgRaw) as SimonConfig) : undefined;
            const riwayatUnggahan = riwayatRaw
              ? (JSON.parse(riwayatRaw) as RiwayatUnggahanItem[])
              : [];
            return NextResponse.json({
              initialized: true,
              source: 'cloudflare-kv',
              config,
              daftarBerkas,
              riwayatUnggahan,
            });
          }
        }
        return NextResponse.json({ initialized: false, source: 'cloudflare-kv' });
      } catch {
        return NextResponse.json({ initialized: false, source: 'cloudflare-kv' });
      }
    }

    try {
      const raw = await fs.readFile(STATE_FILE, 'utf8');
      const parsed = JSON.parse(raw) as PersistedAppState;
      return NextResponse.json({
        initialized: true,
        source: 'local-file',
        ...parsed,
      });
    } catch {
      return NextResponse.json({ initialized: false, source: db ? 'postgresql' : 'local-file' });
    }
  } catch {
    return NextResponse.json({ initialized: false }, { status: 200 });
  }
}

export async function POST(request: Request) {
  try {
    const authorized = await isAdminRequest(request);
    if (!authorized) {
      return NextResponse.json(
        { ok: false, message: 'Akses ditolak. Silakan login Admin terlebih dahulu.' },
        { status: 401 }
      );
    }

    const body = (await request.json()) as PersistedAppState;
    if (!body || !Array.isArray(body.daftarBerkas)) {
      return NextResponse.json({ ok: false, message: 'Payload tidak valid' }, { status: 400 });
    }

    const db = getDb();
    if (db) {
      // Simpan config ke pengaturan_aplikasi
      if (body.config) {
        await db
          .insert(pengaturanAplikasi)
          .values({
            key: 'simon_config',
            value: body.config,
          })
          .onConflictDoUpdate({
            target: pengaturanAplikasi.key,
            set: { value: body.config, updatedAt: new Date() },
          });
      }

      // Sinkronisasi penuh berkas & snapshots di PostgreSQL
      await db.delete(berkas);
      const chunkSize = 250;
      for (let i = 0; i < body.daftarBerkas.length; i += chunkSize) {
        const chunk = body.daftarBerkas.slice(i, i + chunkSize).map((b) => ({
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
        if (chunk.length > 0) await db.insert(berkas).values(chunk);
      }

      if (Array.isArray(body.riwayatUnggahan)) {
        await db.delete(riwayatSnapshots);
        for (const s of body.riwayatUnggahan) {
          await db.insert(riwayatSnapshots).values({
            id: s.id,
            waktu: s.waktu,
            namaFile: s.namaFile,
            pengunggah: s.pengunggah,
            jumlahValid: s.jumlahValid,
            daftarBerkasSnapshot: s.daftarBerkasSnapshot || [],
          });
        }
      }

      return NextResponse.json({ ok: true, storage: 'postgresql' });
    }

    const kv = await getCloudflareKv();
    if (kv) {
      const writes: Promise<void>[] = [kv.put(KV_KEY_BERKAS, JSON.stringify(body.daftarBerkas))];
      if (body.config) {
        writes.push(kv.put(KV_KEY_CONFIG, JSON.stringify(body.config)));
      }
      if (Array.isArray(body.riwayatUnggahan)) {
        writes.push(kv.put(KV_KEY_RIWAYAT, JSON.stringify(body.riwayatUnggahan)));
      }
      await Promise.all(writes);
      return NextResponse.json({ ok: true, storage: 'cloudflare-kv' });
    }

    await fs.mkdir(DATA_DIR, { recursive: true });
    await fs.writeFile(STATE_FILE, JSON.stringify(body), 'utf8');
    return NextResponse.json({ ok: true, storage: 'local-file' });
  } catch (err) {
    return NextResponse.json(
      { ok: false, message: err instanceof Error ? err.message : 'Gagal menyimpan state' },
      { status: 500 }
    );
  }
}
