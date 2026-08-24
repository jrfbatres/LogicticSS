import React from 'react';

const RateBreakdown = ({ rate }) => {
  
  const renderAmount = (amount, currency, convertedObj) => {
    if (currency === 'USD') return `$${amount} USD`;
    if (convertedObj) {
      return (
        <div className="amount-converted">
          <span className="converted-usd">${convertedObj.amount} USD</span>
          <span className="original-currency">({amount} {currency} @ {convertedObj.exchangeRate})</span>
        </div>
      );
    }
    return `${amount} ${currency}`;
  };

  return (
    <div className="rate-breakdown">
      <h4>Ocean Freight</h4>
      <table className="rb-table">
        <thead>
          <tr>
            <th>Cargo</th>
            <th>Monto</th>
            <th>All-in Invoiced?</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>Base Freight</td>
            <td>{renderAmount(rate.freightAmount, rate.freightCurrency, rate.freightAmountConverted)}</td>
            <td>-</td>
          </tr>
        </tbody>
      </table>

      {rate.accessorialCharges && rate.accessorialCharges.length > 0 && (
        <>
          <h4>Accessorial Charges</h4>
          <table className="rb-table">
            <thead>
              <tr>
                <th>Code</th>
                <th>Description</th>
                <th>Group</th>
                <th>Base</th>
                <th>Amount</th>
                <th>All-in?</th>
              </tr>
            </thead>
            <tbody>
              {rate.accessorialCharges.map((charge, idx) => (
                <tr key={idx}>
                  <td><strong>{charge.code}</strong></td>
                  <td>{charge.longDisplayName}</td>
                  <td>{charge.group}</td>
                  <td>
                    {charge.rates?.map(r => r.chargeLevel).join(', ') || 'N/A'}
                  </td>
                  <td>
                    {charge.rates?.map((r, i) => (
                      <div key={i}>
                        {r.fixedAmount ? renderAmount(r.fixedAmount.amount, r.fixedAmount.currency, r.fixedAmount._converted) : 'Variable'}
                      </div>
                    ))}
                  </td>
                  <td>{charge.isInvoicedAsAllIn ? 'Sí' : 'No'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
    </div>
  );
};

export default RateBreakdown;
