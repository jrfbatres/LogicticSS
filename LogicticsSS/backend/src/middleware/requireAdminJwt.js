const { verifyJwt } = require('../utils/jwtAuth');

function requireAdminJwt(req, res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    if (!authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ success: false, error: 'Se requiere iniciar sesión como administrador (JWT).' });
    }
    const token = authHeader.slice(7).trim();
    const payload = verifyJwt(token);
    if (!payload || String(payload.rol || '').toUpperCase() !== 'ADMIN') {
      return res.status(403).json({ success: false, error: 'Permisos insuficientes.' });
    }
    req.adminUser = payload;
    next();
  } catch (err) {
    return res.status(401).json({ success: false, error: err.message || 'Sesión inválida o expirada.' });
  }
}

module.exports = requireAdminJwt;
