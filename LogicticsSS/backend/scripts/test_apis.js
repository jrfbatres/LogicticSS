const http = require('http');

const PORT = 5000; // El servidor está corriendo en 5000

const endpoints = [
  { name: 'Catálogos - Service Types', path: '/api/v1/catalogs/service-types' },
  { name: 'Catálogos - Navieras', path: '/api/v1/catalogs/carriers' },
  { name: 'Reporting - Usage (MSC)', path: '/api/v1/reporting/usage?carrier=MSC&period=TODAY' },
];

async function fetchApi(endpoint) {
  return new Promise((resolve) => {
    http.get(`http://localhost:${PORT}${endpoint.path}`, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        let parsed = data;
        try { parsed = JSON.parse(data); } catch(e){}
        resolve({ status: res.statusCode, body: parsed });
      });
    }).on('error', (err) => {
      resolve({ status: 'ERROR', error: err.message });
    });
  });
}

async function runTests() {
  console.log('=============================================');
  console.log('🧪 INICIANDO PRUEBA RÁPIDA DE APIS LOCALES');
  console.log('=============================================\n');

  for (const endpoint of endpoints) {
    console.log(`Petición: [${endpoint.name}] -> GET ${endpoint.path}`);
    const result = await fetchApi(endpoint);
    
    if (result.status === 200) {
      console.log(`✅ ESTADO: 200 OK`);
      // Mostrar un preview de la data
      const dataPreview = Array.isArray(result.body) ? result.body.slice(0, 2) : result.body;
      console.log(`📦 RESPUESTA (Preview):`, JSON.stringify(dataPreview, null, 2));
    } else {
      console.log(`❌ ESTADO: ${result.status}`);
      console.log(`Detalle:`, result.body || result.error);
    }
    console.log('---------------------------------------------\n');
  }
}

runTests();
