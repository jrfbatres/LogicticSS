const pool = require('../config/db');

exports.saveQuote = async (req, res) => {
  try {
    const { 
      dui, nombre, telefono, zip, ciudad, estado, vehiculos, espacio_solicitado, contenedores,
      estatus_migratorio, ubicacion_actual, contacto_alterno_nombre, contacto_alterno_telefono,
      usa_tercero, nombre_tercero, parentesco_tercero, usa_cuarto, nombre_cuarto, parentesco_cuarto,
      fecha_cotizacion, tipo_contenedor
    } = req.body;
    
    if (!nombre) {
      return res.status(400).json({ error: 'El nombre es obligatorio' });
    }

    const query = `
      INSERT INTO ssl_cat_cliente_menaje (
        dui, nombre, telefono, zip, ciudad, estado, fecha_cotizacion, vehiculos, espacio_solicitado, contenedores,
        estatus_migratorio, ubicacion_actual, contacto_alterno_nombre, contacto_alterno_telefono,
        usa_tercero, nombre_tercero, parentesco_tercero, usa_cuarto, nombre_cuarto, parentesco_cuarto,
        tipo_contenedor
      )
      VALUES ($1, $2, $3, $4, $5, $6, COALESCE($20, CURRENT_TIMESTAMP), $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $21)
      RETURNING id;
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
      contenedores,
      estatus_migratorio,
      ubicacion_actual,
      contacto_alterno_nombre,
      contacto_alterno_telefono,
      usa_tercero,
      nombre_tercero,
      parentesco_tercero,
      usa_cuarto,
      nombre_cuarto,
      parentesco_cuarto,
      fecha_cotizacion,
      tipo_contenedor
    ];

    const result = await pool.query(query, values);

    res.status(200).json({ success: true, message: 'Cotización guardada exitosamente', id: result.rows[0].id });
  } catch (error) {
    console.error('Error al guardar cotización:', error);
    res.status(500).json({ error: 'Error interno del servidor al guardar cotización' });
  }
};

exports.getQuotes = async (req, res) => {
  try {
    const query = 'SELECT * FROM ssl_cat_cliente_menaje WHERE is_deleted = false ORDER BY fecha_cotizacion DESC';
    const result = await pool.query(query);
    res.status(200).json({ success: true, data: result.rows });
  } catch (error) {
    console.error('Error al obtener cotizaciones:', error);
    res.status(500).json({ error: 'Error interno del servidor al obtener cotizaciones' });
  }
};

exports.softDeleteQuote = async (req, res) => {
  try {
    const { id } = req.params;
    if (!id) {
      return res.status(400).json({ error: 'El ID es obligatorio' });
    }

    const query = 'UPDATE ssl_cat_cliente_menaje SET is_deleted = true WHERE id = $1 RETURNING *';
    const result = await pool.query(query, [id]);

    if (result.rowCount === 0) {
      return res.status(404).json({ error: 'Cotización no encontrada' });
    }

    res.status(200).json({ success: true, message: 'Cotización eliminada correctamente' });
  } catch (error) {
    console.error('Error al eliminar cotización:', error);
    res.status(500).json({ error: 'Error interno del servidor al eliminar cotización' });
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

exports.updateQuote = async (req, res) => {
  try {
    const { id } = req.params;
    const { 
      nombre, telefono, dui, zip, ciudad, estado, fecha_cotizacion,
      estatus_migratorio, ubicacion_actual, contacto_alterno_nombre, contacto_alterno_telefono,
      usa_tercero, nombre_tercero, parentesco_tercero, usa_cuarto, nombre_cuarto, parentesco_cuarto,
      tipo_contenedor
    } = req.body;

    if (!id) return res.status(400).json({ error: 'El ID es obligatorio' });
    if (!nombre) return res.status(400).json({ error: 'El nombre es obligatorio' });

    const query = `
      UPDATE ssl_cat_cliente_menaje SET
        nombre = $1, telefono = $2, dui = $3, zip = $4, ciudad = $5, estado = $6,
        fecha_cotizacion = COALESCE($7, fecha_cotizacion),
        estatus_migratorio = $8, ubicacion_actual = $9, contacto_alterno_nombre = $10, contacto_alterno_telefono = $11,
        usa_tercero = $12, nombre_tercero = $13, parentesco_tercero = $14,
        usa_cuarto = $15, nombre_cuarto = $16, parentesco_cuarto = $17,
        tipo_contenedor = $18
      WHERE id = $19
      RETURNING *;
    `;

    const values = [
      nombre, telefono, dui, zip, ciudad, estado, fecha_cotizacion,
      estatus_migratorio, ubicacion_actual, contacto_alterno_nombre, contacto_alterno_telefono,
      usa_tercero, nombre_tercero, parentesco_tercero,
      usa_cuarto, nombre_cuarto, parentesco_cuarto,
      tipo_contenedor,
      id
    ];

    const result = await pool.query(query, values);

    if (result.rowCount === 0) {
      return res.status(404).json({ error: 'Cotización no encontrada' });
    }

    res.status(200).json({ success: true, message: 'Cotización actualizada', data: result.rows[0] });
  } catch (error) {
    console.error('Error al actualizar cotización:', error);
    res.status(500).json({ error: 'Error interno al actualizar' });
  }
};
