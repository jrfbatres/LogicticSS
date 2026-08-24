require('dotenv').config();
const fs = require('fs');
const path = require('path');
const pool = require('../src/config/db');

async function runMigrations() {
  const migrationsDir = path.join(__dirname, '../migrations');
  console.log(`Buscando migraciones en ${migrationsDir}...`);

  try {
    const files = fs.readdirSync(migrationsDir).filter(f => f.endsWith('.sql')).sort();
    
    if (files.length === 0) {
      console.log('No se encontraron archivos .sql para migrar.');
      process.exit(0);
    }

    const client = await pool.connect();
    
    try {
      await client.query('BEGIN');
      console.log('Iniciando transacción...');

      for (const file of files) {
        console.log(`Ejecutando migración: ${file}`);
        const filePath = path.join(migrationsDir, file);
        const sql = fs.readFileSync(filePath, 'utf8');
        await client.query(sql);
        console.log(`✅ Migración completada: ${file}`);
      }

      await client.query('COMMIT');
      console.log('Todas las migraciones se completaron con éxito.');
    } catch (error) {
      await client.query('ROLLBACK');
      console.error('❌ Error durante la migración. Se hizo rollback.', error);
    } finally {
      client.release();
    }
  } catch (error) {
    console.error('Error general:', error);
  } finally {
    pool.end();
  }
}

runMigrations();
