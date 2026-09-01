const express = require('express');
const router = express.Router();
const AgentController = require('../controllers/AgentController');

router.post('/chat', AgentController.chat);

module.exports = router;
