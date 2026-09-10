const express = require('express');
const router = express.Router();
const RoutesController = require('../controllers/RoutesController');

router.get('/driving', RoutesController.getDrivingRoute);

module.exports = router;
