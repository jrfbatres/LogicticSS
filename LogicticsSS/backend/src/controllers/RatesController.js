const RateService = require('../services/RateService');

class RatesController {
  static async getRates(req, res) {
    try {
      // Allow searching by offerReference, rateHolderCode, reason or fallback ports
      const { offerReference, rateHolderCode, reason, origin, destination } = req.query;
      const carrier = req.query.carrier || 'MSC'; // Default to MSC

      if (!offerReference && !rateHolderCode && !reason && (!origin || !destination)) {
        return res.status(400).json({
          success: false,
          error: 'BAD_REQUEST',
          message: 'Debes proveer al menos un criterio de búsqueda (offerReference, rateHolderCode, reason, o origin/destination)'
        });
      }

      const params = { offerReference, rateHolderCode, reason, origin, destination };

      const result = await RateService.getRates(carrier, params);

      if (!result.success) {
        // En caso de que MSC no responda o rechace, devolvemos un 4xx/5xx controlado
        const statusCode = result.error === 'BAD_REQUEST' ? 400 : 
                           result.error === 'UNAUTHORIZED' ? 403 : 
                           result.error === 'NOT_FOUND' ? 404 : 500;
        return res.status(statusCode).json(result);
      }

      return res.status(200).json(result);

    } catch (error) {
      console.error('[RatesController] getRates Error:', error);
      res.status(500).json({ success: false, error: 'INTERNAL_SERVER_ERROR', message: error.message });
    }
  }
}

module.exports = RatesController;
