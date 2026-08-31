const pool = require('../../config/db');

class TransformationEngine {
  /**
   * Transforma el payload de entrada estándar al formato específico del proveedor
   * utilizando la tabla API_MAPEO_ENTRADA.
   */
  static async transformInput(servicioProveedorId, inputData) {
    try {
      const result = await pool.query(`
        SELECT m.parametro_proveedor, m.ruta_origen, m.ruta_destino, p.codigo as param_code
        FROM "API_MAPEO_ENTRADA" m
        JOIN "API_PARAMETROS_ENTRADA" p ON m.parametro_estandar_id = p.id
        WHERE m.servicio_proveedor_id = $1
      `, [servicioProveedorId]);

      const mappings = result.rows;
      if (!mappings || mappings.length === 0) {
        // Si no hay mapeo configurado, pasamos el input tal cual por defecto
        return inputData;
      }

      const transformedData = {};
      
      // Lógica muy básica de mapeo JSON (1 nivel).
      // Para un motor real se usaría algo como JSONPath.
      for (const map of mappings) {
        // Asumiendo ruta_origen estilo '$.imo' o '$.portCode'
        const originKey = map.ruta_origen.replace('$.', '');
        const destKey = map.ruta_destino || map.parametro_proveedor;
        
        if (inputData[originKey] !== undefined) {
           transformedData[destKey] = inputData[originKey];
        }
      }

      return transformedData;
    } catch (error) {
      console.error('Error en TransformationEngine.transformInput:', error);
      throw error;
    }
  }

  /**
   * Transforma la respuesta del proveedor al formato estándar
   */
  static async transformOutput(servicioProveedorId, apiResponse) {
    // Por simplicidad para el demo, retornaremos la respuesta cruda del proveedor
    // En un entorno productivo real aquí leeríamos API_MAPEO_SALIDA
    return apiResponse;
  }
}

module.exports = TransformationEngine;
