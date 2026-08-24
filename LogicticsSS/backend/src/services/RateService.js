const RateProviderFactory = require('../providers/RateProviderFactory');
const CurrencyConversionService = require('./CurrencyConversionService');
const pool = require('../config/db');

class RateService {
  /**
   * Main entry point for quoting.
   */
  static async getRates(carrierCode, params) {
    if (!carrierCode) throw new Error('Carrier is required');

    // 1. Validar parámetros requeridos por MSC
    if (!params.offerReference && !params.rateHolderCode && !params.reason) {
      // Si piden cotización general por puertos, podríamos mapearlo a un código por defecto en un futuro
      // Por ahora, pasamos los parámetros tal cual al provider
    }

    // 2. Check Cache
    const cachedOffers = await this._getCache(carrierCode, params);
    if (cachedOffers && cachedOffers.length > 0) {
      // Validate dates
      const validOffers = this._filterValidOffers(cachedOffers);
      if (validOffers.length > 0) {
        return { success: true, data: validOffers, cached: true };
      }
    }

    // 3. Fetch from Carrier API
    const provider = RateProviderFactory.getProvider(carrierCode);
    const result = await provider.getRates(params);

    if (!result.success) return result;

    let offers = result.data || [];

    // 4. Filtrar Tarifas Vencidas
    offers = this._filterValidOffers(offers);

    // 5. Aplicar Conversión de Divisas
    offers = await CurrencyConversionService.applyStandardCurrency(offers);

    // 6. Save to Cache
    if (offers.length > 0) {
      await this._saveCache(carrierCode, params, offers, result._raw);
    }

    return {
      success: true,
      data: offers,
      cached: false
    };
  }

  static _filterValidOffers(offers) {
    const now = new Date();
    return offers.filter(offer => {
      if (offer.validTo) {
        const validTo = new Date(offer.validTo);
        if (validTo < now) return false; // Vencida
      }
      return true;
    });
  }

  // --- Cache DB Logic ---

  static async _getCache(carrierCode, params) {
    try {
      const carrierRes = await pool.query('SELECT id FROM ssl_carriers WHERE UPPER(scac_code) = UPPER($1) OR UPPER(name) = UPPER($1)', [carrierCode]);
      if (carrierRes.rowCount === 0) return null;
      const carrierId = carrierRes.rows[0].id;

      // Buscar por offerReference o rateHolderCode
      let query = `SELECT normalized_response FROM ssl_rates_cache WHERE carrier_id = $1`;
      const queryParams = [carrierId];
      let paramCount = 2;

      if (params.offerReference) {
        query += ` AND offer_reference = $${paramCount++}`;
        queryParams.push(params.offerReference);
      }
      if (params.rateHolderCode) {
        query += ` AND rate_holder_code = $${paramCount++}`;
        queryParams.push(params.rateHolderCode);
      }
      
      const ttl = parseInt(process.env.MSC_RATES_CACHE_TTL || '3600', 10);
      query += ` AND created_at >= NOW() - INTERVAL '${ttl} seconds' ORDER BY created_at DESC LIMIT 1`;

      const res = await pool.query(query, queryParams);
      if (res.rowCount > 0) {
        return res.rows[0].normalized_response;
      }
      return null;
    } catch (error) {
      console.error('[RateService] Cache Read Error:', error.message);
      return null;
    }
  }

  static async _saveCache(carrierCode, params, normalizedData, rawData) {
    try {
      const carrierRes = await pool.query('SELECT id FROM ssl_carriers WHERE UPPER(scac_code) = UPPER($1) OR UPPER(name) = UPPER($1)', [carrierCode]);
      if (carrierRes.rowCount === 0) return;
      const carrierId = carrierRes.rows[0].id;

      await pool.query(
        `INSERT INTO ssl_rates_cache 
          (carrier_id, offer_reference, rate_holder_code, origin_un_code, destination_un_code, raw_response, normalized_response)
         VALUES ($1, $2, $3, $4, $5, $6, $7)`,
        [
          carrierId,
          params.offerReference || null,
          params.rateHolderCode || null,
          params.origin || null,
          params.destination || null,
          rawData || null,
          JSON.stringify(normalizedData)
        ]
      );
    } catch (error) {
      console.error('[RateService] Cache Write Error:', error.message);
    }
  }
}

module.exports = RateService;
