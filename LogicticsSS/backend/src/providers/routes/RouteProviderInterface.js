class RouteProviderInterface {
  /**
   * Get driving route between two points
   * @param {number} originLat 
   * @param {number} originLng 
   * @param {number} destLat 
   * @param {number} destLng 
   * @returns {Promise<Object>} { distance_miles, duration_minutes, geometry }
   */
  async getDrivingRoute(originLat, originLng, destLat, destLng) {
    throw new Error('Method not implemented');
  }
}

module.exports = RouteProviderInterface;
