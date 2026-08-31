const MSCClient = require('../providers/msc/MSCClient');
const MSCVesselMapper = require('../providers/msc/MSCVesselMapper');
const MaerskClient = require('../providers/maersk/MaerskClient');
const MaerskVesselMapper = require('../providers/maersk/MaerskVesselMapper');
const db = require('../config/db');

class ReferentialAggregatorService {
  constructor() {
    this.providers = [
      {
        code: 'MSC',
        client: new MSCClient(),
        vesselMapper: MSCVesselMapper
      },
      {
        code: 'MAERSK',
        client: new MaerskClient(),
        vesselMapper: MaerskVesselMapper
      }
    ];
  }

  async getVessels(params) {
    const promises = this.providers.map(async (provider) => {
      const startTime = Date.now();
      try {
        let response;
        if (provider.code === 'MSC') {
          const queryParams = new URLSearchParams();
          if (params.vesselName) queryParams.append('vesselName', params.vesselName);
          if (params.vesselImoNumber) queryParams.append('vesselImoNumber', params.vesselImoNumber);
          if (params.vesselCallSign) queryParams.append('vesselCallSign', params.vesselCallSign);
          
          response = await provider.client.getVessels(queryParams.toString());
        } else {
          response = await provider.client.getVessels(params);
        }

        const externalVessels = Array.isArray(response) ? response : (response.vessels || response.value || []);
        
        // Use carrier_id (5 for MSC, 6 for MAERSK for example)
        const carrierId = provider.code === 'MSC' ? 5 : 6;
        const internalData = provider.vesselMapper.toInternalList(externalVessels, carrierId);

        return {
          carrier: provider.code,
          status: 'SUCCESS',
          durationMs: Date.now() - startTime,
          data: internalData
        };
      } catch (error) {
        return {
          carrier: provider.code,
          status: 'ERROR',
          durationMs: Date.now() - startTime,
          error: error.message,
          statusCode: error.status || 500
        };
      }
    });

    const results = await Promise.allSettled(promises);
    return this._formatAggregatedResponse(results, params);
  }

  // Example of delegating non-aggregated methods to a primary provider (or database)
  async getEquipmentActivityCodes() {
    // Usually standard across DCSA, or we just pull from our own DB/MSC
    const mscProvider = this.providers.find(p => p.code === 'MSC');
    try {
      const res = await mscProvider.client.getEquipmentActivityCodes();
      return { success: true, data: res };
    } catch(err) {
      return { success: false, error: 'INTERNAL_SERVER_ERROR', message: err.message };
    }
  }

  async getUNLocationCodes(unLocationCode) {
    const mscProvider = this.providers.find(p => p.code === 'MSC');
    try {
      const res = await mscProvider.client.getUNLocationCodes(unLocationCode);
      return { success: true, data: res };
    } catch(err) {
      return { success: false, error: 'INTERNAL_SERVER_ERROR', message: err.message };
    }
  }

  async getHarmonizedSystemCodes(harmonizedSystemCode) {
    const mscProvider = this.providers.find(p => p.code === 'MSC');
    try {
      const res = await mscProvider.client.getHarmonizedSystemCodes(harmonizedSystemCode);
      return { success: true, data: res };
    } catch(err) {
      return { success: false, error: 'INTERNAL_SERVER_ERROR', message: err.message };
    }
  }

  async getClosestPorts(lat, lng, carrierId, limit = 3) {
    try {
      if (!lat || !lng) {
        return { success: false, error: 'BAD_REQUEST', message: 'Latitude and longitude are required.' };
      }

      let query = `
        SELECT p.*,
        ( 3959 * acos( cos( radians($1) ) * cos( radians( p.latitude ) ) 
        * cos( radians( p.longitude ) - radians($2) ) + sin( radians($1) ) * sin(radians(p.latitude)) ) ) AS distance_miles
        FROM "SSL_CAT_PORTS" p
        JOIN "SSL_CAT_PORT_CARRIERS" pc ON p.id = pc.port_id
        WHERE p.active = true AND p.country = 'USA'
      `;
      const params = [lat, lng];

      if (carrierId) {
        query += ` AND pc.carrier_id = $3`;
        params.push(carrierId);
      }

      query += `
        GROUP BY p.id
        ORDER BY distance_miles ASC
        LIMIT $${params.length + 1}
      `;
      params.push(limit);

      const result = await db.query(query, params);
      return { success: true, data: result.rows };
    } catch (error) {
      console.error('[ReferentialAggregatorService] getClosestPorts error:', error);
      return { success: false, error: 'INTERNAL_SERVER_ERROR', message: 'Database error' };
    }
  }

  _formatAggregatedResponse(resultsSettled, queryParams) {
    const response = {
      success: true,
      query: queryParams,
      providers: [],
      data: []
    };

    let allFailed = true;

    for (const result of resultsSettled) {
      if (result.status === 'fulfilled') {
        const value = result.value;
        const providerSummary = {
          carrier: value.carrier,
          status: value.status,
          durationMs: value.durationMs
        };

        if (value.status === 'SUCCESS') {
          allFailed = false;
          providerSummary.records = value.data.length;
          response.data.push(...value.data);
        } else {
          providerSummary.error = value.error;
          providerSummary.statusCode = value.statusCode;
        }
        
        response.providers.push(providerSummary);
      } else {
        response.providers.push({
          carrier: 'UNKNOWN',
          status: 'ERROR',
          error: result.reason?.message || 'Unknown error'
        });
      }
    }

    if (allFailed && response.providers.length > 0) {
      response.success = false;
    }

    return response;
  }
}

module.exports = new ReferentialAggregatorService();
