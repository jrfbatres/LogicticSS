const BookingProviderAdapter = require('../interfaces/BookingProviderAdapter');

class MockBookingAdapter extends BookingProviderAdapter {
  async createBooking(internalBooking) {
    console.log('[MockProvider] Creating booking for internal ref:', internalBooking.internal_reference);
    
    // Simulate network delay
    await new Promise(resolve => setTimeout(resolve, 500));

    // Return a mocked DCSA-like response mapped back to internal response format
    return {
      success: true,
      provider: 'MOCK',
      data: {
        providerBookingReference: `MOCK-${Date.now()}`,
        status: 'RECEIVED',
        message: 'Booking successfully received by Mock Provider.'
      }
    };
  }

  async getBooking(providerBookingReference) {
    console.log('[MockProvider] Getting booking ref:', providerBookingReference);
    
    await new Promise(resolve => setTimeout(resolve, 500));

    return {
      success: true,
      provider: 'MOCK',
      data: {
        providerBookingReference,
        status: 'CONFIRMED',
        message: 'Booking is confirmed.'
      }
    };
  }

  async updateBooking(providerBookingReference, internalBooking) {
    console.log('[MockProvider] Updating booking ref:', providerBookingReference);
    
    await new Promise(resolve => setTimeout(resolve, 500));

    return {
      success: true,
      provider: 'MOCK',
      data: {
        providerBookingReference,
        status: 'PENDING',
        message: 'Booking update received.'
      }
    };
  }

  async cancelBooking(providerBookingReference, cancellationDetails) {
    console.log('[MockProvider] Cancelling booking ref:', providerBookingReference, 'Reason:', cancellationDetails.reason);
    
    await new Promise(resolve => setTimeout(resolve, 500));

    return {
      success: true,
      provider: 'MOCK',
      data: {
        providerBookingReference,
        status: 'CANCELLED',
        message: 'Booking successfully cancelled.'
      }
    };
  }
}

module.exports = MockBookingAdapter;
