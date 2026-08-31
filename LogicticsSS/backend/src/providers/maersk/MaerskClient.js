class MaerskClient {
  constructor() {
    this.baseUrl = process.env.MAERSK_API_BASE_URL || 'https://api.maersk.com/dcsa/v2';
    this.clientId = process.env.MAERSK_CLIENT_ID;
    this.clientSecret = process.env.MAERSK_CLIENT_SECRET;
    this.token = null;
    this.tokenExpiry = null;
  }

  async _authenticate() {
    if (this.token && this.tokenExpiry && new Date() < this.tokenExpiry) {
      return;
    }

    if (!this.clientId || !this.clientSecret) {
      throw new Error('Maersk credentials (MAERSK_CLIENT_ID, MAERSK_CLIENT_SECRET) are not configured.');
    }

    const authUrl = process.env.MAERSK_AUTH_URL || 'https://api.maersk.com/oauth2/token';
    const params = new URLSearchParams({
      grant_type: 'client_credentials',
      client_id: this.clientId,
      client_secret: this.clientSecret
    });

    const response = await fetch(authUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded'
      },
      body: params.toString()
    });

    if (!response.ok) {
      const errorText = await response.text();
      const error = new Error(`Maersk Authentication Failed: ${response.status}`);
      error.status = response.status;
      error.data = errorText;
      throw error;
    }

    const data = await response.json();
    this.token = data.access_token;
    // Set expiry 5 minutes before actual expiration to be safe
    const expiresIn = data.expires_in ? data.expires_in * 1000 : 3600 * 1000;
    this.tokenExpiry = new Date(Date.now() + expiresIn - 300000);
  }

  async _request(endpoint, method = 'GET', data = null) {
    await this._authenticate();

    const url = `${this.baseUrl}${endpoint}`;
    const headers = {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${this.token}`,
      'Accept': 'application/json'
    };

    const options = {
      method,
      headers
    };

    if (data && (method === 'POST' || method === 'PUT' || method === 'PATCH')) {
      options.body = JSON.stringify(data);
    }

    const response = await fetch(url, options);
    
    let responseData = null;
    if (response.status !== 204) {
      try {
        responseData = await response.json();
      } catch (err) {
        responseData = await response.text();
      }
    }

    if (!response.ok) {
      const error = new Error(`Maersk API Error: ${response.status}`);
      error.status = response.status;
      error.data = responseData;
      throw error;
    }

    return responseData;
  }

  // --- DCSA Commercial Schedules ---

  async getSchedulesByPort(portCode, startDate) {
    // DCSA OVS /schedules endpoint
    let url = `/schedules?UNLocationCode=${portCode}`;
    if (startDate) {
      url += `&startDate=${startDate}`;
    }
    return this._request(url, 'GET');
  }

  async getSchedulesByVessel(imo) {
    return this._request(`/schedules?vesselIMONumber=${imo}`, 'GET');
  }

  // --- Referential ---

  async getVessels(params = {}) {
    const query = new URLSearchParams(params).toString();
    const endpoint = query ? `/vessels?${query}` : `/vessels`;
    return this._request(endpoint, 'GET');
  }

}

module.exports = MaerskClient;
