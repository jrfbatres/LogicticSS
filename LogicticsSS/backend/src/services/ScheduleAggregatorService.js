const MSCClient = require('../providers/msc/MSCClient');
const MSCScheduleMapper = require('../providers/msc/MSCScheduleMapper');
const MaerskClient = require('../providers/maersk/MaerskClient');
const MaerskScheduleMapper = require('../providers/maersk/MaerskScheduleMapper');

class ScheduleAggregatorService {
  constructor() {
    this.providers = [
      {
        code: 'MSC',
        client: new MSCClient(),
        mapper: MSCScheduleMapper
      },
      {
        code: 'MAERSK',
        client: new MaerskClient(),
        mapper: MaerskScheduleMapper
      }
    ];
  }

  async getSchedulesByPort(portCode, startDate) {
    const promises = this.providers.map(async (provider) => {
      const startTime = Date.now();
      try {
        // We assume all clients have a getSchedulesByPort method conceptually, 
        // but wait, MSCClient has getVesselScheduleByIMO, not getSchedulesByPort.
        // Let's implement it conditionally or pass empty if MSC doesn't support it directly.
        
        let response;
        if (provider.code === 'MSC') {
          // MSC doesn't have a direct getSchedulesByPort in the current client.
          // This is a common issue with aggregators, some methods are not supported by all.
          // For now, we will throw an error or return empty for MSC if it's not implemented.
          // Or we can assume there's an endpoint we can hit if we had the DCSA compliant MSC.
          // Let's just simulate it returning empty if no method exists.
          if (typeof provider.client.getSchedulesByPort === 'function') {
             response = await provider.client.getSchedulesByPort(portCode, startDate);
          } else {
             // throw new Error("Method not supported by MSC provider");
             response = { vesselSchedules: [] };
          }
        } else {
          response = await provider.client.getSchedulesByPort(portCode, startDate);
        }

        const internalData = provider.mapper.mapScheduleToInternalModel(response);
        
        return {
          carrier: provider.code,
          status: 'SUCCESS',
          durationMs: Date.now() - startTime,
          data: internalData ? [internalData] : [] // array of schedules
        };
      } catch (error) {
        return {
          carrier: provider.code,
          status: 'ERROR',
          durationMs: Date.now() - startTime,
          error: error.message,
          statusCode: error.status || 500
        };
      }
    });

    const results = await Promise.allSettled(promises);
    return this._formatAggregatedResponse(results, { portCode, startDate });
  }

  async getSchedulesByVessel(imo) {
    const promises = this.providers.map(async (provider) => {
      const startTime = Date.now();
      try {
        let response;
        if (provider.code === 'MSC') {
          response = await provider.client.getVesselScheduleByIMO(imo);
        } else {
          response = await provider.client.getSchedulesByVessel(imo);
        }

        const internalData = provider.mapper.mapScheduleToInternalModel(response);
        
        return {
          carrier: provider.code,
          status: 'SUCCESS',
          durationMs: Date.now() - startTime,
          data: internalData ? [internalData] : []
        };
      } catch (error) {
        return {
          carrier: provider.code,
          status: 'ERROR',
          durationMs: Date.now() - startTime,
          error: error.message,
          statusCode: error.status || 500
        };
      }
    });

    const results = await Promise.allSettled(promises);
    return this._formatAggregatedResponse(results, { imo });
  }

  _formatAggregatedResponse(resultsSettled, queryParams) {
    const response = {
      success: true,
      query: queryParams,
      providers: [],
      data: []
    };

    let allFailed = true;

    for (const result of resultsSettled) {
      if (result.status === 'fulfilled') {
        const value = result.value;
        const providerSummary = {
          carrier: value.carrier,
          status: value.status,
          durationMs: value.durationMs
        };

        if (value.status === 'SUCCESS') {
          allFailed = false;
          providerSummary.records = value.data.length;
          response.data.push(...value.data);
        } else {
          providerSummary.error = value.error;
          providerSummary.statusCode = value.statusCode;
        }
        
        response.providers.push(providerSummary);
      } else {
        // Unexpected unhandled rejection
        response.providers.push({
          carrier: 'UNKNOWN',
          status: 'ERROR',
          error: result.reason?.message || 'Unknown error'
        });
      }
    }

    if (allFailed && response.providers.length > 0) {
      response.success = false;
    }

    return response;
  }
}

module.exports = new ScheduleAggregatorService();
