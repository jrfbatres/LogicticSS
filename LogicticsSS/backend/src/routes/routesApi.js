const express = require('express');
const router = express.Router();
const RoutesController = require('../controllers/RoutesController');

router.get('/driving', RoutesController.getDrivingRoute);
router.get('/aduana-san-bartolo', RoutesController.getAduanaSanBartoloRoute);

module.exports = router;
