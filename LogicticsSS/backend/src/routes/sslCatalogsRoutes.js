const express = require('express');
const router = express.Router();
const SslCatalogsController = require('../controllers/SslCatalogsController');

router.get('/carriers', SslCatalogsController.getCarriers);
router.get('/ports', SslCatalogsController.getPorts);
router.get('/vessels', SslCatalogsController.getVessels);
router.get('/service-types', SslCatalogsController.getServiceTypes);
router.get('/vessel-types', SslCatalogsController.getVesselTypes);
router.get('/glosario', SslCatalogsController.getGlossary);

module.exports = router;
