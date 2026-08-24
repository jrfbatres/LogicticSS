const CarrierTrackingProvider = require('../interfaces/CarrierTrackingProvider');
const MSCClient = require('./MSCClient');
const MSCTrackingMapper = require('./MSCTrackingMapper');
const MSCScheduleMapper = require('./MSCScheduleMapper');

class MSCTrackingProvider extends CarrierTrackingProvider {
  constructor() {
    super();
    this.client = new MSCClient();
  }

  async trackByBooking(bookingReference) {
    return this._fetchAndMap(`carrierBookingReference=${bookingReference}`, { booking: bookingReference });
  }

  async trackByBillOfLading(billOfLading) {
    return this._fetchAndMap(`transportDocumentReference=${billOfLading}`, { billOfLading });
  }

  async trackByContainer(containerNumber) {
    return this._fetchAndMap(`equipmentReference=${containerNumber}`, { container: containerNumber });
  }

  async getVesselSchedule(imo) {
    try {
      const rawSchedule = await this.client.getVesselScheduleByIMO(imo);
      const normalizedSchedule = MSCScheduleMapper.mapScheduleToInternalModel(rawSchedule);
      
      return {
        success: true,
        data: normalizedSchedule,
        _raw: process.env.STORE_RAW_CARRIER_RESPONSE === 'true' ? rawSchedule : undefined
      };
    } catch (error) {
      return this._handleError(error);
    }
  }

  async _fetchAndMap(query, references) {
    try {
      // Assuming GET /events?query returns an array of events according to DCSA Track & Trace v2.2
      const rawEvents = await this.client._request(`/events?${query}`, 'GET');
      
      const normalizedData = MSCTrackingMapper.mapEventsToInternalModel(rawEvents, references);
      
      return {
        success: true,
        ...normalizedData,
        _raw: process.env.STORE_RAW_CARRIER_RESPONSE === 'true' ? rawEvents : undefined
      };
    } catch (error) {
      return this._handleError(error);
    }
  }

  _handleError(error) {
    console.error('[MSCTrackingProvider] Error:', error.message);
    let errorCode = 'CARRIER_SERVER_ERROR';
    
    if (error.status === 400) errorCode = 'TRACKING_REFERENCE_INVALID';
    if (error.status === 401 || error.status === 403) errorCode = 'CARRIER_UNAUTHORIZED';
    if (error.status === 404) errorCode = 'TRACKING_NOT_FOUND';
    
    return {
      success: false,
      error: errorCode,
      message: error.message,
      providerStatusCode: error.status
    };
  }
}

module.exports = MSCTrackingProvider;
