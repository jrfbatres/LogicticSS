const express = require('express');
const router = express.Router();
const AdminController = require('../controllers/AdminController');

router.post('/sync', AdminController.runSync.bind(AdminController));

module.exports = router;
