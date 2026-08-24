const pool = require('../config/db');

class SslCatalogsRepository {
  async getCarriers() {
    const res = await pool.query('SELECT * FROM "SSL_CAT_CARRIERS" WHERE activo = true');
    return res.rows;
  }

  async getPorts() {
    const res = await pool.query('SELECT * FROM "SSL_CAT_PORTS" WHERE active = true');
    return res.rows;
  }

  async getVessels() {
    const res = await pool.query(`
      SELECT v.*, t.name as vessel_type_name, c.nombre as carrier_name
      FROM "SSL_CAT_VESSELS" v
      LEFT JOIN "SSL_CAT_VESSEL_TYPES" t ON v.vessel_type_id = t.id
      LEFT JOIN "SSL_CAT_CARRIERS" c ON v.carrier_id = c.id
      WHERE v.active = true
    `);
    return res.rows;
  }

  async getServiceTypes() {
    const res = await pool.query('SELECT * FROM "SSL_CAT_SERVICE_TYPES" WHERE active = true');
    return res.rows;
  }

  async getVesselTypes() {
    const res = await pool.query('SELECT * FROM "SSL_CAT_VESSEL_TYPES" WHERE active = true');
    return res.rows;
  }

  async getGlossary() {
    const res = await pool.query('SELECT * FROM ssl_cat_glosario ORDER BY termino ASC');
    return res.rows;
  }
}

module.exports = new SslCatalogsRepository();
