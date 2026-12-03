export interface ParsedGoogleSheetsUrl {
  kind: 'standard' | 'published';
  id: string;
  gid: string | null;
  cleanedUrl: string;
  exportUrl: string;
}

const PUBLISHED_PATH_RE =
  /^\/spreadsheets\/(?:u\/\d+\/)?d\/e\/([a-zA-Z0-9_-]{20,160})(?:\/.*)?$/;
const STANDARD_PATH_RE =
  /^\/spreadsheets\/(?:u\/\d+\/)?d\/([a-zA-Z0-9_-]{10,120})(?:\/.*)?$/;
const GID_DIGITS_RE = /^\d+$/;
const HASH_GID_RE = /(?:^#|[#&])gid=(\d+)(?:&|$)/;

const INVALID_URL_MESSAGE =
  'Link tidak valid. Gunakan link Google Spreadsheets yang diawali https://docs.google.com/spreadsheets/d/...';

/**
 * Memvalidasi URL Google Spreadsheets dan menyusun URL ekspor `.xlsx` secara aman (anti-SSRF).
 */
export function parseGoogleSheetsUrl(
  rawInput: string
): { ok: true; data: ParsedGoogleSheetsUrl } | { ok: false; message: string } {
  const trimmed = String(rawInput || '').trim();
  if (!trimmed) {
    return {
      ok: false,
      message: 'Masukkan link Google Spreadsheets terlebih dahulu.',
    };
  }

  const candidate = /^docs\.google\.com\//i.test(trimmed)
    ? `https://${trimmed}`
    : trimmed;

  let parsed: URL;
  try {
    parsed = new URL(candidate);
  } catch {
    return { ok: false, message: INVALID_URL_MESSAGE };
  }

  if (
    parsed.protocol !== 'https:' ||
    parsed.hostname.toLowerCase() !== 'docs.google.com' ||
    parsed.port !== '' ||
    parsed.username !== '' ||
    parsed.password !== ''
  ) {
    return { ok: false, message: INVALID_URL_MESSAGE };
  }

  const queryGid = parsed.searchParams.get('gid');
  const hashMatch = parsed.hash ? HASH_GID_RE.exec(parsed.hash) : null;
  const rawGid = queryGid ?? hashMatch?.[1] ?? null;
  const gid = rawGid && GID_DIGITS_RE.test(rawGid) ? rawGid : null;

  const publishedMatch = PUBLISHED_PATH_RE.exec(parsed.pathname);
  if (publishedMatch) {
    const id = publishedMatch[1];
    const single = parsed.searchParams.get('single') === 'true';
    const exportUrl = `https://docs.google.com/spreadsheets/d/e/${id}/pub?output=xlsx${
      gid && single ? `&gid=${gid}&single=true` : ''
    }`;
    return {
      ok: true,
      data: {
        kind: 'published',
        id,
        gid,
        cleanedUrl: parsed.toString(),
        exportUrl,
      },
    };
  }

  const standardMatch = STANDARD_PATH_RE.exec(parsed.pathname);
  if (standardMatch) {
    const id = standardMatch[1];
    if (id === 'e') {
      return { ok: false, message: INVALID_URL_MESSAGE };
    }
    const exportUrl = `https://docs.google.com/spreadsheets/d/${id}/export?format=xlsx`;
    return {
      ok: true,
      data: {
        kind: 'standard',
        id,
        gid,
        cleanedUrl: parsed.toString(),
        exportUrl,
      },
    };
  }

  return { ok: false, message: INVALID_URL_MESSAGE };
}

export interface ParsedAppsScriptWebAppUrl {
  cleanedUrl: string;
  deploymentId: string;
}

const APPS_SCRIPT_STANDARD_EXEC_RE =
  /^\/macros\/s\/([a-zA-Z0-9_-]{20,160})\/exec$/;
const APPS_SCRIPT_WORKSPACE_EXEC_RE =
  /^\/a\/macros\/[a-zA-Z0-9.-]+\/s\/([a-zA-Z0-9_-]{20,160})\/exec$/;
const APPS_SCRIPT_DEV_RE =
  /^\/(?:a\/macros\/[a-zA-Z0-9.-]+\/|macros\/)s\/[a-zA-Z0-9_-]{10,160}\/dev$/;

const INVALID_APPS_SCRIPT_MESSAGE =
  'URL Apps Script tidak valid. Gunakan URL Web App yang diawali https://script.google.com/macros/s/... dan diakhiri /exec.';

/**
 * Memvalidasi URL Web App Google Apps Script secara ketat (anti-SSRF).
 */
export function parseAppsScriptWebAppUrl(
  rawInput: string
): { ok: true; data: ParsedAppsScriptWebAppUrl } | { ok: false; message: string } {
  const trimmed = String(rawInput || '').trim();
  if (!trimmed) {
    return {
      ok: false,
      message: 'Masukkan URL Web App Google Apps Script terlebih dahulu.',
    };
  }

  const candidate = /^script\.google\.com\//i.test(trimmed)
    ? `https://${trimmed}`
    : trimmed;

  let parsed: URL;
  try {
    parsed = new URL(candidate);
  } catch {
    return { ok: false, message: INVALID_APPS_SCRIPT_MESSAGE };
  }

  if (
    parsed.protocol !== 'https:' ||
    parsed.hostname.toLowerCase() !== 'script.google.com' ||
    parsed.port !== '' ||
    parsed.username !== '' ||
    parsed.password !== ''
  ) {
    return { ok: false, message: INVALID_APPS_SCRIPT_MESSAGE };
  }

  if (APPS_SCRIPT_DEV_RE.test(parsed.pathname)) {
    return {
      ok: false,
      message:
        'URL masih berakhiran /dev (mode uji coba). Di Google Apps Script klik "Deploy → New deployment" (Web app), pilih "Who has access: Anyone", lalu salin URL yang berakhiran /exec.',
    };
  }

  const stdMatch = APPS_SCRIPT_STANDARD_EXEC_RE.exec(parsed.pathname);
  const wsMatch = APPS_SCRIPT_WORKSPACE_EXEC_RE.exec(parsed.pathname);
  const deploymentId = stdMatch?.[1] ?? wsMatch?.[1];
  if (!deploymentId) {
    return { ok: false, message: INVALID_APPS_SCRIPT_MESSAGE };
  }

  const cleanedUrl = `https://script.google.com${parsed.pathname}`;
  return {
    ok: true,
    data: {
      cleanedUrl,
      deploymentId,
    },
  };
}
