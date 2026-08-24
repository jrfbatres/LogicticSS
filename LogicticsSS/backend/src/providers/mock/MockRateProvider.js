const CarrierRateProvider = require('../interfaces/CarrierRateProvider');

class MockRateProvider extends CarrierRateProvider {
  async getRates(params) {
    await new Promise(resolve => setTimeout(resolve, 500)); // simulate latency
    
    const origin = params.origin || "USMIA";
    const dest = params.destination || "GTSTC";
    
    // Calcular un precio base lógico dependiendo de la costa
    const pacificPorts = ['USLAX', 'USOAK', 'USSEA'];
    const originCoast = pacificPorts.includes(origin) ? 'PACIFIC' : 'ATLANTIC';
    const destCoast = dest === 'SVAQJ' ? 'PACIFIC' : 'ATLANTIC';
    
    let baseFreight = 1500;
    
    return {
      success: true,
      data: [
        {
          carrier: "MSC",
          reference: params.offerReference || `OFFLINE-ROUTE-${Math.floor(Math.random()*1000)}`,
          version: "1",
          source: "MSC_MOCK",
          retrievedAt: new Date().toISOString(),
          validFrom: new Date().toISOString(),
          validTo: new Date().toISOString(),
          portsOfLoading: [{ unCode: origin }],
          portsOfDischarge: [{ unCode: dest }],
          containerSpecifications: [{ sizeAndType: "40HC" }],
          freightAmount: 0,
          freightCurrency: "USD",
          totalAmountPerEquipment: 0,
          isOffline: true, // Flag para el frontend
          accessorialCharges: []
        }
      ]
    };
  }
}

module.exports = MockRateProvider;
