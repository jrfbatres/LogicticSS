/**
 * Motor de Cálculo Tributario para Internación Definitiva de Vehículos en Guatemala.
 *
 * Módulo completamente independiente y desacoplado de interfaces gráficas, rutas
 * y del motor tributario de El Salvador.
 *
 * Principios obligatorios:
 *  - Cero tasas tributarias incrustadas en código: todas provienen de gt_tax_rules
 *    y gt_customs_tariffs (versionadas y con vigencia).
 *  - Aritmética decimal exacta (BigInt escala 10^8) con redondeo HALF_UP a 2 decimales.
 *  - Nunca usar reglas vencidas.
 *  - Nunca sustituir valores desconocidos (SAT, DAI, tipo de cambio, CIF) por cero.
 *  - Nunca inventar valores SAT.
 *  - Nunca sumar el costo de adquisición del vehículo al total de internación.
 */

const decimal = require('./decimal');
const {
  VALIDATION_STATUS,
  CALCULATION_STATUS,
  TAX_BASE_SOURCE,
  EXCHANGE_RATE_TYPES
} = require('./types');

function normalizeText(val) {
  if (val === null || val === undefined) return '';
  return String(val)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toUpperCase();
}

function getEffectiveImportDate(input) {
  if (input && input.importDate && /^\d{4}-\d{2}-\d{2}$/.test(String(input.importDate).trim())) {
    return String(input.importDate).trim();
  }
  return new Date().toISOString().slice(0, 10);
}

function isFiniteNonNegative(v) {
  return typeof v === 'number' && Number.isFinite(v) && v >= 0;
}

function isFinitePositive(v) {
  return typeof v === 'number' && Number.isFinite(v) && v > 0;
}

/**
 * 16. validateImportData()
 * Valida datos de entrada, valores negativos, coherencia documental y completitud.
 * @param {import('./types').GtVehicleImportInput} input
 */
function validateImportData(input) {
  const errors = [];
  const warnings = [];
  const pendingValidations = [];

  if (!input || typeof input !== 'object') {
    return {
      valid: false,
      errors: ['El objeto de entrada es obligatorio.'],
      warnings,
      pendingValidations
    };
  }

  // Validación de valores numéricos negativos
  const nonNegativeFields = [
    ['fobUsd', 'Valor FOB (USD)'],
    ['freightUsd', 'Flete (USD)'],
    ['insuranceUsd', 'Seguro (USD)'],
    ['passengers', 'Número de pasajeros'],
    ['doors', 'Número de puertas'],
    ['engineCC', 'Cilindrada (cc)'],
    ['cylinders', 'Número de cilindros'],
    ['loadCapacityTons', 'Capacidad de carga (toneladas)'],
    ['weightKg', 'Peso (kg)']
  ];
  for (const [key, label] of nonNegativeFields) {
    if (input[key] !== null && input[key] !== undefined && input[key] !== '') {
      const n = Number(input[key]);
      if (!Number.isFinite(n) || n < 0) {
        errors.push(`${label} no puede ser negativo ni inválido (${input[key]}).`);
      }
    }
  }

  // Tipos de cambio positivos si fueron provistos
  if (input.officialExchangeRate !== null && input.officialExchangeRate !== undefined) {
    if (!isFinitePositive(Number(input.officialExchangeRate))) {
      errors.push(`Tipo de cambio oficial debe ser mayor a cero (${input.officialExchangeRate}).`);
    }
  }
  if (input.commercialExchangeRate !== null && input.commercialExchangeRate !== undefined) {
    if (!isFinitePositive(Number(input.commercialExchangeRate))) {
      errors.push(`Tipo de cambio comercial debe ser mayor a cero (${input.commercialExchangeRate}).`);
    }
  }

  // Fecha de importación
  if (input.importDate && !/^\d{4}-\d{2}-\d{2}$/.test(String(input.importDate).trim())) {
    errors.push(`Fecha de importación inválida (se requiere formato YYYY-MM-DD): ${input.importDate}`);
  } else if (!input.importDate) {
    warnings.push('No se especificó fecha de importación; se utilizará la fecha actual del sistema.');
  }

  // Año modelo
  if (input.modelYear !== null && input.modelYear !== undefined) {
    const yr = Number(input.modelYear);
    if (!Number.isInteger(yr) || yr < 1900 || yr > 2100) {
      errors.push(`Año modelo fuera de rango válido: ${input.modelYear}`);
    }
  } else {
    warnings.push('Año modelo no proporcionado; necesario para ubicar tabla de valores SAT y reglas de antigüedad.');
    pendingValidations.push('Confirmar año modelo del vehículo (verificado contra VIN, Art. 108 Decreto 10-2012).');
  }

  // VIN
  if (input.vin) {
    const cleanVin = String(input.vin).trim().toUpperCase();
    if (cleanVin.length !== 17) {
      warnings.push(`El VIN proporcionado (${cleanVin}) no tiene 17 caracteres estándar ISO 3779.`);
    }
  } else {
    warnings.push('VIN no proporcionado; la SAT valida año modelo y características técnicas mediante el VIN.');
  }

  // Gastos adicionales negativos
  if (Array.isArray(input.additionalExpenses)) {
    input.additionalExpenses.forEach((exp, idx) => {
      if (!exp || typeof exp !== 'object') {
        errors.push(`Gasto adicional en posición ${idx} es inválido.`);
        return;
      }
      if (exp.unitPrice === undefined || !isFiniteNonNegative(Number(exp.unitPrice))) {
        errors.push(`Gasto adicional "${exp.concept || idx}" tiene precio unitario negativo o inválido.`);
      }
      if (exp.quantity !== undefined && !isFiniteNonNegative(Number(exp.quantity))) {
        errors.push(`Gasto adicional "${exp.concept || idx}" tiene cantidad negativa o inválida.`);
      }
    });
  }

  // Overrides negativos
  if (input.overrides && typeof input.overrides === 'object') {
    const ovFields = [
      'ivaBaseGtq',
      'iprimaBaseGtq',
      'daiRatePercent',
      'daiAmountGtq',
      'operatingFeesTotalGtq',
      'professionalFeesTotalGtq'
    ];
    for (const f of ovFields) {
      if (input.overrides[f] !== undefined && input.overrides[f] !== null) {
        if (!isFiniteNonNegative(Number(input.overrides[f]))) {
          errors.push(`Override "${f}" no puede ser negativo ni inválido.`);
        }
      }
    }
  }

  // Validaciones documentales (no bloquean el cálculo, generan advertencias)
  if (input.hasPropertyTitle === false) {
    warnings.push('No se dispone de título de propiedad original; requisito crítico para internación y registro fiscal.');
  }
  if (normalizeText(input.titleType) === 'SALVAGE') {
    warnings.push('Vehículo con título SALVAGE: verificar restricciones vigentes de importación y requisitos del formulario IPRIMA Salvage.');
  }
  if (input.hasOriginalInvoice === false || input.hasBankProof === false) {
    warnings.push('Sin factura original verificable y comprobante bancario, la SAT aplica obligatoriamente la Tabla de Valores Imponibles (Art. 55 Decreto 27-92 y Art. 113 Decreto 10-2012).');
  }
  if (!input.sacCode) {
    pendingValidations.push('Código arancelario SAC de 10 dígitos no proporcionado; indispensable para confirmar tarifa exacta del DAI.');
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
    pendingValidations
  };
}

/**
 * 1. classifyVehicle()
 * Determina la clasificación tributaria del vehículo con base en el catálogo
 * `gt_vehicle_categories` ordenado por prioridad normativa.
 * @param {import('./types').GtVehicleImportInput} input
 * @param {Object} repository
 */
async function classifyVehicle(input, repository) {
  const categories = await repository.getVehicleCategories();
  const fuel = normalizeText(input.fuelType);
  const vType = normalizeText(input.vehicleType);
  const vClass = normalizeText(input.vehicleClass);
  const traction = normalizeText(input.traction);
  const passengers = input.passengers !== undefined && input.passengers !== null ? Number(input.passengers) : null;
  const loadTons = input.loadCapacityTons !== undefined && input.loadCapacityTons !== null ? Number(input.loadCapacityTons) : null;
  const twoRange = Boolean(input.twoRangeTransferCase);

  for (const cat of categories) {
    const criteria = cat.matching_criteria || {};

    // 1) Combustible (Eléctrico / Híbrido tienen prioridad normativa)
    if (Array.isArray(criteria.fuel_types) && criteria.fuel_types.length > 0) {
      if (fuel && criteria.fuel_types.map(normalizeText).includes(fuel)) {
        return {
          code: cat.code,
          name: cat.name,
          description: cat.description,
          defaultSacChapter: cat.default_sac_chapter,
          legalBasis: cat.legal_basis,
          officialSource: cat.official_source,
          validationStatus: cat.validation_status,
          matchedBy: `fuelType=${input.fuelType}`
        };
      }
      continue;
    }

    // 2) 4x4 con caja de transferencia de dos rangos (Art. 114 Decreto 10-2012 -> 15%)
    if (criteria.two_range_transfer_case === true) {
      const tractionMatches = !Array.isArray(criteria.traction)
        || criteria.traction.map(normalizeText).includes(traction);
      if (twoRange && tractionMatches) {
        return {
          code: cat.code,
          name: cat.name,
          description: cat.description,
          defaultSacChapter: cat.default_sac_chapter,
          legalBasis: cat.legal_basis,
          officialSource: cat.official_source,
          validationStatus: cat.validation_status,
          matchedBy: `traction=${input.traction}, twoRangeTransferCase=true`
        };
      }
      continue;
    }

    // 3) Capacidad de pasajeros (Autobús 10+ o Vehículo 6-9)
    if (criteria.passengers_min !== undefined && !criteria.vehicle_types) {
      const minOk = passengers !== null && passengers >= Number(criteria.passengers_min);
      const maxOk = criteria.passengers_max === undefined || (passengers !== null && passengers <= Number(criteria.passengers_max));
      if (minOk && maxOk) {
        return {
          code: cat.code,
          name: cat.name,
          description: cat.description,
          defaultSacChapter: cat.default_sac_chapter,
          legalBasis: cat.legal_basis,
          officialSource: cat.official_source,
          validationStatus: cat.validation_status,
          matchedBy: `passengers=${passengers}`
        };
      }
      continue;
    }

    // 4) Tipos de vehículo (con opcional filtro de carga o pasajeros)
    if (Array.isArray(criteria.vehicle_types) && criteria.vehicle_types.length > 0) {
      const allowedTypes = criteria.vehicle_types.map(normalizeText);
      const typeMatched = (vType && allowedTypes.includes(vType)) || (vClass && allowedTypes.includes(vClass));
      const busByPassengers = cat.code === 'AUTOBUS_10_MAS' && passengers !== null && passengers >= 10;

      if (!typeMatched && !busByPassengers) continue;

      if (criteria.load_capacity_tons_gt !== undefined) {
        if (loadTons !== null && loadTons <= Number(criteria.load_capacity_tons_gt)) continue;
      }
      if (criteria.load_capacity_tons_lte !== undefined) {
        if (loadTons !== null && loadTons > Number(criteria.load_capacity_tons_lte)) continue;
      }
      if (criteria.passengers_min !== undefined && !busByPassengers) {
        if (passengers !== null && passengers < Number(criteria.passengers_min)) continue;
      }
      if (criteria.passengers_max !== undefined) {
        if (passengers !== null && passengers > Number(criteria.passengers_max)) continue;
      }

      return {
        code: cat.code,
        name: cat.name,
        description: cat.description,
        defaultSacChapter: cat.default_sac_chapter,
        legalBasis: cat.legal_basis,
        officialSource: cat.official_source,
        validationStatus: cat.validation_status,
        matchedBy: busByPassengers ? `passengers=${passengers}` : `vehicleType=${input.vehicleType || input.vehicleClass}`
      };
    }
  }

  return null;
}

/**
 * Evalúa si las condiciones JSONB de una regla tributaria se cumplen para el vehículo.
 */
function evaluateRuleConditions(conditions, input, importDate) {
  if (!conditions || typeof conditions !== 'object' || Object.keys(conditions).length === 0) {
    return { matched: true, reasons: [] };
  }
  const reasons = [];
  const importYear = Number(String(importDate).slice(0, 4));

  if (conditions.max_age_years !== undefined) {
    if (!input.modelYear) {
      return { matched: false, reasons: ['Año modelo requerido para verificar límite de antigüedad.'] };
    }
    const age = importYear - Number(input.modelYear);
    if (age > Number(conditions.max_age_years)) {
      return { matched: false, reasons: [`Antigüedad (${age} años) excede el máximo de ${conditions.max_age_years} años.`] };
    }
  }

  if (Array.isArray(conditions.disallowed_title_types) && conditions.disallowed_title_types.length > 0) {
    const titleNorm = normalizeText(input.titleType);
    if (titleNorm && conditions.disallowed_title_types.map(normalizeText).includes(titleNorm)) {
      return { matched: false, reasons: [`Título "${input.titleType}" excluido del beneficio fiscal.`] };
    }
  }

  if (conditions.requires_mem_resolution === true && !input.hasMemExemptionResolution) {
    return { matched: false, reasons: ['Requiere resolución de exoneración emitida por el MEM (Decreto 40-2022).'] };
  }

  if (Array.isArray(conditions.conditions_allowed) && conditions.conditions_allowed.length > 0) {
    const condNorm = normalizeText(input.condition);
    if (!condNorm || !conditions.conditions_allowed.map(normalizeText).includes(condNorm)) {
      return { matched: false, reasons: [`Condición "${input.condition}" no cumple regla.`] };
    }
  }

  return { matched: true, reasons };
}

/**
 * 2. getApplicableTaxRules()
 * Obtiene únicamente reglas vigentes en `importDate` y evalúa prioridad + condiciones.
 * @param {Object|null} classification
 * @param {import('./types').GtVehicleImportInput} input
 * @param {Object} repository
 */
async function getApplicableTaxRules(classification, input, repository) {
  const importDate = getEffectiveImportDate(input);
  const allRules = await repository.getActiveTaxRules(importDate);
  const categoryCode = classification ? classification.code : null;

  const pickBestRule = (taxType) => {
    const candidates = allRules.filter((r) => {
      if (r.tax_type !== taxType) return false;
      if (r.vehicle_category_code !== null && r.vehicle_category_code !== categoryCode) return false;
      const evalRes = evaluateRuleConditions(r.conditions, input, importDate);
      return evalRes.matched;
    });
    // Preferir regla específica de categoría sobre regla general (NULL), respetando prioridad
    candidates.sort((a, b) => {
      const pDiff = (a.priority ?? 100) - (b.priority ?? 100);
      if (pDiff !== 0) return pDiff;
      const specA = a.vehicle_category_code ? 0 : 1;
      const specB = b.vehicle_category_code ? 0 : 1;
      if (specA !== specB) return specA - specB;
      return (b.version ?? 1) - (a.version ?? 1);
    });
    return candidates[0] || null;
  };

  const ivaRule = pickBestRule('IVA');
  const iprimaRule = categoryCode ? pickBestRule('IPRIMA') : null;
  const otherRules = allRules.filter((r) => {
    if (r.tax_type !== 'OTHER') return false;
    if (r.vehicle_category_code !== null && r.vehicle_category_code !== categoryCode) return false;
    return evaluateRuleConditions(r.conditions, input, importDate).matched;
  });

  return {
    importDate,
    ivaRule,
    iprimaRule,
    otherRules
  };
}

/**
 * Lógica común de búsqueda en tablas SAT (IVA o IPRIMA) con criterios exactos y
 * subsidiarios conforme normativa aduanera guatemalteca. Nunca inventa valores.
 */
async function lookupSatTable(tableName, input, repository, exactSource, subsidiarySource) {
  if (!input.brand) {
    return {
      found: false,
      valueGtq: null,
      matchType: null,
      source: TAX_BASE_SOURCE.UNKNOWN_PENDING,
      record: null,
      warning: `Marca no proporcionada; no se puede consultar ${tableName}.`
    };
  }

  const importDate = getEffectiveImportDate(input);
  const candidates = await repository.querySatValues(tableName, { brand: input.brand }, importDate);
  if (!candidates || candidates.length === 0) {
    return {
      found: false,
      valueGtq: null,
      matchType: null,
      source: TAX_BASE_SOURCE.UNKNOWN_PENDING,
      record: null,
      warning: `No existen registros vigentes en ${tableName} para la marca "${input.brand}".`
    };
  }

  const targetLine = normalizeText(input.line);
  const targetYear = input.modelYear ? Number(input.modelYear) : null;
  const targetFuel = normalizeText(input.fuelType);
  const targetCC = input.engineCC ? Number(input.engineCC) : null;

  // 1) Coincidencia exacta: marca + línea + año modelo (+ combustible/cc si coinciden)
  const exactLineYear = candidates.filter((r) =>
    normalizeText(r.line) === targetLine
    && (targetYear === null || Number(r.model_year) === targetYear)
  );

  if (exactLineYear.length > 0) {
    // Desempatar por combustible, cilindrada, cilindros y puertas
    exactLineYear.sort((a, b) => {
      const score = (r) => {
        let s = 0;
        if (targetFuel && normalizeText(r.fuel_type) === targetFuel) s += 4;
        if (targetCC && r.engine_cc && Math.abs(Number(r.engine_cc) - targetCC) <= 100) s += 3;
        if (input.cylinders && Number(r.cylinders) === Number(input.cylinders)) s += 2;
        if (input.doors && Number(r.doors) === Number(input.doors)) s += 1;
        return s;
      };
      return score(b) - score(a);
    });
    const best = exactLineYear[0];
    return {
      found: true,
      valueGtq: decimal.roundHalfUp(Number(best.taxable_value_gtq), 2),
      matchType: 'EXACT',
      source: exactSource,
      record: best,
      warning: null
    };
  }

  // 2) Criterio subsidiario SAT: misma marca y línea con año modelo inmediato anterior
  if (targetLine && targetYear !== null) {
    const prevYears = candidates
      .filter((r) => normalizeText(r.line) === targetLine && Number(r.model_year) < targetYear)
      .sort((a, b) => Number(b.model_year) - Number(a.model_year));

    if (prevYears.length > 0) {
      const best = prevYears[0];
      return {
        found: true,
        valueGtq: decimal.roundHalfUp(Number(best.taxable_value_gtq), 2),
        matchType: 'SUBSIDIARY_PREVIOUS_YEAR',
        source: subsidiarySource,
        record: best,
        warning: `Criterio subsidiario SAT aplicado en ${tableName}: año modelo ${targetYear} no encontrado; se usó año inmediato anterior (${best.model_year}).`
      };
    }
  }

  // 3) No encontrado: nunca inventar valor
  return {
    found: false,
    valueGtq: null,
    matchType: null,
    source: TAX_BASE_SOURCE.UNKNOWN_PENDING,
    record: null,
    warning: `Vehículo (${input.brand} ${input.line || ''} ${input.modelYear || ''}) no encontrado en ${tableName}.`
  };
}

/**
 * 3. getSATValueIVA()
 * Consulta el valor imponible oficial SAT para IVA (gt_sat_iva_values).
 */
async function getSATValueIVA(input, repository) {
  return lookupSatTable(
    'gt_sat_iva_values',
    input,
    repository,
    TAX_BASE_SOURCE.SAT_IVA_TABLE_EXACT,
    TAX_BASE_SOURCE.SAT_IVA_TABLE_SUBSIDIARY
  );
}

/**
 * 4. getSATValueIPRIMA()
 * Consulta el valor imponible oficial SAT para IPRIMA (gt_sat_iprima_values),
 * de forma completamente independiente a la tabla de IVA.
 */
async function getSATValueIPRIMA(input, repository) {
  return lookupSatTable(
    'gt_sat_iprima_values',
    input,
    repository,
    TAX_BASE_SOURCE.SAT_IPRIMA_TABLE_EXACT,
    TAX_BASE_SOURCE.SAT_IPRIMA_TABLE_SUBSIDIARY
  );
}

/**
 * 5. getExchangeRate()
 * Obtiene tipo de cambio (OFFICIAL_BANGUAT o COMMERCIAL) desde entrada explícita
 * o desde `gt_exchange_rates`. Nunca sustituye un tipo de cambio ausente por 0.
 * @param {'OFFICIAL_BANGUAT'|'COMMERCIAL'} rateType
 * @param {string} importDate
 * @param {number|null|undefined} inputOverride
 * @param {Object} repository
 */
async function getExchangeRate(rateType, importDate, inputOverride, repository) {
  if (inputOverride !== undefined && inputOverride !== null && inputOverride !== '') {
    const rate = Number(inputOverride);
    if (!isFinitePositive(rate)) {
      return {
        rate: null,
        rateType,
        source: null,
        rateDate: importDate,
        validationStatus: VALIDATION_STATUS.PENDING_OFFICIAL_VERIFICATION,
        warning: `Tipo de cambio ${rateType} inválido: ${inputOverride}`
      };
    }
    return {
      rate: decimal.roundHalfUp(rate, 6),
      rateType,
      source: 'PROPORCIONADO_EN_ENTRADA',
      rateDate: importDate,
      validationStatus: rateType === EXCHANGE_RATE_TYPES.OFFICIAL_BANGUAT
        ? VALIDATION_STATUS.PENDING_OFFICIAL_VERIFICATION
        : VALIDATION_STATUS.ESTIMATED_REFERENCE,
      warning: rateType === EXCHANGE_RATE_TYPES.OFFICIAL_BANGUAT
        ? 'Tipo de cambio oficial proporcionado manualmente; validar contra publicación diaria del Banco de Guatemala (Banguat).'
        : null
    };
  }

  if (repository && typeof repository.getExchangeRate === 'function') {
    const row = await repository.getExchangeRate(rateType, importDate);
    if (row && isFinitePositive(Number(row.rate))) {
      return {
        rate: decimal.roundHalfUp(Number(row.rate), 6),
        rateType,
        source: row.source,
        rateDate: String(row.rate_date).slice(0, 10),
        validationStatus: row.validation_status || VALIDATION_STATUS.VALIDATED_OFFICIAL,
        warning: null
      };
    }
  }

  return {
    rate: null,
    rateType,
    source: null,
    rateDate: importDate,
    validationStatus: VALIDATION_STATUS.PENDING_OFFICIAL_VERIFICATION,
    warning: `No se encontró tipo de cambio ${rateType} vigente para la fecha ${importDate}.`
  };
}

/**
 * 6. calculateCIF()
 * Calcula CIF_USD = FOB + FLETE + SEGURO y CIF_GTQ = CIF_USD * TIPO_CAMBIO_OFICIAL.
 * Nunca sustituye FOB, Flete o Seguro desconocidos por cero de forma silenciosa.
 */
function calculateCIF(input, officialExchangeRate) {
  const hasFob = input.fobUsd !== undefined && input.fobUsd !== null && input.fobUsd !== '';
  const hasFreight = input.freightUsd !== undefined && input.freightUsd !== null && input.freightUsd !== '';
  const hasInsurance = input.insuranceUsd !== undefined && input.insuranceUsd !== null && input.insuranceUsd !== '';

  if (!hasFob || !hasFreight || !hasInsurance) {
    return {
      fobUsd: hasFob ? decimal.roundHalfUp(Number(input.fobUsd), 2) : null,
      freightUsd: hasFreight ? decimal.roundHalfUp(Number(input.freightUsd), 2) : null,
      insuranceUsd: hasInsurance ? decimal.roundHalfUp(Number(input.insuranceUsd), 2) : null,
      cifUsd: null,
      cifGtq: null,
      officialExchangeRateUsed: officialExchangeRate ?? null,
      complete: false
    };
  }

  const fob = Number(input.fobUsd);
  const freight = Number(input.freightUsd);
  const insurance = Number(input.insuranceUsd);
  if (fob < 0 || freight < 0 || insurance < 0) {
    throw new RangeError('FOB, flete y seguro no pueden ser negativos.');
  }

  const cifUsd = decimal.sumMoney([fob, freight, insurance], 2);
  const cifGtq = isFinitePositive(officialExchangeRate)
    ? decimal.mulMoney(cifUsd, officialExchangeRate, 2)
    : null;

  return {
    fobUsd: decimal.roundHalfUp(fob, 2),
    freightUsd: decimal.roundHalfUp(freight, 2),
    insuranceUsd: decimal.roundHalfUp(insurance, 2),
    cifUsd,
    cifGtq,
    officialExchangeRateUsed: isFinitePositive(officialExchangeRate) ? officialExchangeRate : null,
    complete: cifGtq !== null
  };
}

/**
 * 11. calculateDAI()
 * Calcula DAI = BASE_ARANCELARIA (CIF_GTQ) * TASA_DAI según SAC, origen y vigencia.
 * NUNCA asume DAI = 0 si no existe tarifa verificada o parámetro explícito.
 */
async function calculateDAI(input, cif, classification, repository) {
  const warnings = [];
  const pendingValidations = [];

  // 1) Sobreescritura explícita (ej. prueba unitaria de referencia o simulación)
  if (input.overrides && input.overrides.daiAmountGtq !== undefined && input.overrides.daiAmountGtq !== null) {
    const amt = decimal.roundHalfUp(Number(input.overrides.daiAmountGtq), 2);
    const rate = input.overrides.daiRatePercent !== undefined && input.overrides.daiRatePercent !== null
      ? decimal.roundHalfUp(Number(input.overrides.daiRatePercent), 4)
      : (amt === 0 ? 0 : null);
    warnings.push('DAI determinado por parámetro explícito (override); validar contra inciso SAC de 10 dígitos en arancel oficial.');
    return {
      sacCode: input.sacCode || (classification ? classification.defaultSacChapter : null),
      daiBaseGtq: cif ? cif.cifGtq : null,
      daiRatePercent: rate,
      daiAmountGtq: amt,
      tradeAgreement: 'MANUAL_OVERRIDE',
      legalBasis: 'Parámetro explícito de simulación/prueba (no sustituye clasificación arancelaria oficial SAC).',
      validationStatus: VALIDATION_STATUS.ESTIMATED_REFERENCE,
      warnings,
      pendingValidations
    };
  }

  if (input.overrides && input.overrides.daiRatePercent !== undefined && input.overrides.daiRatePercent !== null) {
    const rate = decimal.roundHalfUp(Number(input.overrides.daiRatePercent), 4);
    const amt = cif && cif.cifGtq !== null ? decimal.applyPercent(cif.cifGtq, rate, 2) : null;
    warnings.push('Tasa DAI proporcionada por parámetro explícito (override); verificar inciso SAC oficial.');
    return {
      sacCode: input.sacCode || (classification ? classification.defaultSacChapter : null),
      daiBaseGtq: cif ? cif.cifGtq : null,
      daiRatePercent: rate,
      daiAmountGtq: amt,
      tradeAgreement: 'MANUAL_OVERRIDE',
      legalBasis: 'Parámetro explícito de simulación/prueba.',
      validationStatus: VALIDATION_STATUS.ESTIMATED_REFERENCE,
      warnings,
      pendingValidations
    };
  }

  // 2) Consulta al catálogo arancelario gt_customs_tariffs
  const importDate = getEffectiveImportDate(input);
  const tariffs = await repository.getCustomsTariffs(importDate);
  const sacClean = input.sacCode ? String(input.sacCode).replace(/\s+/g, '') : null;
  const originNorm = normalizeText(input.originCountry);
  const catCode = classification ? classification.code : null;

  let matchedTariff = null;
  if (sacClean) {
    // Preferir coincidencia exacta de inciso SAC + país de origen, luego NMF (origin_country NULL), luego prefijo
    matchedTariff =
      tariffs.find((t) => t.sac_code === sacClean && normalizeText(t.origin_country) === originNorm && originNorm)
      || tariffs.find((t) => t.sac_code === sacClean && !t.origin_country)
      || tariffs.find((t) => sacClean.startsWith(t.sac_code) && normalizeText(t.origin_country) === originNorm && originNorm)
      || tariffs.find((t) => sacClean.startsWith(t.sac_code) && !t.origin_country);
  } else if (catCode) {
    matchedTariff = tariffs.find((t) => t.vehicle_category_code === catCode && !t.origin_country) || null;
  }

  if (!matchedTariff) {
    pendingValidations.push('No se encontró partida arancelaria SAC vigente para determinar el DAI; no se asume DAI = 0%.');
    return {
      sacCode: sacClean || (classification ? classification.defaultSacChapter : null),
      daiBaseGtq: cif ? cif.cifGtq : null,
      daiRatePercent: null,
      daiAmountGtq: null,
      tradeAgreement: null,
      legalBasis: 'Arancel Centroamericano de Importación (SAC), Capítulo 87 — pendiente de clasificación arancelaria.',
      validationStatus: VALIDATION_STATUS.PENDING_OFFICIAL_VERIFICATION,
      warnings,
      pendingValidations
    };
  }

  if (matchedTariff.validation_status === VALIDATION_STATUS.PENDING_OFFICIAL_VERIFICATION) {
    pendingValidations.push(`Tarifa DAI para SAC ${matchedTariff.sac_code} pendiente de verificación oficial a nivel de inciso de 10 dígitos.`);
  }

  if (matchedTariff.dai_rate_percent === null || matchedTariff.dai_rate_percent === undefined) {
    pendingValidations.push(`Porcentaje DAI no definido para SAC ${matchedTariff.sac_code} (${matchedTariff.trade_agreement || 'NMF'}); nunca se asume 0%.`);
    return {
      sacCode: sacClean || matchedTariff.sac_code,
      daiBaseGtq: cif ? cif.cifGtq : null,
      daiRatePercent: null,
      daiAmountGtq: null,
      tradeAgreement: matchedTariff.trade_agreement || null,
      legalBasis: matchedTariff.legal_basis,
      officialSource: matchedTariff.official_source,
      validationStatus: VALIDATION_STATUS.PENDING_OFFICIAL_VERIFICATION,
      warnings,
      pendingValidations
    };
  }

  const rate = decimal.roundHalfUp(Number(matchedTariff.dai_rate_percent), 4);
  const daiAmountGtq = cif && cif.cifGtq !== null
    ? decimal.applyPercent(cif.cifGtq, rate, 2)
    : null;

  if (daiAmountGtq === null) {
    pendingValidations.push('CIF en GTQ no disponible; no es posible calcular el monto del DAI.');
  }

  return {
    sacCode: sacClean || matchedTariff.sac_code,
    daiBaseGtq: cif ? cif.cifGtq : null,
    daiRatePercent: rate,
    daiAmountGtq,
    tradeAgreement: matchedTariff.trade_agreement || 'NMF',
    legalBasis: matchedTariff.legal_basis,
    officialSource: matchedTariff.official_source,
    validationStatus: matchedTariff.validation_status,
    warnings,
    pendingValidations
  };
}

/**
 * 7. determineIVABase()
 * Determina la base imponible del IVA conforme Decreto 27-92 (Arts. 13 y 55).
 */
function determineIVABase(input, cif, daiResult, satIvaResult, ivaRule) {
  const warnings = [];
  const pendingValidations = [];

  // Override explícito (para pruebas unitarias o simulaciones declaradas)
  if (input.overrides && input.overrides.ivaBaseGtq !== undefined && input.overrides.ivaBaseGtq !== null) {
    return {
      baseGtq: decimal.roundHalfUp(Number(input.overrides.ivaBaseGtq), 2),
      source: TAX_BASE_SOURCE.MANUAL_OVERRIDE,
      validationStatus: VALIDATION_STATUS.ESTIMATED_REFERENCE,
      warnings: ['Base imponible IVA ingresada mediante parámetro explícito (override).'],
      pendingValidations
    };
  }

  // Exención legal vigente (ej. Decreto 40-2022 eléctricos con resolución MEM)
  if (ivaRule && ivaRule.tax_base_method === 'EXEMPT') {
    return {
      baseGtq: 0,
      source: TAX_BASE_SOURCE.EXEMPT,
      validationStatus: ivaRule.validation_status,
      warnings,
      pendingValidations
    };
  }

  const importYear = Number(getEffectiveImportDate(input).slice(0, 4));
  const modelYear = input.modelYear ? Number(input.modelYear) : null;
  const isCurrentOrNextYear = modelYear !== null && modelYear >= importYear;
  const isNew = normalizeText(input.condition) === 'NUEVO';
  const daiAmt = daiResult && daiResult.daiAmountGtq !== null ? daiResult.daiAmountGtq : null;

  // Caso 1: Vehículos nuevos o modelo del año en curso / año siguiente (Art. 55 y Art. 13 Decreto 27-92)
  if (isNew || isCurrentOrNextYear) {
    if (cif && cif.cifGtq !== null && daiAmt !== null) {
      return {
        baseGtq: decimal.addMoney(cif.cifGtq, daiAmt, 2),
        source: TAX_BASE_SOURCE.CIF_PLUS_DAI,
        validationStatus: VALIDATION_STATUS.VALIDATED_OFFICIAL,
        warnings,
        pendingValidations
      };
    }
    pendingValidations.push('Para vehículos nuevos o del año en curso/siguiente se requiere CIF en GTQ y DAI para determinar la base imponible del IVA.');
    return {
      baseGtq: null,
      source: TAX_BASE_SOURCE.UNKNOWN_PENDING,
      validationStatus: VALIDATION_STATUS.PENDING_OFFICIAL_VERIFICATION,
      warnings,
      pendingValidations
    };
  }

  // Caso 2: Vehículos usados con factura original verificable y comprobante bancario
  if (input.hasOriginalInvoice === true && input.hasBankProof === true && cif && cif.cifGtq !== null) {
    if (daiAmt === null) {
      pendingValidations.push('DAI pendiente de determinación; requerido para integrar la base imponible del IVA (CIF + DAI, Art. 13 Decreto 27-92).');
      return {
        baseGtq: null,
        source: TAX_BASE_SOURCE.UNKNOWN_PENDING,
        validationStatus: VALIDATION_STATUS.PENDING_OFFICIAL_VERIFICATION,
        warnings,
        pendingValidations
      };
    }
    const baseFromInvoiceCif = decimal.addMoney(cif.cifGtq, daiAmt, 2);
    if (satIvaResult && satIvaResult.found && satIvaResult.valueGtq > baseFromInvoiceCif) {
      warnings.push(
        `El valor en tabla SAT IVA (Q${decimal.toFixedMoney(satIvaResult.valueGtq)}) supera el valor CIF+DAI declarado (Q${decimal.toFixedMoney(baseFromInvoiceCif)}); la SAT puede efectuar ajuste de valoración aduanera.`
      );
    }
    return {
      baseGtq: baseFromInvoiceCif,
      source: TAX_BASE_SOURCE.VERIFIED_INVOICE_BANCARIZED,
      validationStatus: VALIDATION_STATUS.VALIDATED_OFFICIAL,
      warnings,
      pendingValidations
    };
  }

  // Caso 3: Tabla de Valores Imponibles SAT (IVA)
  if (satIvaResult && satIvaResult.found && satIvaResult.valueGtq !== null) {
    if (satIvaResult.warning) warnings.push(satIvaResult.warning);
    const baseSat = daiAmt !== null ? decimal.addMoney(satIvaResult.valueGtq, daiAmt, 2) : satIvaResult.valueGtq;
    if (daiAmt === null) {
      warnings.push('DAI pendiente; la base SAT IVA mostrada no incluye DAI hasta que se confirme el inciso arancelario SAC.');
    }
    return {
      baseGtq: baseSat,
      source: satIvaResult.source,
      validationStatus: satIvaResult.record?.validation_status || VALIDATION_STATUS.VALIDATED_OFFICIAL,
      warnings,
      pendingValidations
    };
  }

  pendingValidations.push('No se pudo determinar la base imponible del IVA: no existe factura bancarizada + CIF/DAI ni registro coincidente en gt_sat_iva_values.');
  return {
    baseGtq: null,
    source: TAX_BASE_SOURCE.UNKNOWN_PENDING,
    validationStatus: VALIDATION_STATUS.PENDING_OFFICIAL_VERIFICATION,
    warnings,
    pendingValidations
  };
}

/**
 * 8. determineIPRIMABase()
 * Determina la base imponible del IPRIMA de forma INDEPENDIENTE a la base del IVA
 * conforme Decreto 10-2012, Libro II, Artículo 113.
 */
function determineIPRIMABase(input, cif, satIprimaResult, iprimaRule) {
  const warnings = [];
  const pendingValidations = [];

  if (input.overrides && input.overrides.iprimaBaseGtq !== undefined && input.overrides.iprimaBaseGtq !== null) {
    return {
      baseGtq: decimal.roundHalfUp(Number(input.overrides.iprimaBaseGtq), 2),
      source: TAX_BASE_SOURCE.MANUAL_OVERRIDE,
      validationStatus: VALIDATION_STATUS.ESTIMATED_REFERENCE,
      warnings: ['Base imponible IPRIMA ingresada mediante parámetro explícito (override).'],
      pendingValidations
    };
  }

  if (iprimaRule && iprimaRule.tax_base_method === 'EXEMPT') {
    return {
      baseGtq: 0,
      source: TAX_BASE_SOURCE.EXEMPT,
      validationStatus: iprimaRule.validation_status,
      warnings,
      pendingValidations
    };
  }

  // Vehículos usados con factura original verificable y pago bancarizado (Art. 113 Decreto 10-2012)
  if (input.hasOriginalInvoice === true && input.hasBankProof === true && cif && cif.cifGtq !== null) {
    if (satIprimaResult && satIprimaResult.found && satIprimaResult.valueGtq > cif.cifGtq) {
      warnings.push(
        `El valor en tabla SAT IPRIMA (Q${decimal.toFixedMoney(satIprimaResult.valueGtq)}) supera el valor declarado (Q${decimal.toFixedMoney(cif.cifGtq)}); sujeto a verificación SAT.`
      );
    }
    return {
      baseGtq: cif.cifGtq,
      source: TAX_BASE_SOURCE.VERIFIED_INVOICE_BANCARIZED,
      validationStatus: VALIDATION_STATUS.VALIDATED_OFFICIAL,
      warnings,
      pendingValidations
    };
  }

  // Tabla oficial SAT de Valores Imponibles para IPRIMA (independiente de IVA)
  if (satIprimaResult && satIprimaResult.found && satIprimaResult.valueGtq !== null) {
    if (satIprimaResult.warning) warnings.push(satIprimaResult.warning);
    return {
      baseGtq: satIprimaResult.valueGtq,
      source: satIprimaResult.source,
      validationStatus: satIprimaResult.record?.validation_status || VALIDATION_STATUS.VALIDATED_OFFICIAL,
      warnings,
      pendingValidations
    };
  }

  pendingValidations.push('No se pudo determinar la base imponible del IPRIMA: no existe factura bancarizada ni registro coincidente en gt_sat_iprima_values.');
  return {
    baseGtq: null,
    source: TAX_BASE_SOURCE.UNKNOWN_PENDING,
    validationStatus: VALIDATION_STATUS.PENDING_OFFICIAL_VERIFICATION,
    warnings,
    pendingValidations
  };
}

/**
 * 9. calculateIVA()
 * Calcula IVA = BASE_IMPONIBLE_IVA * (TASA_IVA / 100) usando aritmética decimal exacta.
 */
function calculateIVA(ivaBaseResult, ivaRule) {
  if (!ivaRule || ivaRule.rate_percent === null || ivaRule.rate_percent === undefined) {
    return {
      ratePercent: null,
      amountGtq: null,
      ruleCode: ivaRule ? ivaRule.rule_code : null,
      legalBasis: ivaRule ? ivaRule.legal_basis : null,
      validationStatus: VALIDATION_STATUS.PENDING_OFFICIAL_VERIFICATION
    };
  }

  const rate = decimal.roundHalfUp(Number(ivaRule.rate_percent), 4);
  if (ivaBaseResult.baseGtq === null || ivaBaseResult.baseGtq === undefined) {
    return {
      ratePercent: rate,
      amountGtq: null,
      ruleCode: ivaRule.rule_code,
      legalBasis: ivaRule.legal_basis,
      officialSource: ivaRule.official_source,
      validationStatus: VALIDATION_STATUS.PENDING_OFFICIAL_VERIFICATION
    };
  }

  return {
    ratePercent: rate,
    amountGtq: decimal.applyPercent(ivaBaseResult.baseGtq, rate, 2),
    ruleCode: ivaRule.rule_code,
    legalBasis: ivaRule.legal_basis,
    officialSource: ivaRule.official_source,
    validationStatus: ivaRule.validation_status
  };
}

/**
 * 10. calculateIPRIMA()
 * Calcula IPRIMA = BASE_IMPONIBLE_IPRIMA * (TASA_IPRIMA / 100) con aritmética decimal exacta.
 */
function calculateIPRIMA(iprimaBaseResult, iprimaRule) {
  if (!iprimaRule || iprimaRule.rate_percent === null || iprimaRule.rate_percent === undefined) {
    return {
      ratePercent: null,
      amountGtq: null,
      ruleCode: iprimaRule ? iprimaRule.rule_code : null,
      legalBasis: iprimaRule ? iprimaRule.legal_basis : null,
      validationStatus: VALIDATION_STATUS.PENDING_OFFICIAL_VERIFICATION
    };
  }

  const rate = decimal.roundHalfUp(Number(iprimaRule.rate_percent), 4);
  if (iprimaBaseResult.baseGtq === null || iprimaBaseResult.baseGtq === undefined) {
    return {
      ratePercent: rate,
      amountGtq: null,
      ruleCode: iprimaRule.rule_code,
      legalBasis: iprimaRule.legal_basis,
      officialSource: iprimaRule.official_source,
      validationStatus: VALIDATION_STATUS.PENDING_OFFICIAL_VERIFICATION
    };
  }

  return {
    ratePercent: rate,
    amountGtq: decimal.applyPercent(iprimaBaseResult.baseGtq, rate, 2),
    ruleCode: iprimaRule.rule_code,
    legalBasis: iprimaRule.legal_basis,
    officialSource: iprimaRule.official_source,
    validationStatus: iprimaRule.validation_status
  };
}

/**
 * 12. calculateOtherTaxes()
 * Calcula otros tributos activos configurados en `gt_tax_rules` con tax_type = 'OTHER'.
 */
function calculateOtherTaxes(input, cif, otherRules = []) {
  const items = [];
  let hasUnknown = false;

  for (const rule of otherRules) {
    if (rule.rate_percent === null || rule.rate_percent === undefined || !cif || cif.cifGtq === null) {
      hasUnknown = true;
      items.push({
        ruleCode: rule.rule_code,
        ratePercent: rule.rate_percent !== null && rule.rate_percent !== undefined ? Number(rule.rate_percent) : null,
        amountGtq: null,
        legalBasis: rule.legal_basis,
        validationStatus: rule.validation_status
      });
      continue;
    }
    const rate = decimal.roundHalfUp(Number(rule.rate_percent), 4);
    const amountGtq = decimal.applyPercent(cif.cifGtq, rate, 2);
    items.push({
      ruleCode: rule.rule_code,
      ratePercent: rate,
      amountGtq,
      legalBasis: rule.legal_basis,
      validationStatus: rule.validation_status
    });
  }

  const totalGtq = hasUnknown
    ? null
    : decimal.sumMoney(items.map((i) => i.amountGtq), 2);

  return { items, totalGtq };
}

/**
 * Evalúa si un gasto operativo de `gt_operating_fees` aplica según sus condiciones JSONB.
 */
function feeAppliesToInput(fee, input) {
  const cond = fee.conditions || {};
  if (Array.isArray(cond.title_types) && cond.title_types.length > 0) {
    if (fee.fee_code === 'FORMULARIO_IPRIMA_SALVAGE' && input.overrides?.includeSalvageFormFee === true) {
      return true;
    }
    const titleNorm = normalizeText(input.titleType);
    if (!titleNorm || !cond.title_types.map(normalizeText).includes(titleNorm)) {
      return false;
    }
  }
  if (Array.isArray(cond.entry_ports) && cond.entry_ports.length > 0) {
    const portNorm = normalizeText(input.entryPort);
    if (!portNorm || !cond.entry_ports.map(normalizeText).includes(portNorm)) {
      return false;
    }
  }
  return true;
}

/**
 * 13. calculateOperatingFees()
 * Calcula los gastos operativos desde `gt_operating_fees` (tarifario de referencia)
 * más `additionalExpenses` del grupo OPERATING_FEE.
 */
async function calculateOperatingFees(input, commercialExchangeRate, repository) {
  if (input.overrides && input.overrides.operatingFeesTotalGtq !== undefined && input.overrides.operatingFeesTotalGtq !== null) {
    const total = decimal.roundHalfUp(Number(input.overrides.operatingFeesTotalGtq), 2);
    return {
      items: [{
        feeCode: 'OVERRIDE_OPERATING_FEES',
        concept: 'Gastos operativos (valor explícito de prueba/simulación)',
        quantity: 1,
        unitPrice: total,
        currency: 'GTQ',
        subtotalGtq: total,
        provider: 'MANUAL_OVERRIDE',
        isOfficialRate: false,
        validationStatus: VALIDATION_STATUS.ESTIMATED_REFERENCE
      }],
      totalGtq: total,
      warnings: []
    };
  }

  const importDate = getEffectiveImportDate(input);
  const rows = await repository.getOperatingFees('OPERATING_FEE', importDate);
  const warnings = [];
  const items = [];

  for (const fee of rows) {
    if (!feeAppliesToInput(fee, input)) continue;
    const qty = decimal.roundHalfUp(Number(fee.default_quantity ?? 1), 2);
    const unitPrice = decimal.roundHalfUp(Number(fee.unit_price), 2);
    const rawSubtotal = decimal.mulMoney(qty, unitPrice, 2);
    let subtotalGtq = rawSubtotal;

    if (fee.currency === 'USD') {
      if (!isFinitePositive(commercialExchangeRate)) {
        warnings.push(`Gasto operativo "${fee.concept}" en USD requiere tipo de cambio comercial.`);
        continue;
      }
      subtotalGtq = decimal.mulMoney(rawSubtotal, commercialExchangeRate, 2);
    }

    items.push({
      feeCode: fee.fee_code,
      concept: fee.concept,
      quantity: qty,
      unitPrice,
      currency: fee.currency,
      subtotalGtq,
      provider: fee.provider,
      effectiveFrom: String(fee.effective_from).slice(0, 10),
      effectiveTo: fee.effective_to ? String(fee.effective_to).slice(0, 10) : null,
      isOfficialRate: Boolean(fee.is_official_rate),
      validationStatus: fee.validation_status || VALIDATION_STATUS.ESTIMATED_REFERENCE
    });
  }

  // Agregar gastos adicionales del cliente/operación
  if (Array.isArray(input.additionalExpenses)) {
    for (const exp of input.additionalExpenses) {
      if ((exp.feeGroup || 'OPERATING_FEE') !== 'OPERATING_FEE') continue;
      const qty = decimal.roundHalfUp(Number(exp.quantity ?? 1), 2);
      const unitPrice = decimal.roundHalfUp(Number(exp.unitPrice), 2);
      const currency = normalizeText(exp.currency || 'GTQ') === 'USD' ? 'USD' : 'GTQ';
      const rawSubtotal = decimal.mulMoney(qty, unitPrice, 2);
      let subtotalGtq = rawSubtotal;
      if (currency === 'USD') {
        if (!isFinitePositive(commercialExchangeRate)) {
          warnings.push(`Gasto adicional "${exp.concept}" en USD requiere tipo de cambio comercial.`);
          continue;
        }
        subtotalGtq = decimal.mulMoney(rawSubtotal, commercialExchangeRate, 2);
      }
      items.push({
        feeCode: 'ADDITIONAL_EXPENSE',
        concept: exp.concept,
        quantity: qty,
        unitPrice,
        currency,
        subtotalGtq,
        provider: exp.provider || 'ADICIONAL_OPERACION',
        isOfficialRate: false,
        validationStatus: VALIDATION_STATUS.ESTIMATED_REFERENCE
      });
    }
  }

  const totalGtq = decimal.sumMoney(items.map((i) => i.subtotalGtq), 2);
  return { items, totalGtq, warnings };
}

/**
 * 14. calculateProfessionalFees()
 * Calcula los honorarios profesionales y póliza desde `gt_operating_fees` (PROFESSIONAL_FEE).
 */
async function calculateProfessionalFees(input, commercialExchangeRate, repository) {
  if (input.overrides && input.overrides.professionalFeesTotalGtq !== undefined && input.overrides.professionalFeesTotalGtq !== null) {
    const total = decimal.roundHalfUp(Number(input.overrides.professionalFeesTotalGtq), 2);
    return {
      items: [{
        feeCode: 'OVERRIDE_PROFESSIONAL_FEES',
        concept: 'Honorarios y póliza (valor explícito de prueba/simulación)',
        quantity: 1,
        unitPrice: total,
        currency: 'GTQ',
        subtotalGtq: total,
        provider: 'MANUAL_OVERRIDE',
        isOfficialRate: false,
        validationStatus: VALIDATION_STATUS.ESTIMATED_REFERENCE
      }],
      totalGtq: total,
      warnings: []
    };
  }

  const importDate = getEffectiveImportDate(input);
  const rows = await repository.getOperatingFees('PROFESSIONAL_FEE', importDate);
  const warnings = [];
  const items = [];

  for (const fee of rows) {
    if (!feeAppliesToInput(fee, input)) continue;
    const qty = decimal.roundHalfUp(Number(fee.default_quantity ?? 1), 2);
    const unitPrice = decimal.roundHalfUp(Number(fee.unit_price), 2);
    const rawSubtotal = decimal.mulMoney(qty, unitPrice, 2);
    let subtotalGtq = rawSubtotal;

    if (fee.currency === 'USD') {
      if (!isFinitePositive(commercialExchangeRate)) {
        warnings.push(`Honorario "${fee.concept}" en USD requiere tipo de cambio comercial.`);
        continue;
      }
      subtotalGtq = decimal.mulMoney(rawSubtotal, commercialExchangeRate, 2);
    }

    items.push({
      feeCode: fee.fee_code,
      concept: fee.concept,
      quantity: qty,
      unitPrice,
      currency: fee.currency,
      subtotalGtq,
      provider: fee.provider,
      effectiveFrom: String(fee.effective_from).slice(0, 10),
      effectiveTo: fee.effective_to ? String(fee.effective_to).slice(0, 10) : null,
      isOfficialRate: Boolean(fee.is_official_rate),
      validationStatus: fee.validation_status || VALIDATION_STATUS.ESTIMATED_REFERENCE
    });
  }

  if (Array.isArray(input.additionalExpenses)) {
    for (const exp of input.additionalExpenses) {
      if (exp.feeGroup !== 'PROFESSIONAL_FEE') continue;
      const qty = decimal.roundHalfUp(Number(exp.quantity ?? 1), 2);
      const unitPrice = decimal.roundHalfUp(Number(exp.unitPrice), 2);
      const currency = normalizeText(exp.currency || 'GTQ') === 'USD' ? 'USD' : 'GTQ';
      const rawSubtotal = decimal.mulMoney(qty, unitPrice, 2);
      let subtotalGtq = rawSubtotal;
      if (currency === 'USD') {
        if (!isFinitePositive(commercialExchangeRate)) {
          warnings.push(`Honorario adicional "${exp.concept}" en USD requiere tipo de cambio comercial.`);
          continue;
        }
        subtotalGtq = decimal.mulMoney(rawSubtotal, commercialExchangeRate, 2);
      }
      items.push({
        feeCode: 'ADDITIONAL_PROFESSIONAL_FEE',
        concept: exp.concept,
        quantity: qty,
        unitPrice,
        currency,
        subtotalGtq,
        provider: exp.provider || 'ADICIONAL_OPERACION',
        isOfficialRate: false,
        validationStatus: VALIDATION_STATUS.ESTIMATED_REFERENCE
      });
    }
  }

  const totalGtq = decimal.sumMoney(items.map((i) => i.subtotalGtq), 2);
  return { items, totalGtq, warnings };
}

/**
 * 15. calculateTotalImport()
 * Orquesta todo el cálculo de internación de vehículos en Guatemala y devuelve
 * el objeto estructurado completo.
 *
 * REGLA CRÍTICA: El costo de adquisición del vehículo (FOB/CIF) NO se suma al
 * total de internación.
 *
 * @param {import('./types').GtVehicleImportInput} input
 * @param {{ repository: Object }} options
 * @returns {Promise<import('./types').GtImportCalculationResult>}
 */
async function calculateTotalImport(input, options = {}) {
  const repository = options.repository;
  if (!repository) {
    throw new Error('calculateTotalImport requiere options.repository');
  }

  const validation = validateImportData(input);
  const warnings = [...validation.warnings];
  const pendingValidations = [...validation.pendingValidations];
  const legalBasesApplied = [];

  if (!validation.valid) {
    return {
      vehicleClassification: null,
      sacCode: input?.sacCode || null,
      cif: { fobUsd: null, freightUsd: null, insuranceUsd: null, cifUsd: null, cifGtq: null },
      ivaBaseGtq: null,
      ivaBaseSource: TAX_BASE_SOURCE.UNKNOWN_PENDING,
      ivaRatePercent: null,
      ivaAmountGtq: null,
      iprimaBaseGtq: null,
      iprimaBaseSource: TAX_BASE_SOURCE.UNKNOWN_PENDING,
      iprimaRatePercent: null,
      iprimaAmountGtq: null,
      daiRatePercent: null,
      daiAmountGtq: null,
      otherTaxes: { items: [], totalGtq: null },
      totalTaxesGtq: null,
      operatingFeesDetail: [],
      totalOperatingFeesGtq: 0,
      professionalFees: { items: [], totalGtq: 0 },
      totalImportGtq: null,
      totalImportUsd: null,
      exchangeRatesUsed: { official: null, commercial: null },
      legalBasesApplied,
      warnings: [...validation.errors, ...warnings],
      pendingValidations,
      calculationStatus: CALCULATION_STATUS.INVALID_INPUT,
      valueClassification: {
        officiallyValidated: [],
        estimatedOrPending: ['Entrada inválida']
      }
    };
  }

  const importDate = getEffectiveImportDate(input);

  // 1) Clasificación vehicular
  const vehicleClassification = await classifyVehicle(input, repository);
  if (vehicleClassification) {
    legalBasesApplied.push({
      component: 'CLASIFICACION_VEHICULAR',
      code: vehicleClassification.code,
      legalBasis: vehicleClassification.legalBasis,
      officialSource: vehicleClassification.officialSource,
      validationStatus: vehicleClassification.validationStatus
    });
  } else {
    pendingValidations.push('No fue posible determinar la clasificación tributaria del vehículo; proporcionar tipo de vehículo, combustible, pasajeros o capacidad de carga.');
  }

  // 2) Reglas tributarias vigentes
  const { ivaRule, iprimaRule, otherRules } = await getApplicableTaxRules(vehicleClassification, input, repository);

  // 3) Tipos de cambio (Oficial Banguat y Comercial)
  const officialRateRes = await getExchangeRate(
    EXCHANGE_RATE_TYPES.OFFICIAL_BANGUAT,
    importDate,
    input.officialExchangeRate,
    repository
  );
  const commercialRateRes = await getExchangeRate(
    EXCHANGE_RATE_TYPES.COMMERCIAL,
    importDate,
    input.commercialExchangeRate ?? input.officialExchangeRate,
    repository
  );
  if (officialRateRes.warning) warnings.push(officialRateRes.warning);
  if (commercialRateRes.warning) warnings.push(commercialRateRes.warning);
  if (officialRateRes.rate === null) {
    pendingValidations.push('Tipo de cambio oficial del Banco de Guatemala (Banguat) pendiente.');
  }
  if (commercialRateRes.rate === null) {
    pendingValidations.push('Tipo de cambio comercial pendiente para conversión final a USD.');
  }

  // 4) CIF
  const cif = calculateCIF(input, officialRateRes.rate);

  // 5) DAI
  const daiResult = await calculateDAI(input, cif, vehicleClassification, repository);
  warnings.push(...daiResult.warnings);
  pendingValidations.push(...daiResult.pendingValidations);
  if (daiResult.legalBasis) {
    legalBasesApplied.push({
      component: 'DAI',
      sacCode: daiResult.sacCode,
      legalBasis: daiResult.legalBasis,
      officialSource: daiResult.officialSource || 'SIECA / MINECO / SAT Guatemala',
      validationStatus: daiResult.validationStatus
    });
  }

  // 6) Tablas SAT (consultadas independientemente para IVA e IPRIMA)
  const [satIvaResult, satIprimaResult] = await Promise.all([
    getSATValueIVA(input, repository),
    getSATValueIPRIMA(input, repository)
  ]);

  // 7) Base y cálculo IVA
  const ivaBaseResult = determineIVABase(input, cif, daiResult, satIvaResult, ivaRule);
  warnings.push(...ivaBaseResult.warnings);
  pendingValidations.push(...ivaBaseResult.pendingValidations);
  const ivaCalc = calculateIVA(ivaBaseResult, ivaRule);
  if (ivaRule) {
    legalBasesApplied.push({
      component: 'IVA',
      ruleCode: ivaRule.rule_code,
      version: ivaRule.version,
      legalBasis: ivaRule.legal_basis,
      officialSource: ivaRule.official_source,
      validationStatus: ivaRule.validation_status
    });
    if (ivaRule.validation_status === VALIDATION_STATUS.PENDING_OFFICIAL_VERIFICATION) {
      pendingValidations.push(`Regla IVA "${ivaRule.rule_code}" marcada como pendiente de verificación oficial.`);
    }
  } else {
    pendingValidations.push('No se encontró regla vigente de IVA para la fecha de importación.');
  }

  // 8) Base y cálculo IPRIMA (independiente del IVA)
  const iprimaBaseResult = determineIPRIMABase(input, cif, satIprimaResult, iprimaRule);
  warnings.push(...iprimaBaseResult.warnings);
  pendingValidations.push(...iprimaBaseResult.pendingValidations);
  const iprimaCalc = calculateIPRIMA(iprimaBaseResult, iprimaRule);
  if (iprimaRule) {
    legalBasesApplied.push({
      component: 'IPRIMA',
      ruleCode: iprimaRule.rule_code,
      version: iprimaRule.version,
      legalBasis: iprimaRule.legal_basis,
      officialSource: iprimaRule.official_source,
      validationStatus: iprimaRule.validation_status
    });
    if (iprimaRule.validation_status === VALIDATION_STATUS.PENDING_OFFICIAL_VERIFICATION) {
      pendingValidations.push(`Regla IPRIMA "${iprimaRule.rule_code}" marcada como pendiente de verificación oficial.`);
    }
  } else {
    pendingValidations.push('No se encontró regla vigente de IPRIMA para la clasificación del vehículo.');
  }

  // 9) Otros tributos
  const otherTaxes = calculateOtherTaxes(input, cif, otherRules);

  // 10) Gastos operativos y honorarios
  const operatingFees = await calculateOperatingFees(input, commercialRateRes.rate, repository);
  const professionalFees = await calculateProfessionalFees(input, commercialRateRes.rate, repository);
  warnings.push(...operatingFees.warnings, ...professionalFees.warnings);

  // 11) Totalización (NUNCA sumar costo de adquisición del vehículo)
  const taxesComplete =
    ivaCalc.amountGtq !== null
    && iprimaCalc.amountGtq !== null
    && daiResult.daiAmountGtq !== null
    && otherTaxes.totalGtq !== null;

  const totalTaxesGtq = taxesComplete
    ? decimal.sumMoney([ivaCalc.amountGtq, iprimaCalc.amountGtq, daiResult.daiAmountGtq, otherTaxes.totalGtq], 2)
    : null;

  const totalImportGtq = totalTaxesGtq !== null
    ? decimal.sumMoney([totalTaxesGtq, operatingFees.totalGtq, professionalFees.totalGtq], 2)
    : null;

  const totalImportUsd = totalImportGtq !== null && isFinitePositive(commercialRateRes.rate)
    ? decimal.divMoney(totalImportGtq, commercialRateRes.rate, 2)
    : null;

  // 12) Diferenciación de valores validados oficialmente vs estimados/pendientes
  const officiallyValidated = [];
  const estimatedOrPending = [];

  if (ivaCalc.validationStatus === VALIDATION_STATUS.VALIDATED_OFFICIAL && ivaBaseResult.validationStatus === VALIDATION_STATUS.VALIDATED_OFFICIAL) {
    officiallyValidated.push('IVA');
  } else {
    estimatedOrPending.push('IVA');
  }

  if (iprimaCalc.validationStatus === VALIDATION_STATUS.VALIDATED_OFFICIAL && iprimaBaseResult.validationStatus === VALIDATION_STATUS.VALIDATED_OFFICIAL) {
    officiallyValidated.push('IPRIMA');
  } else {
    estimatedOrPending.push('IPRIMA');
  }

  if (daiResult.validationStatus === VALIDATION_STATUS.VALIDATED_OFFICIAL && daiResult.daiAmountGtq !== null) {
    officiallyValidated.push('DAI');
  } else {
    estimatedOrPending.push('DAI');
  }

  estimatedOrPending.push('GASTOS_OPERATIVOS (tarifario de referencia)');
  estimatedOrPending.push('HONORARIOS (tarifario de referencia)');

  // Deduplicar advertencias y pendientes
  const uniqueWarnings = [...new Set(warnings)];
  const uniquePending = [...new Set(pendingValidations)];

  let calculationStatus = CALCULATION_STATUS.COMPLETE_OFFICIAL;
  if (totalImportGtq === null || totalImportUsd === null) {
    calculationStatus = CALCULATION_STATUS.PARTIAL_PENDING_DATA;
  } else if (uniquePending.length > 0 || uniqueWarnings.length > 0) {
    calculationStatus = CALCULATION_STATUS.COMPLETE_WITH_WARNINGS;
  }

  return {
    vehicleClassification,
    sacCode: daiResult.sacCode,
    cif,
    ivaBaseGtq: ivaBaseResult.baseGtq,
    ivaBaseSource: ivaBaseResult.source,
    ivaRatePercent: ivaCalc.ratePercent,
    ivaAmountGtq: ivaCalc.amountGtq,
    iprimaBaseGtq: iprimaBaseResult.baseGtq,
    iprimaBaseSource: iprimaBaseResult.source,
    iprimaRatePercent: iprimaCalc.ratePercent,
    iprimaAmountGtq: iprimaCalc.amountGtq,
    daiRatePercent: daiResult.daiRatePercent,
    daiAmountGtq: daiResult.daiAmountGtq,
    otherTaxes,
    totalTaxesGtq,
    operatingFeesDetail: operatingFees.items,
    totalOperatingFeesGtq: operatingFees.totalGtq,
    professionalFees: {
      items: professionalFees.items,
      totalGtq: professionalFees.totalGtq
    },
    totalImportGtq,
    totalImportUsd,
    exchangeRatesUsed: {
      official: officialRateRes,
      commercial: commercialRateRes
    },
    legalBasesApplied,
    warnings: uniqueWarnings,
    pendingValidations: uniquePending,
    calculationStatus,
    valueClassification: {
      officiallyValidated,
      estimatedOrPending
    }
  };
}

module.exports = {
  classifyVehicle,
  getApplicableTaxRules,
  getSATValueIVA,
  getSATValueIPRIMA,
  getExchangeRate,
  calculateCIF,
  determineIVABase,
  determineIPRIMABase,
  calculateIVA,
  calculateIPRIMA,
  calculateDAI,
  calculateOtherTaxes,
  calculateOperatingFees,
  calculateProfessionalFees,
  calculateTotalImport,
  validateImportData
};
