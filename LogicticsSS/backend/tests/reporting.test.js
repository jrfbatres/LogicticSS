const assert = require('assert');
const http = require('http');
const app = require('../src/app');

// Utilizando un mock de MSCClient para interceptar peticiones sin hacer fetch real
const MSCClient = require('../src/providers/msc/MSCClient');

// Arrancamos el servidor local para los tests
const PORT = 4005;
let server;

// Mocks globales
let mockMscResponse = { data: [{ ApiName: "Test", TotalCount: "10", SuccessCount: "10" }] };
let mockMscError = null;

// Sobrescribimos el _request para evitar fetch real
const originalRequest = MSCClient.prototype._request;
MSCClient.prototype._request = async function() {
  if (mockMscError) {
    const err = new Error(mockMscError.message);
    err.status = mockMscError.status;
    throw err;
  }
  return mockMscResponse;
};

async function fetchApi(url) {
  return new Promise((resolve, reject) => {
    http.get(`http://localhost:${PORT}${url}`, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => resolve({ status: res.statusCode, body: JSON.parse(data) }));
    }).on('error', reject);
  });
}

async function runTests() {
  server = app.listen(PORT);
  console.log('Iniciando tests de Reporting API...');

  try {
    // Caso 1: Éxito MSC por período TODAY
    mockMscError = null;
    mockMscResponse = { data: [{ ApiName: "TestAPI", TotalCount: "10", SuccessCount: "8", PercentageOfSuccess: "80", FailedRequestsCount: "2", PercentageOfError: "20" }] };
    let res = await fetchApi('/api/v1/reporting/usage?carrier=MSC&period=TODAY');
    assert.strictEqual(res.status, 200, 'Caso 1 Falló status');
    assert.strictEqual(res.body.carrier, 'MSC', 'Caso 1 Falló carrier');
    assert.strictEqual(res.body.data[0].totalRequests, 10, 'Caso 1 Falló totalRequests parse');

    // Caso 2: Éxito MSC por período LAST_MONTH
    res = await fetchApi('/api/v1/reporting/usage?carrier=MSC&period=LAST_MONTH');
    assert.strictEqual(res.status, 200, 'Caso 2 Falló status');

    // Caso 3: Éxito rango personalizado
    res = await fetchApi('/api/v1/reporting/usage?carrier=MSC&startDate=2026-08-01&endDate=2026-08-21');
    assert.strictEqual(res.status, 200, 'Caso 3 Falló status');

    // Caso 4: Carrier inexistente
    res = await fetchApi('/api/v1/reporting/usage?carrier=MAERSK&period=TODAY');
    assert.strictEqual(res.status, 501, 'Caso 4 Falló status');
    assert.strictEqual(res.body.error, 'NOT_IMPLEMENTED', 'Caso 4 Falló código de error');

    // Caso 5: Period inválido
    res = await fetchApi('/api/v1/reporting/usage?carrier=MSC&period=FOOBAR');
    assert.strictEqual(res.status, 400, 'Caso 5 Falló status');

    // Caso 6: Fecha inválida
    res = await fetchApi('/api/v1/reporting/usage?carrier=MSC&startDate=2026-13-40&endDate=2026-08-21');
    assert.strictEqual(res.status, 400, 'Caso 6 Falló status');

    // Caso 7: startDate > endDate
    res = await fetchApi('/api/v1/reporting/usage?carrier=MSC&startDate=2026-08-22&endDate=2026-08-21');
    assert.strictEqual(res.status, 400, 'Caso 7 Falló status');

    // Caso 8: Error 403 de MSC
    mockMscError = { status: 403, message: 'Forbidden' };
    res = await fetchApi('/api/v1/reporting/usage?carrier=MSC&period=TODAY');
    assert.strictEqual(res.status, 403, 'Caso 8 Falló status');
    assert.strictEqual(res.body.error, 'FORBIDDEN', 'Caso 8 Falló código de error');

    // Caso 9: Error 500 de MSC
    mockMscError = { status: 500, message: 'Internal MSC Error' };
    res = await fetchApi('/api/v1/reporting/usage?carrier=MSC&period=TODAY');
    assert.strictEqual(res.status, 502, 'Caso 9 Falló status');
    assert.strictEqual(res.body.error, 'EXTERNAL_API_ERROR', 'Caso 9 Falló código de error');

    // Caso 10: Respuesta vacía
    mockMscError = null;
    mockMscResponse = { data: [] };
    res = await fetchApi('/api/v1/reporting/usage?carrier=MSC&period=TODAY');
    assert.strictEqual(res.status, 200, 'Caso 10 Falló status');
    assert.strictEqual(res.body.data.length, 0, 'Caso 10 Falló respuesta vacía');

    console.log('✅ Todos los 10 casos de prueba pasaron exitosamente.');

  } catch (e) {
    console.error('❌ Falló un test:', e.message);
  } finally {
    server.close();
    // Restaurar _request original (opcional si es un test runner aislado)
    MSCClient.prototype._request = originalRequest;
  }
}

runTests();
