class MSCScheduleMapper {
  static mapScheduleToInternalModel(rawSchedule) {
    if (!rawSchedule || !rawSchedule.vesselSchedules || rawSchedule.vesselSchedules.length === 0) {
      return null;
    }

    // MSC Returns a single schedule typically if queried by IMO
    const schedule = rawSchedule.vesselSchedules[0];

    const result = {
      carrier: {
        code: 'MSC',
        name: 'MSC'
      },
      vessel: {
        imo: schedule.vesselIMONumber || null,
        code: schedule.vesselCallSign || null, // Assuming callSign as code if code not available
        name: schedule.vesselName || null
      },
      service: {
        code: rawSchedule.carrierServiceCode || null,
        name: rawSchedule.carrierServiceName || null
      },
      voyage: {
        number: schedule.transportCalls?.[0]?.carrierExportVoyageNumber || null // using the first call's export voyage
      },
      calls: []
    };

    if (schedule.transportCalls && Array.isArray(schedule.transportCalls)) {
      schedule.transportCalls.forEach(call => {
        const portCall = {
          port: {
            unLocationCode: call.location?.UNLocationCode || null,
            name: call.location?.locationName || null
          },
          terminal: {
            code: call.location?.facilityCode || null,
            name: null // API might not return terminal name
          },
          arrival: { dateTime: null, status: null },
          departure: { dateTime: null, status: null }
        };

        if (call.timestamps && Array.isArray(call.timestamps)) {
          call.timestamps.forEach(ts => {
            if (ts.eventTypeCode === 'ARRI') {
              portCall.arrival.dateTime = ts.eventDateTime;
              portCall.arrival.status = ts.eventClassifierCode; // 'EST' or 'ACT'
            } else if (ts.eventTypeCode === 'DEPA') {
              portCall.departure.dateTime = ts.eventDateTime;
              portCall.departure.status = ts.eventClassifierCode;
            }
          });
        }

        result.calls.push(portCall);
      });
    }

    // Sort port calls by arrival date
    result.calls.sort((a, b) => {
      const dateA = new Date(a.arrival.dateTime || 0);
      const dateB = new Date(b.arrival.dateTime || 0);
      return dateA - dateB;
    });

    return result;
  }
}

module.exports = MSCScheduleMapper;
