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

  async getVehicleMakes(year) {
    // Si envían año, traemos marcas que tengan modelos ese año. Si no, todas.
    let query = 'SELECT * FROM "SSL_CAT_VEHICLE_MAKES" WHERE active = true';
    let params = [];
    if (year) {
      query = `
        SELECT DISTINCT m.* 
        FROM "SSL_CAT_VEHICLE_MAKES" m
        JOIN "SSL_CAT_VEHICLE_MODELS" mod ON m.id = mod.make_id
        WHERE m.active = true AND mod.year = $1
      `;
      params = [year];
    }
    query += ' ORDER BY name ASC';
    const res = await pool.query(query, params);
    return res.rows;
  }

  async getVehicleModels(makeId, year) {
    let query = 'SELECT * FROM "SSL_CAT_VEHICLE_MODELS" WHERE active = true';
    let params = [];
    if (makeId && year) {
      query += ' AND make_id = $1 AND year = $2';
      params = [makeId, year];
    } else if (makeId) {
      query += ' AND make_id = $1';
      params = [makeId];
    } else if (year) {
      query += ' AND year = $1';
      params = [year];
    }
    query += ' ORDER BY name ASC';
    const res = await pool.query(query, params);
    return res.rows;
  }

  async getVehicleTrims(modelId) {
    let query = 'SELECT * FROM "SSL_CAT_VEHICLE_TRIMS" WHERE active = true';
    let params = [];
    if (modelId) {
      query += ' AND model_id = $1';
      params = [modelId];
    }
    query += ' ORDER BY name ASC';
    const res = await pool.query(query, params);
    return res.rows;
  }

  async getFallbackDimensions() {
    const res = await pool.query('SELECT model_keyword as key, length_m as l, height_m as a FROM "SSL_CAT_VEHICLE_DIMENSIONS_FALLBACK"');
    const resultDict = {};
    for (const row of res.rows) {
      resultDict[row.key] = { l: Number(row.l), a: Number(row.a) };
    }
    return resultDict;
  }
}

module.exports = new SslCatalogsRepository();
