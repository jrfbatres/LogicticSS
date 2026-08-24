/**
 * Common Interface for Booking Providers.
 * All carrier adapters (MSC, Maersk, Hapag, Mock) must implement these methods.
 */
class BookingProviderAdapter {
  
  /**
   * Creates a new booking in the carrier's system.
   * @param {Object} internalBooking - The normalized internal booking model
   * @returns {Promise<Object>} The normalized response with provider booking references
   */
  async createBooking(internalBooking) {
    throw new Error('Method "createBooking" must be implemented.');
  }

  /**
   * Retrieves a booking from the carrier's system.
   * @param {string} providerBookingReference - The carrier's booking reference
   * @returns {Promise<Object>} The normalized internal booking model
   */
  async getBooking(providerBookingReference) {
    throw new Error('Method "getBooking" must be implemented.');
  }

  /**
   * Updates an existing booking in the carrier's system.
   * @param {string} providerBookingReference - The carrier's booking reference
   * @param {Object} internalBooking - The normalized internal booking model
   * @returns {Promise<Object>} The normalized response
   */
  async updateBooking(providerBookingReference, internalBooking) {
    throw new Error('Method "updateBooking" must be implemented.');
  }

  /**
   * Cancels an existing booking in the carrier's system.
   * @param {string} providerBookingReference - The carrier's booking reference
   * @param {Object} cancellationDetails - Details about the cancellation (e.g., reason)
   * @returns {Promise<Object>} The normalized response
   */
  async cancelBooking(providerBookingReference, cancellationDetails) {
    throw new Error('Method "cancelBooking" must be implemented.');
  }
}

module.exports = BookingProviderAdapter;
