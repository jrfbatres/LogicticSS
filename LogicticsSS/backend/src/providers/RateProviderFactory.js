const MSCRateProvider = require('./msc/MSCRateProvider');
const MockRateProvider = require('./mock/MockRateProvider');

class RateProviderFactory {
  static getProvider(carrierCode) {
    const code = carrierCode.toUpperCase();
    
    // Si no hay API KEY, forzamos MOCK para MSC temporalmente, 
    // a menos que estemos en producción estricta.
    // El prompt pide que siga funcionando como mock si no hay llave.
    const hasMscKey = !!process.env.MSC_API_SUBSCRIPTION_KEY;

    switch (code) {
      case 'MSC':
        return hasMscKey ? new MSCRateProvider() : new MockRateProvider();
      case 'MOCK':
        return new MockRateProvider();
      // Future providers (MaerskRateProvider, etc.) would be added here
      default:
        throw new Error(`Carrier ${carrierCode} is not implemented for rates.`);
    }
  }
}

module.exports = RateProviderFactory;
