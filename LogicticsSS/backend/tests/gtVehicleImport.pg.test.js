const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const pool = require('../src/config/db');
const engine = require('../src/engines/gtVehicleImport');

test.after(async () => {
  await pool.end();
});

test('Integración PostgreSQL: Chevrolet 2015 contra tablas reales "LogicticSS".gt_*', async () => {
  const repo = engine.createPgRepository(pool);

  const result = await engine.calculateTotalImport({
    brand: 'Chevrolet',
    line: 'Sedan',
    modelYear: 2015,
    vehicleType: 'Automóvil',
    passengers: 5,
    fuelType: 'Gasolina',
    condition: 'USADO',
    titleType: 'SALVAGE',
    fobUsd: 15000.00,
    freightUsd: 1500.00,
    insuranceUsd: 200.00,
    importDate: '2026-12-05',
    officialExchangeRate: 7.70,
    commercialExchangeRate: 7.70,
    overrides: {
      ivaBaseGtq: 132967.84,
      iprimaBaseGtq: 132967.84,
      daiAmountGtq: 0.00
    }
  }, { repository: repo });

  assert.equal(result.vehicleClassification.code, 'AUTOMOVIL_TURISMO');
  assert.equal(result.ivaRatePercent, 12);
  assert.equal(result.ivaAmountGtq, 15956.14);
  assert.equal(result.iprimaRatePercent, 20);
  assert.equal(result.iprimaAmountGtq, 26593.57);
  assert.equal(result.totalTaxesGtq, 42549.71);
  assert.equal(result.totalOperatingFeesGtq, 3275.00);
  assert.equal(result.professionalFees.totalGtq, 850.00);
  assert.equal(result.totalImportGtq, 46674.71);
  assert.equal(result.totalImportUsd, 6061.65);
});
