const express = require('express');
const router = express.Router();
const DynamicApiController = require('../controllers/DynamicApiController');

// Endpoint para probar el API Funcional (Padre) Estándar
// POST /api/v1/dynamic/test/standard/:serviceCode
router.post('/standard/:serviceCode', DynamicApiController.testStandardService);

// Endpoint para probar una implementación específica de Naviera (Hijo)
// POST /api/v1/dynamic/test/provider/:providerCode
router.post('/provider/:providerCode', DynamicApiController.testProviderService);

module.exports = router;
