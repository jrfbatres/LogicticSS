const BookingProviderAdapter = require('../interfaces/BookingProviderAdapter');
const MSCClient = require('./MSCClient');

class MSCBookingAdapter extends BookingProviderAdapter {
  constructor() {
    super();
    this.client = new MSCClient();
  }

  async createBooking(internalBooking) {
    try {
      // 1. Map internalBooking to DCSA 2.0 payload
      const dcsaPayload = this._mapToDCSA(internalBooking);
      
      // 2. Call MSC API
      const response = await this.client.postBooking(dcsaPayload);
      
      // 3. Map DCSA response back to Internal format
      return {
        success: true,
        provider: 'MSC',
        data: {
          providerBookingReference: response.carrierBookingReference || response.carrierBookingRequestReference,
          status: response.bookingStatus || 'RECEIVED',
          rawResponse: response
        }
      };
    } catch (error) {
      return this._handleError(error);
    }
  }

  async getBooking(providerBookingReference) {
    try {
      const response = await this.client.getBooking(providerBookingReference);
      return {
        success: true,
        provider: 'MSC',
        data: {
          providerBookingReference: response.carrierBookingReference,
          status: response.bookingStatus,
          rawResponse: response
        }
      };
    } catch (error) {
      return this._handleError(error);
    }
  }

  async updateBooking(providerBookingReference, internalBooking) {
    try {
      const dcsaPayload = this._mapToDCSA(internalBooking);
      const response = await this.client.updateBooking(providerBookingReference, dcsaPayload);
      return {
        success: true,
        provider: 'MSC',
        data: {
          providerBookingReference: response.carrierBookingReference,
          status: response.bookingStatus,
          rawResponse: response
        }
      };
    } catch (error) {
      return this._handleError(error);
    }
  }

  async cancelBooking(providerBookingReference, cancellationDetails) {
    try {
      // DCSA cancellation format
      const payload = {
        reason: cancellationDetails.reason,
        bookingStatus: 'CANCELLED' // Note: DCSA has rules for AMENDMENT_CANCELLED vs CANCELLED
      };
      const response = await this.client.cancelBooking(providerBookingReference, payload);
      return {
        success: true,
        provider: 'MSC',
        data: {
          providerBookingReference,
          status: response.bookingStatus || response.amendedBookingStatus || response.bookingCancellationStatus || 'CANCELLED',
          rawResponse: response
        }
      };
    } catch (error) {
      return this._handleError(error);
    }
  }

  // --- Private Helper Methods ---

  _mapToDCSA(internalBooking) {
    // TODO: Implement thorough mapping from internal format to MSC DCSA format
    // For scaffolding, just return a dummy mapping or throw if required fields missing
    return {
      carrierBookingRequestReference: internalBooking.internal_reference,
      receiptTypeAtOrigin: 'CY',
      deliveryTypeAtDestination: 'CY',
      cargoMovementTypeAtOrigin: 'FCL',
      cargoMovementTypeAtDestination: 'FCL',
      // ... more fields mapped from internalBooking
    };
  }

  _handleError(error) {
    console.error('[MSCBookingAdapter] Error:', error.message);
    return {
      success: false,
      provider: 'MSC',
      error: {
        code: error.status ? 'API_ERROR' : 'INTERNAL_ERROR',
        message: error.message,
        providerStatusCode: error.status,
        providerPayload: error.data
      }
    };
  }
}

module.exports = MSCBookingAdapter;
