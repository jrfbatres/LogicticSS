class MSCClient {
  constructor() {
    this.baseUrl = process.env.MSC_API_BASE_URL || 'https://portal.api.msc.com';
    this.subscriptionKey = process.env.MSC_API_SUBSCRIPTION_KEY;
  }

  async _request(endpoint, method = 'GET', data = null) {
    if (!this.subscriptionKey) {
      throw new Error('MSC_API_SUBSCRIPTION_KEY is not defined in environment variables.');
    }

    const url = `${this.baseUrl}${endpoint}`;
    const headers = {
      'Content-Type': 'application/json',
      'Ocp-Apim-Subscription-Key': this.subscriptionKey,
      'Accept': 'application/json'
    };

    const options = {
      method,
      headers
    };

    if (data && (method === 'POST' || method === 'PUT' || method === 'PATCH')) {
      options.body = JSON.stringify(data);
    }

    // This uses native fetch (Node 18+)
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
      const error = new Error(`MSC API Error: ${response.status}`);
      error.status = response.status;
      error.data = responseData;
      throw error;
    }

    return responseData;
  }

  async postBooking(dcsaPayload) {
    return this._request('/dpo/ovconnectbooking/v2.0/bookings', 'POST', dcsaPayload);
  }

  async getBooking(bookingReference) {
    return this._request(`/dpo/ovconnectbooking/v2.0/bookings/${bookingReference}`, 'GET');
  }

  async updateBooking(bookingReference, dcsaPayload) {
    return this._request(`/dpo/ovconnectbooking/v2.0/bookings/${bookingReference}`, 'PUT', dcsaPayload);
  }

  async cancelBooking(bookingReference, cancelPayload) {
    return this._request(`/dpo/ovconnectbooking/v2.0/bookings/${bookingReference}`, 'PATCH', cancelPayload);
  }

  async getVesselScheduleByIMO(imo) {
    return this._request(`/dpo/vesselschedule/v3.0/service-schedules?vesselIMONumber=${imo}`, 'GET');
  }

  // --- Rates (quooffer v1) ---

  async getRates(query) {
    return this._request(`/dpo/quooffer/v1/mscOffer?${query}`, 'GET');
  }

  // --- Referential (referential v1) ---

  async getEquipmentActivityCodes() {
    return this._request(`/dpo/referential/v1/equipment-activity-codes`, 'GET');
  }

  async getVessels(query) {
    return this._request(`/dpo/referential/v1/vessels?${query}`, 'GET');
  }

  async getUNLocationCodes(unLocationCode) {
    return this._request(`/dpo/referential/v1/unlocationcodes?UNLocationCode=${unLocationCode}`, 'GET');
  }

  async getHarmonizedSystemCodes(harmonizedSystemCode) {
    return this._request(`/dpo/referential/v1/harmonizedsystemcodes?harmonizedSystemCode=${harmonizedSystemCode}`, 'GET');
  }

  // --- Reporting (ovconnectstatistics v1) ---

  async getReportingByPeriod(dateEnum) {
    // 1=Today, 2=Yesterday, 3=CurrentWeek, 4=LastWeek, 5=CurrentMonth, 6=LastMonth
    return this._request(`/dpo/ovconnectstatistics/v1/report/${dateEnum}`, 'GET');
  }

  async getReportingByDateRange(startDate, endDate) {
    return this._request(`/dpo/ovconnectstatistics/v1/report?StartDate=${startDate}&EndDate=${endDate}`, 'GET');
  }
}

module.exports = MSCClient;
