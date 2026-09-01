const express = require('express');
const router = express.Router();
const quotesController = require('../controllers/QuotesController');

// Guardar cotización de menaje
router.post('/', quotesController.saveQuote);

// Obtener todas las cotizaciones de menaje
router.get('/', quotesController.getQuotes);

// Actualizar seguimiento
router.put('/:dui/seguimiento', quotesController.toggleSeguimiento);

module.exports = router;
