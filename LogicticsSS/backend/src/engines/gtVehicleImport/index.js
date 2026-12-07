/**
 * Punto de entrada público del Motor de Cálculo de Internación de Vehículos
 * en Guatemala.
 */

const engine = require('./engine');
const decimal = require('./decimal');
const types = require('./types');
const repository = require('./repository');
const catalogImporter = require('./catalogImporter');

module.exports = {
  // 16 funciones principales del motor
  classifyVehicle: engine.classifyVehicle,
  getApplicableTaxRules: engine.getApplicableTaxRules,
  getSATValueIVA: engine.getSATValueIVA,
  getSATValueIPRIMA: engine.getSATValueIPRIMA,
  getExchangeRate: engine.getExchangeRate,
  calculateCIF: engine.calculateCIF,
  determineIVABase: engine.determineIVABase,
  determineIPRIMABase: engine.determineIPRIMABase,
  calculateIVA: engine.calculateIVA,
  calculateIPRIMA: engine.calculateIPRIMA,
  calculateDAI: engine.calculateDAI,
  calculateOtherTaxes: engine.calculateOtherTaxes,
  calculateOperatingFees: engine.calculateOperatingFees,
  calculateProfessionalFees: engine.calculateProfessionalFees,
  calculateTotalImport: engine.calculateTotalImport,
  validateImportData: engine.validateImportData,

  // Utilidades, repositorios e importador
  decimal,
  ...types,
  createPgRepository: repository.createPgRepository,
  createMemoryRepository: repository.createMemoryRepository,
  importOfficialCatalog: catalogImporter.importOfficialCatalog
};
