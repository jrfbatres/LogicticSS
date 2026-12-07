/**
 * Importador de catálogos oficiales SAT (IVA / IPRIMA) y Arancel SAC (DAI).
 *
 * Soporta:
 *  - CSV (nativo vía `csv-parser`, incluido en el proyecto)
 *  - Excel (.xlsx / .xls vía librería opcional `xlsx` cuando esté instalada)
 *  - PDF (vía librería opcional `pdf-parse` + parser tabular configurable)
 *
 * Reglas de seguridad:
 *  - Valida cada fila antes de persistir (nunca inserta valores <= 0 ni fechas inválidas).
 *  - Soporta `dryRun: true` para auditoría previa sin escribir en BD.
 *  - Registra `source_document`, `agreement_number`, `fiscal_year` y `validation_status`.
 */

const fs = require('fs');
const path = require('path');
const csvParser = require('csv-parser');
const decimal = require('./decimal');
const { VALIDATION_STATUS } = require('./types');

const SUPPORTED_TARGETS = new Set([
  'gt_sat_iva_values',
  'gt_sat_iprima_values',
  'gt_customs_tariffs'
]);

function normalizeKey(k) {
  return String(k || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_');
}

function normalizeRowKeys(row) {
  const out = {};
  for (const [k, v] of Object.entries(row || {})) {
    out[normalizeKey(k)] = typeof v === 'string' ? v.trim() : v;
  }
  return out;
}

function parseOptionalInt(val) {
  if (val === null || val === undefined || val === '') return null;
  const n = Number(String(val).replace(/,/g, ''));
  return Number.isInteger(n) ? n : null;
}

function parseOptionalMoney(val) {
  if (val === null || val === undefined || val === '') return null;
  const cleaned = String(val).replace(/[Q$,\s]/g, '');
  if (cleaned === '') return null;
  const n = Number(cleaned);
  return Number.isFinite(n) ? decimal.roundHalfUp(n, 2) : null;
}

/**
 * Lee un archivo CSV y devuelve filas crudas.
 * @param {string} filePath
 * @returns {Promise<Array<Object>>}
 */
function parseCsvFile(filePath) {
  return new Promise((resolve, reject) => {
    const rows = [];
    fs.createReadStream(filePath)
      .pipe(csvParser())
      .on('data', (row) => rows.push(row))
      .on('end', () => resolve(rows))
      .on('error', reject);
  });
}

/**
 * Lee un archivo Excel (.xlsx/.xls). Requiere paquete opcional `xlsx`.
 * @param {string} filePath
 * @param {string} [sheetName]
 */
function parseExcelFile(filePath, sheetName) {
  let XLSX;
  try {
    XLSX = require('xlsx');
  } catch {
    throw new Error(
      'Para importar archivos Excel (.xlsx/.xls) instale la dependencia opcional "xlsx" (npm install xlsx) o exporte la hoja oficial como CSV.'
    );
  }
  const wb = XLSX.readFile(filePath);
  const targetSheet = sheetName || wb.SheetNames[0];
  if (!targetSheet || !wb.Sheets[targetSheet]) {
    throw new Error(`Hoja de Excel no encontrada: ${targetSheet}`);
  }
  return XLSX.utils.sheet_to_json(wb.Sheets[targetSheet], { defval: '' });
}

/**
 * Lee un archivo PDF oficial de la SAT y extrae filas estructuradas mediante
 * un parser de líneas configurable (`options.pdfLineParser`).
 * Requiere paquete opcional `pdf-parse`.
 * @param {string} filePath
 * @param {{ pdfLineParser?: (text: string) => Array<Object> }} options
 */
async function parsePdfFile(filePath, options = {}) {
  let pdfParse;
  try {
    pdfParse = require('pdf-parse');
  } catch {
    throw new Error(
      'Para importar archivos PDF directamente instale la dependencia opcional "pdf-parse" (npm install pdf-parse) o convierta la tabla oficial SAT a CSV.'
    );
  }
  const buffer = fs.readFileSync(filePath);
  const parsed = await pdfParse(buffer);
  if (typeof options.pdfLineParser === 'function') {
    return options.pdfLineParser(parsed.text || '');
  }
  // Parser genérico por líneas separadas por tabulador o pipe (|)
  const lines = String(parsed.text || '').split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  if (lines.length < 2) return [];
  const sep = lines[0].includes('|') ? '|' : '\t';
  const headers = lines[0].split(sep).map((h) => h.trim());
  return lines.slice(1).map((line) => {
    const cols = line.split(sep).map((c) => c.trim());
    const obj = {};
    headers.forEach((h, i) => { obj[h] = cols[i] ?? ''; });
    return obj;
  });
}

/**
 * Valida y normaliza una fila para `gt_sat_iva_values` o `gt_sat_iprima_values`.
 */
function normalizeSatRow(rawRow, meta, rowIndex) {
  const r = normalizeRowKeys(rawRow);
  const brand = r.brand || r.marca;
  const line = r.line || r.linea || r.modelo;
  const modelYear = parseOptionalInt(r.model_year || r.anio_modelo || r.ano_modelo || r.anio || r.year);
  const taxableValueGtq = parseOptionalMoney(
    r.taxable_value_gtq || r.valor_imponible_gtq || r.valor_imponible || r.valor
  );

  const errors = [];
  if (!brand) errors.push(`Fila ${rowIndex}: falta marca (brand/marca).`);
  if (!line) errors.push(`Fila ${rowIndex}: falta línea (line/linea).`);
  if (!modelYear || modelYear < 1900 || modelYear > 2100) {
    errors.push(`Fila ${rowIndex}: año modelo inválido (${r.model_year || r.anio_modelo}).`);
  }
  if (taxableValueGtq === null || taxableValueGtq <= 0) {
    errors.push(`Fila ${rowIndex}: valor imponible GTQ debe ser mayor a cero.`);
  }

  if (errors.length > 0) {
    return { valid: false, errors, record: null };
  }

  return {
    valid: true,
    errors: [],
    record: {
      fiscal_year: parseOptionalInt(r.fiscal_year || r.anio_fiscal) || meta.fiscalYear,
      agreement_number: r.agreement_number || r.acuerdo || meta.agreementNumber || null,
      brand: String(brand).trim(),
      line: String(line).trim(),
      model_year: modelYear,
      vehicle_type: r.vehicle_type || r.tipo || null,
      vehicle_class: r.vehicle_class || r.clase || null,
      passengers: parseOptionalInt(r.passengers || r.pasajeros || r.asientos),
      doors: parseOptionalInt(r.doors || r.puertas),
      engine_cc: parseOptionalInt(r.engine_cc || r.cc || r.cilindrada),
      cylinders: parseOptionalInt(r.cylinders || r.cilindros),
      fuel_type: r.fuel_type || r.combustible || null,
      traction: r.traction || r.traccion || null,
      taxable_value_gtq: taxableValueGtq,
      effective_from: r.effective_from || meta.effectiveFrom,
      effective_to: r.effective_to || meta.effectiveTo || null,
      source_document: meta.sourceDocument,
      validation_status: meta.validationStatus || VALIDATION_STATUS.VALIDATED_OFFICIAL
    }
  };
}

/**
 * Valida y normaliza una fila para `gt_customs_tariffs` (SAC).
 */
function normalizeTariffRow(rawRow, meta, rowIndex) {
  const r = normalizeRowKeys(rawRow);
  const sacCode = r.sac_code || r.inciso_sac || r.codigo_sac || r.partida;
  const description = r.description || r.descripcion;
  const daiRaw = r.dai_rate_percent ?? r.dai ?? r.tarifa_dai;
  const daiRate = daiRaw === '' || daiRaw === null || daiRaw === undefined
    ? null
    : decimal.roundHalfUp(Number(String(daiRaw).replace('%', '').trim()), 4);

  const errors = [];
  if (!sacCode) errors.push(`Fila ${rowIndex}: falta código arancelario SAC.`);
  if (!description) errors.push(`Fila ${rowIndex}: falta descripción arancelaria.`);
  if (daiRate !== null && (!Number.isFinite(daiRate) || daiRate < 0 || daiRate > 100)) {
    errors.push(`Fila ${rowIndex}: porcentaje DAI fuera de rango (0..100).`);
  }

  if (errors.length > 0) {
    return { valid: false, errors, record: null };
  }

  return {
    valid: true,
    errors: [],
    record: {
      sac_code: String(sacCode).trim(),
      description: String(description).trim(),
      vehicle_category_code: r.vehicle_category_code || r.categoria || null,
      origin_country: r.origin_country || r.pais_origen || null,
      trade_agreement: r.trade_agreement || r.tratado || 'NMF',
      dai_rate_percent: daiRate,
      legal_basis: r.legal_basis || meta.legalBasis || 'Arancel Centroamericano de Importación (SAC)',
      official_source: r.official_source || meta.sourceDocument,
      effective_from: r.effective_from || meta.effectiveFrom,
      effective_to: r.effective_to || meta.effectiveTo || null,
      validation_status: meta.validationStatus || VALIDATION_STATUS.VALIDATED_OFFICIAL
    }
  };
}

/**
 * Importa un catálogo oficial (CSV, Excel o PDF) hacia la tabla destino.
 *
 * @param {{
 *   filePath: string,
 *   targetTable: 'gt_sat_iva_values'|'gt_sat_iprima_values'|'gt_customs_tariffs',
 *   fiscalYear?: number,
 *   agreementNumber?: string,
 *   effectiveFrom: string,
 *   effectiveTo?: string|null,
 *   sourceDocument: string,
 *   validationStatus?: string,
 *   sheetName?: string,
 *   pdfLineParser?: (text: string) => Array<Object>,
 *   dryRun?: boolean,
 *   pool?: import('pg').Pool
 * }} options
 */
async function importOfficialCatalog(options) {
  const { filePath, targetTable, effectiveFrom, sourceDocument, dryRun = false, pool } = options || {};
  if (!SUPPORTED_TARGETS.has(targetTable)) {
    throw new Error(`Tabla destino no soportada: ${targetTable}`);
  }
  if (!filePath || !fs.existsSync(filePath)) {
    throw new Error(`Archivo de catálogo no encontrado: ${filePath}`);
  }
  if (!effectiveFrom || !/^\d{4}-\d{2}-\d{2}$/.test(effectiveFrom)) {
    throw new Error('Se requiere effectiveFrom en formato YYYY-MM-DD.');
  }
  if (!sourceDocument) {
    throw new Error('Se requiere sourceDocument identificando la fuente oficial.');
  }

  const ext = path.extname(filePath).toLowerCase();
  let rawRows;
  if (ext === '.csv') {
    rawRows = await parseCsvFile(filePath);
  } else if (ext === '.xlsx' || ext === '.xls') {
    rawRows = parseExcelFile(filePath, options.sheetName);
  } else if (ext === '.pdf') {
    rawRows = await parsePdfFile(filePath, options);
  } else {
    throw new Error(`Formato de archivo no soportado (${ext}). Use .csv, .xlsx, .xls o .pdf.`);
  }

  const validRecords = [];
  const errors = [];

  rawRows.forEach((row, i) => {
    const res = targetTable === 'gt_customs_tariffs'
      ? normalizeTariffRow(row, options, i + 2)
      : normalizeSatRow(row, options, i + 2);
    if (res.valid) {
      validRecords.push(res.record);
    } else {
      errors.push(...res.errors);
    }
  });

  if (dryRun) {
    return {
      dryRun: true,
      targetTable,
      format: ext,
      totalRowsRead: rawRows.length,
      validCount: validRecords.length,
      errorCount: errors.length,
      errors,
      sampleRecords: validRecords.slice(0, 5),
      insertedCount: 0
    };
  }

  if (!pool) {
    throw new Error('Se requiere `pool` de PostgreSQL cuando dryRun = false.');
  }

  const client = await pool.connect();
  let insertedCount = 0;
  try {
    await client.query('BEGIN');
    await client.query('SET LOCAL search_path TO "LogicticSS"');

    for (const rec of validRecords) {
      if (targetTable === 'gt_customs_tariffs') {
        await client.query(`
          INSERT INTO gt_customs_tariffs
            (sac_code, description, vehicle_category_code, origin_country, trade_agreement,
             dai_rate_percent, legal_basis, official_source, effective_from, effective_to, validation_status)
          VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)
          ON CONFLICT (sac_code, origin_country, trade_agreement, effective_from)
          DO UPDATE SET
            description = EXCLUDED.description,
            dai_rate_percent = EXCLUDED.dai_rate_percent,
            effective_to = EXCLUDED.effective_to,
            validation_status = EXCLUDED.validation_status,
            updated_at = NOW()
        `, [
          rec.sac_code, rec.description, rec.vehicle_category_code, rec.origin_country,
          rec.trade_agreement, rec.dai_rate_percent, rec.legal_basis, rec.official_source,
          rec.effective_from, rec.effective_to, rec.validation_status
        ]);
      } else {
        await client.query(`
          INSERT INTO ${targetTable}
            (fiscal_year, agreement_number, brand, line, model_year, vehicle_type, vehicle_class,
             passengers, doors, engine_cc, cylinders, fuel_type, traction, taxable_value_gtq,
             effective_from, effective_to, source_document, validation_status)
          VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18)
        `, [
          rec.fiscal_year, rec.agreement_number, rec.brand, rec.line, rec.model_year,
          rec.vehicle_type, rec.vehicle_class, rec.passengers, rec.doors, rec.engine_cc,
          rec.cylinders, rec.fuel_type, rec.traction, rec.taxable_value_gtq,
          rec.effective_from, rec.effective_to, rec.source_document, rec.validation_status
        ]);
      }
      insertedCount++;
    }

    await client.query('COMMIT');
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }

  return {
    dryRun: false,
    targetTable,
    format: ext,
    totalRowsRead: rawRows.length,
    validCount: validRecords.length,
    errorCount: errors.length,
    errors,
    insertedCount
  };
}

module.exports = {
  importOfficialCatalog,
  parseCsvFile,
  parseExcelFile,
  parsePdfFile,
  normalizeSatRow,
  normalizeTariffRow
};
