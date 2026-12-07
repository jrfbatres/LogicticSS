const fs = require('fs');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });
const pool = require('./src/config/db');

async function run() {
  let client;
  try {
    client = await pool.connect();
    // Wait for the on('connect') callback to finish, or do it explicitly here:
    await client.query('SET search_path TO "LogicticSS"');
    
    const migrationFile = process.argv[2] || '018_proveedores_yardas_contenedores.sql';
    const sqlPath = path.join(__dirname, 'migrations', migrationFile);
    const sql = fs.readFileSync(sqlPath, 'utf8');
    await client.query(sql);
    console.log(`Migration ${migrationFile} executed successfully`);
    process.exit(0);
  } catch (err) {
    console.error('Error running migration:', err);
    process.exit(1);
  } finally {
    if (client) client.release();
  }
}
run();
