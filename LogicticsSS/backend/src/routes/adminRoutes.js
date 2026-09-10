const express = require('express');
const router = express.Router();
const AdminController = require('../controllers/AdminController');

router.post('/sync', AdminController.runSync.bind(AdminController));

const VehicleDimensionsController = require('../controllers/VehicleDimensionsController');
router.post('/vehicle-dimensions/sync', VehicleDimensionsController.sync.bind(VehicleDimensionsController));
router.get('/vehicle-dimensions/sync/status', VehicleDimensionsController.getStatus.bind(VehicleDimensionsController));

module.exports = router;
