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
}

module.exports = new SslCatalogsController();
