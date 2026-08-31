const ReferentialAggregatorService = require('../services/ReferentialAggregatorService');

class ReferentialController {
  
  static async getEquipmentActivityCodes(req, res) {
    try {
      const result = await ReferentialAggregatorService.getEquipmentActivityCodes();
      return ReferentialController._handleResponse(res, result);
    } catch (error) {
      console.error('[ReferentialController] getEquipmentActivityCodes Error:', error);
      res.status(500).json({ success: false, error: 'INTERNAL_SERVER_ERROR', message: error.message });
    }
  }

  static async getVessels(req, res) {
    try {
      const result = await ReferentialAggregatorService.getVessels(req.query);
      return ReferentialController._handleResponse(res, result);
    } catch (error) {
      console.error('[ReferentialController] getVessels Error:', error);
      res.status(500).json({ success: false, error: 'INTERNAL_SERVER_ERROR', message: error.message });
    }
  }

  static async getUNLocationCodes(req, res) {
    try {
      const { UNLocationCode } = req.query;
      // Also check unLocationCode just in case the client used camelCase
      const code = UNLocationCode || req.query.unLocationCode;
      
      const result = await ReferentialAggregatorService.getUNLocationCodes(code);
      return ReferentialController._handleResponse(res, result);
    } catch (error) {
      console.error('[ReferentialController] getUNLocationCodes Error:', error);
      res.status(500).json({ success: false, error: 'INTERNAL_SERVER_ERROR', message: error.message });
    }
  }

  static async getHarmonizedSystemCodes(req, res) {
    try {
      const { harmonizedSystemCode } = req.query;
      const result = await ReferentialAggregatorService.getHarmonizedSystemCodes(harmonizedSystemCode);
      return ReferentialController._handleResponse(res, result);
    } catch (error) {
      console.error('[ReferentialController] getHarmonizedSystemCodes Error:', error);
      res.status(500).json({ success: false, error: 'INTERNAL_SERVER_ERROR', message: error.message });
    }
  }

  static async getClosestPorts(req, res) {
    try {
      const { lat, lng, carrierId, limit } = req.query;
      const result = await ReferentialAggregatorService.getClosestPorts(
        parseFloat(lat), 
        parseFloat(lng), 
        carrierId ? parseInt(carrierId, 10) : null,
        limit ? parseInt(limit, 10) : 3
      );
      return ReferentialController._handleResponse(res, result);
    } catch (error) {
      console.error('[ReferentialController] getClosestPorts Error:', error);
      res.status(500).json({ success: false, error: 'INTERNAL_SERVER_ERROR', message: error.message });
    }
  }

  static _handleResponse(res, result) {
    if (!result.success) {
      const statusCode = result.error === 'BAD_REQUEST' ? 400 : 
                         result.error === 'UNAUTHORIZED' ? 401 :
                         result.error === 'FORBIDDEN' ? 403 :
                         result.error === 'NOT_FOUND' ? 404 :
                         result.error === 'TOO_MANY_REQUESTS' ? 429 :
                         result.error === 'BAD_GATEWAY' ? 502 :
                         result.error === 'SERVICE_UNAVAILABLE' ? 503 :
                         result.error === 'GATEWAY_TIMEOUT' ? 504 : 500;
      return res.status(statusCode).json(result);
    }
    return res.status(200).json(result.data);
  }
}

module.exports = ReferentialController;
