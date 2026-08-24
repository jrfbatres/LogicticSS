const express = require('express');
const router = express.Router();
const TrackingController = require('../controllers/TrackingController');

// Main tracking endpoint
router.get('/', TrackingController.getTracking);

// Advanced Endpoints (Integrated Tracking + Schedule)
router.get('/container/:container', TrackingController.getAdvancedTracking);
router.get('/vessel/:imo/schedule', TrackingController.getVesselSchedule);

module.exports = router;
