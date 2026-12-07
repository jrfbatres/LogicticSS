/**
 * Capa de acceso a datos para el Motor de Cálculo de Internación de Vehículos
 * en Guatemala.
 *
 * Incluye:
 *  - createPgRepository(pool): consultas reales contra PostgreSQL ("LogicticSS")
 *  - createMemoryRepository(seed): repositorio en memoria para pruebas unitarias
 *    deterministas y ejecución aislada.
 */

function isDateWithinRange(targetDate, effectiveFrom, effectiveTo) {
  if (!targetDate) return true;
  const d = String(targetDate).slice(0, 10);
  const from = effectiveFrom ? String(effectiveFrom).slice(0, 10) : null;
  const to = effectiveTo ? String(effectiveTo).slice(0, 10) : null;
  if (from && d < from) return false;
  if (to && d > to) return false;
  return true;
}

/**
 * Repositorio PostgreSQL (esquema "LogicticSS").
 * @param {import('pg').Pool} pool
 */
function createPgRepository(pool) {
  if (!pool) {
    throw new Error('Se requiere una instancia válida de pg.Pool');
  }

  return {
    async getVehicleCategories() {
      const { rows } = await pool.query(`
        SELECT id, code, name, description, default_sac_chapter, matching_criteria,
               priority, legal_basis, official_source, validation_status, active
        FROM "LogicticSS".gt_vehicle_categories
        WHERE active = TRUE
        ORDER BY priority ASC, id ASC
      `);
      return rows;
    },

    async getActiveTaxRules(importDate) {
      const { rows } = await pool.query(`
        SELECT id, rule_code, version, tax_type, vehicle_category_code, conditions,
               rate_percent, tax_base_method, legal_basis, official_source,
               effective_from, effective_to, validation_status, priority, notes, active
        FROM "LogicticSS".gt_tax_rules
        WHERE active = TRUE
          AND effective_from <= $1::date
          AND (effective_to IS NULL OR effective_to >= $1::date)
        ORDER BY priority ASC, version DESC, id ASC
      `, [importDate]);
      return rows;
    },

    async querySatValues(tableName, filters, importDate) {
      const allowedTables = new Set(['gt_sat_iva_values', 'gt_sat_iprima_values']);
      if (!allowedTables.has(tableName)) {
        throw new Error(`Tabla SAT no permitida: ${tableName}`);
      }
      const { rows } = await pool.query(`
        SELECT id, fiscal_year, agreement_number, brand, line, model_year,
               vehicle_type, vehicle_class, passengers, doors, engine_cc,
               cylinders, fuel_type, traction, taxable_value_gtq,
               effective_from, effective_to, source_document, validation_status
        FROM "LogicticSS".${tableName}
        WHERE UPPER(brand) = UPPER($1)
          AND effective_from <= $2::date
          AND (effective_to IS NULL OR effective_to >= $2::date)
        ORDER BY model_year DESC, fiscal_year DESC, id DESC
      `, [filters.brand, importDate]);
      return rows;
    },

    async getCustomsTariffs(importDate) {
      const { rows } = await pool.query(`
        SELECT id, sac_code, description, vehicle_category_code, origin_country,
               trade_agreement, dai_rate_percent, conditions, legal_basis,
               official_source, effective_from, effective_to, validation_status, notes
        FROM "LogicticSS".gt_customs_tariffs
        WHERE active = TRUE
          AND effective_from <= $1::date
          AND (effective_to IS NULL OR effective_to >= $1::date)
        ORDER BY LENGTH(sac_code) DESC, origin_country NULLS LAST, id ASC
      `, [importDate]);
      return rows;
    },

    async getExchangeRate(rateType, importDate) {
      const { rows } = await pool.query(`
        SELECT id, rate_date, rate_type, currency_from, currency_to, rate, source, validation_status
        FROM "LogicticSS".gt_exchange_rates
        WHERE rate_type = $1
          AND currency_from = 'USD'
          AND currency_to = 'GTQ'
          AND rate_date <= $2::date
        ORDER BY rate_date DESC
        LIMIT 1
      `, [rateType, importDate]);
      return rows[0] || null;
    },

    async getOperatingFees(feeGroup, importDate) {
      const { rows } = await pool.query(`
        SELECT id, fee_code, concept, fee_group, unit_price, default_quantity,
               currency, conditions, provider, effective_from, effective_to,
               is_official_rate, validation_status, notes
        FROM "LogicticSS".gt_operating_fees
        WHERE active = TRUE
          AND fee_group = $1
          AND effective_from <= $2::date
          AND (effective_to IS NULL OR effective_to >= $2::date)
        ORDER BY id ASC
      `, [feeGroup, importDate]);
      return rows;
    }
  };
}

/**
 * Repositorio en memoria para pruebas unitarias aisladas.
 * @param {Object} seed
 */
function createMemoryRepository(seed = {}) {
  const vehicleCategories = (seed.vehicleCategories || []).slice();
  const taxRules = (seed.taxRules || []).slice();
  const satIvaValues = (seed.satIvaValues || []).slice();
  const satIprimaValues = (seed.satIprimaValues || []).slice();
  const customsTariffs = (seed.customsTariffs || []).slice();
  const exchangeRates = (seed.exchangeRates || []).slice();
  const operatingFees = (seed.operatingFees || []).slice();

  return {
    async getVehicleCategories() {
      return vehicleCategories
        .filter((c) => c.active !== false)
        .sort((a, b) => (a.priority ?? 100) - (b.priority ?? 100));
    },

    async getActiveTaxRules(importDate) {
      return taxRules
        .filter((r) => r.active !== false && isDateWithinRange(importDate, r.effective_from, r.effective_to))
        .sort((a, b) => (a.priority ?? 100) - (b.priority ?? 100) || (b.version ?? 1) - (a.version ?? 1));
    },

    async querySatValues(tableName, filters, importDate) {
      const list = tableName === 'gt_sat_iva_values' ? satIvaValues : satIprimaValues;
      const targetBrand = String(filters.brand || '').trim().toUpperCase();
      return list
        .filter((v) => String(v.brand || '').trim().toUpperCase() === targetBrand
          && isDateWithinRange(importDate, v.effective_from, v.effective_to))
        .sort((a, b) => (b.model_year ?? 0) - (a.model_year ?? 0));
    },

    async getCustomsTariffs(importDate) {
      return customsTariffs
        .filter((t) => t.active !== false && isDateWithinRange(importDate, t.effective_from, t.effective_to))
        .sort((a, b) => String(b.sac_code || '').length - String(a.sac_code || '').length);
    },

    async getExchangeRate(rateType, importDate) {
      const target = String(importDate || '').slice(0, 10);
      const matches = exchangeRates
        .filter((r) => r.rate_type === rateType && String(r.rate_date).slice(0, 10) <= target)
        .sort((a, b) => String(b.rate_date).localeCompare(String(a.rate_date)));
      return matches[0] || null;
    },

    async getOperatingFees(feeGroup, importDate) {
      return operatingFees
        .filter((f) => f.active !== false
          && f.fee_group === feeGroup
          && isDateWithinRange(importDate, f.effective_from, f.effective_to));
    }
  };
}

module.exports = {
  createPgRepository,
  createMemoryRepository,
  isDateWithinRange
};
