const express = require('express');
const router = express.Router();
const RatesController = require('../controllers/RatesController');

// Main rates endpoint
// Example: GET /api/v1/rates/offer?offerReference=123
router.get('/offer', RatesController.getRates);

module.exports = router;
