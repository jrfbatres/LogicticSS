const ProviderManager = require('./src/services/ProviderManager');

async function testMock() {
  try {
    const adapter = ProviderManager.getAdapter('MOCK');
    
    console.log('Testing createBooking...');
    const result = await adapter.createBooking({ internal_reference: 'TEST-123' });
    console.log(result);
    
    console.log('Testing getBooking...');
    const result2 = await adapter.getBooking(result.data.providerBookingReference);
    console.log(result2);

    console.log('Test successful!');
  } catch (err) {
    console.error('Test failed:', err);
  }
}

testMock();
