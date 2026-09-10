const RouteProviderInterface = require('./RouteProviderInterface');
const axios = require('axios');

class OSRMRouteProvider extends RouteProviderInterface {
  async getDrivingRoute(originLat, originLng, destLat, destLng) {
    try {
      // OSRM expects longitude,latitude format
      const coordinates = `${originLng},${originLat};${destLng},${destLat}`;
      const url = `http://router.project-osrm.org/route/v1/driving/${coordinates}?overview=full&geometries=geojson`;

      const response = await axios.get(url);
      const data = response.data;

      if (data.code !== 'Ok' || !data.routes || data.routes.length === 0) {
        throw new Error('OSRM API did not return a valid route.');
      }

      const route = data.routes[0];
      
      // OSRM returns distance in meters
      const distanceMeters = route.distance;
      const distanceMiles = distanceMeters / 1609.344;
      
      // OSRM returns duration in seconds
      const durationSeconds = route.duration;
      const durationMinutes = Math.round(durationSeconds / 60);
      
      // Format duration text like "3 h 45 min"
      const hours = Math.floor(durationMinutes / 60);
      const mins = durationMinutes % 60;
      let durationFormatted = '';
      if (hours > 0) {
        durationFormatted += `${hours} h `;
      }
      durationFormatted += `${mins} min`;

      return {
        origin: { lat: parseFloat(originLat), lng: parseFloat(originLng) },
        destination: { lat: parseFloat(destLat), lng: parseFloat(destLng) },
        distance_miles: parseFloat(distanceMiles.toFixed(1)),
        distance_km: parseFloat((distanceMeters / 1000).toFixed(1)),
        duration_minutes: durationMinutes,
        duration_formatted: durationFormatted.trim(),
        geometry: route.geometry.coordinates // Array of [lon, lat]
      };
    } catch (error) {
      console.error('[OSRMRouteProvider] Error getting route:', error.message);
      throw error;
    }
  }
}

module.exports = OSRMRouteProvider;
