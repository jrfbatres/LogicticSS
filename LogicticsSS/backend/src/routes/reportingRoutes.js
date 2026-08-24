const express = require('express');
const router = express.Router();
const ReportingController = require('../controllers/ReportingController');

router.get('/usage', ReportingController.getUsageReport);

module.exports = router;
