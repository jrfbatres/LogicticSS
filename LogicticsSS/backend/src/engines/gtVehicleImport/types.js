/**
 * Tipos, constantes e interfaces JSDoc del Motor de Cálculo de Internación
 * de Vehículos en Guatemala.
 */

const VALIDATION_STATUS = Object.freeze({
  VALIDATED_OFFICIAL: 'VALIDATED_OFFICIAL',
  PENDING_OFFICIAL_VERIFICATION: 'PENDING_OFFICIAL_VERIFICATION',
  ESTIMATED_REFERENCE: 'ESTIMATED_REFERENCE',
  DEPRECATED: 'DEPRECATED'
});

const CALCULATION_STATUS = Object.freeze({
  COMPLETE_OFFICIAL: 'COMPLETE_OFFICIAL',
  COMPLETE_WITH_WARNINGS: 'COMPLETE_WITH_WARNINGS',
  PARTIAL_PENDING_DATA: 'PARTIAL_PENDING_DATA',
  INVALID_INPUT: 'INVALID_INPUT'
});

const TAX_BASE_SOURCE = Object.freeze({
  CIF_PLUS_DAI: 'CIF_PLUS_DAI',
  VERIFIED_INVOICE_BANCARIZED: 'VERIFIED_INVOICE_BANCARIZED',
  SAT_IVA_TABLE_EXACT: 'SAT_IVA_TABLE_EXACT',
  SAT_IVA_TABLE_SUBSIDIARY: 'SAT_IVA_TABLE_SUBSIDIARY',
  SAT_IPRIMA_TABLE_EXACT: 'SAT_IPRIMA_TABLE_EXACT',
  SAT_IPRIMA_TABLE_SUBSIDIARY: 'SAT_IPRIMA_TABLE_SUBSIDIARY',
  EXEMPT: 'EXEMPT',
  MANUAL_OVERRIDE: 'MANUAL_OVERRIDE',
  UNKNOWN_PENDING: 'UNKNOWN_PENDING'
});

const EXCHANGE_RATE_TYPES = Object.freeze({
  OFFICIAL_BANGUAT: 'OFFICIAL_BANGUAT',
  COMMERCIAL: 'COMMERCIAL'
});

/**
 * @typedef {Object} GtAdditionalExpense
 * @property {string} concept - Descripción del gasto adicional
 * @property {number} unitPrice - Precio unitario
 * @property {number} [quantity=1] - Cantidad
 * @property {'GTQ'|'USD'} [currency='GTQ'] - Moneda
 * @property {'OPERATING_FEE'|'PROFESSIONAL_FEE'} [feeGroup='OPERATING_FEE'] - Grupo
 * @property {string} [provider] - Proveedor
 */

/**
 * @typedef {Object} GtVehicleImportInput
 * @property {string} [vin] - Número de identificación vehicular (17 caracteres)
 * @property {string} [brand] - Marca del vehículo (ej. 'Chevrolet')
 * @property {string} [line] - Línea / modelo del vehículo (ej. 'Cruze')
 * @property {number} [modelYear] - Año modelo (ej. 2015)
 * @property {string} [vehicleType] - Tipo de vehículo (Automóvil, SUV, Pick-up, Camión, Autobús, Motocicleta, Cuatrimoto, Trimoto, Especial)
 * @property {string} [vehicleClass] - Clase de vehículo (Sedán, Hatchback, Doble Cabina, etc.)
 * @property {number} [passengers] - Número de pasajeros incluido el conductor
 * @property {number} [doors] - Número de puertas
 * @property {number} [engineCC] - Cilindrada en cc
 * @property {number} [cylinders] - Número de cilindros
 * @property {string} [fuelType] - Combustible (Gasolina, Diésel, Eléctrico, Híbrido, Hidrógeno, GLP)
 * @property {string} [traction] - Tracción (4x2, 4x4, AWD, FWD, RWD)
 * @property {boolean} [twoRangeTransferCase] - ¿Posee caja de transferencia de dos rangos (4H/4L)?
 * @property {number} [loadCapacityTons] - Capacidad de carga en toneladas métricas
 * @property {number} [weightKg] - Peso del vehículo en kilogramos
 * @property {'NUEVO'|'USADO'} [condition] - Condición del vehículo
 * @property {'CLEAN'|'SALVAGE'|'REBUILT'|'OTHER'} [titleType] - Tipo de título de propiedad
 * @property {string} [originCountry] - País de origen (ej. 'US', 'JP', 'MX')
 * @property {string} [sacCode] - Código arancelario SAC (hasta 10 dígitos)
 * @property {string} [importDate] - Fecha de importación ISO (YYYY-MM-DD)
 * @property {number} [fobUsd] - Valor FOB en USD
 * @property {number} [freightUsd] - Flete internacional en USD
 * @property {number} [insuranceUsd] - Seguro internacional en USD
 * @property {number} [officialExchangeRate] - Tipo de cambio oficial Banguat (GTQ/USD)
 * @property {number} [commercialExchangeRate] - Tipo de cambio comercial (GTQ/USD)
 * @property {boolean} [hasOriginalInvoice] - Disponibilidad de factura original verificable
 * @property {boolean} [hasBankProof] - Disponibilidad de comprobante bancario de pago
 * @property {boolean} [hasPropertyTitle] - Disponibilidad de título de propiedad
 * @property {boolean} [hasMemExemptionResolution] - Resolución vigente del MEM (Decreto 40-2022)
 * @property {string} [entryPort] - Puerto o aduana de ingreso (ej. 'Puerto Barrios', 'Puerto Quetzal')
 * @property {GtAdditionalExpense[]} [additionalExpenses] - Gastos adicionales específicos de la operación
 * @property {Object} [overrides] - Parámetros explícitos de simulación/prueba (marcados como no oficiales)
 * @property {number} [overrides.ivaBaseGtq] - Base imponible IVA explícita en GTQ
 * @property {number} [overrides.iprimaBaseGtq] - Base imponible IPRIMA explícita en GTQ
 * @property {number} [overrides.daiRatePercent] - Tasa DAI explícita (%)
 * @property {number} [overrides.daiAmountGtq] - Monto DAI explícito en GTQ
 * @property {number} [overrides.operatingFeesTotalGtq] - Sobreescritura de total gastos operativos GTQ
 * @property {number} [overrides.professionalFeesTotalGtq] - Sobreescritura de honorarios GTQ
 * @property {boolean} [overrides.includeSalvageFormFee] - Incluir explícitamente formulario IPRIMA Salvage
 */

/**
 * @typedef {Object} GtImportCalculationResult
 * @property {Object|null} vehicleClassification - Clasificación vehicular determinada
 * @property {string|null} sacCode - Código arancelario SAC aplicado o sugerido
 * @property {Object} cif - Valor CIF en USD y GTQ
 * @property {number|null} ivaBaseGtq - Base imponible IVA en GTQ
 * @property {string} ivaBaseSource - Fuente de determinación de base imponible IVA
 * @property {number|null} ivaRatePercent - Porcentaje de IVA aplicado
 * @property {number|null} ivaAmountGtq - Monto de IVA en GTQ
 * @property {number|null} iprimaBaseGtq - Base imponible IPRIMA en GTQ
 * @property {string} iprimaBaseSource - Fuente de determinación de base imponible IPRIMA
 * @property {number|null} iprimaRatePercent - Porcentaje de IPRIMA aplicado
 * @property {number|null} iprimaAmountGtq - Monto de IPRIMA en GTQ
 * @property {number|null} daiRatePercent - Porcentaje de DAI aplicado
 * @property {number|null} daiAmountGtq - Monto de DAI en GTQ
 * @property {Object} otherTaxes - Detalle y total de otros tributos aplicables
 * @property {number|null} totalTaxesGtq - Total de impuestos (IVA + IPRIMA + DAI + Otros)
 * @property {Array<Object>} operatingFeesDetail - Detalle de gastos operativos
 * @property {number} totalOperatingFeesGtq - Total gastos operativos en GTQ
 * @property {Object} professionalFees - Detalle y total de honorarios en GTQ
 * @property {number|null} totalImportGtq - Total internación en GTQ (sin costo del vehículo)
 * @property {number|null} totalImportUsd - Total internación en USD (GTQ / TC comercial)
 * @property {Object} exchangeRatesUsed - Tipos de cambio oficial y comercial utilizados
 * @property {Array<Object>} legalBasesApplied - Fundamentos legales y fuentes aplicadas
 * @property {Array<string>} warnings - Advertencias operativas, documentales o normativas
 * @property {Array<string>} pendingValidations - Datos o reglas pendientes de validación oficial
 * @property {string} calculationStatus - Estado global del cálculo
 * @property {Object} valueClassification - Diferenciación entre valores validados oficialmente y estimados
 */

module.exports = {
  VALIDATION_STATUS,
  CALCULATION_STATUS,
  TAX_BASE_SOURCE,
  EXCHANGE_RATE_TYPES
};
