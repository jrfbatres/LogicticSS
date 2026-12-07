const express = require('express');
const router = express.Router();
const ExpedientesController = require('../controllers/ExpedientesController');
const DocumentosController = require('../controllers/DocumentosController');
const multer = require('multer');

// Configure multer for memory storage (sharp will handle the buffer)
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 15 * 1024 * 1024 } });

// Expedientes
router.get('/', ExpedientesController.getExpedientes);
router.post('/', ExpedientesController.createExpediente);
router.get('/:id', ExpedientesController.getExpedienteById);

// Expediente Documentos (Metadatos)
router.post('/:id/documentos', ExpedientesController.addDocumento);

// Archivos Físicos (Upload & Descarga)
router.post('/:id/archivos', upload.single('archivo'), DocumentosController.uploadDocument);
router.get('/archivos/:id/descargar', DocumentosController.serveDocument);
router.get('/archivos/:id/thumbnail', DocumentosController.serveThumbnail);

module.exports = router;
