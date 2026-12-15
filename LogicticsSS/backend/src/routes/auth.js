const express = require('express');
const router = express.Router();
const pool = require('../config/db');
const { signJwt, hashPassword, verifyPassword } = require('../utils/jwtAuth');
const requireAdminJwt = require('../middleware/requireAdminJwt');

// POST /api/v1/auth/login
router.post('/login', async (req, res) => {
  try {
    const { username, password } = req.body || {};
    if (!username || !password) {
      return res.status(400).json({ success: false, error: 'Ingresa usuario y contraseña.' });
    }
    const result = await pool.query(
      `SELECT id, username, nombre, rol, password_hash, activo
       FROM "LogicticSS".usuarios_admin
       WHERE LOWER(username) = LOWER($1)
       LIMIT 1`,
      [String(username).trim()]
    );
    if (result.rows.length === 0) {
      return res.status(401).json({ success: false, error: 'Usuario o contraseña incorrectos.' });
    }
    const user = result.rows[0];
    if (!user.activo) {
      return res.status(403).json({ success: false, error: 'Usuario deshabilitado.' });
    }
    if (!verifyPassword(password, user.password_hash)) {
      return res.status(401).json({ success: false, error: 'Usuario o contraseña incorrectos.' });
    }

    await pool.query(
      `UPDATE "LogicticSS".usuarios_admin SET ultimo_login = NOW() WHERE id = $1`,
      [user.id]
    );

    const token = signJwt({
      sub: user.id,
      username: user.username,
      nombre: user.nombre,
      rol: user.rol
    });

    res.json({
      success: true,
      token,
      user: {
        id: user.id,
        username: user.username,
        nombre: user.nombre,
        rol: user.rol
      }
    });
  } catch (err) {
    console.error('[Auth] login error:', err);
    res.status(500).json({ success: false, error: 'Error al iniciar sesión.' });
  }
});

// GET /api/v1/auth/me
router.get('/me', requireAdminJwt, (req, res) => {
  res.json({
    success: true,
    user: {
      id: req.adminUser.sub,
      username: req.adminUser.username,
      nombre: req.adminUser.nombre,
      rol: req.adminUser.rol
    }
  });
});

// POST /api/v1/auth/change-password
router.post('/change-password', requireAdminJwt, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body || {};
    if (!currentPassword || !newPassword || String(newPassword).length < 6) {
      return res.status(400).json({ success: false, error: 'La nueva contraseña debe tener al menos 6 caracteres.' });
    }
    const result = await pool.query(
      `SELECT id, password_hash FROM "LogicticSS".usuarios_admin WHERE id = $1`,
      [req.adminUser.sub]
    );
    if (result.rows.length === 0 || !verifyPassword(currentPassword, result.rows[0].password_hash)) {
      return res.status(401).json({ success: false, error: 'La contraseña actual es incorrecta.' });
    }
    const newHash = hashPassword(newPassword);
    await pool.query(
      `UPDATE "LogicticSS".usuarios_admin SET password_hash = $1, actualizado_en = NOW() WHERE id = $2`,
      [newHash, req.adminUser.sub]
    );
    res.json({ success: true, message: 'Contraseña actualizada correctamente.' });
  } catch (err) {
    console.error('[Auth] change-password error:', err);
    res.status(500).json({ success: false, error: 'Error al cambiar la contraseña.' });
  }
});

module.exports = router;
