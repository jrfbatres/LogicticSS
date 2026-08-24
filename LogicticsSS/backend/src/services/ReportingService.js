const ReportingProviderFactory = require('./ReportingProviderFactory');

class ReportingService {
  constructor() {
    this.validPeriods = [
      'TODAY', 'YESTERDAY', 'CURRENT_WEEK', 'LAST_WEEK', 'CURRENT_MONTH', 'LAST_MONTH'
    ];
  }

  /**
   * Obtiene el reporte de uso gestionando la validación y el factory.
   */
  async getUsage(params) {
    try {
      const { carrier, period, startDate, endDate } = params;

      if (!carrier) {
        return { success: false, error: 'BAD_REQUEST', message: 'El parámetro carrier es requerido.' };
      }

      const provider = ReportingProviderFactory.getProvider(carrier);

      if (period && (startDate || endDate)) {
        return { success: false, error: 'BAD_REQUEST', message: 'No puedes usar period y startDate/endDate al mismo tiempo.' };
      }

      let data;
      const startTime = Date.now();

      if (period) {
        if (!this.validPeriods.includes(period.toUpperCase())) {
          return { success: false, error: 'BAD_REQUEST', message: `Periodo inválido. Valores permitidos: ${this.validPeriods.join(', ')}` };
        }
        data = await provider.getUsageByPeriod(period.toUpperCase());
      } else if (startDate && endDate) {
        if (!this._isValidDate(startDate) || !this._isValidDate(endDate)) {
          return { success: false, error: 'BAD_REQUEST', message: 'Formato de fecha inválido. Utiliza YYYY-MM-DD.' };
        }
        if (new Date(startDate) > new Date(endDate)) {
          return { success: false, error: 'BAD_REQUEST', message: 'startDate no puede ser mayor que endDate.' };
        }
        data = await provider.getUsageByDateRange(startDate, endDate);
      } else {
        return { success: false, error: 'BAD_REQUEST', message: 'Debes proveer period o startDate y endDate.' };
      }

      const duration = Date.now() - startTime;
      console.info(`[ReportingService] Éxito: Carrier=${carrier}, Time=${duration}ms`);

      return { success: true, data };
    } catch (error) {
      return this._handleError(error, params.carrier);
    }
  }

  _isValidDate(dateString) {
    const regex = /^\d{4}-\d{2}-\d{2}$/;
    if (!dateString.match(regex)) return false;
    const date = new Date(dateString);
    const dateNum = date.getTime();
    if (!dateNum && dateNum !== 0) return false;
    return date.toISOString().slice(0,10) === dateString;
  }

  _handleError(error, carrier) {
    console.error(`[ReportingService] Error para el carrier ${carrier}:`, error.message);

    if (error.isNotImplemented) {
      return { success: false, error: 'NOT_IMPLEMENTED', message: error.message };
    }

    const status = error.status || 500;
    let errorCode = 'INTERNAL_SERVER_ERROR';
    let message = 'Error interno del servidor.';

    if (status === 400) errorCode = 'BAD_REQUEST';
    else if (status === 401) errorCode = 'UNAUTHORIZED';
    else if (status === 403) errorCode = 'FORBIDDEN';
    else if (status === 404) errorCode = 'NOT_FOUND';
    else if (status >= 500) errorCode = 'EXTERNAL_API_ERROR';

    return {
      success: false,
      error: errorCode,
      message: error.message || message
    };
  }
}

module.exports = new ReportingService();
