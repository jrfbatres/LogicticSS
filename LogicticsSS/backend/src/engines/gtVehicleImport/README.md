# Motor de Cálculo de Internación de Vehículos — Guatemala

Módulo tributario independiente y desacoplado para calcular impuestos (IVA, IPRIMA, DAI y otros tributos), gastos operativos y honorarios en la importación definitiva de vehículos en Guatemala.

> **Alcance:** Solo base de datos, migraciones, catálogos normativos, reglas tributarias, funciones de cálculo, importador de catálogos oficiales y pruebas unitarias. No modifica el motor de El Salvador ni agrega rutas o interfaz gráfica.

## 1. Arquitectura y Archivos

- `backend/migrations/029_gt_vehicle_import_schema.sql`: Crea las 7 tablas `gt_*` en el esquema `"LogicticSS"`.
- `backend/migrations/030_gt_vehicle_import_seed.sql`: Carga 15 clasificaciones vehiculares, 19 reglas tributarias versionadas, 7 encabezados SAC de referencia y el tarifario inicial de gastos operativos y honorarios.
- `backend/src/engines/gtVehicleImport/decimal.js`: Aritmética decimal exacta (`BigInt`, escala interna `10^8`) con redondeo fiscal `HALF_UP` a 2 decimales.
- `backend/src/engines/gtVehicleImport/types.js`: Constantes y tipos JSDoc de entrada (`GtVehicleImportInput`) y respuesta (`GtImportCalculationResult`).
- `backend/src/engines/gtVehicleImport/repository.js`: Repositorio PostgreSQL (`createPgRepository(pool)`) y repositorio en memoria (`createMemoryRepository(seed)`).
- `backend/src/engines/gtVehicleImport/engine.js`: Implementación de las 16 funciones del motor.
- `backend/src/engines/gtVehicleImport/catalogImporter.js`: Importador de catálogos oficiales SAT (IVA / IPRIMA) y SAC (DAI) desde CSV, Excel (`.xlsx`/`.xls`) o PDF.
- `backend/src/engines/gtVehicleImport/index.js`: Punto de entrada público.
- `backend/tests/gtVehicleImport.test.js`: Suite unitaria completa (11 casos, incluye prueba de referencia Chevrolet 2015).
- `backend/tests/gtVehicleImport.pg.test.js`: Prueba de integración contra PostgreSQL real (`"LogicticSS".gt_*`).

## 2. Tablas de Base de Datos (`"LogicticSS"`)

| Tabla | Propósito |
| --- | --- |
| `gt_vehicle_categories` | Clasificaciones vehiculares tributarias (Art. 114 Decreto 10-2012 y SAC). |
| `gt_tax_rules` | Reglas tributarias parametrizables, versionadas y con vigencia (`effective_from` / `effective_to`). |
| `gt_sat_iva_values` | Tabla oficial SAT de valores imponibles para IVA (vacía por diseño hasta importar catálogo oficial). |
| `gt_sat_iprima_values` | Tabla oficial SAT de valores imponibles para IPRIMA (independiente del IVA). |
| `gt_customs_tariffs` | Partidas e incisos arancelarios SAC (Capítulo 87) y tarifas DAI por país de origen / TLC. |
| `gt_exchange_rates` | Tipos de cambio `OFFICIAL_BANGUAT` y `COMMERCIAL` por fecha. |
| `gt_operating_fees` | Tarifario operativo de referencia y honorarios (admite cantidad, precio unitario, moneda, condiciones, proveedor y vigencia). |

## 3. Funciones Exportadas

1. `classifyVehicle(input, repository)`
2. `getApplicableTaxRules(classification, input, repository)`
3. `getSATValueIVA(input, repository)`
4. `getSATValueIPRIMA(input, repository)`
5. `getExchangeRate(rateType, importDate, inputOverride, repository)`
6. `calculateCIF(input, officialExchangeRate)`
7. `determineIVABase(input, cif, daiResult, satIvaResult, ivaRule)`
8. `determineIPRIMABase(input, cif, satIprimaResult, iprimaRule)`
9. `calculateIVA(ivaBaseResult, ivaRule)`
10. `calculateIPRIMA(iprimaBaseResult, iprimaRule)`
11. `calculateDAI(input, cif, classification, repository)`
12. `calculateOtherTaxes(input, cif, otherRules)`
13. `calculateOperatingFees(input, commercialExchangeRate, repository)`
14. `calculateProfessionalFees(input, commercialExchangeRate, repository)`
15. `calculateTotalImport(input, { repository })`
16. `validateImportData(input)`

## 4. Ejecución de Pruebas

```bash
# Pruebas unitarias deterministas (en memoria)
node --test tests/gtVehicleImport.test.js

# Prueba de integración contra PostgreSQL real
node --test tests/gtVehicleImport.pg.test.js
```

## 5. Importación de Catálogos Oficiales

```js
const { importOfficialCatalog } = require('./src/engines/gtVehicleImport');
const pool = require('./src/config/db');

await importOfficialCatalog({
  filePath: '/ruta/tabla_sat_iprima_2026.csv',
  targetTable: 'gt_sat_iprima_values', // o 'gt_sat_iva_values' | 'gt_customs_tariffs'
  fiscalYear: 2026,
  agreementNumber: 'Acuerdo-Directorio-SAT-2026',
  effectiveFrom: '2026-01-01',
  effectiveTo: '2026-12-31',
  sourceDocument: 'SAT Guatemala - Tabla de Valores Imponibles 2026',
  dryRun: false,
  pool
});
```
