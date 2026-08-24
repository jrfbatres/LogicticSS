class ReportingProviderFactory {
  /**
   * Retorna la instancia del proveedor de reporting según el carrier.
   * @param {string} carrierCode - El código de la naviera (ej. MSC, MAERSK).
   */
  static getProvider(carrierCode) {
    if (!carrierCode) {
      throw new Error('El código del carrier es requerido');
    }

    const code = carrierCode.toUpperCase();

    switch (code) {
      case 'MSC':
        const MSCReportingProvider = require('../providers/msc/MSCReportingProvider');
        return new MSCReportingProvider();
        
      default:
        // Lanza un error controlado si no existe el provider
        const error = new Error(`Provider de reporting no implementado para el carrier: ${code}`);
        error.isNotImplemented = true;
        throw error;
    }
  }
}

module.exports = ReportingProviderFactory;
