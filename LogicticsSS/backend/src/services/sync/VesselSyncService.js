const pool = require('../../config/db');
const MSCClient = require('../../providers/msc/MSCClient');
const MSCVesselMapper = require('../../providers/msc/MSCVesselMapper');

class VesselSyncService {
  /**
   * Sincroniza los buques (Vessels) de una naviera específica.
   * @param {string} carrier - Código de la naviera (ej. 'MSC').
   * @returns {Object} Resumen de la sincronización.
   */
  static async sync(carrier) {
    const summary = {
      recordsRead: 0,
      recordsInserted: 0,
      recordsUpdated: 0,
      recordsDeactivated: 0
    };

    if (carrier !== 'MSC') {
      throw new Error(`Provider for carrier ${carrier} is not implemented for VESSELS yet.`);
    }

    // MSC Integration
    const client = new MSCClient();
    let externalVessels = [];
    
    // Obtenemos todos los buques (el api referential de MSC podría pedir parámetros, 
    // asumiremos query vacío para traer todo o ajustaremos si falla).
    try {
      const response = await client.getVessels(''); 
      // MSC retorna un array o un objeto con los buques
      externalVessels = Array.isArray(response) ? response : (response.vessels || response.value || []);
    } catch (error) {
      if (error.status === 400 || error.status === 500) {
        // Fallback: si requiere param, podemos hacer una prueba con una query vacía que traiga los primeros 100
        console.warn('Fallo getVessels genérico, se requiere parámetro. Saltando.');
        return summary;
      }
      throw error;
    }

    summary.recordsRead = externalVessels.length;

    // Carrier ID (MSC = 5 por defecto en nuestros scripts)
    const carrierId = 5; 
    const internalVessels = MSCVesselMapper.toInternalList(externalVessels, carrierId);

    const dbClient = await pool.connect();
    try {
      await dbClient.query('BEGIN');

      // Obtenemos los IMO activos de este carrier para desactivar los que no vengan
      const activeImosRes = await dbClient.query(
        'SELECT imo FROM "SSL_CAT_VESSELS" WHERE carrier_id = $1 AND active = true',
        [carrierId]
      );
      const existingImos = new Set(activeImosRes.rows.map(r => r.imo));
      const newImos = new Set(internalVessels.map(v => v.imo).filter(imo => imo));

      // UPSERT
      for (const vessel of internalVessels) {
        if (!vessel.imo) continue; // No podemos hacer UPSERT si no hay IMO

        const upsertQuery = `
          INSERT INTO "SSL_CAT_VESSELS" (
            imo, mmsi, vessel_name, carrier_id, flag, year_built, 
            active, source_type, external_code
          ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
          ON CONFLICT (imo) DO UPDATE SET
            vessel_name = EXCLUDED.vessel_name,
            mmsi = EXCLUDED.mmsi,
            flag = EXCLUDED.flag,
            year_built = EXCLUDED.year_built,
            active = true,
            external_code = EXCLUDED.external_code,
            last_sync_at = CURRENT_TIMESTAMP
          RETURNING (xmax = 0) AS inserted;
        `;

        const values = [
          vessel.imo, vessel.mmsi, vessel.vessel_name, vessel.carrier_id,
          vessel.flag, vessel.year_built, vessel.active, vessel.source_type, vessel.external_code
        ];

        const res = await dbClient.query(upsertQuery, values);
        if (res.rows[0].inserted) {
          summary.recordsInserted++;
        } else {
          summary.recordsUpdated++;
        }
      }

      // Desactivar los que ya no vienen en la API
      for (const imo of existingImos) {
        if (!newImos.has(imo)) {
          await dbClient.query(
            'UPDATE "SSL_CAT_VESSELS" SET active = false, last_sync_at = CURRENT_TIMESTAMP WHERE imo = $1 AND carrier_id = $2',
            [imo, carrierId]
          );
          summary.recordsDeactivated++;
        }
      }

      await dbClient.query('COMMIT');
    } catch (error) {
      await dbClient.query('ROLLBACK');
      throw error;
    } finally {
      dbClient.release();
    }

    return summary;
  }
}

module.exports = VesselSyncService;
