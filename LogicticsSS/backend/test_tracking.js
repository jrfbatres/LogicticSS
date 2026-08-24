const TrackingService = require('./src/services/TrackingService');

async function testTracking() {
  try {
    console.log('Testing TrackingService with MOCK provider and bookingReference...');
    
    // Test a valid request
    const result = await TrackingService.trackShipment('MOCK', { bookingReference: 'TEST-BKG-1' });
    
    console.log('\n--- SUCCESSFUL RESULT ---');
    console.log(JSON.stringify(result, null, 2));

    // Test cache hit
    console.log('\nTesting Cache Hit (should have cached = true)...');
    const result2 = await TrackingService.trackShipment('MOCK', { bookingReference: 'TEST-BKG-1' });
    console.log(`Cache Hit Result cached flag: ${result2.cached}`);

  } catch (err) {
    console.error('Test failed:', err);
  } finally {
    process.exit(0); // Exit so script finishes even if pg pool is active
  }
}

testTracking();
