const pool = require('../config/db');
const TrackingProviderFactory = require('./TrackingProviderFactory');

class TrackingService {
  
  static async getAdvancedTracking(carrier, containerNumber) {
    if (!carrier) throw new Error('Carrier is required');
    if (!containerNumber) throw new Error('Container number is required');

    // 1. Get Tracking
    const trackingResult = await this.trackShipment(carrier, { containerNumber });
    if (!trackingResult.success) return trackingResult;

    // 2. Extract IMO if available
    const imo = trackingResult.vessel?.imo;
    if (!imo) {
      // If no IMO is found in tracking, return tracking data as is but with empty schedule
      trackingResult.schedule = null;
      return trackingResult;
    }

    // 3. Fetch Schedule
    const scheduleResult = await this.getVesselSchedule(carrier, imo);
    if (scheduleResult.success) {
      trackingResult.schedule = scheduleResult.data;
    } else {
      trackingResult.schedule = null; // Could not fetch schedule, but we still return tracking
      trackingResult.scheduleError = scheduleResult.error;
    }

    return trackingResult;
  }

  static async getVesselSchedule(carrier, imo) {
    if (!carrier || !imo) throw new Error('Carrier and IMO are required');

    const adapter = TrackingProviderFactory.getProvider(carrier);
    if (!adapter) {
      return { success: false, error: 'CARRIER_NOT_IMPLEMENTED', message: 'La integración con esta naviera aún no está disponible.' };
    }

    return await adapter.getVesselSchedule(imo);
  }

  /**
   * Main entry point for tracking.
   * @param {string} carrier 
   * @param {Object} references 
   */
  static async trackShipment(carrier, references) {
    if (!carrier) throw new Error('Carrier is required');

    // 1. Resolve Provider
    const adapter = TrackingProviderFactory.getProvider(carrier);
    if (!adapter) {
      return { success: false, error: 'CARRIER_NOT_IMPLEMENTED', message: 'La integración con esta naviera aún no está disponible.' };
    }

    // Determine reference type and value
    let refType = null;
    let refValue = null;
    if (references.bookingReference) { refType = 'BOOKING'; refValue = references.bookingReference; }
    else if (references.billOfLading) { refType = 'BOL'; refValue = references.billOfLading; }
    else if (references.containerNumber) { refType = 'CONTAINER'; refValue = references.containerNumber; }

    if (!refValue) {
      return { success: false, error: 'INVALID_REQUEST', message: 'Tracking reference is required.' };
    }

    // 2. Check Cache
    const cached = await this._getCache(carrier, refValue, refType);
    if (cached) {
      return cached;
    }

    // 3. Call Provider API
    let result;
    if (refType === 'BOOKING') result = await adapter.trackByBooking(refValue);
    else if (refType === 'BOL') result = await adapter.trackByBillOfLading(refValue);
    else if (refType === 'CONTAINER') result = await adapter.trackByContainer(refValue);

    // 4. Process result if successful (Upsert Vessel/Voyage, Save Cache)
    if (result.success) {
      // Upsert Vessel if IMO exists
      if (result.vessel && result.vessel.imo) {
        await this._upsertVessel(result.vessel);
      }
      
      // Upsert Voyage if it exists and we have a vessel
      // if (result.voyage && result.vessel && result.vessel.imo) {
      //   await this._upsertVoyage(result.voyage, result.vessel.imo, carrier);
      // }

      // Save to cache
      await this._saveCache(carrier, refValue, refType, result);
    }

    return result;
  }

  // --- Private DB Helpers ---

  static async _getCache(carrierCode, trackingReference, referenceType) {
    try {
      // Get carrier ID
      const carrierRes = await pool.query('SELECT id FROM ssl_carriers WHERE UPPER(scac_code) = UPPER($1) OR UPPER(name) = UPPER($1)', [carrierCode]);
      if (carrierRes.rows.length === 0) return null;
      const carrierId = carrierRes.rows[0].id;

      const cacheRes = await pool.query(`
        SELECT normalized_data FROM ssl_tracking_cache 
        WHERE carrier_id = $1 AND tracking_reference = $2 AND reference_type = $3 AND expires_at > NOW()
      `, [carrierId, trackingReference, referenceType]);

      if (cacheRes.rows.length > 0) {
        const data = cacheRes.rows[0].normalized_data;
        data.cached = true;
        return data;
      }
      return null;
    } catch (error) {
      console.error('[TrackingService] Cache Read Error:', error.message);
      return null; // Fail gracefully if cache read fails
    }
  }

  static async _saveCache(carrierCode, trackingReference, referenceType, resultData) {
    try {
      // Get carrier ID
      const carrierRes = await pool.query('SELECT id FROM ssl_carriers WHERE UPPER(scac_code) = UPPER($1) OR UPPER(name) = UPPER($1)', [carrierCode]);
      if (carrierRes.rows.length === 0) return;
      const carrierId = carrierRes.rows[0].id;

      // Default TTL to 5 mins if not specified
      const ttl = parseInt(process.env[`${carrierCode.toUpperCase()}_TRACKING_CACHE_TTL`]) || 300; 

      await pool.query(`
        INSERT INTO ssl_tracking_cache (carrier_id, tracking_reference, reference_type, normalized_data, expires_at)
        VALUES ($1, $2, $3, $4, NOW() + interval '${ttl} seconds')
        ON CONFLICT (carrier_id, tracking_reference, reference_type)
        DO UPDATE SET normalized_data = EXCLUDED.normalized_data, expires_at = EXCLUDED.expires_at, created_at = NOW()
      `, [carrierId, trackingReference, referenceType, resultData]);
    } catch (error) {
      console.error('[TrackingService] Cache Write Error:', error.message);
    }
  }

  static async _upsertVessel(vessel) {
    try {
      await pool.query(`
        INSERT INTO ssl_vessels (imo_number, name, flag, call_sign)
        VALUES ($1, $2, $3, $4)
        ON CONFLICT (imo_number)
        DO UPDATE SET name = EXCLUDED.name, flag = EXCLUDED.flag, call_sign = EXCLUDED.call_sign
      `, [vessel.imo, vessel.name, vessel.flag, vessel.callSign]);
    } catch (error) {
      console.error('[TrackingService] Upsert Vessel Error:', error.message);
    }
  }
}

module.exports = TrackingService;
