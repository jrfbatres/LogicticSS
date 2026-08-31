const SslCatalogsRepository = require('../repositories/SslCatalogsRepository');

class SslCatalogsController {
  async getCarriers(req, res) {
    try {
      const data = await SslCatalogsRepository.getCarriers();
      res.json(data);
    } catch (error) {
      console.error('Error fetching carriers:', error);
      res.status(500).json({ error: 'Internal Server Error' });
    }
  }

  async getPorts(req, res) {
    try {
      const data = await SslCatalogsRepository.getPorts();
      res.json(data);
    } catch (error) {
      console.error('Error fetching ports:', error);
      res.status(500).json({ error: 'Internal Server Error' });
    }
  }

  async getVessels(req, res) {
    try {
      const data = await SslCatalogsRepository.getVessels();
      res.json(data);
    } catch (error) {
      console.error('Error fetching vessels:', error);
      res.status(500).json({ error: 'Internal Server Error' });
    }
  }

  async getServiceTypes(req, res) {
    try {
      const data = await SslCatalogsRepository.getServiceTypes();
      res.json(data);
    } catch (error) {
      console.error('Error fetching service types:', error);
      res.status(500).json({ error: 'Internal Server Error' });
    }
  }

  async getVesselTypes(req, res) {
    try {
      const data = await SslCatalogsRepository.getVesselTypes();
      res.json(data);
    } catch (error) {
      console.error('Error fetching vessel types:', error);
      res.status(500).json({ error: 'Internal Server Error' });
    }
  }

  async getGlossary(req, res) {
    try {
      const data = await SslCatalogsRepository.getGlossary();
      res.json(data);
    } catch (error) {
      console.error('Error fetching glossary:', error);
      res.status(500).json({ error: 'Internal Server Error' });
    }
  }

  async getVehicleMakes(req, res) {
    try {
      const { year } = req.query;
      const data = await SslCatalogsRepository.getVehicleMakes(year);
      res.json(data);
    } catch (error) {
      console.error('Error fetching vehicle makes:', error);
      res.status(500).json({ error: 'Internal Server Error' });
    }
  }

  async getVehicleModels(req, res) {
    try {
      const { make_id, year } = req.query;
      const data = await SslCatalogsRepository.getVehicleModels(make_id, year);
      res.json(data);
    } catch (error) {
      console.error('Error fetching vehicle models:', error);
      res.status(500).json({ error: 'Internal Server Error' });
    }
  }

  async getVehicleTrims(req, res) {
    try {
      const { model_id } = req.query;
      const data = await SslCatalogsRepository.getVehicleTrims(model_id);
      res.json(data);
    } catch (error) {
      console.error('Error fetching vehicle trims:', error);
      res.status(500).json({ error: 'Internal Server Error' });
    }
  }

  async searchVehicleOnDemand(req, res) {
    try {
      const { make, model, year } = req.query;
      if (!make || !model || !year) {
        return res.status(400).json({ error: 'Faltan parámetros make, model o year' });
      }
      
      const carApiService = require('../services/CarApiService');
      const data = await carApiService.searchAndSyncVehicle(make, model, year);
      
      if (data) {
        res.json({ success: true, data });
      } else {
        res.json({ success: false, message: 'Vehículo no encontrado en CarAPI' });
      }
    } catch (error) {
      console.error('Error in searchVehicleOnDemand:', error);
      res.status(500).json({ success: false, message: 'Error interno de servidor', detail: error.message });
    }
  }

  async getFallbackDimensions(req, res) {
    try {
      const data = await SslCatalogsRepository.getFallbackDimensions();
      res.json(data);
    } catch (error) {
      console.error('Error fetching fallback dimensions:', error);
      res.status(500).json({ error: 'Internal Server Error' });
    }
  }
}

module.exports = new SslCatalogsController();
