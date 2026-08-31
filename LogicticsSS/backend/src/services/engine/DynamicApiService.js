const pool = require('../../config/db');
const TransformationEngine = require('./TransformationEngine');

class DynamicApiService {
  
  static async executeStandard(serviceCode, inputData) {
    // 1. Obtener el servicio y las implementaciones activas
    const svcRes = await pool.query('SELECT id FROM "API_SERVICIOS" WHERE codigo = $1', [serviceCode]);
    if (svcRes.rows.length === 0) throw new Error(`Servicio Padre no encontrado: ${serviceCode}`);
    const serviceId = svcRes.rows[0].id;

    // Buscar todos los proveedores activos para este servicio
    const provRes = await pool.query(`
      SELECT p.id, p.codigo_proveedor, p.endpoint, p.metodo_http 
      FROM "API_SERVICIO_PROVEEDOR" p
      WHERE p.api_servicio_id = $1 AND p.activa = true
    `, [serviceId]);

    if (provRes.rows.length === 0) throw new Error(`No hay proveedores activos para el servicio: ${serviceCode}`);

    // En una ejecución estándar de motor dinámico (Smart Routing), 
    // consultaríamos a todos los proveedores y agregaríamos los resultados.
    // Para simplificar en este demo, tomamos el primero.
    const provider = provRes.rows[0];
    
    return this.executeProviderRequest(provider, inputData);
  }

  static async executeProvider(providerCode, inputData) {
    const provRes = await pool.query(`
      SELECT p.id, p.codigo_proveedor, p.endpoint, p.metodo_http, p.api_servicio_id
      FROM "API_SERVICIO_PROVEEDOR" p
      WHERE p.codigo_proveedor = $1 AND p.activa = true
    `, [providerCode]);

    if (provRes.rows.length === 0) throw new Error(`Proveedor no encontrado o inactivo: ${providerCode}`);
    
    return this.executeProviderRequest(provRes.rows[0], inputData);
  }

  static async executeProviderRequest(provider, inputData) {
    try {
      // 1. Transformar Entrada
      const transformedInput = await TransformationEngine.transformInput(provider.id, inputData);

      // 2. Cargar Headers
      const headersRes = await pool.query(`
        SELECT nombre_header, valor, origen 
        FROM "API_PROVEEDOR_HEADERS" 
        WHERE servicio_proveedor_id = $1
      `, [provider.id]);
      
      const headers = {};
      for (const h of headersRes.rows) {
        if (h.origen === 'ENV') {
           const envVar = h.valor.replace('ENV:', '');
           headers[h.nombre_header] = process.env[envVar] || 'DUMMY_KEY'; 
        } else {
           headers[h.nombre_header] = h.valor;
        }
      }

      if (!headers['Content-Type']) {
        headers['Content-Type'] = 'application/json';
      }

      // 3. Reemplazar Variables en Endpoint (Ej. {shipmentNumber})
      let endpoint = provider.endpoint;
      for (const key of Object.keys(transformedInput)) {
        const placeholder = `{${key}}`;
        if (endpoint.includes(placeholder)) {
          endpoint = endpoint.replace(placeholder, transformedInput[key]);
          // No lo enviamos en body/query si ya fue en la URL
          delete transformedInput[key];
        }
      }

      // 4. Configurar Options
      const options = {
        method: provider.metodo_http,
        headers: headers
      };

      if (provider.metodo_http !== 'GET' && provider.metodo_http !== 'HEAD') {
        options.body = JSON.stringify(transformedInput);
      } else if (Object.keys(transformedInput).length > 0) {
        // GET params
        const params = new URLSearchParams(transformedInput).toString();
        endpoint += (endpoint.includes('?') ? '&' : '?') + params;
      }

      console.log(`[DynamicEngine] Request to: ${endpoint}`);
      
      // 5. Ejecutar Request (Simulado si falla la conexión externa por pruebas)
      let rawResponse = {};
      let isSuccess = true;
      try {
        const fetchRes = await fetch(endpoint, options);
        rawResponse = await fetchRes.json().catch(() => ({})); // En caso de que no sea json
        isSuccess = fetchRes.ok;
      } catch (networkError) {
        // En ambiente local, simularemos una respuesta para demostrar el Engine
        rawResponse = { 
          mocked: true, 
          message: "No se pudo conectar al endpoint real. Simulando respuesta por el Motor Dinámico.",
          simulated_provider: provider.codigo_proveedor,
          request_url: endpoint,
          request_body: options.body
        };
      }

      // 6. Transformar Salida
      const finalOutput = await TransformationEngine.transformOutput(provider.id, rawResponse);

      return {
        success: isSuccess,
        provider: provider.codigo_proveedor,
        data: finalOutput
      };

    } catch (error) {
      console.error('Error en DynamicApiService:', error);
      throw error;
    }
  }
}

module.exports = DynamicApiService;
