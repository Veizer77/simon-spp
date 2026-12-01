import { adalahTanggalISOValid, formatTanggalTeks, isoKeDdMmYyyy } from '@/lib/berkas-engine';
import type {
  BerkasRecord,
  DrafBidangDiff,
  DrafPerubahanItem,
  SheetsSyncRowPayload,
} from '@/types/simon';

export const STORAGE_DRAF_KEY = 'simon_spp_draf_verifikasi_v1';

function normalisasiTeksBanding(val: string | null | undefined): string {
  return String(val ?? '').trim();
}

function tampilkanNilai(val: string | null | undefined, isTanggal = false): string {
  const s = normalisasiTeksBanding(val);
  if (!s || s === '-') return '(Kosong)';
  if (isTanggal && adalahTanggalISOValid(s)) return formatTanggalTeks(s);
  return s;
}

const DEFINISI_FIELD_DIFF: {
  field: keyof BerkasRecord;
  label: string;
  isTanggal?: boolean;
}[] = [
  { field: 'berkas', label: 'No. Berkas' },
  { field: 'noBerkasUkur', label: 'No. Berkas Ukur' },
  { field: 'nonUkur', label: 'Non Ukur' },
  { field: 'nama', label: 'Nama Pemohon' },
  { field: 'desa', label: 'Desa' },
  { field: 'kecamatan', label: 'Kecamatan' },
  { field: 'permohonan', label: 'Jenis Permohonan' },
  { field: 'namaPU', label: 'Nama PU' },
  { field: 'tglSPKISO', label: 'Tanggal SPK', isTanggal: true },
  { field: 'tglSetorPUISO', label: 'Tgl Setor PU', isTanggal: true },
  { field: 'namaPG', label: 'Nama PG & Entry SU' },
  { field: 'korsubTematikISO', label: 'Korsub Tematik', isTanggal: true },
  { field: 'korsubSurveiISO', label: 'Korsub Survei', isTanggal: true },
  { field: 'kasiISO', label: 'Kasi', isTanggal: true },
  { field: 'posisiAsli', label: 'Posisi' },
  { field: 'tanggalPosisiISO', label: 'Tanggal Posisi', isTanggal: true },
  { field: 'keterangan', label: 'Keterangan' },
];

export function hitungDiffBerkas(lama: BerkasRecord, baru: BerkasRecord): DrafBidangDiff[] {
  const diffs: DrafBidangDiff[] = [];
  for (const def of DEFINISI_FIELD_DIFF) {
    const rawLama = normalisasiTeksBanding(lama[def.field] as string | null | undefined);
    const rawBaru = normalisasiTeksBanding(baru[def.field] as string | null | undefined);
    const normLama = rawLama === '-' ? '' : rawLama;
    const normBaru = rawBaru === '-' ? '' : rawBaru;
    if (normLama !== normBaru) {
      diffs.push({
        field: String(def.field),
        label: def.label,
        sebelum: tampilkanNilai(normLama, def.isTanggal),
        sesudah: tampilkanNilai(normBaru, def.isTanggal),
      });
    }
  }
  return diffs;
}

export function gabungkanDaftarDenganDraf(
  daftarUtama: BerkasRecord[],
  drafMap: Record<string, DrafPerubahanItem>
): BerkasRecord[] {
  const entries = Object.values(drafMap);
  if (entries.length === 0) return daftarUtama;

  const tambahan: BerkasRecord[] = [];
  for (const item of entries) {
    if (item.aksi === 'TAMBAH' && item.berkasBaru) {
      tambahan.push(item.berkasBaru);
    }
  }
  tambahan.sort((a, b) => {
    const ta = drafMap[a.id]?.waktuDiubah || '';
    const tb = drafMap[b.id]?.waktuDiubah || '';
    return tb.localeCompare(ta);
  });

  const utamaDenganDraf = daftarUtama.map((b) => {
    const d = drafMap[b.id];
    if (!d) return b;
    if (d.aksi === 'UBAH' && d.berkasBaru) return d.berkasBaru;
    return b;
  });

  return [...tambahan, ...utamaDenganDraf];
}

export function terapkanDrafKeDaftarUtama(
  daftarUtama: BerkasRecord[],
  drafMap: Record<string, DrafPerubahanItem>
): {
  nextList: BerkasRecord[];
  upserts: { record: BerkasRecord; kunciLama?: string }[];
  deletes: BerkasRecord[];
  ringkasan: { ubah: number; tambah: number; hapus: number; total: number };
} {
  const upserts: { record: BerkasRecord; kunciLama?: string }[] = [];
  const deletes: BerkasRecord[] = [];
  let ubah = 0;
  let tambah = 0;
  let hapus = 0;

  const tambahList: BerkasRecord[] = [];
  for (const item of Object.values(drafMap)) {
    if (item.aksi === 'TAMBAH' && item.berkasBaru) {
      tambahList.push(item.berkasBaru);
      upserts.push({ record: item.berkasBaru });
      tambah += 1;
    }
  }

  const nextExisting: BerkasRecord[] = [];
  for (const b of daftarUtama) {
    const d = drafMap[b.id];
    if (!d) {
      nextExisting.push(b);
      continue;
    }
    if (d.aksi === 'HAPUS') {
      deletes.push(b);
      hapus += 1;
      continue;
    }
    if (d.aksi === 'UBAH' && d.berkasBaru) {
      nextExisting.push(d.berkasBaru);
      const kunciLama = `${b.noBerkas}/${b.tahun}`;
      const kunciBaru = `${d.berkasBaru.noBerkas}/${d.berkasBaru.tahun}`;
      upserts.push({
        record: d.berkasBaru,
        kunciLama: kunciLama !== kunciBaru ? kunciLama : undefined,
      });
      ubah += 1;
      continue;
    }
    nextExisting.push(b);
  }

  return {
    nextList: [...tambahList, ...nextExisting],
    upserts,
    deletes,
    ringkasan: {
      ubah,
      tambah,
      hapus,
      total: ubah + tambah + hapus,
    },
  };
}

function formatTanggalUntukSheets(iso: string | null | undefined): string {
  const s = String(iso || '').trim();
  if (!s) return '';
  if (adalahTanggalISOValid(s)) return isoKeDdMmYyyy(s);
  return s;
}

export function berkasKePayloadSheets(
  b: BerkasRecord,
  kunciLama?: string
): SheetsSyncRowPayload {
  const noBerkasGabung = b.noBerkasUkur || b.nonUkur || b.berkas;
  return {
    id: b.id,
    kunci: `${b.noBerkas}/${b.tahun}`,
    noBerkas: b.noBerkas,
    tahun: b.tahun,
    noBerkasGabung,
    noBerkasUkur: b.noBerkasUkur || '',
    nonUkur: b.nonUkur || '',
    nama: b.nama || '',
    desa: b.desa || '',
    kecamatan: b.kecamatan === '-' ? '' : b.kecamatan || '',
    permohonan: b.permohonan === '-' ? '' : b.permohonan || '',
    namaPU: b.namaPU || '',
    tglSPK: formatTanggalUntukSheets(b.tglSPKISO),
    tglSetorPU: formatTanggalUntukSheets(b.tglSetorPUISO),
    namaPG: b.namaPG || '',
    korsubTematik: formatTanggalUntukSheets(b.korsubTematikISO),
    korsubSurvei: formatTanggalUntukSheets(b.korsubSurveiISO),
    kasi: formatTanggalUntukSheets(b.kasiISO),
    posisi: b.posisiAsli || '',
    tanggalPosisi: formatTanggalUntukSheets(b.tanggalPosisiISO),
    keterangan: b.keterangan || '',
    kunciLama,
  };
}

export function buatTokenSinkronAcak(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';
  const bytes = new Uint8Array(32);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i++) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  let out = 'simon_';
  for (let i = 0; i < bytes.length; i++) {
    out += chars[bytes[i] % chars.length];
  }
  return out;
}

export function buatKodeAppsScriptBridge(token: string, sheetName = 'OPNAME'): string {
  const safeToken = (token || 'GANTI_DENGAN_TOKEN_RAHASIA_ANDA').replace(/'/g, "\\'");
  const safeSheet = (sheetName || 'OPNAME').replace(/'/g, "\\'");

  return `/**
 * SIMON SPP — Google Sheets OPNAME Real-Time Sync Bridge
 * Kantor Pertanahan Kabupaten Jombang
 *
 * Cara Pasang:
 * 1. Buka Google Sheets OPNAME Anda -> Ekstensi -> Apps Script
 * 2. Hapus kode lama, tempel seluruh kode ini, lalu Simpan (Ctrl+S)
 * 3. Klik Terapkan (Deploy) -> Deployment Baru -> Jenis: Aplikasi Web
 *    - Jalankan sebagai: Saya (Me)
 *    - Yang memiliki akses: Siapa saja (Anyone)
 * 4. Salin URL Aplikasi Web (https://script.google.com/macros/s/.../exec)
 *    lalu tempel di panel Koneksi Google Sheets pada SIMON SPP.
 */

const SYNC_TOKEN = '${safeToken}';
const DEFAULT_SHEET_NAME = '${safeSheet}';

function doGet() {
  return jsonOutput({
    ok: true,
    service: 'SIMON SPP Google Sheets Bridge',
    status: 'ready',
  });
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(25000);
  } catch (err) {
    return jsonOutput({ ok: false, message: 'Sheet sedang sibuk, silakan coba lagi.' });
  }

  try {
    const raw = (e && e.postData && e.postData.contents) ? e.postData.contents : '{}';
    const payload = JSON.parse(raw);

    if (!SYNC_TOKEN || payload.token !== SYNC_TOKEN) {
      return jsonOutput({ ok: false, message: 'Token sinkronisasi tidak cocok.' });
    }

    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const targetName = (payload.sheetName || DEFAULT_SHEET_NAME || 'OPNAME').trim();
    const sheet = cariSheetTarget_(ss, targetName);
    if (!sheet) {
      return jsonOutput({
        ok: false,
        message: 'Sheet "' + targetName + '" tidak ditemukan di Spreadsheet "' + ss.getName() + '".',
      });
    }

    const action = String(payload.action || '');

    if (action === 'ping') {
      const info = deteksiHeader_(sheet);
      const totalRows = Math.max(0, sheet.getLastRow() - info.headerRow);
      return jsonOutput({
        ok: true,
        spreadsheetName: ss.getName(),
        sheetName: sheet.getName(),
        headerRow: info.headerRow,
        totalRows: totalRows,
      });
    }

    if (action === 'pull_all') {
      const values = sheet.getDataRange().getDisplayValues();
      return jsonOutput({
        ok: true,
        spreadsheetName: ss.getName(),
        sheetName: sheet.getName(),
        totalRows: Math.max(0, values.length - 1),
        matrix: values,
      });
    }

    if (action === 'upsert_batch') {
      const result = prosesUpsertBatch_(sheet, payload.upserts || [], payload.deletes || []);
      return jsonOutput({
        ok: true,
        spreadsheetName: ss.getName(),
        sheetName: sheet.getName(),
        updated: result.updated,
        inserted: result.inserted,
        deleted: result.deleted,
        syncedAt: new Date().toISOString(),
      });
    }

    return jsonOutput({ ok: false, message: 'Aksi tidak dikenal: ' + action });
  } catch (err) {
    return jsonOutput({
      ok: false,
      message: err && err.message ? err.message : String(err),
    });
  } finally {
    lock.releaseLock();
  }
}

function jsonOutput(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(
    ContentService.MimeType.JSON
  );
}

function cariSheetTarget_(ss, targetName) {
  const exact = ss.getSheetByName(targetName);
  if (exact) return exact;
  const upper = targetName.toUpperCase();
  const sheets = ss.getSheets();
  for (let i = 0; i < sheets.length; i++) {
    if (sheets[i].getName().trim().toUpperCase() === upper) return sheets[i];
  }
  return sheets.length > 0 ? sheets[0] : null;
}

function normHeader_(val) {
  return String(val || '')
    .trim()
    .toUpperCase()
    .replace(/\\s+/g, ' ');
}

function deteksiHeader_(sheet) {
  const lastRow = sheet.getLastRow();
  const lastCol = Math.max(1, sheet.getLastColumn());
  const scanRows = Math.min(10, Math.max(1, lastRow));
  const topValues = sheet.getRange(1, 1, scanRows, lastCol).getDisplayValues();

  let headerRow = 1;
  let bestScore = -1;
  let bestCols = {};

  for (let r = 0; r < topValues.length; r++) {
    const row = topValues[r];
    const cols = petakanKolom_(row);
    let score = 0;
    if (cols.noBerkas || cols.noBerkasUkur || cols.berkas) score += 3;
    if (cols.nama) score += 2;
    if (cols.posisi) score += 2;
    if (cols.desa) score += 1;
    if (cols.kecamatan) score += 1;
    if (cols.tanggalPosisi) score += 1;
    if (score > bestScore) {
      bestScore = score;
      headerRow = r + 1;
      bestCols = cols;
    }
  }

  return { headerRow: headerRow, lastCol: lastCol, cols: bestCols };
}

function petakanKolom_(row) {
  const cols = {};
  for (let c = 0; c < row.length; c++) {
    const h = normHeader_(row[c]);
    if (!h) continue;
    const colNum = c + 1;
    if (!cols.noBerkasUkur && /NO\\.?\\s*BERKAS\\s*UKUR/.test(h)) cols.noBerkasUkur = colNum;
    else if (!cols.nonUkur && /NON\\s*UKUR/.test(h)) cols.nonUkur = colNum;
    else if (!cols.noBerkas && /^NO\\.?\\s*BERKAS/.test(h)) cols.noBerkas = colNum;
    else if (!cols.berkas && h === 'BERKAS') cols.berkas = colNum;
    else if (!cols.tahun && h === 'TAHUN') cols.tahun = colNum;
    else if (!cols.nama && /NAMA\\s*PEMOHON|^NAMA$/.test(h)) cols.nama = colNum;
    else if (!cols.desa && /DESA|KELURAHAN/.test(h)) cols.desa = colNum;
    else if (!cols.kecamatan && /KECAMATAN/.test(h)) cols.kecamatan = colNum;
    else if (!cols.permohonan && /PERMOHONAN/.test(h)) cols.permohonan = colNum;
    else if (!cols.namaPU && /NAMA\\s*PU|^PU$/.test(h)) cols.namaPU = colNum;
    else if (!cols.tglSPK && /SPK/.test(h)) cols.tglSPK = colNum;
    else if (!cols.tglSetorPU && /SETOR\\s*PU/.test(h)) cols.tglSetorPU = colNum;
    else if (!cols.namaPG && /NAMA\\s*PG|ENTRY\\s*SU/.test(h)) cols.namaPG = colNum;
    else if (!cols.korsubTematik && /TEMATIK/.test(h)) cols.korsubTematik = colNum;
    else if (!cols.korsubSurvei && /SURVEI|SURVEY/.test(h)) cols.korsubSurvei = colNum;
    else if (!cols.kasi && /^KASI$|TGL\\s*KASI/.test(h)) cols.kasi = colNum;
    else if (!cols.tanggalPosisi && /TANGGAL\\s*POSISI|TGL\\s*POSISI/.test(h)) cols.tanggalPosisi = colNum;
    else if (!cols.posisi && /^POSISI$|POSISI\\s*BERKAS/.test(h)) cols.posisi = colNum;
    else if (!cols.keterangan && /KETERANGAN|^KET$/.test(h)) cols.keterangan = colNum;
  }
  return cols;
}

function ekstrakKunciBaris_(rowVals, cols) {
  const rawUkur = cols.noBerkasUkur ? String(rowVals[cols.noBerkasUkur - 1] || '').trim() : '';
  const rawNon = cols.nonUkur ? String(rowVals[cols.nonUkur - 1] || '').trim() : '';
  const rawNo = cols.noBerkas ? String(rowVals[cols.noBerkas - 1] || '').trim() : '';
  const rawBerkas = cols.berkas ? String(rowVals[cols.berkas - 1] || '').trim() : '';
  const rawThn = cols.tahun ? String(rowVals[cols.tahun - 1] || '').trim() : '';
  const kandidat = rawUkur || rawNon || rawNo || rawBerkas;
  if (!kandidat) return '';
  if (kandidat.indexOf('/') !== -1) {
    const parts = kandidat.split('/');
    const noPart = parts[0].trim();
    const thnPart = (parts[1] || '').trim() || rawThn;
    return thnPart ? noPart + '/' + thnPart : noPart;
  }
  if (rawThn) return kandidat + '/' + rawThn;
  return kandidat;
}

function parseTanggalAtauTeks_(val) {
  const s = String(val || '').trim();
  if (!s) return '';
  const m = s.match(/^(\\d{1,2})\\/(\\d{1,2})\\/(\\d{4})$/);
  if (m) {
    return new Date(Number(m[3]), Number(m[2]) - 1, Number(m[1]));
  }
  return s;
}

function tulisBaris_(sheet, rowNum, cols, item, existingRowVals, existingFormulaVals) {
  const maxCol = Math.max(sheet.getLastColumn(), 15);
  const out = existingRowVals ? existingRowVals.slice() : new Array(maxCol).fill('');
  while (out.length < maxCol) out.push('');

  if (cols.noBerkasUkur) out[cols.noBerkasUkur - 1] = item.noBerkasUkur || '';
  if (cols.nonUkur) out[cols.nonUkur - 1] = item.nonUkur || '';
  if (cols.noBerkas) {
    out[cols.noBerkas - 1] = cols.tahun ? item.noBerkas : item.noBerkasGabung;
  }
  if (cols.berkas) {
    if (!existingRowVals || !cols.noBerkas) {
      out[cols.berkas - 1] = item.noBerkasGabung || '';
    } else {
      const existingBerkas = String(existingRowVals[cols.berkas - 1] || '').trim();
      const existingFormula = existingFormulaVals
        ? String(existingFormulaVals[cols.berkas - 1] || '').trim()
        : '';
      if (existingFormula) {
        out[cols.berkas - 1] = existingFormula;
      } else if (/^\\S+\\/\\S+$/.test(existingBerkas)) {
        out[cols.berkas - 1] = item.noBerkasGabung || '';
      }
    }
  }
  if (cols.tahun) out[cols.tahun - 1] = item.tahun || '';
  if (cols.nama) out[cols.nama - 1] = item.nama || '';
  if (cols.desa) out[cols.desa - 1] = item.desa || '';
  if (cols.kecamatan) out[cols.kecamatan - 1] = item.kecamatan || '';
  if (cols.permohonan) out[cols.permohonan - 1] = item.permohonan || '';
  if (cols.namaPU) out[cols.namaPU - 1] = item.namaPU || '';
  if (cols.tglSPK) out[cols.tglSPK - 1] = parseTanggalAtauTeks_(item.tglSPK);
  if (cols.tglSetorPU) out[cols.tglSetorPU - 1] = parseTanggalAtauTeks_(item.tglSetorPU);
  if (cols.namaPG) out[cols.namaPG - 1] = item.namaPG || '';
  if (cols.korsubTematik) out[cols.korsubTematik - 1] = parseTanggalAtauTeks_(item.korsubTematik);
  if (cols.korsubSurvei) out[cols.korsubSurvei - 1] = parseTanggalAtauTeks_(item.korsubSurvei);
  if (cols.kasi) out[cols.kasi - 1] = parseTanggalAtauTeks_(item.kasi);
  if (cols.posisi) out[cols.posisi - 1] = item.posisi || '';
  if (cols.tanggalPosisi) out[cols.tanggalPosisi - 1] = parseTanggalAtauTeks_(item.tanggalPosisi);
  if (cols.keterangan) out[cols.keterangan - 1] = item.keterangan || '';

  sheet.getRange(rowNum, 1, 1, out.length).setValues([out]);
}

function prosesUpsertBatch_(sheet, upserts, deletes) {
  const info = deteksiHeader_(sheet);
  const headerRow = info.headerRow;
  const cols = info.cols;
  const lastRow = sheet.getLastRow();
  const lastCol = Math.max(sheet.getLastColumn(), 15);

  const rowIndexByKey = {};
  const dataRange = lastRow > headerRow ? sheet.getRange(headerRow + 1, 1, lastRow - headerRow, lastCol) : null;
  const rawValues = dataRange ? dataRange.getValues() : [];
  const displayValues = dataRange ? dataRange.getDisplayValues() : [];
  const formulaValues = dataRange ? dataRange.getFormulas() : [];

  for (let i = 0; i < displayValues.length; i++) {
    const k = ekstrakKunciBaris_(displayValues[i], cols);
    if (k) {
      // Jika ada duplikat di sheet, gunakan kemunculan terakhir (terbaru)
      rowIndexByKey[k] = i;
    }
  }

  let updated = 0;
  let inserted = 0;
  let deleted = 0;

  for (let i = 0; i < upserts.length; i++) {
    const item = upserts[i];
    const lookupKey = item.kunciLama || item.kunci;
    const foundIdx =
      lookupKey && Object.prototype.hasOwnProperty.call(rowIndexByKey, lookupKey)
        ? rowIndexByKey[lookupKey]
        : Object.prototype.hasOwnProperty.call(rowIndexByKey, item.kunci)
        ? rowIndexByKey[item.kunci]
        : -1;

    if (foundIdx >= 0) {
      const targetRowNum = headerRow + 1 + foundIdx;
      tulisBaris_(sheet, targetRowNum, cols, item, rawValues[foundIdx], formulaValues[foundIdx]);
      updated += 1;
    } else {
      const appendRowNum = sheet.getLastRow() + 1;
      tulisBaris_(sheet, appendRowNum, cols, item, null, null);
      inserted += 1;
    }
  }

  // Hapus dari bawah ke atas agar indeks baris tidak bergeser
  if (deletes && deletes.length > 0) {
    const rowsToDelete = [];
    for (let i = 0; i < deletes.length; i++) {
      const k = deletes[i].kunci;
      if (k && Object.prototype.hasOwnProperty.call(rowIndexByKey, k)) {
        rowsToDelete.push(headerRow + 1 + rowIndexByKey[k]);
      }
    }
    rowsToDelete.sort(function (a, b) {
      return b - a;
    });
    const seen = {};
    for (let i = 0; i < rowsToDelete.length; i++) {
      const r = rowsToDelete[i];
      if (!seen[r]) {
        seen[r] = true;
        sheet.deleteRow(r);
        deleted += 1;
      }
    }
  }

  return { updated: updated, inserted: inserted, deleted: deleted };
}
`;
}
