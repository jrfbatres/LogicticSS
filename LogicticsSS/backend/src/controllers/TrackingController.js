const TrackingService = require('../services/TrackingService');

class TrackingController {
  
  static async getTracking(req, res) {
    try {
      const { carrier, bookingReference, billOfLading, containerNumber } = req.query;

      if (!carrier) {
        return res.status(400).json({ success: false, error: 'INVALID_REQUEST', message: 'Carrier is required as query param' });
      }

      // Check how many tracking references were provided
      const referencesCount = [bookingReference, billOfLading, containerNumber].filter(Boolean).length;
      
      if (referencesCount === 0) {
        return res.status(400).json({ success: false, error: 'INVALID_REQUEST', message: 'Debe proporcionar al menos una referencia de tracking.' });
      }

      if (referencesCount > 1) {
        return res.status(400).json({
          success: false,
          error: 'ONLY_ONE_TRACKING_REFERENCE_ALLOWED',
          message: 'Debe proporcionar solamente una referencia de tracking.'
        });
      }

      // Route through TrackingService which handles caching and DB writes
      const result = await TrackingService.trackShipment(carrier, { bookingReference, billOfLading, containerNumber });
      
      if (!result.success) {
        // Map common errors to appropriate HTTP status codes
        let statusCode = 400;
        if (result.error === 'TRACKING_NOT_FOUND') statusCode = 404;
        if (result.error === 'CARRIER_UNAUTHORIZED') statusCode = 403;
        if (result.error === 'CARRIER_SERVER_ERROR' || result.error === 'CARRIER_TIMEOUT') statusCode = 502;
        if (result.error === 'CARRIER_NOT_IMPLEMENTED') statusCode = 501;

        return res.status(statusCode).json(result);
      }
      
      return res.status(200).json(result);
      
    } catch (error) {
      console.error('[TrackingController] getTracking Error:', error);
      res.status(500).json({ success: false, error: 'INTERNAL_SERVER_ERROR', message: error.message });
    }
  }

  static async getAdvancedTracking(req, res) {
    try {
      const { container } = req.params;
      const carrier = req.query.carrier || 'MSC'; // Default to MSC per prompt but agnostic internally
      
      const result = await TrackingService.getAdvancedTracking(carrier, container);
      
      if (!result.success) {
        return res.status(400).json(result);
      }
      
      return res.status(200).json(result);
      
    } catch (error) {
      console.error('[TrackingController] getAdvancedTracking Error:', error);
      res.status(500).json({ success: false, error: 'INTERNAL_SERVER_ERROR', message: error.message });
    }
  }

  static async getVesselSchedule(req, res) {
    try {
      const { imo } = req.params;
      const carrier = req.query.carrier || 'MSC';
      
      const result = await TrackingService.getVesselSchedule(carrier, imo);
      
      if (!result.success) {
        return res.status(400).json(result);
      }
      
      return res.status(200).json(result);
      
    } catch (error) {
      console.error('[TrackingController] getVesselSchedule Error:', error);
      res.status(500).json({ success: false, error: 'INTERNAL_SERVER_ERROR', message: error.message });
    }
  }
}

module.exports = TrackingController;
