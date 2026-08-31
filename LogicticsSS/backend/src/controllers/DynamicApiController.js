const DynamicApiService = require('../services/engine/DynamicApiService');

class DynamicApiController {
  
  // POST /api/v1/dynamic/test/standard/:serviceCode
  static async testStandardService(req, res) {
    try {
      const { serviceCode } = req.params;
      const inputData = req.body;
      
      const result = await DynamicApiService.executeStandard(serviceCode, inputData);
      
      res.json({
        success: true,
        message: `Prueba API Padre Estándar exitosa: ${serviceCode}`,
        input_recibido: inputData,
        engine_status: "Conectado al Motor Dinámico",
        engine_result: result
      });
      
    } catch (error) {
      console.error('Error en testStandardService:', error);
      res.status(500).json({ error: error.message });
    }
  }

  // POST /api/v1/dynamic/test/provider/:providerCode
  static async testProviderService(req, res) {
    try {
      const { providerCode } = req.params;
      const inputData = req.body;

      const result = await DynamicApiService.executeProvider(providerCode, inputData);

      res.json({
        success: true,
        message: `Prueba Implementación de Naviera exitosa: ${providerCode}`,
        input_recibido: inputData,
        engine_status: "Conectado al Motor Dinámico",
        engine_result: result
      });
      
    } catch (error) {
      console.error('Error en testProviderService:', error);
      res.status(500).json({ error: error.message });
    }
  }
}

module.exports = DynamicApiController;
