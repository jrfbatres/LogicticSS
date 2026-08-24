const fs = require('fs');
const path = require('path');
require('dotenv').config({ path: __dirname + '/.env' });
const { Pool } = require('pg');

const pool = new Pool({
  user: process.env.DB_USER,
  host: process.env.DB_HOST,
  database: process.env.DB_NAME,
  password: process.env.DB_PASSWORD,
  port: process.env.DB_PORT || 5432,
});

pool.on('connect', client => {
  client.query('SET search_path TO "LogicticSS"');
});

async function run() {
  try {
    const file5 = fs.readFileSync(path.join(__dirname, 'migrations/005_populate_ports.sql'), 'utf-8');
    await pool.query(file5);
    console.log('005_populate_ports.sql executed');
    
    const file6 = fs.readFileSync(path.join(__dirname, 'migrations/006_populate_port_carriers.sql'), 'utf-8');
    await pool.query(file6);
    console.log('006_populate_port_carriers.sql executed');
    
    process.exit(0);
  } catch (e) {
    console.error(e);
    process.exit(1);
  }
}
run();
