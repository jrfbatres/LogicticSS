class TrackingProviderFactory {
  /**
   * Gets the appropriate Tracking Adapter for a given carrier.
   * @param {string} carrierCode - E.g. 'MSC', 'MAERSK'
   * @returns {CarrierTrackingProvider}
   */
  static getProvider(carrierCode) {
    if (!carrierCode) {
      throw new Error('Carrier code is required');
    }

    const code = carrierCode.toUpperCase();

    switch (code) {
      case 'MSC':
        const MSCTrackingProvider = require('../providers/msc/MSCTrackingProvider');
        return new MSCTrackingProvider();
        
      case 'MOCK':
        const MockTrackingProvider = require('../providers/mock/MockTrackingProvider');
        return new MockTrackingProvider();

      // case 'MAERSK':
      //   const MaerskTrackingProvider = require('../providers/maersk/MaerskTrackingProvider');
      //   return new MaerskTrackingProvider();

      default:
        // Return null or throw specific error handled by TrackingService
        return null;
    }
  }
}

module.exports = TrackingProviderFactory;
