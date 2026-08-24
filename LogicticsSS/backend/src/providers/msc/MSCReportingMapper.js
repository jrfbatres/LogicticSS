class MSCReportingMapper {
  /**
   * Mapea la respuesta JSON cruda de MSC al modelo interno genérico.
   * @param {Object} rawData - La respuesta de MSC (típicamente { data: [...] }).
   * @returns {Object} - El modelo interno.
   */
  static mapUsageReport(rawData) {
    if (!rawData || !rawData.data || !Array.isArray(rawData.data)) {
      return {
        carrier: 'MSC',
        data: []
      };
    }

    const normalizedData = rawData.data.map(item => ({
      apiName: item.ApiName || null,
      clientId: item.ClientId || null,
      caller: item.Caller || null,
      totalRequests: item.TotalCount != null ? Number(item.TotalCount) : 0,
      successfulRequests: item.SuccessCount != null ? Number(item.SuccessCount) : 0,
      successPercentage: item.PercentageOfSuccess != null ? Number(item.PercentageOfSuccess) : 0,
      failedRequests: item.FailedRequestsCount != null ? Number(item.FailedRequestsCount) : 0,
      errorPercentage: item.PercentageOfError != null ? Number(item.PercentageOfError) : 0
    }));

    return {
      carrier: 'MSC',
      data: normalizedData
    };
  }
}

module.exports = MSCReportingMapper;
