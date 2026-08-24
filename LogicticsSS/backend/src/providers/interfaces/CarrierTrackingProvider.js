/**
 * Common Interface for Tracking Providers.
 */
class CarrierTrackingProvider {
  /**
   * Tracks a shipment by Booking Reference.
   * @param {string} bookingReference 
   * @returns {Promise<Object>} Normalized tracking response
   */
  async trackByBooking(bookingReference) {
    throw new Error('Method "trackByBooking" must be implemented.');
  }

  /**
   * Tracks a shipment by Bill of Lading (Transport Document).
   * @param {string} billOfLading 
   * @returns {Promise<Object>} Normalized tracking response
   */
  async trackByBillOfLading(billOfLading) {
    throw new Error('Method "trackByBillOfLading" must be implemented.');
  }

  /**
   * Tracks a shipment by Container Number (Equipment Reference).
   * @param {string} containerNumber 
   * @returns {Promise<Object>} Normalized tracking response
   */
  async trackByContainer(containerNumber) {
    throw new Error('Method "trackByContainer" must be implemented.');
  }

  /**
   * Obtiene el itinerario del vessel (Schedule).
   * @param {string} imo 
   * @returns {Promise<Object>} Normalized schedule response
   */
  async getVesselSchedule(imo) {
    throw new Error('Method "getVesselSchedule" must be implemented.');
  }
}

module.exports = CarrierTrackingProvider;
