const ProviderManager = require('../services/ProviderManager');

class BookingController {
  
  static async createBooking(req, res) {
    try {
      const { carrier, ...bookingData } = req.body;
      
      if (!carrier) {
        return res.status(400).json({ success: false, error: 'Carrier is required' });
      }

      const adapter = ProviderManager.getAdapter(carrier);
      
      // We pass the internal agnostic model to the adapter
      const result = await adapter.createBooking(bookingData);
      
      if (!result.success) {
        return res.status(400).json(result);
      }
      
      return res.status(201).json(result);
      
    } catch (error) {
      console.error('[BookingController] createBooking error:', error);
      res.status(500).json({ success: false, error: error.message });
    }
  }

  static async getBooking(req, res) {
    try {
      const { id } = req.params; // In a real scenario, could be an internal DB ID or provider ref
      const { carrier } = req.query;

      if (!carrier) {
        return res.status(400).json({ success: false, error: 'Carrier is required as query param' });
      }

      const adapter = ProviderManager.getAdapter(carrier);
      const result = await adapter.getBooking(id);
      
      if (!result.success) {
        return res.status(404).json(result);
      }
      
      return res.status(200).json(result);
      
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  }

  static async updateBooking(req, res) {
    try {
      const { id } = req.params;
      const { carrier, ...bookingData } = req.body;

      if (!carrier) {
        return res.status(400).json({ success: false, error: 'Carrier is required' });
      }

      const adapter = ProviderManager.getAdapter(carrier);
      const result = await adapter.updateBooking(id, bookingData);
      
      if (!result.success) {
        return res.status(400).json(result);
      }
      
      return res.status(200).json(result);
      
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  }

  static async cancelBooking(req, res) {
    try {
      const { id } = req.params;
      const { carrier, reason } = req.body;

      if (!carrier) {
        return res.status(400).json({ success: false, error: 'Carrier is required' });
      }

      const adapter = ProviderManager.getAdapter(carrier);
      const result = await adapter.cancelBooking(id, { reason });
      
      if (!result.success) {
        return res.status(400).json(result);
      }
      
      return res.status(200).json(result);
      
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  }
}

module.exports = BookingController;
