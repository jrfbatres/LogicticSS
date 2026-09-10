require('dotenv').config();
const pool = require('./src/config/db');

async function run() {
  const res = await pool.query('SELECT COUNT(*) FROM "SSL_CAT_VEHICLE_MAKES"');
  console.log('Count:', res.rows[0].count);
  process.exit(0);
}
run();
