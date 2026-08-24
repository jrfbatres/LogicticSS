class MSCScheduleMapper {
  static mapScheduleToInternalModel(rawSchedule) {
    if (!rawSchedule || !rawSchedule.vesselSchedules || rawSchedule.vesselSchedules.length === 0) {
      return null;
    }

    // MSC Returns a single schedule typically if queried by IMO
    const schedule = rawSchedule.vesselSchedules[0];

    const result = {
      vessel: {
        imo: schedule.vesselIMONumber,
        name: schedule.vesselName,
        callSign: schedule.vesselCallSign || null,
        operatorCode: schedule.vesselOperatorSMDGLinerCode || null
      },
      service: {
        code: rawSchedule.carrierServiceCode || null,
        name: rawSchedule.carrierServiceName || null
      },
      portCalls: []
    };

    if (schedule.transportCalls && Array.isArray(schedule.transportCalls)) {
      schedule.transportCalls.forEach(call => {
        const portCall = {
          portVisitReference: call.portVisitReference || null,
          transportCallReference: call.transportCallReference || null,
          importVoyageNumber: call.carrierImportVoyageNumber || null,
          exportVoyageNumber: call.carrierExportVoyageNumber || null,
          location: {
            unLocationCode: call.location?.UNLocationCode || null,
            name: call.location?.locationName || null,
            facilityCode: call.location?.facilityCode || null
          },
          statusCodes: call.statusCodes || [],
          arrival: { actual: null, estimated: null },
          departure: { actual: null, estimated: null },
          delayReasons: [],
          changeRemark: null
        };

        if (call.timestamps && Array.isArray(call.timestamps)) {
          call.timestamps.forEach(ts => {
            if (ts.eventTypeCode === 'ARRI') {
              if (ts.eventClassifierCode === 'ACT') portCall.arrival.actual = ts.eventDateTime;
              if (ts.eventClassifierCode === 'EST') portCall.arrival.estimated = ts.eventDateTime;
            } else if (ts.eventTypeCode === 'DEPA') {
              if (ts.eventClassifierCode === 'ACT') portCall.departure.actual = ts.eventDateTime;
              if (ts.eventClassifierCode === 'EST') portCall.departure.estimated = ts.eventDateTime;
            }

            if (ts.delayReasonCodes && ts.delayReasonCodes.length > 0) {
              portCall.delayReasons.push(...ts.delayReasonCodes);
            }
            if (ts.changeRemark && !portCall.changeRemark) {
              portCall.changeRemark = ts.changeRemark;
            }
          });
        }

        // Deduplicate delay reasons
        portCall.delayReasons = [...new Set(portCall.delayReasons)];

        result.portCalls.push(portCall);
      });
    }

    // Sort port calls by arrival date (actual > estimated)
    result.portCalls.sort((a, b) => {
      const dateA = new Date(a.arrival.actual || a.arrival.estimated || 0);
      const dateB = new Date(b.arrival.actual || b.arrival.estimated || 0);
      return dateA - dateB;
    });

    return result;
  }
}

module.exports = MSCScheduleMapper;
