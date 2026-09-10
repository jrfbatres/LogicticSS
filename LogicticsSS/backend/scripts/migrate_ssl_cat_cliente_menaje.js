require('dotenv').config();
const pool = require('../src/config/db');

async function migrate() {
  const dropPrimaryKeyQuery = `
    ALTER TABLE ssl_cat_cliente_menaje DROP CONSTRAINT IF EXISTS ssl_cat_cliente_menaje_pkey;
  `;

  const addIdAndColumnsQuery = `
    ALTER TABLE ssl_cat_cliente_menaje 
      ADD COLUMN IF NOT EXISTS id SERIAL PRIMARY KEY,
      ADD COLUMN IF NOT EXISTS estatus_migratorio VARCHAR(50),
      ADD COLUMN IF NOT EXISTS ubicacion_actual VARCHAR(50),
      ADD COLUMN IF NOT EXISTS contacto_alterno_nombre VARCHAR(255),
      ADD COLUMN IF NOT EXISTS contacto_alterno_telefono VARCHAR(50),
      ADD COLUMN IF NOT EXISTS usa_tercero BOOLEAN DEFAULT false,
      ADD COLUMN IF NOT EXISTS nombre_tercero VARCHAR(255),
      ADD COLUMN IF NOT EXISTS parentesco_tercero VARCHAR(100),
      ADD COLUMN IF NOT EXISTS usa_cuarto BOOLEAN DEFAULT false,
      ADD COLUMN IF NOT EXISTS nombre_cuarto VARCHAR(255),
      ADD COLUMN IF NOT EXISTS parentesco_cuarto VARCHAR(100);
  `;
  
  const alterDuiNullableQuery = `
    ALTER TABLE ssl_cat_cliente_menaje ALTER COLUMN dui DROP NOT NULL;
  `;

  try {
    console.log('Iniciando migración de la tabla ssl_cat_cliente_menaje...');
    await pool.query(dropPrimaryKeyQuery);
    console.log('Se eliminó la clave primaria anterior (DUI).');
    
    await pool.query(addIdAndColumnsQuery);
    console.log('Nuevas columnas e ID creados exitosamente.');

    await pool.query(alterDuiNullableQuery);
    console.log('DUI ahora es opcional.');

    console.log('Migración completada exitosamente.');
  } catch (error) {
    console.error('Error durante la migración:', error);
  } finally {
    process.exit();
  }
}

migrate();
