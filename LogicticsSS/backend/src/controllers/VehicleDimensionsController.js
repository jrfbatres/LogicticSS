const syncService = require('../services/sync/VehicleDimensionsSyncService');

class VehicleDimensionsController {
    async sync(req, res) {
        try {
            const { forceRefresh = false, batchSize = 25, concurrency = 3, limit = null } = req.body || {};
            
            // Start sync async (don't block the request)
            syncService.startSync({ forceRefresh, batchSize, concurrency, limit });
            
            return res.status(202).json({
                message: 'Vehicle dimensions synchronization started.',
                status: 'ACCEPTED'
            });
        } catch (error) {
            console.error('[VehicleDimensionsController] Error starting sync:', error);
            return res.status(500).json({ error: 'Internal server error' });
        }
    }

    async getStatus(req, res) {
        try {
            const status = await syncService.getStatus();
            return res.status(200).json(status);
        } catch (error) {
            console.error('[VehicleDimensionsController] Error getting status:', error);
            return res.status(500).json({ error: 'Internal server error' });
        }
    }
}

module.exports = new VehicleDimensionsController();
