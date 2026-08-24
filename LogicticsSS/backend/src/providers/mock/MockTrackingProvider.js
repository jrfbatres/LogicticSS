const CarrierTrackingProvider = require('../interfaces/CarrierTrackingProvider');

class MockTrackingProvider extends CarrierTrackingProvider {
  async trackByBooking(bookingReference) {
    return this._mockResponse('MSC', { booking: bookingReference });
  }

  async trackByBillOfLading(billOfLading) {
    return this._mockResponse('MSC', { billOfLading });
  }

  async trackByContainer(containerNumber) {
    return this._mockResponse('MSC', { container: containerNumber });
  }

  async getVesselSchedule(imo) {
    await new Promise(resolve => setTimeout(resolve, 300));
    return {
      success: true,
      data: {
        vessel: { imo, name: 'MOCK VESSEL' },
        service: { code: 'MOCK-SRV', name: 'MOCK SERVICE' },
        portCalls: [
          {
            location: { name: 'MOCK PORT A', unLocationCode: 'USMOC' },
            arrival: { actual: '2026-08-20T10:00:00Z', estimated: null },
            departure: { actual: '2026-08-21T10:00:00Z', estimated: null },
            delayReasons: [],
            statusCodes: []
          },
          {
            location: { name: 'MOCK PORT B', unLocationCode: 'USMOB' },
            arrival: { actual: null, estimated: '2026-08-25T10:00:00Z' },
            departure: { actual: null, estimated: '2026-08-26T10:00:00Z' },
            delayReasons: [],
            statusCodes: []
          }
        ]
      }
    };
  }

  async _mockResponse(carrierCode, references) {
    // Simulate network delay
    await new Promise(resolve => setTimeout(resolve, 300));
    
    return {
      success: true,
      carrier: { code: carrierCode, name: 'Mock Carrier' },
      references: {
        booking: references.booking || 'BKG-MOCK-123',
        billOfLading: references.billOfLading || 'BL-MOCK-456',
        container: references.container || 'CONT-MOCK-789'
      },
      shipment: {
        status: 'IN_TRANSIT',
        currentLocation: {
          name: 'MOCK PORT',
          unLocationCode: 'USMOC',
          facilityCode: null,
          latitude: 40.7128,
          longitude: -74.0060
        }
      },
      vessel: {
        imo: '9999999',
        name: 'MOCK VESSEL',
        flag: 'PA',
        callSign: 'MOCK1',
        operatorCode: 'MOCK'
      },
      voyage: {
        exportVoyageNumber: '001E',
        importVoyageNumber: '002W',
        serviceCode: 'MOCK-SRV'
      },
      eta: new Date(Date.now() + 86400000 * 5).toISOString(),
      events: [
        {
          eventType: 'TRANSPORT',
          eventId: 'EVT-002',
          description: 'Actual Vessel Departure',
          eventDateTime: new Date().toISOString(),
          eventClassifierCode: 'ACT',
          location: { name: 'ORIGIN PORT' }
        },
        {
          eventType: 'EQUIPMENT',
          eventId: 'EVT-001',
          description: 'Loaded on Vessel',
          eventDateTime: new Date(Date.now() - 8640000).toISOString(),
          eventClassifierCode: 'ACT',
          location: { name: 'ORIGIN PORT' }
        }
      ]
    };
  }
}

module.exports = MockTrackingProvider;
