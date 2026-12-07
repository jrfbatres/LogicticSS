const pool = require('../config/db');

class TareasController {
  
  static async getTareas(req, res) {
    let client;
    try {
      client = await pool.connect();
      // Fetch tareas with some related data (if needed)
      const result = await client.query(`
        SELECT t.*, 
               e.numero_expediente 
        FROM ssl_tareas t
        LEFT JOIN ssl_expedientes e ON t.expediente_id = e.id
        WHERE t.activo = true
        ORDER BY t.fecha_creacion DESC
      `);
      res.json({ success: true, data: result.rows });
    } catch (error) {
      console.error('Error fetching tareas:', error);
      res.status(500).json({ success: false, message: 'Server error' });
    } finally {
      if (client) client.release();
    }
  }

  static async createTarea(req, res) {
    const { titulo, descripcion, cliente_id, expediente_id, vehiculo_id, asignado_a, categoria, tipo_tarea, fecha_inicio, fecha_limite, prioridad, estado } = req.body;
    let client;
    try {
      client = await pool.connect();
      const result = await client.query(`
        INSERT INTO ssl_tareas (
          titulo, descripcion, cliente_id, expediente_id, vehiculo_id, asignado_a, 
          categoria, tipo_tarea, fecha_inicio, fecha_limite, prioridad, estado
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
        RETURNING *
      `, [titulo, descripcion, cliente_id, expediente_id, vehiculo_id, asignado_a, categoria, tipo_tarea, fecha_inicio, fecha_limite, prioridad, estado || 'PENDIENTE']);
      
      res.status(201).json({ success: true, data: result.rows[0] });
    } catch (error) {
      console.error('Error creating tarea:', error);
      res.status(500).json({ success: false, message: 'Server error' });
    } finally {
      if (client) client.release();
    }
  }

  static async updateTareaEstado(req, res) {
    const { id } = req.params;
    const { estado, porcentaje_avance } = req.body;
    let client;
    try {
      client = await pool.connect();
      let query = `UPDATE ssl_tareas SET estado = $1, porcentaje_avance = $2`;
      let params = [estado, porcentaje_avance || 0];

      if (estado === 'COMPLETADA') {
        query += `, fecha_completada = CURRENT_TIMESTAMP`;
      }

      query += ` WHERE id = $3 RETURNING *`;
      params.push(id);

      const result = await client.query(query, params);
      
      if (result.rows.length === 0) {
         return res.status(404).json({ success: false, message: 'Tarea no encontrada' });
      }

      res.json({ success: true, data: result.rows[0] });
    } catch (error) {
      console.error('Error updating tarea:', error);
      res.status(500).json({ success: false, message: 'Server error' });
    } finally {
      if (client) client.release();
    }
  }
}

module.exports = TareasController;
