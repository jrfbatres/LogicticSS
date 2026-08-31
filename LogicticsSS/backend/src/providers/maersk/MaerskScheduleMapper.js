class MaerskScheduleMapper {
  static mapScheduleToInternalModel(rawSchedule) {
    // DCSA Commercial Schedules might return an array of schedules or a single object.
    // Let's assume it returns an object with vesselSchedules or an array.
    
    let schedules = rawSchedule.vesselSchedules || (Array.isArray(rawSchedule) ? rawSchedule : [rawSchedule]);
    if (!schedules || schedules.length === 0) {
      return null;
    }

    const schedule = schedules[0];

    const result = {
      carrier: {
        code: 'MAERSK',
        name: 'Maersk'
      },
      vessel: {
        imo: schedule.vesselIMONumber || null,
        code: schedule.vesselCallSign || null,
        name: schedule.vesselName || null
      },
      service: {
        code: schedule.carrierServiceCode || rawSchedule.carrierServiceCode || null,
        name: schedule.carrierServiceName || rawSchedule.carrierServiceName || null
      },
      voyage: {
        number: schedule.transportCalls?.[0]?.carrierExportVoyageNumber || null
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
            name: null
          },
          arrival: { dateTime: null, status: null },
          departure: { dateTime: null, status: null }
        };

        if (call.timestamps && Array.isArray(call.timestamps)) {
          call.timestamps.forEach(ts => {
            if (ts.eventTypeCode === 'ARRI') {
              portCall.arrival.dateTime = ts.eventDateTime;
              portCall.arrival.status = ts.eventClassifierCode; 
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

module.exports = MaerskScheduleMapper;
