require('dotenv').config();
const pool = require('./src/config/db');
pool.query('SELECT c.id as country_id, c.code as country_code, c.name as country_name, r.id as region_id, r.name as region_name FROM "SSL_CAT_COUNTRIES" c LEFT JOIN "SSL_CAT_REGIONS" r ON c.id = r.country_id').then(res => {
  console.log(res.rows);
  process.exit(0);
});
