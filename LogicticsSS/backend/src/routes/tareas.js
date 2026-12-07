const express = require('express');
const router = express.Router();
const TareasController = require('../controllers/TareasController');

// Tareas
router.get('/', TareasController.getTareas);
router.post('/', TareasController.createTarea);
router.patch('/:id/estado', TareasController.updateTareaEstado);

module.exports = router;
