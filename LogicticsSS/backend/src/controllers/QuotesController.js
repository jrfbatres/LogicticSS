const pool = require('../config/db');

exports.saveQuote = async (req, res) => {
  try {
    const { dui, nombre, telefono, zip, ciudad, estado, vehiculos, espacio_solicitado, contenedores } = req.body;
    
    if (!dui) {
      return res.status(400).json({ error: 'El DUI es obligatorio' });
    }

    const query = `
      INSERT INTO ssl_cat_cliente_menaje (dui, nombre, telefono, zip, ciudad, estado, fecha_cotizacion, vehiculos, espacio_solicitado, contenedores)
      VALUES ($1, $2, $3, $4, $5, $6, CURRENT_TIMESTAMP, $7, $8, $9)
      ON CONFLICT (dui) DO UPDATE 
      SET nombre = EXCLUDED.nombre,
          telefono = EXCLUDED.telefono,
          zip = EXCLUDED.zip,
          ciudad = EXCLUDED.ciudad,
          estado = EXCLUDED.estado,
          fecha_cotizacion = CURRENT_TIMESTAMP,
          vehiculos = EXCLUDED.vehiculos,
          espacio_solicitado = EXCLUDED.espacio_solicitado,
          contenedores = EXCLUDED.contenedores;
    `;
    
    const values = [
      dui, 
      nombre, 
      telefono, 
      zip, 
      ciudad, 
      estado, 
      JSON.stringify(vehiculos || []), 
      espacio_solicitado, 
      contenedores
    ];

    await pool.query(query, values);

    res.status(200).json({ success: true, message: 'Cotización guardada exitosamente' });
  } catch (error) {
    console.error('Error al guardar cotización:', error);
    res.status(500).json({ error: 'Error interno del servidor al guardar cotización' });
  }
};

exports.getQuotes = async (req, res) => {
  try {
    const query = 'SELECT * FROM ssl_cat_cliente_menaje ORDER BY fecha_cotizacion DESC';
    const result = await pool.query(query);
    res.status(200).json({ success: true, data: result.rows });
  } catch (error) {
    console.error('Error al obtener cotizaciones:', error);
    res.status(500).json({ error: 'Error interno del servidor al obtener cotizaciones' });
  }
};

exports.toggleSeguimiento = async (req, res) => {
  try {
    const { dui } = req.params;
    const { seguimiento } = req.body;

    if (!dui) {
      return res.status(400).json({ error: 'El DUI es obligatorio' });
    }

    const query = 'UPDATE ssl_cat_cliente_menaje SET seguimiento = $1 WHERE dui = $2 RETURNING *';
    const result = await pool.query(query, [seguimiento, dui]);

    if (result.rowCount === 0) {
      return res.status(404).json({ error: 'Cotización no encontrada' });
    }

    res.status(200).json({ success: true, data: result.rows[0] });
  } catch (error) {
    console.error('Error al actualizar seguimiento:', error);
    res.status(500).json({ error: 'Error interno del servidor al actualizar seguimiento' });
  }
};
