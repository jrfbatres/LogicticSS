class MSCTrackingMapper {
  static mapEventsToInternalModel(rawEvents, references) {
    if (!Array.isArray(rawEvents)) {
      rawEvents = [rawEvents];
    }

    // Sort events descending by eventDateTime
    rawEvents.sort((a, b) => new Date(b.eventDateTime) - new Date(a.eventDateTime));

    const result = {
      carrier: { code: 'MSC', name: 'Mediterranean Shipping Company' },
      references: {
        booking: references.booking || null,
        billOfLading: references.billOfLading || null,
        container: references.container || null
      },
      shipment: {
        status: 'UNKNOWN',
        currentLocation: null
      },
      vessel: null,
      voyage: null,
      eta: null,
      events: []
    };

    let latestEvent = rawEvents[0];
    if (!latestEvent) return result;

    // Process events to extract Vessel, Voyage, and ETA
    rawEvents.forEach(evt => {
      // 1. Vessel and Voyage Extraction
      if (evt.transportCall) {
        if (evt.transportCall.modeOfTransport === 'VESSEL' && evt.transportCall.vessel && !result.vessel) {
          result.vessel = {
            imo: evt.transportCall.vessel.vesselIMONumber,
            name: evt.transportCall.vessel.vesselName,
            flag: evt.transportCall.vessel.vesselFlag || null,
            callSign: evt.transportCall.vessel.vesselCallSign || null,
            operatorCode: evt.transportCall.vessel.vesselOperatorCarrierCode || 'MEDU'
          };
        }
        if (!result.voyage && (evt.transportCall.exportVoyageNumber || evt.transportCall.importVoyageNumber)) {
          result.voyage = {
            exportVoyageNumber: evt.transportCall.exportVoyageNumber || null,
            importVoyageNumber: evt.transportCall.importVoyageNumber || null,
            serviceCode: evt.transportCall.carrierServiceCode || null
          };
        }
      }

      // 2. ETA Calculation
      if (evt.eventType === 'TRANSPORT' && evt.transportEventTypeCode === 'ARRI' && evt.eventClassifierCode === 'EST') {
        if (!result.eta || new Date(evt.eventDateTime) > new Date(result.eta)) {
          result.eta = evt.eventDateTime;
        }
      }

      // 3. Document References Extraction
      if (evt.documentReferences && Array.isArray(evt.documentReferences)) {
        evt.documentReferences.forEach(doc => {
          if (doc.documentReferenceType === 'BKG' && !result.references.booking) {
            result.references.booking = doc.documentReferenceValue;
          }
          if (doc.documentReferenceType === 'TRD' && !result.references.billOfLading) {
            result.references.billOfLading = doc.documentReferenceValue;
          }
        });
      }

      // 4. Equipment References
      if (evt.equipmentEventTypeCode && evt.equipmentReference && !result.references.container) {
        result.references.container = evt.equipmentReference;
      }

      // Normalize Event Output
      result.events.push({
        eventType: evt.eventType,
        eventId: evt.eventID,
        description: this._getEventDescription(evt),
        eventDateTime: evt.eventDateTime,
        eventClassifierCode: evt.eventClassifierCode,
        eventCreatedDateTime: evt.eventCreatedDateTime,
        location: this._extractLocation(evt)
      });
    });

    // 5. Derive Current Status based on chronological events
    result.shipment.status = this._deriveStatus(rawEvents);
    
    // Extract current location from the most recent actual event
    const latestActualEvent = rawEvents.find(e => e.eventClassifierCode === 'ACT');
    if (latestActualEvent) {
      result.shipment.currentLocation = this._extractLocation(latestActualEvent);
    }

    return result;
  }

  static _getEventDescription(evt) {
    // Simple descriptive mapping based on DCSA codes
    if (evt.eventType === 'TRANSPORT') {
      const type = evt.transportEventTypeCode === 'ARRI' ? 'Arrival' : evt.transportEventTypeCode === 'DEPA' ? 'Departure' : evt.transportEventTypeCode;
      const status = evt.eventClassifierCode === 'EST' ? 'Estimated' : 'Actual';
      return `${status} Vessel ${type}`;
    }
    if (evt.eventType === 'EQUIPMENT') {
      const codes = {
        'GTIN': 'Gate In',
        'GTOT': 'Gate Out',
        'LOAD': 'Loaded on Vessel',
        'DISC': 'Discharged from Vessel'
      };
      return codes[evt.equipmentEventTypeCode] || evt.equipmentEventTypeCode;
    }
    return evt.eventType;
  }

  static _extractLocation(evt) {
    let loc = null;
    if (evt.transportCall && evt.transportCall.location) loc = evt.transportCall.location;
    if (evt.eventLocation) loc = evt.eventLocation;
    
    if (!loc) return null;

    return {
      name: loc.locationName || null,
      unLocationCode: loc.UNLocationCode || null,
      facilityCode: loc.facilityCode || null,
      latitude: loc.latitude || null,
      longitude: loc.longitude || null
    };
  }

  static _deriveStatus(events) {
    // Sort descending just to be safe
    const sorted = [...events].sort((a, b) => new Date(b.eventDateTime) - new Date(a.eventDateTime));
    
    // Find the most recent ACTUAL event that implies a status change
    const latestAct = sorted.find(e => e.eventClassifierCode === 'ACT');
    if (!latestAct) return 'BOOKED';

    if (latestAct.eventType === 'TRANSPORT') {
      if (latestAct.transportEventTypeCode === 'DEPA') return 'DEPARTED';
      if (latestAct.transportEventTypeCode === 'ARRI') return 'ARRIVED';
    }

    if (latestAct.eventType === 'EQUIPMENT') {
      if (latestAct.equipmentEventTypeCode === 'GTIN') return 'RECEIVED';
      if (latestAct.equipmentEventTypeCode === 'LOAD') return 'LOADED';
      if (latestAct.equipmentEventTypeCode === 'DISC') return 'DISCHARGED';
      if (latestAct.equipmentEventTypeCode === 'GTOT') return 'DELIVERED'; // Simplified
    }

    return 'UNKNOWN';
  }
}

module.exports = MSCTrackingMapper;
