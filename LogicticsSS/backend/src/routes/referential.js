const express = require('express');
const router = express.Router();
const ReferentialController = require('../controllers/ReferentialController');

router.get('/equipment-activity-codes', ReferentialController.getEquipmentActivityCodes);
router.get('/vessels', ReferentialController.getVessels);
router.get('/unlocationcodes', ReferentialController.getUNLocationCodes);
router.get('/harmonizedsystemcodes', ReferentialController.getHarmonizedSystemCodes);
router.get('/closest-ports', ReferentialController.getClosestPorts);

module.exports = router;
