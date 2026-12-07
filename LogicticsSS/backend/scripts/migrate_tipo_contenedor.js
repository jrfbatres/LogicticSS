require('dotenv').config();
const pool = require('../src/config/db');

async function migrate() {
  const addColumnQuery = `
    ALTER TABLE ssl_cat_cliente_menaje 
    ADD COLUMN IF NOT EXISTS tipo_contenedor VARCHAR(50);
  `;

  try {
    console.log('Agregando columna tipo_contenedor a la tabla ssl_cat_cliente_menaje...');
    await pool.query(addColumnQuery);
    console.log('Columna tipo_contenedor agregada exitosamente.');
  } catch (error) {
    console.error('Error durante la migración:', error);
  } finally {
    process.exit();
  }
}

migrate();
