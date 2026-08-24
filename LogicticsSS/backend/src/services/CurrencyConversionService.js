const pool = require('../config/db');

class CurrencyConversionService {
  /**
   * Convierta un array de tarifas y sus recargos a USD.
   * Modifica el objeto in-place agregando '_converted' a los montos que no son USD.
   */
  static async applyStandardCurrency(offers) {
    if (!offers || offers.length === 0) return offers;

    const exchangeRates = await this._getExchangeRates();

    offers.forEach(offer => {
      // Convert main freight amount
      if (offer.freightCurrency && offer.freightCurrency !== 'USD') {
        offer.freightAmountConverted = this._convert(offer.freightAmount, offer.freightCurrency, exchangeRates);
      } else {
        offer.freightAmountConverted = { amount: offer.freightAmount, currency: 'USD', rate: 1 };
      }

      // Convert accessorial charges
      if (offer.accessorialCharges) {
        offer.accessorialCharges.forEach(charge => {
          if (charge.rates) {
            charge.rates.forEach(rate => {
              if (rate.fixedAmount && rate.fixedAmount.currency && rate.fixedAmount.currency !== 'USD') {
                rate.fixedAmount._converted = this._convert(rate.fixedAmount.amount, rate.fixedAmount.currency, exchangeRates);
              }
            });
          }
        });
      }
    });

    return offers;
  }

  static _convert(amount, fromCurrency, exchangeRates) {
    if (!amount) return null;
    if (fromCurrency === 'USD') return { amount, currency: 'USD', rate: 1 };

    const rateEntry = exchangeRates.find(r => r.from_currency === fromCurrency && r.to_currency === 'USD');
    const rate = rateEntry ? parseFloat(rateEntry.rate) : 1; // Fallback a 1 si no hay tasa

    return {
      amount: parseFloat((amount * rate).toFixed(2)),
      currency: 'USD',
      originalAmount: amount,
      originalCurrency: fromCurrency,
      exchangeRate: rate,
      exchangeRateDate: rateEntry ? rateEntry.rate_date : new Date().toISOString(),
      source: rateEntry ? rateEntry.source : 'FALLBACK'
    };
  }

  static async _getExchangeRates() {
    try {
      const result = await pool.query('SELECT from_currency, to_currency, rate, rate_date, source FROM ssl_exchange_rates WHERE to_currency = $1', ['USD']);
      return result.rows;
    } catch (error) {
      console.error('[CurrencyConversionService] Error loading exchange rates:', error);
      return [];
    }
  }
}

module.exports = CurrencyConversionService;
