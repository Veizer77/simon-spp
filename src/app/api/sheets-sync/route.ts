import { promises as fs } from 'node:fs';
import path from 'node:path';
import { NextResponse } from 'next/server';
import { isAdminRequest } from '@/lib/admin-auth';
import type { SheetsSyncConfigPublic, SheetsSyncRowPayload } from '@/types/simon';

const DATA_DIR = path.join(process.cwd(), 'data');
const SHEETS_CONFIG_FILE = path.join(DATA_DIR, 'simon-sheets-config.json');
const KV_KEY_SHEETS_CONFIG = 'simon:sheets_config';

interface StoredSheetsConfig {
  webAppUrl: string;
  sheetName: string;
  syncToken: string;
  lastSyncAt: string | null;
  lastSyncSummary: string | null;
}

interface SimonKvNamespace {
  get(key: string): Promise<string | null>;
  put(key: string, value: string): Promise<void>;
  delete?(key: string): Promise<void>;
}

async function getCloudflareEnv(): Promise<Record<string, unknown> | null> {
  try {
    const modName = 'cloudflare:workers';
    const cfMod = (await import(/* webpackIgnore: true */ /* @vite-ignore */ modName)) as {
      env?: Record<string, unknown>;
    };
    return cfMod.env ?? null;
  } catch {
    return null;
  }
}

async function readEnvValue(name: string): Promise<string> {
  const cfEnv = await getCloudflareEnv();
  const cfVal = cfEnv?.[name];
  if (typeof cfVal === 'string' && cfVal.trim()) return cfVal.trim();
  const nodeVal = process.env[name];
  return typeof nodeVal === 'string' ? nodeVal.trim() : '';
}

async function getCloudflareKv(): Promise<SimonKvNamespace | null> {
  const cfEnv = await getCloudflareEnv();
  const kv = cfEnv?.SIMON_STATE_KV as SimonKvNamespace | undefined;
  return kv ?? null;
}

function validasiWebAppUrl(raw: string): { ok: true; url: string } | { ok: false; message: string } {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { ok: false, message: 'URL Web App Google Apps Script wajib diisi.' };
  }
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { ok: false, message: 'Format URL tidak valid.' };
  }
  if (parsed.protocol !== 'https:') {
    return { ok: false, message: 'URL Web App harus menggunakan HTTPS.' };
  }
  if (parsed.hostname !== 'script.google.com') {
    return {
      ok: false,
      message: 'URL harus berasal dari https://script.google.com/macros/s/.../exec',
    };
  }
  if (!parsed.pathname.startsWith('/macros/s/')) {
    return {
      ok: false,
      message: 'Gunakan URL deployment Web App Google Apps Script (/macros/s/.../exec).',
    };
  }
  return { ok: true, url: parsed.toString() };
}

function maskToken(token: string): string {
  if (!token) return '';
  if (token.length <= 6) return '••••••';
  return `••••••${token.slice(-4)}`;
}

async function loadStoredConfig(): Promise<{
  config: StoredSheetsConfig;
  managedByEnv: boolean;
}> {
  const [envUrl, envToken, envSheet] = await Promise.all([
    readEnvValue('SHEETS_WEBAPP_URL'),
    readEnvValue('SHEETS_SYNC_TOKEN'),
    readEnvValue('SHEETS_NAME'),
  ]);

  let persisted: Partial<StoredSheetsConfig> = {};

  const kv = await getCloudflareKv();
  if (kv) {
    try {
      const raw = await kv.get(KV_KEY_SHEETS_CONFIG);
      if (raw) persisted = JSON.parse(raw) as Partial<StoredSheetsConfig>;
    } catch {
      // ignore parse error
    }
  } else {
    try {
      const raw = await fs.readFile(SHEETS_CONFIG_FILE, 'utf8');
      persisted = JSON.parse(raw) as Partial<StoredSheetsConfig>;
    } catch {
      // file belum ada
    }
  }

  const managedByEnv = Boolean(envUrl && envToken);
  return {
    managedByEnv,
    config: {
      webAppUrl: envUrl || persisted.webAppUrl || '',
      sheetName: envSheet || persisted.sheetName || 'OPNAME',
      syncToken: envToken || persisted.syncToken || '',
      lastSyncAt: persisted.lastSyncAt || null,
      lastSyncSummary: persisted.lastSyncSummary || null,
    },
  };
}

async function saveStoredConfig(cfg: StoredSheetsConfig): Promise<void> {
  const kv = await getCloudflareKv();
  if (kv) {
    await kv.put(KV_KEY_SHEETS_CONFIG, JSON.stringify(cfg));
    return;
  }
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.writeFile(SHEETS_CONFIG_FILE, JSON.stringify(cfg, null, 2), 'utf8');
}

function toPublicConfig(cfg: StoredSheetsConfig, managedByEnv: boolean): SheetsSyncConfigPublic {
  return {
    configured: Boolean(cfg.webAppUrl && cfg.syncToken),
    webAppUrl: cfg.webAppUrl,
    sheetName: cfg.sheetName || 'OPNAME',
    hasToken: Boolean(cfg.syncToken),
    tokenPreview: maskToken(cfg.syncToken),
    managedByEnv,
    lastSyncAt: cfg.lastSyncAt,
    lastSyncSummary: cfg.lastSyncSummary,
  };
}

async function callAppsScriptBridge(
  webAppUrl: string,
  payload: Record<string, unknown>
): Promise<{ ok: boolean; data?: Record<string, unknown>; message?: string }> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 25000);
  try {
    const res = await fetch(webAppUrl, {
      method: 'POST',
      redirect: 'follow',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8',
      },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });
    const text = await res.text();
    let json: Record<string, unknown>;
    try {
      json = JSON.parse(text) as Record<string, unknown>;
    } catch {
      return {
        ok: false,
        message:
          'Respon Apps Script bukan JSON. Pastikan Web App di-deploy dengan akses "Siapa saja (Anyone)" dan URL diakhiri /exec.',
      };
    }
    if (!json.ok) {
      return {
        ok: false,
        message: typeof json.message === 'string' ? json.message : 'Apps Script menolak permintaan.',
        data: json,
      };
    }
    return { ok: true, data: json };
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') {
      return { ok: false, message: 'Koneksi ke Google Apps Script timeout (>25 detik).' };
    }
    return {
      ok: false,
      message: err instanceof Error ? err.message : 'Gagal menghubungi Google Apps Script.',
    };
  } finally {
    clearTimeout(timeout);
  }
}

export async function GET(request: Request) {
  const authorized = await isAdminRequest(request);
  if (!authorized) {
    return NextResponse.json(
      { ok: false, message: 'Akses ditolak. Silakan login Admin terlebih dahulu.' },
      { status: 401 }
    );
  }

  const { config, managedByEnv } = await loadStoredConfig();
  return NextResponse.json({
    ok: true,
    config: toPublicConfig(config, managedByEnv),
  });
}

export async function POST(request: Request) {
  const authorized = await isAdminRequest(request);
  if (!authorized) {
    return NextResponse.json(
      { ok: false, message: 'Akses ditolak. Silakan login Admin terlebih dahulu.' },
      { status: 401 }
    );
  }

  try {
    const body = (await request.json()) as {
      action?: 'save_config' | 'clear_config' | 'test' | 'push' | 'pull';
      webAppUrl?: string;
      sheetName?: string;
      syncToken?: string;
      upserts?: SheetsSyncRowPayload[];
      deletes?: SheetsSyncRowPayload[];
    };

    const action = body?.action;
    const { config: current, managedByEnv } = await loadStoredConfig();

    if (action === 'clear_config') {
      if (managedByEnv) {
        return NextResponse.json(
          { ok: false, message: 'Koneksi diatur lewat Secret Environment server.' },
          { status: 400 }
        );
      }
      const cleared: StoredSheetsConfig = {
        webAppUrl: '',
        sheetName: 'OPNAME',
        syncToken: '',
        lastSyncAt: null,
        lastSyncSummary: null,
      };
      await saveStoredConfig(cleared);
      return NextResponse.json({
        ok: true,
        config: toPublicConfig(cleared, false),
      });
    }

    if (action === 'save_config') {
      const checkedUrl = validasiWebAppUrl(body.webAppUrl || '');
      if (!checkedUrl.ok) {
        return NextResponse.json({ ok: false, message: checkedUrl.message }, { status: 400 });
      }
      const nextToken = (body.syncToken || '').trim() || current.syncToken;
      if (!nextToken || nextToken.length < 8) {
        return NextResponse.json(
          { ok: false, message: 'Token keamanan minimal 8 karakter.' },
          { status: 400 }
        );
      }
      const nextSheet = (body.sheetName || 'OPNAME').trim() || 'OPNAME';
      const nextCfg: StoredSheetsConfig = {
        webAppUrl: checkedUrl.url,
        sheetName: nextSheet,
        syncToken: nextToken,
        lastSyncAt: current.lastSyncAt,
        lastSyncSummary: current.lastSyncSummary,
      };
      await saveStoredConfig(nextCfg);
      return NextResponse.json({
        ok: true,
        config: toPublicConfig(nextCfg, managedByEnv),
      });
    }

    if (action === 'test') {
      const testUrlInput = (body.webAppUrl || current.webAppUrl || '').trim();
      const checkedUrl = validasiWebAppUrl(testUrlInput);
      if (!checkedUrl.ok) {
        return NextResponse.json({ ok: false, message: checkedUrl.message }, { status: 400 });
      }
      const testToken = (body.syncToken || '').trim() || current.syncToken;
      if (!testToken) {
        return NextResponse.json(
          { ok: false, message: 'Token sinkronisasi belum diisi.' },
          { status: 400 }
        );
      }
      const testSheet = (body.sheetName || current.sheetName || 'OPNAME').trim();

      const res = await callAppsScriptBridge(checkedUrl.url, {
        action: 'ping',
        token: testToken,
        sheetName: testSheet,
      });
      if (!res.ok || !res.data) {
        return NextResponse.json(
          { ok: false, message: res.message || 'Gagal menguji koneksi Google Sheets.' },
          { status: 502 }
        );
      }
      return NextResponse.json({
        ok: true,
        spreadsheetName: String(res.data.spreadsheetName || ''),
        sheetName: String(res.data.sheetName || testSheet),
        totalRows: Number(res.data.totalRows || 0),
      });
    }

    if (action === 'push') {
      if (!current.webAppUrl || !current.syncToken) {
        return NextResponse.json(
          { ok: false, message: 'Koneksi Google Sheets OPNAME belum dikonfigurasi.' },
          { status: 400 }
        );
      }
      const checkedUrl = validasiWebAppUrl(current.webAppUrl);
      if (!checkedUrl.ok) {
        return NextResponse.json({ ok: false, message: checkedUrl.message }, { status: 400 });
      }

      const upserts = Array.isArray(body.upserts) ? body.upserts : [];
      const deletes = Array.isArray(body.deletes) ? body.deletes : [];

      const res = await callAppsScriptBridge(checkedUrl.url, {
        action: 'upsert_batch',
        token: current.syncToken,
        sheetName: current.sheetName || 'OPNAME',
        upserts,
        deletes,
      });
      if (!res.ok || !res.data) {
        return NextResponse.json(
          { ok: false, message: res.message || 'Gagal mengirim pembaruan ke Google Sheets.' },
          { status: 502 }
        );
      }

      const updated = Number(res.data.updated || 0);
      const inserted = Number(res.data.inserted || 0);
      const deleted = Number(res.data.deleted || 0);
      const syncedAt = String(res.data.syncedAt || new Date().toISOString());
      const summaryParts: string[] = [];
      if (updated > 0) summaryParts.push(`${updated} diubah`);
      if (inserted > 0) summaryParts.push(`${inserted} ditambah`);
      if (deleted > 0) summaryParts.push(`${deleted} dihapus`);
      const summary = summaryParts.length > 0 ? summaryParts.join(', ') : 'Sinkron';

      const updatedCfg: StoredSheetsConfig = {
        ...current,
        lastSyncAt: syncedAt,
        lastSyncSummary: summary,
      };
      await saveStoredConfig(updatedCfg);

      return NextResponse.json({
        ok: true,
        updated,
        inserted,
        deleted,
        spreadsheetName: String(res.data.spreadsheetName || ''),
        sheetName: String(res.data.sheetName || current.sheetName),
        syncedAt,
        config: toPublicConfig(updatedCfg, managedByEnv),
      });
    }

    if (action === 'pull') {
      if (!current.webAppUrl || !current.syncToken) {
        return NextResponse.json(
          { ok: false, message: 'Koneksi Google Sheets OPNAME belum dikonfigurasi.' },
          { status: 400 }
        );
      }
      const checkedUrl = validasiWebAppUrl(current.webAppUrl);
      if (!checkedUrl.ok) {
        return NextResponse.json({ ok: false, message: checkedUrl.message }, { status: 400 });
      }

      const res = await callAppsScriptBridge(checkedUrl.url, {
        action: 'pull_all',
        token: current.syncToken,
        sheetName: current.sheetName || 'OPNAME',
      });
      if (!res.ok || !res.data || !Array.isArray(res.data.matrix)) {
        return NextResponse.json(
          { ok: false, message: res.message || 'Gagal menarik data dari Google Sheets.' },
          { status: 502 }
        );
      }

      const syncedAt = new Date().toISOString();
      const totalRows = Number(res.data.totalRows || 0);
      const updatedCfg: StoredSheetsConfig = {
        ...current,
        lastSyncAt: syncedAt,
        lastSyncSummary: `Tarik ${totalRows} baris dari Sheets`,
      };
      await saveStoredConfig(updatedCfg);

      return NextResponse.json({
        ok: true,
        spreadsheetName: String(res.data.spreadsheetName || ''),
        sheetName: String(res.data.sheetName || current.sheetName),
        totalRows,
        matrix: res.data.matrix,
        config: toPublicConfig(updatedCfg, managedByEnv),
      });
    }

    return NextResponse.json({ ok: false, message: 'Aksi tidak valid.' }, { status: 400 });
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        message: err instanceof Error ? err.message : 'Terjadi kesalahan saat sinkronisasi.',
      },
      { status: 500 }
    );
  }
}
