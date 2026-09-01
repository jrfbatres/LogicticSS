require('dotenv').config();
const pool = require('../src/config/db');

async function up() {
  const queryText = `
    CREATE TABLE IF NOT EXISTS ssl_cat_cliente_menaje (
      dui VARCHAR(50) PRIMARY KEY,
      nombre VARCHAR(255),
      telefono VARCHAR(50),
      zip VARCHAR(20),
      ciudad VARCHAR(100),
      estado VARCHAR(100),
      fecha_cotizacion TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
      vehiculos JSONB,
      espacio_solicitado VARCHAR(100),
      contenedores TEXT,
      seguimiento BOOLEAN DEFAULT false
    );
  `;
  try {
    console.log('Creando tabla ssl_cat_cliente_menaje...');
    await pool.query(queryText);
    console.log('Tabla creada exitosamente.');
  } catch (error) {
    console.error('Error creando la tabla:', error);
  } finally {
    process.exit();
  }
}

up();
