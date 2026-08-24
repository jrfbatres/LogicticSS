const SyncOrchestrator = require('../services/sync/SyncOrchestrator');

class AdminController {
  async runSync(req, res) {
    // Basic Auth Check (si existe una env var)
    const adminKey = process.env.ADMIN_API_KEY;
    const providedKey = req.headers['x-admin-api-key'];

    if (adminKey && providedKey !== adminKey) {
      return res.status(401).json({ error: 'Unauthorized. Invalid Admin API Key.' });
    }

    try {
      const { carrier = 'ALL', catalog = 'ALL' } = req.body;
      const result = await SyncOrchestrator.runSync(carrier, catalog);
      
      if (result.status === 'LOCKED') {
        return res.status(423).json(result); // 423 Locked
      }
      
      return res.json(result);
    } catch (error) {
      console.error('[AdminController] Error:', error);
      return res.status(500).json({ error: 'Internal server error during sync', details: error.message });
    }
  }
}

module.exports = new AdminController();
