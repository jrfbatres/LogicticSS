class MSCRateMapper {
  static mapRatesToInternalModel(rawResponse) {
    if (!rawResponse) return [];

    // The rawResponse could be an array of offers or a single object.
    const offers = Array.isArray(rawResponse) ? rawResponse : [rawResponse];
    
    return offers.map(offer => {
      const normalized = {
        carrier: "MSC",
        reference: offer.OfferReference || offer.offerReference || "",
        version: offer.Version || offer.version || null,
        externalReference: offer.ExternalReference || offer.externalReference || "",
        rateCardType: offer.RateCardType || offer.rateCardType || "",
        shipmentTerms: offer.ShipmentTerms || offer.shipmentTerms || "",
        originShipmentMethod: offer.OriginShipmentMethod || offer.originShipmentMethod || "",
        destinationShipmentMethod: offer.DestinationShipmentMethod || offer.destinationShipmentMethod || "",
        
        portsOfLoading: this._mapLocations(offer.PortsOfLoading || offer.portsOfLoading),
        portsOfDischarge: this._mapLocations(offer.PortsOfDischarge || offer.portsOfDischarge),
        origins: this._mapLocations(offer.Origins || offer.origins),
        destinations: this._mapLocations(offer.Destinations || offer.destinations),
        
        containerSpecifications: (offer.ContainerSpecifications || offer.containerSpecifications || []).map(c => ({
          sizeAndType: c.SizeAndType || c.sizeAndType,
          description: c.Description || c.description
        })),

        freightAmount: offer.FrtAmount || offer.frtAmount || 0,
        freightAmountWithAllIn: offer.FrtAmountWithInvoicedAllIn || offer.frtAmountWithInvoicedAllIn || null,
        freightCurrency: offer.FrtCurrency || offer.frtCurrency || "USD",

        validFrom: offer.ValidFrom || offer.validFrom || null,
        validTo: offer.ValidTo || offer.validTo || null,

        accessorialCharges: this._mapAccessorialCharges(offer.AccessorialCharges || offer.accessorialCharges),
        
        totalAmountPerBillOfLading: offer.TotalAmountPerBillOfLading || offer.totalAmountPerBillOfLading || null,
        totalAmountPerEquipment: offer.TotalAmountPerEquipment || offer.totalAmountPerEquipment || null,
        
        source: "MSC_API",
        retrievedAt: new Date().toISOString()
      };

      return normalized;
    });
  }

  static _mapLocations(locations) {
    if (!locations) return [];
    return locations.map(loc => ({
      unCode: loc.UnCode || loc.unCode || loc.UNLocationCode,
      name: loc.Name || loc.name
    }));
  }

  static _mapAccessorialCharges(charges) {
    if (!charges) return [];
    
    return charges.map(charge => {
      return {
        applicability: charge.Applicability || charge.applicability,
        applicabilityToFreightAmount: charge.ApplicabilityToFreightAmount || charge.applicabilityToFreightAmount,
        code: charge.Code || charge.code,
        group: charge.Group || charge.group,
        isInvoicedAsAllIn: charge.IsInvoicedAsAllIn || charge.isInvoicedAsAllIn || false,
        isLocal: charge.IsLocal || charge.isLocal || false,
        isPaidWithFreight: charge.IsPaidWithFreight || charge.isPaidWithFreight || false,
        isWaived: charge.IsWaived || charge.isWaived || false,
        isVatos: charge.IsVatos || charge.isVatos || false,
        longDisplayName: charge.LongDisplayName || charge.longDisplayName || charge.Code || charge.code,
        dtx: charge.Dtx || charge.dtx,
        reference: charge.Reference || charge.reference,
        hasRemainingConditions: charge.HasRemainingConditions || charge.hasRemainingConditions || false,
        remainingConditions: charge.RemainingConditions || charge.remainingConditions || {},
        paymentMethods: charge.PaymentMethods || charge.paymentMethods || [],
        
        rates: (charge.Rates || charge.rates || []).map(rate => {
          return {
            chargeLevel: rate.ChargeLevel || rate.chargeLevel,
            calculationMethod: rate.CalculationMethod || rate.calculationMethod,
            fixedAmount: rate.FixedAmount || rate.fixedAmount, // e.g. { amount: 100, currency: "USD" }
            percentageOfAmount: rate.PercentageOfAmount || rate.percentageOfAmount,
            freightTonsTimes: rate.FreightTonsTimes || rate.freightTonsTimes,
            numberTimes: rate.NumberTimes || rate.numberTimes,
            asPerInlandTariff: rate.AsPerInlandTariff || rate.asPerInlandTariff,
            amountPerVessel: rate.AmountPerVessel || rate.amountPerVessel
          };
        })
      };
    });
  }
}

module.exports = MSCRateMapper;
