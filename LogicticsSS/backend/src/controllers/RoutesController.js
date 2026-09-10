const RouteService = require('../services/RouteService');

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
}

module.exports = RoutesController;
