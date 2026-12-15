const express = require('express');
const path = require('path');
const fs = require('fs');
const multer = require('multer');
const pool = require('../config/db');
const requireAdminJwt = require('../middleware/requireAdminJwt');

const router = express.Router();

const UPLOAD_DIR = path.join(__dirname, '..', '..', 'uploads', 'landing');
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOAD_DIR),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase() || '.jpg';
    const safeExt = ['.png', '.jpg', '.jpeg', '.webp', '.svg'].includes(ext) ? ext : '.jpg';
    cb(null, `landing_${Date.now()}_${Math.random().toString(36).slice(2, 8)}${safeExt}`);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 } // 10 MB máx
});

// GET /api/v1/landing-config
router.get('/', async (_req, res) => {
  try {
    const { rows } = await pool.query(
      `SELECT config, updated_at FROM "LogicticSS".landing_page_config WHERE slug = 'main' LIMIT 1`
    );
    if (rows.length === 0) {
      return res.json({ success: true, data: null });
    }
    return res.json({ success: true, data: rows[0].config, updated_at: rows[0].updated_at });
  } catch (err) {
    console.error('[landing-config] GET error:', err);
    return res.status(500).json({ success: false, error: 'Error al obtener configuración de la página principal' });
  }
});

// PUT /api/v1/landing-config (solo administrador JWT)
router.put('/', requireAdminJwt, async (req, res) => {
  try {
    const config = req.body && req.body.config ? req.body.config : req.body;
    if (!config || typeof config !== 'object') {
      return res.status(400).json({ success: false, error: 'Se requiere un objeto JSON de configuración válido' });
    }
    const { rows } = await pool.query(
      `INSERT INTO "LogicticSS".landing_page_config (slug, config, updated_at)
       VALUES ('main', $1::jsonb, NOW())
       ON CONFLICT (slug)
       DO UPDATE SET config = EXCLUDED.config, updated_at = NOW()
       RETURNING config, updated_at`,
      [JSON.stringify(config)]
    );
    return res.json({ success: true, data: rows[0].config, updated_at: rows[0].updated_at });
  } catch (err) {
    console.error('[landing-config] PUT error:', err);
    return res.status(500).json({ success: false, error: 'Error al guardar configuración de la página principal' });
  }
});

// POST /api/v1/landing-config/upload-image (solo administrador JWT)
router.post('/upload-image', requireAdminJwt, upload.single('image'), (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, error: 'No se recibió ningún archivo de imagen' });
    }
    const host = req.get('host') || 'localhost:5001';
    const protocol = req.protocol || 'http';
    const url = `${protocol}://${host}/uploads/landing/${req.file.filename}`;
    return res.json({ success: true, url, filename: req.file.filename });
  } catch (err) {
    console.error('[landing-config] upload-image error:', err);
    return res.status(500).json({ success: false, error: 'Error al subir la imagen' });
  }
});

module.exports = router;
