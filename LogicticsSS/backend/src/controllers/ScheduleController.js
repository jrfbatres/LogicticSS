const ScheduleAggregatorService = require('../services/ScheduleAggregatorService');

class ScheduleController {
  
  static async getSchedulesByPort(req, res) {
    try {
      const { portCode, startDate } = req.query;
      
      if (!portCode) {
        return res.status(400).json({
          success: false,
          error: 'BAD_REQUEST',
          message: 'portCode is required'
        });
      }

      const result = await ScheduleAggregatorService.getSchedulesByPort(portCode, startDate);
      return res.status(result.success ? 200 : 502).json(result);
    } catch (error) {
      console.error('[ScheduleController] getSchedulesByPort Error:', error);
      res.status(500).json({ success: false, error: 'INTERNAL_SERVER_ERROR', message: error.message });
    }
  }

  static async getSchedulesByVessel(req, res) {
    try {
      const { imo } = req.query;
      
      if (!imo) {
        return res.status(400).json({
          success: false,
          error: 'BAD_REQUEST',
          message: 'imo is required'
        });
      }

      const result = await ScheduleAggregatorService.getSchedulesByVessel(imo);
      return res.status(result.success ? 200 : 502).json(result);
    } catch (error) {
      console.error('[ScheduleController] getSchedulesByVessel Error:', error);
      res.status(500).json({ success: false, error: 'INTERNAL_SERVER_ERROR', message: error.message });
    }
  }
}

module.exports = ScheduleController;
