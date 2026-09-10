const OSRMRouteProvider = require('../providers/routes/OSRMRouteProvider');

class RouteService {
  constructor() {
    // In the future, we could dynamically load providers based on config
    this.provider = new OSRMRouteProvider();
  }

  async getDrivingRoute(originLat, originLng, destLat, destLng) {
    if (!originLat || !originLng || !destLat || !destLng) {
      throw new Error('All coordinates (originLat, originLng, destLat, destLng) are required.');
    }
    
    return await this.provider.getDrivingRoute(originLat, originLng, destLat, destLng);
  }
}

module.exports = new RouteService();
