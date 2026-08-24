const ReportingService = require('../services/ReportingService');

class ReportingController {
  static async getUsageReport(req, res) {
    try {
      const result = await ReportingService.getUsage(req.query);
      return ReportingController._handleResponse(res, result);
    } catch (error) {
      console.error('[ReportingController] Error:', error);
      res.status(500).json({ success: false, error: 'INTERNAL_SERVER_ERROR', message: error.message });
    }
  }

  static _handleResponse(res, result) {
    if (!result.success) {
      let statusCode = 500;
      switch (result.error) {
        case 'BAD_REQUEST': statusCode = 400; break;
        case 'UNAUTHORIZED': statusCode = 401; break;
        case 'FORBIDDEN': statusCode = 403; break;
        case 'NOT_FOUND': statusCode = 404; break;
        case 'NOT_IMPLEMENTED': statusCode = 501; break;
        case 'EXTERNAL_API_ERROR': statusCode = 502; break;
      }
      return res.status(statusCode).json(result);
    }
    return res.status(200).json(result.data);
  }
}

module.exports = ReportingController;
