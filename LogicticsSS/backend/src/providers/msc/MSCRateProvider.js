const CarrierRateProvider = require('../interfaces/CarrierRateProvider');
const MSCClient = require('./MSCClient');
const MSCRateMapper = require('./MSCRateMapper');

class MSCRateProvider extends CarrierRateProvider {
  constructor() {
    super();
    this.client = new MSCClient();
  }

  async getRates(params) {
    try {
      // Build query string
      const searchParams = new URLSearchParams();
      if (params.offerReference) searchParams.append('offerReference', params.offerReference);
      if (params.rateHolderCode) searchParams.append('rateHolderCode', params.rateHolderCode);
      if (params.reason) searchParams.append('reason', params.reason);
      
      const query = searchParams.toString();
      
      if (!query) {
        throw { status: 400, message: 'At least one parameter (offerReference, rateHolderCode, reason) is required by MSC API' };
      }

      const rawResponse = await this.client.getRates(query);
      
      // MSC returns an array of offers, or an object containing offers
      // (The mapper handles the exact structure)
      const normalizedOffers = MSCRateMapper.mapRatesToInternalModel(rawResponse);

      return {
        success: true,
        data: normalizedOffers,
        _raw: process.env.STORE_RAW_CARRIER_RESPONSE === 'true' ? rawResponse : undefined
      };
    } catch (error) {
      return this._handleError(error);
    }
  }
}

module.exports = MSCRateProvider;
