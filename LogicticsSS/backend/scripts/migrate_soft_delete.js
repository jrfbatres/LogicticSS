require('dotenv').config();
const pool = require('../src/config/db');

async function migrate() {
  const addIsDeletedColumn = `
    ALTER TABLE ssl_cat_cliente_menaje 
    ADD COLUMN IF NOT EXISTS is_deleted BOOLEAN DEFAULT false;
  `;

  try {
    console.log('Agregando columna is_deleted a la tabla ssl_cat_cliente_menaje...');
    await pool.query(addIsDeletedColumn);
    console.log('Migración completada exitosamente.');
  } catch (error) {
    console.error('Error durante la migración:', error);
  } finally {
    process.exit();
  }
}

migrate();
