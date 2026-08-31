const express = require('express');
const router = express.Router();
const SslCatalogsController = require('../controllers/SslCatalogsController');

router.get('/carriers', SslCatalogsController.getCarriers);
router.get('/ports', SslCatalogsController.getPorts);
router.get('/vessels', SslCatalogsController.getVessels);
router.get('/service-types', SslCatalogsController.getServiceTypes);
router.get('/vessel-types', SslCatalogsController.getVesselTypes);
router.get('/glosario', SslCatalogsController.getGlossary);

// Rutas para vehículos (CarAPI)
router.get('/vehicles/makes', SslCatalogsController.getVehicleMakes);
router.get('/vehicles/models', SslCatalogsController.getVehicleModels);
router.get('/vehicles/trims', SslCatalogsController.getVehicleTrims);
router.get('/vehicles/search', SslCatalogsController.searchVehicleOnDemand);
router.get('/vehicles/fallback-dimensions', SslCatalogsController.getFallbackDimensions);

module.exports = router;
