const pool = require('../config/db');

class ExpedientesController {
  
  static async getExpedientes(req, res) {
    let client;
    try {
      client = await pool.connect();
      const result = await client.query(`
        SELECT e.*, 
               te.nombre as tipo_expediente_nombre
        FROM ssl_expedientes e
        LEFT JOIN ssl_cat_tipo_expediente te ON e.tipo_expediente_id = te.id
        ORDER BY e.fecha_creacion DESC
      `);
      res.json({ success: true, data: result.rows });
    } catch (error) {
      console.error('Error fetching expedientes:', error);
      res.status(500).json({ success: false, message: 'Server error' });
    } finally {
      if (client) client.release();
    }
  }

  static async getExpedienteById(req, res) {
    const { id } = req.params;
    let client;
    try {
      client = await pool.connect();
      const expResult = await client.query(`
        SELECT e.*, te.nombre as tipo_expediente_nombre
        FROM ssl_expedientes e
        LEFT JOIN ssl_cat_tipo_expediente te ON e.tipo_expediente_id = te.id
        WHERE e.id = $1
      `, [id]);

      if (expResult.rows.length === 0) {
        return res.status(404).json({ success: false, message: 'Expediente no encontrado' });
      }

      const expediente = expResult.rows[0];

      // Documentos
      const docsResult = await client.query(`
        SELECT ed.*, td.codigo as tipo_doc_codigo, td.nombre as tipo_doc_nombre 
        FROM ssl_expediente_documentos ed
        JOIN ssl_cat_tipo_documento td ON ed.tipo_documento_id = td.id
        WHERE ed.expediente_id = $1
      `, [id]);
      
      const documentos = docsResult.rows;

      // Archivos asociados a los documentos
      const archivosResult = await client.query(`
        SELECT a.* 
        FROM ssl_documento_archivos a
        JOIN ssl_expediente_documentos ed ON a.expediente_documento_id = ed.id
        WHERE ed.expediente_id = $1 AND a.activo = true
      `, [id]);

      // Tareas
      const tareasResult = await client.query(`
        SELECT * FROM ssl_tareas WHERE expediente_id = $1 AND activo = true
      `, [id]);

      // Timeline
      const timelineResult = await client.query(`
        SELECT * FROM ssl_evento_expediente WHERE expediente_id = $1 ORDER BY fecha_creacion DESC
      `, [id]);

      res.json({
        success: true,
        data: {
          ...expediente,
          documentos,
          archivos: archivosResult.rows,
          tareas: tareasResult.rows,
          timeline: timelineResult.rows
        }
      });
    } catch (error) {
      console.error('Error fetching expediente detail:', error);
      res.status(500).json({ success: false, message: 'Server error' });
    } finally {
      if (client) client.release();
    }
  }

  static async createExpediente(req, res) {
    const { tipo_expediente_id, cliente_id, descripcion } = req.body;
    let client;
    try {
      client = await pool.connect();
      await client.query('BEGIN');

      // Generate next sequence number for the year
      const year = new Date().getFullYear();
      const countResult = await client.query(`SELECT COUNT(*) FROM ssl_expedientes WHERE extract(year from fecha_creacion) = $1`, [year]);
      const nextNum = parseInt(countResult.rows[0].count) + 1;
      const numero_expediente = `SSL-${year}-${nextNum.toString().padStart(6, '0')}`;

      const result = await client.query(`
        INSERT INTO ssl_expedientes (numero_expediente, cliente_id, tipo_expediente_id, descripcion)
        VALUES ($1, $2, $3, $4) RETURNING *
      `, [numero_expediente, cliente_id, tipo_expediente_id, descripcion]);

      const newExpediente = result.rows[0];

      // Insert Timeline Event
      await client.query(`
        INSERT INTO ssl_evento_expediente (expediente_id, tipo_evento, descripcion)
        VALUES ($1, 'EXPEDIENTE_CREADO', 'Expediente creado en el sistema')
      `, [newExpediente.id]);

      await client.query('COMMIT');
      res.status(201).json({ success: true, data: newExpediente });
    } catch (error) {
      if (client) await client.query('ROLLBACK');
      console.error('Error creating expediente:', error);
      res.status(500).json({ success: false, message: 'Server error' });
    } finally {
      if (client) client.release();
    }
  }

  static async addDocumento(req, res) {
    const { id } = req.params; // expediente_id
    const { tipo_documento_id, requerido, observaciones } = req.body;
    let client;
    try {
      client = await pool.connect();
      const result = await client.query(`
        INSERT INTO ssl_expediente_documentos (expediente_id, tipo_documento_id, requerido, observaciones)
        VALUES ($1, $2, $3, $4) RETURNING *
      `, [id, tipo_documento_id, requerido, observaciones]);
      
      res.status(201).json({ success: true, data: result.rows[0] });
    } catch (error) {
      console.error('Error adding document:', error);
      res.status(500).json({ success: false, message: 'Server error' });
    } finally {
      if (client) client.release();
    }
  }
}

module.exports = ExpedientesController;
