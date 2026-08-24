const MSCClient = require('../providers/msc/MSCClient');
const db = require('../config/db');

class ReferentialService {
  constructor() {
    this.client = new MSCClient();
  }

  async getEquipmentActivityCodes() {
    try {
      const response = await this.client.getEquipmentActivityCodes();
      return { success: true, data: response };
    } catch (error) {
      return this._handleError(error);
    }
  }

  async getVessels(params) {
    try {
      const { vesselName, vesselImoNumber, vesselCallSign } = params;
      
      const providedParams = [vesselName, vesselImoNumber, vesselCallSign].filter(Boolean);
      
      if (providedParams.length === 0) {
        return { success: false, error: 'BAD_REQUEST', message: 'At least one parameter (vesselName, vesselImoNumber, vesselCallSign) must be provided.' };
      }
      
      if (providedParams.length > 1) {
        return { success: false, error: 'BAD_REQUEST', message: 'Only one query parameter is allowed per request. Please don\'t provide a combination.' };
      }

      if (vesselName && vesselName.length > 50) {
        return { success: false, error: 'BAD_REQUEST', message: 'VesselName must be less than or equal to 50 characters.' };
      }
      if (vesselImoNumber && (vesselImoNumber.length < 7 || vesselImoNumber.length > 8)) {
        return { success: false, error: 'BAD_REQUEST', message: 'VesselImoNumber must be between 7 and 8 characters.' };
      }
      if (vesselCallSign && vesselCallSign.length > 10) {
        return { success: false, error: 'BAD_REQUEST', message: 'VesselCallSign must be less than or equal to 10 characters.' };
      }

      const queryParams = new URLSearchParams();
      if (vesselName) queryParams.append('vesselName', vesselName);
      if (vesselImoNumber) queryParams.append('vesselImoNumber', vesselImoNumber);
      if (vesselCallSign) queryParams.append('vesselCallSign', vesselCallSign);

      const response = await this.client.getVessels(queryParams.toString());
      return { success: true, data: response };
    } catch (error) {
      return this._handleError(error);
    }
  }

  async getUNLocationCodes(unLocationCode) {
    try {
      if (!unLocationCode) {
        return { success: false, error: 'BAD_REQUEST', message: 'UNLocationCode is required.' };
      }

      const regex = /^[A-Z]{2}[A-Z2-9]{3}$/;
      if (!regex.test(unLocationCode)) {
        return { success: false, error: 'BAD_REQUEST', message: 'UNLocationCode must be exactly 5 characters long and match the pattern ^[A-Z]{2}[A-Z2-9]{3}$.' };
      }

      const response = await this.client.getUNLocationCodes(unLocationCode);
      return { success: true, data: response };
    } catch (error) {
      return this._handleError(error);
    }
  }

  async getHarmonizedSystemCodes(harmonizedSystemCode) {
    try {
      if (!harmonizedSystemCode) {
        return { success: false, error: 'BAD_REQUEST', message: 'harmonizedSystemCode is required.' };
      }

      if (harmonizedSystemCode.length < 1 || harmonizedSystemCode.length > 50) {
        return { success: false, error: 'BAD_REQUEST', message: 'harmonizedSystemCode must be between 1 and 50 characters long.' };
      }

      const response = await this.client.getHarmonizedSystemCodes(harmonizedSystemCode);
      return { success: true, data: response };
    } catch (error) {
      return this._handleError(error);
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
      console.error('[ReferentialService] getClosestPorts error:', error);
      return { success: false, error: 'INTERNAL_SERVER_ERROR', message: 'Database error' };
    }
  }

  _handleError(error) {
    const code = error.status || 500;
    
    let internalError = 'INTERNAL_SERVER_ERROR';
    let message = 'We\'re sorry, but something went wrong on our end. Please try again later. If the issue persists, contact support for assistance.';
    
    switch (code) {
      case 400:
        internalError = 'BAD_REQUEST';
        message = 'Validation failed.';
        break;
      case 401:
        internalError = 'UNAUTHORIZED';
        message = 'Unauthorized.';
        break;
      case 403:
        internalError = 'FORBIDDEN';
        message = 'Out of call volume quota.';
        break;
      case 404:
        internalError = 'NOT_FOUND';
        message = 'Resource not found.';
        break;
      case 429:
        internalError = 'TOO_MANY_REQUESTS';
        message = 'Rate limit is exceeded.';
        break;
      case 502:
        internalError = 'BAD_GATEWAY';
        message = 'Bad Gateway';
        break;
      case 503:
        internalError = 'SERVICE_UNAVAILABLE';
        message = 'Service Unavailable';
        break;
      case 504:
        internalError = 'GATEWAY_TIMEOUT';
        message = 'Gateway Timeout';
        break;
    }

    return {
      success: false,
      error: internalError,
      message,
      _rawError: error.data || error.message
    };
  }
}

module.exports = new ReferentialService();
