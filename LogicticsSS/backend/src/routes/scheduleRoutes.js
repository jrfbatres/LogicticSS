const express = require('express');
const router = express.Router();
const ScheduleController = require('../controllers/ScheduleController');

router.get('/port', ScheduleController.getSchedulesByPort);
router.get('/vessel', ScheduleController.getSchedulesByVessel);

module.exports = router;
