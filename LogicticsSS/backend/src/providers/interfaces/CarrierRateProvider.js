class CarrierRateProvider {
  /**
   * Fetch rates from the carrier based on dynamic parameters.
   * @param {Object} params - Can contain offerReference, rateHolderCode, reason, origin, destination.
   * @returns {Promise<Object>} Normalized rates response
   */
  async getRates(params) {
    throw new Error('Method "getRates" must be implemented.');
  }

  _handleError(error) {
    console.error(`[${this.constructor.name}] API Error:`, error.message);
    const code = error.status || 500;
    
    let internalError = 'INTERNAL_SERVER_ERROR';
    let message = 'An unexpected error occurred while communicating with the carrier.';
    
    if (code === 400) {
      internalError = 'BAD_REQUEST';
      message = 'The carrier rejected the request. Please check the parameters.';
    } else if (code === 401 || code === 403) {
      internalError = 'UNAUTHORIZED';
      message = 'The carrier did not authorize the request. Check the API Key.';
    } else if (code === 404) {
      internalError = 'NOT_FOUND';
      message = 'No rates found in the carrier API.';
    } else if (code === 422) {
      internalError = 'UNPROCESSABLE_ENTITY';
      message = 'The carrier could not process the request. Check parameters.';
    }

    return {
      success: false,
      error: internalError,
      message,
      _rawError: error.data || error.message
    };
  }
}

module.exports = CarrierRateProvider;
