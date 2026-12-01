/**
 * SIMON SPP — Google Sheets OPNAME Real-Time Sync Bridge
 * Kantor Pertanahan Kabupaten Jombang
 *
 * Cara Pasang:
 * 1. Buka Google Sheets OPNAME Anda -> Ekstensi -> Apps Script
 * 2. Hapus kode lama, tempel seluruh kode ini, ganti SYNC_TOKEN dengan token rahasia Anda, lalu Simpan (Ctrl+S)
 * 3. Klik Terapkan (Deploy) -> Deployment Baru -> Jenis: Aplikasi Web
 *    - Jalankan sebagai: Saya (Me)
 *    - Yang memiliki akses: Siapa saja (Anyone)
 * 4. Salin URL Aplikasi Web (https://script.google.com/macros/s/.../exec)
 *    lalu tempel di modal Verifikasi -> Tab "Koneksi Real-Time Google Sheets" pada SIMON SPP.
 */

const SYNC_TOKEN = 'GANTI_DENGAN_TOKEN_RAHASIA_ANDA';
const DEFAULT_SHEET_NAME = 'OPNAME';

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
    const raw = e && e.postData && e.postData.contents ? e.postData.contents : '{}';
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
    .replace(/\s+/g, ' ');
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
    if (!cols.noBerkasUkur && /NO\.?\s*BERKAS\s*UKUR/.test(h)) cols.noBerkasUkur = colNum;
    else if (!cols.nonUkur && /NON\s*UKUR/.test(h)) cols.nonUkur = colNum;
    else if (!cols.noBerkas && /^NO\.?\s*BERKAS/.test(h)) cols.noBerkas = colNum;
    else if (!cols.berkas && h === 'BERKAS') cols.berkas = colNum;
    else if (!cols.tahun && h === 'TAHUN') cols.tahun = colNum;
    else if (!cols.nama && /NAMA\s*PEMOHON|^NAMA$/.test(h)) cols.nama = colNum;
    else if (!cols.desa && /DESA|KELURAHAN/.test(h)) cols.desa = colNum;
    else if (!cols.kecamatan && /KECAMATAN/.test(h)) cols.kecamatan = colNum;
    else if (!cols.permohonan && /PERMOHONAN/.test(h)) cols.permohonan = colNum;
    else if (!cols.namaPU && /NAMA\s*PU|^PU$/.test(h)) cols.namaPU = colNum;
    else if (!cols.tglSPK && /SPK/.test(h)) cols.tglSPK = colNum;
    else if (!cols.tglSetorPU && /SETOR\s*PU/.test(h)) cols.tglSetorPU = colNum;
    else if (!cols.namaPG && /NAMA\s*PG|ENTRY\s*SU/.test(h)) cols.namaPG = colNum;
    else if (!cols.korsubTematik && /TEMATIK/.test(h)) cols.korsubTematik = colNum;
    else if (!cols.korsubSurvei && /SURVEI|SURVEY/.test(h)) cols.korsubSurvei = colNum;
    else if (!cols.kasi && /^KASI$|TGL\s*KASI/.test(h)) cols.kasi = colNum;
    else if (!cols.tanggalPosisi && /TANGGAL\s*POSISI|TGL\s*POSISI/.test(h)) cols.tanggalPosisi = colNum;
    else if (!cols.posisi && /^POSISI$|POSISI\s*BERKAS/.test(h)) cols.posisi = colNum;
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
  const m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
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
      } else if (/^\S+\/\S+$/.test(existingBerkas)) {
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
