const MSCClient = require('./MSCClient');
const MSCReportingMapper = require('./MSCReportingMapper');

class MSCReportingProvider {
  constructor() {
    this.client = new MSCClient();
  }

  /**
   * Obtiene el reporte de uso según un periodo predefinido.
   * Mapea los enums del servicio a los IDs requeridos por MSC.
   * @param {string} period 
   */
  async getUsageByPeriod(period) {
    const periodMap = {
      'TODAY': 1,
      'YESTERDAY': 2,
      'CURRENT_WEEK': 3,
      'LAST_WEEK': 4,
      'CURRENT_MONTH': 5,
      'LAST_MONTH': 6
    };

    const dateEnum = periodMap[period];
    if (!dateEnum) {
      throw new Error(`Periodo no soportado por MSC: ${period}`);
    }

    const rawResponse = await this.client.getReportingByPeriod(dateEnum);
    return MSCReportingMapper.mapUsageReport(rawResponse);
  }

  /**
   * Obtiene el reporte de uso en un rango de fechas.
   * @param {string} startDate - YYYY-MM-DD
   * @param {string} endDate - YYYY-MM-DD
   */
  async getUsageByDateRange(startDate, endDate) {
    const rawResponse = await this.client.getReportingByDateRange(startDate, endDate);
    return MSCReportingMapper.mapUsageReport(rawResponse);
  }
}

module.exports = MSCReportingProvider;
