// This will dynamically require adapters to avoid circular dependencies
// or require them directly if simple enough.

class ProviderManager {
  /**
   * Gets the appropriate Booking Adapter for a given carrier.
   * @param {string} carrierCode - E.g. 'MSC', 'MAERSK', 'MOCK'
   * @returns {BookingProviderAdapter} 
   */
  static getAdapter(carrierCode) {
    if (!carrierCode) {
      throw new Error('Carrier code is required');
    }

    const code = carrierCode.toUpperCase();

    switch (code) {
      case 'MSC':
        const MSCBookingAdapter = require('../providers/msc/MSCBookingAdapter');
        return new MSCBookingAdapter();
      
      case 'MOCK':
        const MockBookingAdapter = require('../providers/mock/MockBookingAdapter');
        return new MockBookingAdapter();

      // case 'MAERSK':
      //   const MaerskBookingAdapter = require('../providers/maersk/MaerskBookingAdapter');
      //   return new MaerskBookingAdapter();

      default:
        throw new Error(`Carrier adapter for '${code}' is not supported yet.`);
    }
  }
}

module.exports = ProviderManager;
