import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth';
import {
  formatWaktuWib,
  pingAppsScriptBridge,
  pullMatrixFromAppsScript,
  pushAllBerkasToSheets,
} from '@/lib/google-sheets-bridge';
import {
  parseAppsScriptWebAppUrl,
  parseGoogleSheetsUrl,
} from '@/lib/google-sheets-url';
import { loadServerState, saveServerState } from '@/lib/server-store';
import type { GoogleSheetConfig } from '@/types/simon';

const MAX_SHEET_BYTES = 15 * 1024 * 1024; // 15 MB
const FETCH_TIMEOUT_MS = 25_000;

function sanitizeDisplayName(raw: string): string {
  return raw
    .replace(/^['"]+|['"]+$/g, '')
    .replace(/[\r\n\t]+/g, ' ')
    .trim()
    .slice(0, 120);
}

function extractFilenameFromDisposition(header: string | null, fallbackId: string): string {
  let rawName = '';
  if (header) {
    const utf8Match = /filename\*\s*=\s*(?:UTF-8|utf-8)?'[^']*'([^;\r\n]+)/i.exec(header);
    if (utf8Match?.[1]) {
      const cleaned = utf8Match[1].replace(/^['"]+|['"]+$/g, '').trim();
      try {
        rawName = sanitizeDisplayName(decodeURIComponent(cleaned));
      } catch {
        rawName = sanitizeDisplayName(cleaned);
      }
    }
    if (!rawName) {
      const quotedMatch = /filename\s*=\s*"([^"\r\n]+)"/i.exec(header);
      const plainMatch = /filename\s*=\s*([^;\r\n]+)/i.exec(header);
      const candidate = quotedMatch?.[1] ?? plainMatch?.[1] ?? '';
      rawName = sanitizeDisplayName(candidate);
    }
  }

  if (!rawName) {
    rawName = `Google Sheets (${fallbackId.slice(0, 8)}).xlsx`;
  }

  if (/^Google Sheets\s*[—-]/i.test(rawName)) {
    return rawName;
  }
  return `Google Sheets — ${rawName}`;
}

export async function GET(request: Request) {
  const auth = await requireAdmin(request);
  if (!auth.ok) return auth.response;

  const state = await loadServerState({ includeSnapshots: false });
  return NextResponse.json(
    {
      ok: true,
      googleSheet: state.config.googleSheet ?? null,
    },
    { headers: { 'Cache-Control': 'no-store' } }
  );
}

export async function PUT(request: Request) {
  const auth = await requireAdmin(request);
  if (!auth.ok) return auth.response;

  try {
    const body = (await request.json().catch(() => null)) as {
      clear?: boolean;
      mode?: 'ONE_WAY_URL' | 'TWO_WAY_APPS_SCRIPT';
      url?: string;
      appsScriptUrl?: string;
      bridgeToken?: string;
      autoPushKelola?: boolean;
      namaSheet?: string;
    } | null;

    if (!body || typeof body !== 'object') {
      return NextResponse.json(
        { ok: false, message: 'Payload konfigurasi Google Sheets tidak valid.' },
        { status: 400 }
      );
    }

    const state = await loadServerState({ includeSnapshots: false });
    const prevConfig = state.config.googleSheet;
    const namaSheet =
      typeof body.namaSheet === 'string' ? body.namaSheet.trim().slice(0, 120) : '';

    if (body.clear === true) {
      const nextConfig = { ...state.config };
      delete nextConfig.googleSheet;
      await saveServerState(
        {
          config: nextConfig,
          daftarBerkas: state.daftarBerkas,
          riwayatUnggahan: state.riwayatUnggahan,
        },
        { skipSnapshots: true }
      );
      return NextResponse.json(
        { ok: true, googleSheet: null },
        { headers: { 'Cache-Control': 'no-store' } }
      );
    }

    const mode = body.mode === 'TWO_WAY_APPS_SCRIPT' ? 'TWO_WAY_APPS_SCRIPT' : 'ONE_WAY_URL';

    if (mode === 'TWO_WAY_APPS_SCRIPT') {
      const rawScriptUrl =
        typeof body.appsScriptUrl === 'string' ? body.appsScriptUrl.trim() : '';
      const rawToken =
        typeof body.bridgeToken === 'string'
          ? body.bridgeToken.trim().slice(0, 160)
          : prevConfig?.bridgeToken || '';

      if (!rawScriptUrl) {
        const nextConfig = { ...state.config };
        delete nextConfig.googleSheet;
        await saveServerState(
          {
            config: nextConfig,
            daftarBerkas: state.daftarBerkas,
            riwayatUnggahan: state.riwayatUnggahan,
          },
          { skipSnapshots: true }
        );
        return NextResponse.json(
          { ok: true, googleSheet: null },
          { headers: { 'Cache-Control': 'no-store' } }
        );
      }

      const parsedScript = parseAppsScriptWebAppUrl(rawScriptUrl);
      if (!parsedScript.ok) {
        return NextResponse.json(
          { ok: false, message: parsedScript.message },
          { status: 400 }
        );
      }

      if (rawToken.length < 8) {
        return NextResponse.json(
          {
            ok: false,
            message:
              'Token rahasia bridge wajib diisi minimal 8 karakter agar koneksi 2 arah aman.',
          },
          { status: 400 }
        );
      }

      const nextGoogleSheet: GoogleSheetConfig = {
        url: prevConfig?.url || '',
        namaSheet,
        mode: 'TWO_WAY_APPS_SCRIPT',
        appsScriptUrl: parsedScript.data.cleanedUrl,
        bridgeToken: rawToken,
        autoPushKelola: body.autoPushKelola !== false,
        ...(prevConfig?.appsScriptUrl === parsedScript.data.cleanedUrl &&
        prevConfig.terakhirTarik
          ? { terakhirTarik: prevConfig.terakhirTarik }
          : {}),
        ...(prevConfig?.appsScriptUrl === parsedScript.data.cleanedUrl &&
        prevConfig.terakhirKirim
          ? { terakhirKirim: prevConfig.terakhirKirim }
          : {}),
        ...(prevConfig?.appsScriptUrl === parsedScript.data.cleanedUrl &&
        prevConfig.statusSinkronTerakhir
          ? { statusSinkronTerakhir: prevConfig.statusSinkronTerakhir }
          : {}),
      };

      await saveServerState(
        {
          config: {
            ...state.config,
            googleSheet: nextGoogleSheet,
          },
          daftarBerkas: state.daftarBerkas,
          riwayatUnggahan: state.riwayatUnggahan,
        },
        { skipSnapshots: true }
      );

      return NextResponse.json(
        { ok: true, googleSheet: nextGoogleSheet },
        { headers: { 'Cache-Control': 'no-store' } }
      );
    }

    const url = typeof body.url === 'string' ? body.url.trim() : '';
    if (!url) {
      const nextConfig = { ...state.config };
      delete nextConfig.googleSheet;
      await saveServerState(
        {
          config: nextConfig,
          daftarBerkas: state.daftarBerkas,
          riwayatUnggahan: state.riwayatUnggahan,
        },
        { skipSnapshots: true }
      );
      return NextResponse.json(
        { ok: true, googleSheet: null },
        { headers: { 'Cache-Control': 'no-store' } }
      );
    }

    const parsed = parseGoogleSheetsUrl(url);
    if (!parsed.ok) {
      return NextResponse.json({ ok: false, message: parsed.message }, { status: 400 });
    }

    const nextGoogleSheet: GoogleSheetConfig = {
      ...(prevConfig?.appsScriptUrl ? { appsScriptUrl: prevConfig.appsScriptUrl } : {}),
      ...(prevConfig?.bridgeToken ? { bridgeToken: prevConfig.bridgeToken } : {}),
      ...(typeof prevConfig?.autoPushKelola === 'boolean'
        ? { autoPushKelola: prevConfig.autoPushKelola }
        : {}),
      url: parsed.data.cleanedUrl,
      namaSheet,
      mode: 'ONE_WAY_URL',
      ...(prevConfig?.url === parsed.data.cleanedUrl && prevConfig.terakhirTarik
        ? { terakhirTarik: prevConfig.terakhirTarik }
        : {}),
    };

    await saveServerState(
      {
        config: {
          ...state.config,
          googleSheet: nextGoogleSheet,
        },
        daftarBerkas: state.daftarBerkas,
        riwayatUnggahan: state.riwayatUnggahan,
      },
      { skipSnapshots: true }
    );

    return NextResponse.json(
      { ok: true, googleSheet: nextGoogleSheet },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        message:
          err instanceof Error
            ? err.message
            : 'Gagal menyimpan konfigurasi Google Sheets.',
      },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  const auth = await requireAdmin(request);
  if (!auth.ok) return auth.response;

  try {
    const body = (await request.json().catch(() => null)) as {
      action?: 'ping' | 'pull' | 'push_all';
      mode?: 'ONE_WAY_URL' | 'TWO_WAY_APPS_SCRIPT';
      url?: string;
      appsScriptUrl?: string;
      bridgeToken?: string;
      autoPushKelola?: boolean;
      namaSheet?: string;
      simpanLink?: boolean;
    } | null;

    if (!body || typeof body !== 'object') {
      return NextResponse.json(
        { ok: false, message: 'Payload permintaan Google Sheets tidak valid.' },
        { status: 400 }
      );
    }

    if (
      body.action === 'ping' ||
      body.action === 'pull' ||
      body.action === 'push_all' ||
      body.mode === 'TWO_WAY_APPS_SCRIPT'
    ) {
      const action = body.action || 'pull';
      const state = await loadServerState({ includeSnapshots: false });
      const prevCfg = state.config.googleSheet;

      const rawScriptUrl =
        typeof body.appsScriptUrl === 'string' && body.appsScriptUrl.trim()
          ? body.appsScriptUrl.trim()
          : prevCfg?.appsScriptUrl || '';
      const rawToken =
        typeof body.bridgeToken === 'string' && body.bridgeToken.trim()
          ? body.bridgeToken.trim().slice(0, 160)
          : prevCfg?.bridgeToken || '';
      const namaSheet =
        typeof body.namaSheet === 'string'
          ? body.namaSheet.trim().slice(0, 120)
          : prevCfg?.namaSheet || '';

      const parsedScript = parseAppsScriptWebAppUrl(rawScriptUrl);
      if (!parsedScript.ok) {
        return NextResponse.json(
          { ok: false, message: parsedScript.message },
          { status: 400 }
        );
      }
      if (rawToken.length < 8) {
        return NextResponse.json(
          {
            ok: false,
            message: 'Token rahasia bridge minimal 8 karakter wajib diisi.',
          },
          { status: 400 }
        );
      }

      const bridgeCreds = {
        appsScriptUrl: parsedScript.data.cleanedUrl,
        bridgeToken: rawToken,
        namaSheet,
      };

      if (action === 'ping') {
        const resPing = await pingAppsScriptBridge(bridgeCreds);
        if (!resPing.ok) {
          return NextResponse.json(
            { ok: false, message: resPing.message },
            { status: resPing.status || 502 }
          );
        }
        return NextResponse.json(
          {
            ok: true,
            spreadsheetName: resPing.spreadsheetName,
            sheetName: resPing.sheetName,
            sheetNames: resPing.sheetNames,
            totalRows: resPing.totalRows,
          },
          { headers: { 'Cache-Control': 'no-store' } }
        );
      }

      if (action === 'pull') {
        const resPull = await pullMatrixFromAppsScript(bridgeCreds);
        if (!resPull.ok) {
          return NextResponse.json(
            { ok: false, message: resPull.message },
            { status: resPull.status || 502 }
          );
        }

        const syncedAt = formatWaktuWib(new Date());
        let savedCfg: GoogleSheetConfig | undefined = prevCfg;

        if (body.simpanLink !== false) {
          savedCfg = {
            url: prevCfg?.url || '',
            namaSheet: namaSheet || resPull.sheetName,
            mode: 'TWO_WAY_APPS_SCRIPT',
            appsScriptUrl: parsedScript.data.cleanedUrl,
            bridgeToken: rawToken,
            autoPushKelola:
              typeof body.autoPushKelola === 'boolean'
                ? body.autoPushKelola
                : prevCfg?.autoPushKelola !== false,
            terakhirTarik: syncedAt,
            ...(prevCfg?.terakhirKirim ? { terakhirKirim: prevCfg.terakhirKirim } : {}),
            statusSinkronTerakhir: `Tarik pratinjau dari "${resPull.sheetName}" (${syncedAt})`,
          };
          await saveServerState(
            {
              config: {
                ...state.config,
                googleSheet: savedCfg,
              },
              daftarBerkas: state.daftarBerkas,
              riwayatUnggahan: state.riwayatUnggahan,
            },
            { skipSnapshots: true }
          );
        }

        return NextResponse.json(
          {
            ok: true,
            spreadsheetName: resPull.spreadsheetName,
            sheetName: resPull.sheetName,
            sheetNames: resPull.sheetNames,
            matrix: resPull.matrix,
            syncedAt,
            googleSheet: savedCfg ?? null,
          },
          { headers: { 'Cache-Control': 'no-store' } }
        );
      }

      const resPush = await pushAllBerkasToSheets(bridgeCreds, state.daftarBerkas);
      const syncedAt = formatWaktuWib(new Date());

      if (!resPush.ok) {
        if (prevCfg && prevCfg.mode === 'TWO_WAY_APPS_SCRIPT') {
          await saveServerState(
            {
              config: {
                ...state.config,
                googleSheet: {
                  ...prevCfg,
                  statusSinkronTerakhir: `Gagal kirim massal: ${resPush.message} (${syncedAt})`,
                },
              },
              daftarBerkas: state.daftarBerkas,
              riwayatUnggahan: state.riwayatUnggahan,
            },
            { skipSnapshots: true }
          );
        }
        return NextResponse.json(
          { ok: false, message: resPush.message },
          { status: resPush.status || 502 }
        );
      }

      const nextGoogleSheet: GoogleSheetConfig = {
        url: prevCfg?.url || '',
        namaSheet,
        mode: 'TWO_WAY_APPS_SCRIPT',
        appsScriptUrl: parsedScript.data.cleanedUrl,
        bridgeToken: rawToken,
        autoPushKelola:
          typeof body.autoPushKelola === 'boolean'
            ? body.autoPushKelola
            : prevCfg?.autoPushKelola !== false,
        ...(prevCfg?.terakhirTarik ? { terakhirTarik: prevCfg.terakhirTarik } : {}),
        terakhirKirim: syncedAt,
        statusSinkronTerakhir: `Terkirim: ${resPush.updated} diperbarui, ${resPush.inserted} ditambah (${syncedAt})`,
      };

      await saveServerState(
        {
          config: {
            ...state.config,
            googleSheet: nextGoogleSheet,
          },
          daftarBerkas: state.daftarBerkas,
          riwayatUnggahan: state.riwayatUnggahan,
        },
        { skipSnapshots: true }
      );

      return NextResponse.json(
        {
          ok: true,
          totalSent: resPush.totalSent,
          updated: resPush.updated,
          inserted: resPush.inserted,
          skippedFormulas: resPush.skippedFormulas,
          syncedAt,
          googleSheet: nextGoogleSheet,
        },
        { headers: { 'Cache-Control': 'no-store' } }
      );
    }

    const parsed = parseGoogleSheetsUrl(typeof body.url === 'string' ? body.url : '');
    if (!parsed.ok) {
      return NextResponse.json({ ok: false, message: parsed.message }, { status: 400 });
    }

    const namaSheet = String(body.namaSheet || '').trim().slice(0, 120);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);

    let res: Response;
    try {
      res = await fetch(parsed.data.exportUrl, {
        method: 'GET',
        redirect: 'follow',
        signal: controller.signal,
        headers: {
          Accept:
            'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet, application/octet-stream, */*',
          'User-Agent': 'SIMON-SPP-Monitor/1.0',
        },
      });
    } catch (fetchErr) {
      const isTimeout =
        fetchErr instanceof Error &&
        (fetchErr.name === 'AbortError' || /abort|timeout/i.test(fetchErr.message));
      if (isTimeout) {
        return NextResponse.json(
          {
            ok: false,
            code: 'TIMEOUT',
            message:
              'Waktu tunggu pengambilan file dari Google Sheets habis. Coba beberapa saat lagi atau ekspor manual menjadi .xlsx.',
          },
          { status: 504 }
        );
      }
      return NextResponse.json(
        {
          ok: false,
          code: 'NETWORK_ERROR',
          message:
            'Tidak dapat terhubung ke server Google Spreadsheets. Periksa koneksi internet server lalu coba lagi.',
        },
        { status: 502 }
      );
    } finally {
      clearTimeout(timer);
    }

    const finalUrl = res.url || '';
    if (
      finalUrl.includes('accounts.google.com') ||
      finalUrl.includes('/ServiceLogin') ||
      res.status === 401 ||
      res.status === 403
    ) {
      return NextResponse.json(
        {
          ok: false,
          code: 'PRIVATE_SHEET',
          message:
            'Google Spreadsheets masih bersifat privat (memerlukan login Google). Di Google Sheets klik "Bagikan (Share)" → ubah Akses umum menjadi "Siapa saja yang memiliki link" (Pengakses lihat saja / Viewer), lalu coba lagi.',
        },
        { status: 403 }
      );
    }

    if (res.status === 404) {
      return NextResponse.json(
        {
          ok: false,
          code: 'NOT_FOUND',
          message:
            'File Google Spreadsheets tidak ditemukan. Pastikan link sudah benar dan file belum dihapus.',
        },
        { status: 404 }
      );
    }

    if (!res.ok) {
      return NextResponse.json(
        {
          ok: false,
          message: `Gagal mengambil file dari Google Sheets (HTTP ${res.status}). Coba beberapa saat lagi.`,
        },
        { status: 502 }
      );
    }

    const contentLengthHeader = res.headers.get('content-length');
    if (contentLengthHeader) {
      const declaredLen = Number(contentLengthHeader);
      if (Number.isFinite(declaredLen) && declaredLen > MAX_SHEET_BYTES) {
        return NextResponse.json(
          {
            ok: false,
            code: 'TOO_LARGE',
            message: 'Ukuran file Google Sheets melebihi batas 15 MB.',
          },
          { status: 413 }
        );
      }
    }

    const buf = await res.arrayBuffer();
    if (buf.byteLength === 0) {
      return NextResponse.json(
        { ok: false, message: 'File dari Google Sheets kosong.' },
        { status: 400 }
      );
    }
    if (buf.byteLength > MAX_SHEET_BYTES) {
      return NextResponse.json(
        {
          ok: false,
          code: 'TOO_LARGE',
          message: 'Ukuran file Google Sheets melebihi batas 15 MB.',
        },
        { status: 413 }
      );
    }

    const bytes = new Uint8Array(buf);
    const isZip = bytes.length >= 4 && bytes[0] === 0x50 && bytes[1] === 0x4b;
    const contentType = (res.headers.get('content-type') || '').toLowerCase();
    if (contentType.includes('text/html') || !isZip) {
      return NextResponse.json(
        {
          ok: false,
          code: 'NOT_XLSX',
          message:
            'Respons dari Google bukan file spreadsheet (.xlsx). Pastikan link mengarah ke Google Spreadsheets yang aksesnya sudah dibuka ("Siapa saja yang memiliki link — Pengakses lihat saja / Viewer").',
        },
        { status: 400 }
      );
    }

    const displayFileName = extractFilenameFromDisposition(
      res.headers.get('content-disposition'),
      parsed.data.id
    );
    const terakhirTarik = formatWaktuWib(new Date());

    if (body.simpanLink !== false) {
      const state = await loadServerState({ includeSnapshots: false });
      const prevCfg = state.config.googleSheet;
      const nextGoogleSheet: GoogleSheetConfig = {
        ...(prevCfg?.appsScriptUrl ? { appsScriptUrl: prevCfg.appsScriptUrl } : {}),
        ...(prevCfg?.bridgeToken ? { bridgeToken: prevCfg.bridgeToken } : {}),
        ...(typeof prevCfg?.autoPushKelola === 'boolean'
          ? { autoPushKelola: prevCfg.autoPushKelola }
          : {}),
        url: parsed.data.cleanedUrl,
        namaSheet,
        mode: 'ONE_WAY_URL',
        terakhirTarik,
      };
      await saveServerState(
        {
          config: {
            ...state.config,
            googleSheet: nextGoogleSheet,
          },
          daftarBerkas: state.daftarBerkas,
          riwayatUnggahan: state.riwayatUnggahan,
        },
        { skipSnapshots: true }
      );
    }

    return new NextResponse(buf, {
      status: 200,
      headers: {
        'Content-Type':
          'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'Cache-Control': 'no-store',
        'X-Sheet-File-Name': encodeURIComponent(displayFileName),
        'X-Sheet-Preferred-Name': encodeURIComponent(namaSheet),
        'X-Sheet-Synced-At': encodeURIComponent(terakhirTarik),
        'X-Sheet-Cleaned-Url': encodeURIComponent(parsed.data.cleanedUrl),
      },
    });
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        message:
          err instanceof Error
            ? err.message
            : 'Terjadi kesalahan saat menarik data dari Google Sheets.',
      },
      { status: 500 }
    );
  }
}
