const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const engine = require('../src/engines/gtVehicleImport');
const {
  decimal,
  createMemoryRepository,
  VALIDATION_STATUS,
  CALCULATION_STATUS,
  TAX_BASE_SOURCE,
  EXCHANGE_RATE_TYPES
} = engine;

// Catálogo base en memoria equivalente a migración 030 (para pruebas deterministas)
function buildStandardSeed() {
  return {
    vehicleCategories: [
      { code: 'ELECTRICO', name: 'Vehículo Eléctrico', default_sac_chapter: '8703.80', matching_criteria: { fuel_types: ['ELECTRICO', 'BEV', 'HIDROGENO'] }, priority: 10, legal_basis: 'Decreto 10-2012 Art. 114; Decreto 40-2022', official_source: 'SAT/MEM', validation_status: VALIDATION_STATUS.VALIDATED_OFFICIAL },
      { code: 'HIBRIDO', name: 'Vehículo Híbrido', default_sac_chapter: '8703.40', matching_criteria: { fuel_types: ['HIBRIDO', 'HYBRID', 'PHEV'] }, priority: 15, legal_basis: 'Decreto 10-2012 Art. 114; Decreto 40-2022', official_source: 'SAT/MEM', validation_status: VALIDATION_STATUS.VALIDATED_OFFICIAL },
      { code: 'MOTOCICLETA', name: 'Motocicleta', default_sac_chapter: '8711', matching_criteria: { vehicle_types: ['MOTOCICLETA', 'MOTO'] }, priority: 20, legal_basis: 'Decreto 10-2012 Art. 114 (10%)', official_source: 'SAT', validation_status: VALIDATION_STATUS.VALIDATED_OFFICIAL },
      { code: 'CUATRIMOTO', name: 'Cuatrimoto', default_sac_chapter: '8703.21', matching_criteria: { vehicle_types: ['CUATRIMOTO', 'ATV'] }, priority: 25, legal_basis: 'Decreto 10-2012 Art. 114 (20%)', official_source: 'SAT', validation_status: VALIDATION_STATUS.VALIDATED_OFFICIAL },
      { code: 'TRIMOTO', name: 'Trimoto', default_sac_chapter: '8703.21', matching_criteria: { vehicle_types: ['TRIMOTO', 'TRICIMOTO'] }, priority: 26, legal_basis: 'Decreto 10-2012 Art. 114 (20%)', official_source: 'SAT', validation_status: VALIDATION_STATUS.VALIDATED_OFFICIAL },
      { code: 'CAMION_CARGA_PESADA', name: 'Camión > 2.5 ton', default_sac_chapter: '8704', matching_criteria: { vehicle_types: ['CAMION', 'TRUCK'], load_capacity_tons_gt: 2.5 }, priority: 40, legal_basis: 'Decreto 10-2012 Art. 114 (5%)', official_source: 'SAT', validation_status: VALIDATION_STATUS.VALIDATED_OFFICIAL },
      { code: 'PICKUP_CARGA_LIVIANA', name: 'Pick-up <= 2.5 ton', default_sac_chapter: '8704', matching_criteria: { vehicle_types: ['PICKUP', 'PICK-UP'], load_capacity_tons_lte: 2.5 }, priority: 45, legal_basis: 'Decreto 10-2012 Art. 114 (5%)', official_source: 'SAT', validation_status: VALIDATION_STATUS.VALIDATED_OFFICIAL },
      { code: 'AUTOBUS_10_MAS', name: 'Autobús 10+ pasajeros', default_sac_chapter: '8702', matching_criteria: { vehicle_types: ['AUTOBUS', 'BUS'], passengers_min: 10 }, priority: 50, legal_basis: 'Decreto 10-2012 Art. 114 (5%)', official_source: 'SAT', validation_status: VALIDATION_STATUS.VALIDATED_OFFICIAL },
      { code: 'VEHICULO_ESPECIAL', name: 'Vehículo Especial', default_sac_chapter: '8705', matching_criteria: { vehicle_types: ['ESPECIAL', 'GRUA', 'MIXER', 'FUNEBRE'] }, priority: 55, legal_basis: 'Decreto 10-2012 Art. 114 (20%)', official_source: 'SAT', validation_status: VALIDATION_STATUS.VALIDATED_OFFICIAL },
      { code: 'VEHICULO_4X4_DOBLE_RANGO', name: '4x4 Doble Rango', default_sac_chapter: '8703', matching_criteria: { traction: ['4X4', '4WD'], two_range_transfer_case: true }, priority: 60, legal_basis: 'Decreto 10-2012 Art. 114 (15%)', official_source: 'SAT', validation_status: VALIDATION_STATUS.VALIDATED_OFFICIAL },
      { code: 'PASAJEROS_6_A_9', name: '6 a 9 Pasajeros', default_sac_chapter: '8703', matching_criteria: { passengers_min: 6, passengers_max: 9 }, priority: 65, legal_basis: 'Decreto 10-2012 Art. 114 (15%)', official_source: 'SAT', validation_status: VALIDATION_STATUS.VALIDATED_OFFICIAL },
      { code: 'SUV_HASTA_5', name: 'SUV hasta 5 pasajeros', default_sac_chapter: '8703', matching_criteria: { vehicle_types: ['SUV', 'CAMIONETA'], passengers_max: 5 }, priority: 70, legal_basis: 'Decreto 10-2012 Art. 114 (20%)', official_source: 'SAT', validation_status: VALIDATION_STATUS.VALIDATED_OFFICIAL },
      { code: 'AUTOMOVIL_TURISMO', name: 'Automóvil de Turismo', default_sac_chapter: '8703', matching_criteria: { vehicle_types: ['AUTOMOVIL', 'SEDAN', 'HATCHBACK'] }, priority: 80, legal_basis: 'Decreto 10-2012 Art. 114 (20%)', official_source: 'SAT', validation_status: VALIDATION_STATUS.VALIDATED_OFFICIAL }
    ],
    taxRules: [
      { rule_code: 'GT_IVA_GENERAL_12', version: 1, tax_type: 'IVA', vehicle_category_code: null, conditions: {}, rate_percent: 12, tax_base_method: 'IVA_SAT_OR_INVOICE_OR_CIF_PLUS_DAI', legal_basis: 'Decreto 27-92 Arts. 10, 13 y 55', official_source: 'SAT', effective_from: '1992-07-01', effective_to: null, validation_status: VALIDATION_STATUS.VALIDATED_OFFICIAL, priority: 100 },
      { rule_code: 'GT_IVA_ELECTRICO_EXENTO_40_2022', version: 1, tax_type: 'IVA', vehicle_category_code: 'ELECTRICO', conditions: { max_age_years: 5, disallowed_title_types: ['SALVAGE'], requires_mem_resolution: true }, rate_percent: 0, tax_base_method: 'EXEMPT', legal_basis: 'Decreto 40-2022', official_source: 'MEM/SAT', effective_from: '2022-08-30', effective_to: '2027-08-29', validation_status: VALIDATION_STATUS.PENDING_OFFICIAL_VERIFICATION, priority: 10 },
      { rule_code: 'GT_IPRIMA_ELECTRICO_EXENTO_40_2022', version: 1, tax_type: 'IPRIMA', vehicle_category_code: 'ELECTRICO', conditions: { max_age_years: 5, disallowed_title_types: ['SALVAGE'], requires_mem_resolution: true }, rate_percent: 0, tax_base_method: 'EXEMPT', legal_basis: 'Decreto 40-2022', official_source: 'MEM/SAT', effective_from: '2022-08-30', effective_to: '2027-08-29', validation_status: VALIDATION_STATUS.PENDING_OFFICIAL_VERIFICATION, priority: 10 },
      { rule_code: 'GT_IPRIMA_ELECTRICO_BASE_5', version: 1, tax_type: 'IPRIMA', vehicle_category_code: 'ELECTRICO', conditions: {}, rate_percent: 5, tax_base_method: 'IPRIMA_SAT_OR_INVOICE', legal_basis: 'Decreto 10-2012 Art. 114', official_source: 'SAT', effective_from: '2013-01-01', effective_to: null, validation_status: VALIDATION_STATUS.VALIDATED_OFFICIAL, priority: 20 },
      { rule_code: 'GT_IPRIMA_HIBRIDO_EXENTO_40_2022', version: 1, tax_type: 'IPRIMA', vehicle_category_code: 'HIBRIDO', conditions: { max_age_years: 5, disallowed_title_types: ['SALVAGE'], requires_mem_resolution: true }, rate_percent: 0, tax_base_method: 'EXEMPT', legal_basis: 'Decreto 40-2022', official_source: 'MEM/SAT', effective_from: '2022-08-30', effective_to: '2027-08-29', validation_status: VALIDATION_STATUS.PENDING_OFFICIAL_VERIFICATION, priority: 10 },
      { rule_code: 'GT_IPRIMA_HIBRIDO_BASE_5', version: 1, tax_type: 'IPRIMA', vehicle_category_code: 'HIBRIDO', conditions: {}, rate_percent: 5, tax_base_method: 'IPRIMA_SAT_OR_INVOICE', legal_basis: 'Decreto 10-2012 Art. 114', official_source: 'SAT', effective_from: '2013-01-01', effective_to: null, validation_status: VALIDATION_STATUS.VALIDATED_OFFICIAL, priority: 20 },
      { rule_code: 'GT_IPRIMA_AUTOMOVIL_20', version: 1, tax_type: 'IPRIMA', vehicle_category_code: 'AUTOMOVIL_TURISMO', conditions: {}, rate_percent: 20, tax_base_method: 'IPRIMA_SAT_OR_INVOICE', legal_basis: 'Decreto 10-2012 Art. 114', official_source: 'SAT', effective_from: '2013-01-01', effective_to: null, validation_status: VALIDATION_STATUS.VALIDATED_OFFICIAL, priority: 50 },
      { rule_code: 'GT_IPRIMA_SUV_5_20', version: 1, tax_type: 'IPRIMA', vehicle_category_code: 'SUV_HASTA_5', conditions: {}, rate_percent: 20, tax_base_method: 'IPRIMA_SAT_OR_INVOICE', legal_basis: 'Decreto 10-2012 Art. 114', official_source: 'SAT', effective_from: '2013-01-01', effective_to: null, validation_status: VALIDATION_STATUS.VALIDATED_OFFICIAL, priority: 50 },
      { rule_code: 'GT_IPRIMA_PASAJEROS_6_9_15', version: 1, tax_type: 'IPRIMA', vehicle_category_code: 'PASAJEROS_6_A_9', conditions: {}, rate_percent: 15, tax_base_method: 'IPRIMA_SAT_OR_INVOICE', legal_basis: 'Decreto 10-2012 Art. 114', official_source: 'SAT', effective_from: '2013-01-01', effective_to: null, validation_status: VALIDATION_STATUS.VALIDATED_OFFICIAL, priority: 50 },
      { rule_code: 'GT_IPRIMA_4X4_DOBLE_RANGO_15', version: 1, tax_type: 'IPRIMA', vehicle_category_code: 'VEHICULO_4X4_DOBLE_RANGO', conditions: {}, rate_percent: 15, tax_base_method: 'IPRIMA_SAT_OR_INVOICE', legal_basis: 'Decreto 10-2012 Art. 114', official_source: 'SAT', effective_from: '2013-01-01', effective_to: null, validation_status: VALIDATION_STATUS.VALIDATED_OFFICIAL, priority: 50 },
      { rule_code: 'GT_IPRIMA_PICKUP_LIVIANO_5', version: 1, tax_type: 'IPRIMA', vehicle_category_code: 'PICKUP_CARGA_LIVIANA', conditions: {}, rate_percent: 5, tax_base_method: 'IPRIMA_SAT_OR_INVOICE', legal_basis: 'Decreto 10-2012 Art. 114', official_source: 'SAT', effective_from: '2013-01-01', effective_to: null, validation_status: VALIDATION_STATUS.VALIDATED_OFFICIAL, priority: 50 },
      { rule_code: 'GT_IPRIMA_CAMION_PESADO_5', version: 1, tax_type: 'IPRIMA', vehicle_category_code: 'CAMION_CARGA_PESADA', conditions: {}, rate_percent: 5, tax_base_method: 'IPRIMA_SAT_OR_INVOICE', legal_basis: 'Decreto 10-2012 Art. 114', official_source: 'SAT', effective_from: '2013-01-01', effective_to: null, validation_status: VALIDATION_STATUS.VALIDATED_OFFICIAL, priority: 50 },
      { rule_code: 'GT_IPRIMA_AUTOBUS_10_MAS_5', version: 1, tax_type: 'IPRIMA', vehicle_category_code: 'AUTOBUS_10_MAS', conditions: {}, rate_percent: 5, tax_base_method: 'IPRIMA_SAT_OR_INVOICE', legal_basis: 'Decreto 10-2012 Art. 114', official_source: 'SAT', effective_from: '2013-01-01', effective_to: null, validation_status: VALIDATION_STATUS.VALIDATED_OFFICIAL, priority: 50 },
      { rule_code: 'GT_IPRIMA_MOTOCICLETA_10', version: 1, tax_type: 'IPRIMA', vehicle_category_code: 'MOTOCICLETA', conditions: {}, rate_percent: 10, tax_base_method: 'IPRIMA_SAT_OR_INVOICE', legal_basis: 'Decreto 10-2012 Art. 114', official_source: 'SAT', effective_from: '2013-01-01', effective_to: null, validation_status: VALIDATION_STATUS.VALIDATED_OFFICIAL, priority: 50 },
      { rule_code: 'GT_IPRIMA_CUATRIMOTO_20', version: 1, tax_type: 'IPRIMA', vehicle_category_code: 'CUATRIMOTO', conditions: {}, rate_percent: 20, tax_base_method: 'IPRIMA_SAT_OR_INVOICE', legal_basis: 'Decreto 10-2012 Art. 114', official_source: 'SAT', effective_from: '2013-01-01', effective_to: null, validation_status: VALIDATION_STATUS.VALIDATED_OFFICIAL, priority: 50 },
      { rule_code: 'GT_IPRIMA_TRIMOTO_20', version: 1, tax_type: 'IPRIMA', vehicle_category_code: 'TRIMOTO', conditions: {}, rate_percent: 20, tax_base_method: 'IPRIMA_SAT_OR_INVOICE', legal_basis: 'Decreto 10-2012 Art. 114', official_source: 'SAT', effective_from: '2013-01-01', effective_to: null, validation_status: VALIDATION_STATUS.VALIDATED_OFFICIAL, priority: 50 },
      { rule_code: 'GT_IPRIMA_ESPECIAL_20', version: 1, tax_type: 'IPRIMA', vehicle_category_code: 'VEHICULO_ESPECIAL', conditions: {}, rate_percent: 20, tax_base_method: 'IPRIMA_SAT_OR_INVOICE', legal_basis: 'Decreto 10-2012 Art. 114', official_source: 'SAT', effective_from: '2013-01-01', effective_to: null, validation_status: VALIDATION_STATUS.VALIDATED_OFFICIAL, priority: 50 },
      // Regla vencida para verificar que NUNCA se aplica
      { rule_code: 'GT_IVA_VENCIDA_99', version: 1, tax_type: 'IVA', vehicle_category_code: null, conditions: {}, rate_percent: 99, tax_base_method: 'CIF_PLUS_DAI', legal_basis: 'Regla histórica expirada', official_source: 'TEST', effective_from: '1990-01-01', effective_to: '1991-12-31', validation_status: VALIDATION_STATUS.DEPRECATED, priority: 1 }
    ],
    satIvaValues: [
      { fiscal_year: 2026, agreement_number: 'TEST-SAT-IVA', brand: 'TOYOTA', line: 'COROLLA', model_year: 2020, fuel_type: 'GASOLINA', engine_cc: 1800, taxable_value_gtq: 95000.00, effective_from: '2026-01-01', effective_to: '2026-12-31', source_document: 'TEST', validation_status: VALIDATION_STATUS.VALIDATED_OFFICIAL }
    ],
    satIprimaValues: [
      { fiscal_year: 2026, agreement_number: 'TEST-SAT-IPRIMA', brand: 'TOYOTA', line: 'COROLLA', model_year: 2020, fuel_type: 'GASOLINA', engine_cc: 1800, taxable_value_gtq: 98500.00, effective_from: '2026-01-01', effective_to: '2026-12-31', source_document: 'TEST', validation_status: VALIDATION_STATUS.VALIDATED_OFFICIAL }
    ],
    customsTariffs: [
      { sac_code: '8703', description: 'Automóviles de turismo', vehicle_category_code: 'AUTOMOVIL_TURISMO', origin_country: null, trade_agreement: 'NMF', dai_rate_percent: null, legal_basis: 'SAC Cap. 87', official_source: 'SIECA/SAT', effective_from: '2022-01-01', effective_to: null, validation_status: VALIDATION_STATUS.PENDING_OFFICIAL_VERIFICATION },
      { sac_code: '8703.23.90.00', description: 'Automóvil 1500-3000cc origen US DR-CAFTA', vehicle_category_code: 'AUTOMOVIL_TURISMO', origin_country: 'US', trade_agreement: 'DR-CAFTA', dai_rate_percent: 0, legal_basis: 'DR-CAFTA / SAC 8703.23.90.00', official_source: 'MINECO/SAT', effective_from: '2022-01-01', effective_to: null, validation_status: VALIDATION_STATUS.VALIDATED_OFFICIAL },
      { sac_code: '8703.23.90.00', description: 'Automóvil 1500-3000cc NMF', vehicle_category_code: 'AUTOMOVIL_TURISMO', origin_country: null, trade_agreement: 'NMF', dai_rate_percent: 15, legal_basis: 'SAC 8703.23.90.00 NMF (ejemplo de prueba)', official_source: 'TEST', effective_from: '2022-01-01', effective_to: null, validation_status: VALIDATION_STATUS.VALIDATED_OFFICIAL }
    ],
    exchangeRates: [
      { rate_date: '2026-12-05', rate_type: EXCHANGE_RATE_TYPES.OFFICIAL_BANGUAT, rate: 7.70, source: 'BANGUAT_TEST', validation_status: VALIDATION_STATUS.VALIDATED_OFFICIAL },
      { rate_date: '2026-12-05', rate_type: EXCHANGE_RATE_TYPES.COMMERCIAL, rate: 7.70, source: 'COMERCIAL_TEST', validation_status: VALIDATION_STATUS.ESTIMATED_REFERENCE }
    ],
    operatingFees: [
      { fee_code: 'MANEJO_DOCUMENTOS', concept: 'Manejo de documentos', fee_group: 'OPERATING_FEE', unit_price: 150.00, default_quantity: 1, currency: 'GTQ', conditions: {}, provider: 'TARIFARIO_REFERENCIA_INTERNO', effective_from: '2026-01-01', effective_to: null, is_official_rate: false, validation_status: VALIDATION_STATUS.ESTIMATED_REFERENCE },
      { fee_code: 'DESPACHO_VEHICULOS', concept: 'Despacho de vehículos', fee_group: 'OPERATING_FEE', unit_price: 1400.00, default_quantity: 1, currency: 'GTQ', conditions: {}, provider: 'TARIFARIO_REFERENCIA_INTERNO', effective_from: '2026-01-01', effective_to: null, is_official_rate: false, validation_status: VALIDATION_STATUS.ESTIMATED_REFERENCE },
      { fee_code: 'ALMACENAJE', concept: 'Almacenaje', fee_group: 'OPERATING_FEE', unit_price: 0.00, default_quantity: 1, currency: 'GTQ', conditions: {}, provider: 'TARIFARIO_REFERENCIA_INTERNO', effective_from: '2026-01-01', effective_to: null, is_official_rate: false, validation_status: VALIDATION_STATUS.ESTIMATED_REFERENCE },
      { fee_code: 'ENDOSO', concept: 'Endoso', fee_group: 'OPERATING_FEE', unit_price: 0.00, default_quantity: 1, currency: 'GTQ', conditions: {}, provider: 'TARIFARIO_REFERENCIA_INTERNO', effective_from: '2026-01-01', effective_to: null, is_official_rate: false, validation_status: VALIDATION_STATUS.ESTIMATED_REFERENCE },
      { fee_code: 'CARTA_PODER', concept: 'Carta poder', fee_group: 'OPERATING_FEE', unit_price: 150.00, default_quantity: 1, currency: 'GTQ', conditions: {}, provider: 'TARIFARIO_REFERENCIA_INTERNO', effective_from: '2026-01-01', effective_to: null, is_official_rate: false, validation_status: VALIDATION_STATUS.ESTIMATED_REFERENCE },
      { fee_code: 'FUMIGACION', concept: 'Fumigación', fee_group: 'OPERATING_FEE', unit_price: 0.00, default_quantity: 1, currency: 'GTQ', conditions: {}, provider: 'TARIFARIO_REFERENCIA_INTERNO', effective_from: '2026-01-01', effective_to: null, is_official_rate: false, validation_status: VALIDATION_STATUS.ESTIMATED_REFERENCE },
      { fee_code: 'PLACAS', concept: 'Placas', fee_group: 'OPERATING_FEE', unit_price: 1500.00, default_quantity: 1, currency: 'GTQ', conditions: {}, provider: 'TARIFARIO_REFERENCIA_INTERNO', effective_from: '2026-01-01', effective_to: null, is_official_rate: false, validation_status: VALIDATION_STATUS.ESTIMATED_REFERENCE },
      { fee_code: 'FOTOCOPIAS', concept: 'Fotocopias', fee_group: 'OPERATING_FEE', unit_price: 25.00, default_quantity: 1, currency: 'GTQ', conditions: {}, provider: 'TARIFARIO_REFERENCIA_INTERNO', effective_from: '2026-01-01', effective_to: null, is_official_rate: false, validation_status: VALIDATION_STATUS.ESTIMATED_REFERENCE },
      { fee_code: 'FORMULARIO_IPRIMA_SALVAGE', concept: 'Formulario IPRIMA Salvage', fee_group: 'OPERATING_FEE', unit_price: 50.00, default_quantity: 1, currency: 'GTQ', conditions: { title_types: ['SALVAGE'] }, provider: 'TARIFARIO_REFERENCIA_INTERNO', effective_from: '2026-01-01', effective_to: null, is_official_rate: false, validation_status: VALIDATION_STATUS.ESTIMATED_REFERENCE },
      { fee_code: 'HONORARIOS_POLIZA', concept: 'Honorarios y póliza', fee_group: 'PROFESSIONAL_FEE', unit_price: 850.00, default_quantity: 1, currency: 'GTQ', conditions: {}, provider: 'TARIFARIO_REFERENCIA_INTERNO', effective_from: '2026-01-01', effective_to: null, is_official_rate: false, validation_status: VALIDATION_STATUS.ESTIMATED_REFERENCE }
    ]
  };
}

// ============================================================================
// 1. PRUEBA DE ARITMÉTICA DECIMAL EXACTA
// ============================================================================
test('decimal: aritmética exacta y redondeo HALF_UP sin errores IEEE-754', () => {
  assert.equal(decimal.addMoney(0.1, 0.2), 0.3);
  assert.equal(decimal.applyPercent(132967.84, 12), 15956.14);
  assert.equal(decimal.applyPercent(132967.84, 20), 26593.57);
  assert.equal(decimal.divMoney(46674.71, 7.70), 6061.65);
  assert.equal(decimal.roundHalfUp(10.005, 2), 10.01);
  assert.throws(() => decimal.divMoney(100, 0), RangeError);
});

// ============================================================================
// 2. PRUEBA UNITARIA DE REFERENCIA (SECCIÓN 8: CHEVROLET 2015)
// ============================================================================
test('PRUEBA DE REFERENCIA (Sección 8): Chevrolet 2015 reproduce liquidación exacta al centavo', async () => {
  const repo = createMemoryRepository(buildStandardSeed());

  const result = await engine.calculateTotalImport({
    brand: 'Chevrolet',
    line: 'Sedan',
    modelYear: 2015,
    vehicleType: 'Automóvil',
    passengers: 5,
    fuelType: 'Gasolina',
    condition: 'USADO',
    titleType: 'SALVAGE', // activa Formulario IPRIMA Salvage Q50 -> total gastos = Q3,275.00
    fobUsd: 15000.00,     // costo de adquisición: NO debe sumarse al total de internación
    freightUsd: 1500.00,
    insuranceUsd: 200.00,
    importDate: '2026-12-05',
    officialExchangeRate: 7.70,
    commercialExchangeRate: 7.70,
    overrides: {
      ivaBaseGtq: 132967.84,
      iprimaBaseGtq: 132967.84,
      daiAmountGtq: 0.00 // exclusivamente para esta prueba
    }
  }, { repository: repo });

  assert.equal(result.ivaRatePercent, 12);
  assert.equal(result.ivaAmountGtq, 15956.14);
  assert.equal(result.iprimaRatePercent, 20);
  assert.equal(result.iprimaAmountGtq, 26593.57);
  assert.equal(result.daiAmountGtq, 0);
  assert.equal(result.totalTaxesGtq, 42549.71);
  assert.equal(result.totalOperatingFeesGtq, 3275.00);
  assert.equal(result.professionalFees.totalGtq, 850.00);
  assert.equal(result.totalImportGtq, 46674.71);
  assert.equal(result.totalImportUsd, 6061.65);

  // Verificar que el costo del vehículo (FOB $15,000) NO se sumó
  assert.ok(result.totalImportGtq < 50000, 'El costo de adquisición del vehículo no debe sumarse a internación');
  assert.equal(result.vehicleClassification.code, 'AUTOMOVIL_TURISMO');
  assert.ok(result.legalBasesApplied.length >= 3);
});

// ============================================================================
// 3. PRUEBAS UNITARIAS INDIVIDUALES DE CADA FUNCIÓN DEL MOTOR
// ============================================================================
test('validateImportData(): rechaza valores negativos, fechas inválidas y advierte documentación', () => {
  const bad = engine.validateImportData({
    fobUsd: -100,
    freightUsd: -50,
    officialExchangeRate: 0,
    importDate: '05/12/2026',
    modelYear: 1850
  });
  assert.equal(bad.valid, false);
  assert.ok(bad.errors.length >= 4);

  const okWithWarnings = engine.validateImportData({
    brand: 'Toyota',
    modelYear: 2020,
    fobUsd: 8000,
    freightUsd: 1200,
    insuranceUsd: 150,
    titleType: 'SALVAGE',
    hasOriginalInvoice: false,
    hasBankProof: false,
    hasPropertyTitle: false,
    importDate: '2026-12-05'
  });
  assert.equal(okWithWarnings.valid, true);
  assert.ok(okWithWarnings.warnings.length >= 3);
  assert.ok(okWithWarnings.pendingValidations.length >= 1);
});

test('classifyVehicle(): clasifica todas las categorías del Art. 114 Decreto 10-2012', async () => {
  const repo = createMemoryRepository(buildStandardSeed());
  const cases = [
    [{ vehicleType: 'Automóvil', passengers: 5, fuelType: 'Gasolina' }, 'AUTOMOVIL_TURISMO'],
    [{ vehicleType: 'SUV', passengers: 5, fuelType: 'Gasolina' }, 'SUV_HASTA_5'],
    [{ vehicleType: 'SUV', passengers: 7, fuelType: 'Gasolina' }, 'PASAJEROS_6_A_9'],
    [{ vehicleType: 'SUV', passengers: 5, traction: '4x4', twoRangeTransferCase: true }, 'VEHICULO_4X4_DOBLE_RANGO'],
    [{ vehicleType: 'Pick-up', loadCapacityTons: 1.0 }, 'PICKUP_CARGA_LIVIANA'],
    [{ vehicleType: 'Camión', loadCapacityTons: 5.0 }, 'CAMION_CARGA_PESADA'],
    [{ vehicleType: 'Autobús', passengers: 30 }, 'AUTOBUS_10_MAS'],
    [{ vehicleType: 'Motocicleta' }, 'MOTOCICLETA'],
    [{ vehicleType: 'Cuatrimoto' }, 'CUATRIMOTO'],
    [{ vehicleType: 'Trimoto' }, 'TRIMOTO'],
    [{ vehicleType: 'Automóvil', fuelType: 'Eléctrico' }, 'ELECTRICO'],
    [{ vehicleType: 'SUV', fuelType: 'Híbrido' }, 'HIBRIDO'],
    [{ vehicleType: 'Grúa' }, 'VEHICULO_ESPECIAL']
  ];
  for (const [input, expectedCode] of cases) {
    const cls = await engine.classifyVehicle(input, repo);
    assert.equal(cls?.code, expectedCode, `Falló clasificación para ${JSON.stringify(input)}`);
  }
});

test('getApplicableTaxRules(): ignora reglas vencidas y aplica exenciones Decreto 40-2022 solo con MEM', async () => {
  const repo = createMemoryRepository(buildStandardSeed());

  // Eléctrico SIN resolución MEM -> paga IVA 12% e IPRIMA 5%
  const elecCls = { code: 'ELECTRICO' };
  const withoutMem = await engine.getApplicableTaxRules(elecCls, {
    modelYear: 2024, titleType: 'CLEAN', hasMemExemptionResolution: false, importDate: '2026-12-05'
  }, repo);
  assert.equal(withoutMem.ivaRule.rate_percent, 12);
  assert.equal(withoutMem.iprimaRule.rate_percent, 5);

  // Eléctrico CON resolución MEM, título Clean, <= 5 años -> IVA 0% e IPRIMA 0%
  const withMem = await engine.getApplicableTaxRules(elecCls, {
    modelYear: 2024, titleType: 'CLEAN', hasMemExemptionResolution: true, importDate: '2026-12-05'
  }, repo);
  assert.equal(withMem.ivaRule.rate_percent, 0);
  assert.equal(withMem.iprimaRule.rate_percent, 0);

  // Híbrido CON resolución MEM -> IVA 12% (NO exento), IPRIMA 0% (exento)
  const hybridWithMem = await engine.getApplicableTaxRules({ code: 'HIBRIDO' }, {
    modelYear: 2024, titleType: 'CLEAN', hasMemExemptionResolution: true, importDate: '2026-12-05'
  }, repo);
  assert.equal(hybridWithMem.ivaRule.rate_percent, 12);
  assert.equal(hybridWithMem.iprimaRule.rate_percent, 0);
});

test('getSATValueIVA() y getSATValueIPRIMA(): consultas independientes, criterio subsidiario y nunca inventan valores', async () => {
  const repo = createMemoryRepository(buildStandardSeed());

  // Coincidencia exacta independiente (IVA = 95,000 vs IPRIMA = 98,500)
  const ivaExact = await engine.getSATValueIVA({ brand: 'Toyota', line: 'Corolla', modelYear: 2020, importDate: '2026-12-05' }, repo);
  const iprimaExact = await engine.getSATValueIPRIMA({ brand: 'Toyota', line: 'Corolla', modelYear: 2020, importDate: '2026-12-05' }, repo);
  assert.equal(ivaExact.valueGtq, 95000);
  assert.equal(iprimaExact.valueGtq, 98500);
  assert.equal(ivaExact.source, TAX_BASE_SOURCE.SAT_IVA_TABLE_EXACT);
  assert.equal(iprimaExact.source, TAX_BASE_SOURCE.SAT_IPRIMA_TABLE_EXACT);

  // Criterio subsidiario año inmediato anterior (2021 -> usa 2020)
  const ivaSub = await engine.getSATValueIVA({ brand: 'Toyota', line: 'Corolla', modelYear: 2021, importDate: '2026-12-05' }, repo);
  assert.equal(ivaSub.valueGtq, 95000);
  assert.equal(ivaSub.source, TAX_BASE_SOURCE.SAT_IVA_TABLE_SUBSIDIARY);

  // Vehículo ausente -> null (NUNCA 0 ni inventado)
  const missing = await engine.getSATValueIVA({ brand: 'Lamborghini', line: 'Urus', modelYear: 2024, importDate: '2026-12-05' }, repo);
  assert.equal(missing.found, false);
  assert.equal(missing.valueGtq, null);
});

test('getExchangeRate() y calculateCIF(): exactitud decimal y no sustitución por cero', async () => {
  const repo = createMemoryRepository(buildStandardSeed());
  const tcOficial = await engine.getExchangeRate(EXCHANGE_RATE_TYPES.OFFICIAL_BANGUAT, '2026-12-05', null, repo);
  assert.equal(tcOficial.rate, 7.70);

  const cif = engine.calculateCIF({ fobUsd: 10000, freightUsd: 1250.50, insuranceUsd: 120.25 }, tcOficial.rate);
  assert.equal(cif.cifUsd, 11370.75);
  assert.equal(cif.cifGtq, 87554.78); // 11370.75 * 7.70 = 87554.775 -> HALF_UP = 87554.78

  // Faltando seguro -> cifUsd y cifGtq deben ser null
  const incompleteCif = engine.calculateCIF({ fobUsd: 10000, freightUsd: 1250 }, 7.70);
  assert.equal(incompleteCif.complete, false);
  assert.equal(incompleteCif.cifUsd, null);
  assert.equal(incompleteCif.cifGtq, null);
});

test('calculateDAI(): NUNCA asume DAI = 0 si no existe tarifa verificada, y calcula bien cuando existe', async () => {
  const repo = createMemoryRepository(buildStandardSeed());
  const cif = { cifGtq: 100000 };

  // Partida general 8703 con dai_rate_percent = NULL -> debe devolver null y pendingValidation
  const unknownDai = await engine.calculateDAI({ sacCode: '8703', importDate: '2026-12-05' }, cif, { code: 'AUTOMOVIL_TURISMO' }, repo);
  assert.equal(unknownDai.daiRatePercent, null);
  assert.equal(unknownDai.daiAmountGtq, null);
  assert.ok(unknownDai.pendingValidations.length > 0);

  // Inciso 10 dígitos con DR-CAFTA origen US -> 0% verificado
  const caftaDai = await engine.calculateDAI({ sacCode: '8703.23.90.00', originCountry: 'US', importDate: '2026-12-05' }, cif, { code: 'AUTOMOVIL_TURISMO' }, repo);
  assert.equal(caftaDai.daiRatePercent, 0);
  assert.equal(caftaDai.daiAmountGtq, 0);

  // Inciso 10 dígitos NMF sin TLC (origen JP) -> 15% = Q15,000.00
  const nmfDai = await engine.calculateDAI({ sacCode: '8703.23.90.00', originCountry: 'JP', importDate: '2026-12-05' }, cif, { code: 'AUTOMOVIL_TURISMO' }, repo);
  assert.equal(nmfDai.daiRatePercent, 15);
  assert.equal(nmfDai.daiAmountGtq, 15000);
});

test('determineIVABase(), determineIPRIMABase(), calculateIVA(), calculateIPRIMA(), calculateOtherTaxes()', () => {
  const ivaRule = { rule_code: 'GT_IVA_GENERAL_12', rate_percent: 12, tax_base_method: 'IVA_SAT_OR_INVOICE_OR_CIF_PLUS_DAI', legal_basis: 'Decreto 27-92', validation_status: VALIDATION_STATUS.VALIDATED_OFFICIAL };
  const iprimaRule = { rule_code: 'GT_IPRIMA_AUTOMOVIL_20', rate_percent: 20, tax_base_method: 'IPRIMA_SAT_OR_INVOICE', legal_basis: 'Decreto 10-2012', validation_status: VALIDATION_STATUS.VALIDATED_OFFICIAL };

  const cif = { cifGtq: 80000 };
  const dai = { daiAmountGtq: 12000 };
  const satIva = { found: true, valueGtq: 95000, source: TAX_BASE_SOURCE.SAT_IVA_TABLE_EXACT };
  const satIprima = { found: true, valueGtq: 98500, source: TAX_BASE_SOURCE.SAT_IPRIMA_TABLE_EXACT };

  // Sin factura bancarizada -> IVA usa tabla SAT IVA + DAI (95,000 + 12,000 = 107,000), IPRIMA usa tabla SAT IPRIMA (98,500)
  const ivaBase = engine.determineIVABase({ condition: 'USADO', modelYear: 2020, hasOriginalInvoice: false, hasBankProof: false, importDate: '2026-12-05' }, cif, dai, satIva, ivaRule);
  const iprimaBase = engine.determineIPRIMABase({ condition: 'USADO', modelYear: 2020, hasOriginalInvoice: false, hasBankProof: false, importDate: '2026-12-05' }, cif, satIprima, iprimaRule);
  assert.equal(ivaBase.baseGtq, 107000);
  assert.equal(iprimaBase.baseGtq, 98500);

  const iva = engine.calculateIVA(ivaBase, ivaRule);
  const iprima = engine.calculateIPRIMA(iprimaBase, iprimaRule);
  assert.equal(iva.amountGtq, 12840);
  assert.equal(iprima.amountGtq, 19700);

  const others = engine.calculateOtherTaxes({}, cif, []);
  assert.equal(others.totalGtq, 0);
});

test('calculateOperatingFees() y calculateProfessionalFees(): Clean vs Salvage y gastos adicionales USD', async () => {
  const repo = createMemoryRepository(buildStandardSeed());

  // Clean title -> excluye Formulario IPRIMA Salvage (Q50) -> Q3,225.00
  const cleanFees = await engine.calculateOperatingFees({ titleType: 'CLEAN', importDate: '2026-12-05' }, 7.70, repo);
  assert.equal(cleanFees.totalGtq, 3225.00);

  // Salvage title -> incluye Formulario IPRIMA Salvage (Q50) -> Q3,275.00
  const salvageFees = await engine.calculateOperatingFees({ titleType: 'SALVAGE', importDate: '2026-12-05' }, 7.70, repo);
  assert.equal(salvageFees.totalGtq, 3275.00);

  // Gasto adicional en USD ($100 * 7.70 = Q770.00)
  const withExtra = await engine.calculateOperatingFees({
    titleType: 'SALVAGE',
    importDate: '2026-12-05',
    additionalExpenses: [{ concept: 'Almacenaje extra', unitPrice: 100, quantity: 1, currency: 'USD' }]
  }, 7.70, repo);
  assert.equal(withExtra.totalGtq, 4045.00);

  const prof = await engine.calculateProfessionalFees({ importDate: '2026-12-05' }, 7.70, repo);
  assert.equal(prof.totalGtq, 850.00);
});

test('importOfficialCatalog(): valida CSV oficial en modo dryRun y reporta filas con error', async () => {
  const tmpFile = path.join(os.tmpdir(), `sat_iva_test_${Date.now()}.csv`);
  fs.writeFileSync(tmpFile, [
    'marca,linea,anio_modelo,combustible,valor_imponible_gtq',
    'Chevrolet,Cruze,2015,Gasolina,132967.84',
    'Toyota,Corolla,2020,Gasolina,95000.00',
    ',SinMarca,2020,Gasolina,-50'
  ].join('\n'), 'utf8');

  try {
    const res = await engine.importOfficialCatalog({
      filePath: tmpFile,
      targetTable: 'gt_sat_iva_values',
      fiscalYear: 2026,
      agreementNumber: 'Acuerdo-Directorio-SAT-2026',
      effectiveFrom: '2026-01-01',
      effectiveTo: '2026-12-31',
      sourceDocument: 'Tabla Oficial SAT 2026 (CSV)',
      dryRun: true
    });
    assert.equal(res.totalRowsRead, 3);
    assert.equal(res.validCount, 2);
    assert.equal(res.errorCount, 2); // falta marca + valor <= 0
    assert.equal(res.sampleRecords[0].taxable_value_gtq, 132967.84);
  } finally {
    if (fs.existsSync(tmpFile)) fs.unlinkSync(tmpFile);
  }
});
