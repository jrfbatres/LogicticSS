const RouteService = require('../services/RouteService');

// Coordenadas oficiales de Aduana Terrestre San Bartolo, Ilopango, El Salvador
const ADUANA_SAN_BARTOLO = { lat: 13.7025, lng: -89.1086 };
const svGeocodeCache = new Map();

async function geocodeElSalvadorPlace(departamento, municipio, distrito) {
  const key = `${departamento}|${municipio}|${distrito}`.toLowerCase();
  if (svGeocodeCache.has(key)) return svGeocodeCache.get(key);

  const queries = [
    `${distrito}, ${departamento}, El Salvador`,
    `${distrito}, El Salvador`,
    `${municipio}, ${departamento}, El Salvador`,
    `${departamento}, El Salvador`
  ].filter(Boolean);

  for (const q of queries) {
    try {
      const url = `https://nominatim.openstreetmap.org/search?format=json&countrycodes=sv&limit=1&q=${encodeURIComponent(q)}`;
      const res = await fetch(url, {
        headers: { 'User-Agent': 'SanSalvadorLogistics/1.0 (cotizador-contenedores)' }
      });
      if (!res.ok) continue;
      const data = await res.json();
      if (Array.isArray(data) && data.length > 0 && data[0].lat && data[0].lon) {
        const coords = {
          lat: parseFloat(data[0].lat),
          lng: parseFloat(data[0].lon),
          display_name: data[0].display_name
        };
        svGeocodeCache.set(key, coords);
        return coords;
      }
    } catch (err) {
      console.warn(`[RoutesController] Nominatim error for "${q}":`, err.message);
    }
  }
  return null;
}

class RoutesController {
  static async getDrivingRoute(req, res) {
    try {
      const { originLat, originLng, destinationLat, destinationLng } = req.query;

      if (!originLat || !originLng || !destinationLat || !destinationLng) {
        return res.status(400).json({
          success: false,
          error: 'BAD_REQUEST',
          message: 'originLat, originLng, destinationLat, and destinationLng are required.'
        });
      }

      const route = await RouteService.getDrivingRoute(
        parseFloat(originLat),
        parseFloat(originLng),
        parseFloat(destinationLat),
        parseFloat(destinationLng)
      );

      return res.status(200).json({
        success: true,
        ...route
      });
    } catch (error) {
      console.error('[RoutesController] getDrivingRoute Error:', error);
      res.status(500).json({
        success: false,
        error: 'INTERNAL_SERVER_ERROR',
        message: error.message
      });
    }
  }

  // GET /api/v1/routes/aduana-san-bartolo?departamento=...&municipio=...&distrito=...
  // Calcula distancia real en carretera (km) y tiempo desde Aduana San Bartolo hasta el destino en El Salvador
  static async getAduanaSanBartoloRoute(req, res) {
    try {
      const { departamento, municipio, distrito } = req.query;
      if (!departamento || !distrito) {
        return res.status(400).json({
          success: false,
          error: 'BAD_REQUEST',
          message: 'departamento y distrito son requeridos.'
        });
      }

      const destCoords = await geocodeElSalvadorPlace(departamento, municipio || '', distrito);
      if (!destCoords) {
        return res.status(404).json({
          success: false,
          error: 'NOT_FOUND',
          message: 'No se pudieron localizar las coordenadas del destino en El Salvador.'
        });
      }

      const route = await RouteService.getDrivingRoute(
        ADUANA_SAN_BARTOLO.lat,
        ADUANA_SAN_BARTOLO.lng,
        destCoords.lat,
        destCoords.lng
      );

      const distanceKm = route.distance_km !== undefined
        ? Number(route.distance_km)
        : Number((Number(route.distance_miles || 0) * 1.60934).toFixed(1));

      return res.status(200).json({
        success: true,
        origin: 'Aduana San Bartolo, Ilopango',
        destination: `${distrito}, ${municipio ? municipio + ', ' : ''}${departamento}`,
        destLat: destCoords.lat,
        destLng: destCoords.lng,
        distance_km: distanceKm,
        distance_miles: route.distance_miles,
        duration_minutes: route.duration_minutes,
        duration_formatted: route.duration_formatted,
        geometry: route.geometry
      });
    } catch (error) {
      console.error('[RoutesController] getAduanaSanBartoloRoute Error:', error);
      res.status(500).json({
        success: false,
        error: 'INTERNAL_SERVER_ERROR',
        message: error.message
      });
    }
  }
}

module.exports = RoutesController;
