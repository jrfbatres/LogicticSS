require('dotenv').config({ path: './.env' });
const { Pool } = require('pg');

const pool = new Pool({
  user: process.env.DB_USER,
  host: process.env.DB_HOST,
  database: process.env.DB_NAME,
  password: process.env.DB_PASSWORD,
  port: process.env.DB_PORT || 5432,
});

async function run() {
  try {
    await pool.query('SET search_path TO "LogicticSS"');
    
    // First, let's drop the view if it exists
    await pool.query('DROP VIEW IF EXISTS rutas_completas');

    // Query to create view including all columns from both tables
    // To avoid column name clashes (like id, created_at), we will alias them
    const createViewQuery = `
      CREATE VIEW rutas_completas AS
      SELECT 
        r.id AS ruta_id,
        r.naviera_id,
        r.admite_roro AS ruta_admite_roro,
        r.created_at AS ruta_created_at,
        r.transporte_terrestre_incluido,
        r.modalidad_gestion_terrestre,
        r.naviera_nombre,
        r.nombre_ruta,
        r.costa_origen,
        r.puerto_descarga_hub,
        r.servicio_terrestre_integrado,
        r.destino_final_sv,
        r.tramo_terrestre_gt_sv,
        r.aduana_fronteriza_gt_sv,
        r.aduana_interior_sv,
        ri.id AS instalacion_id,
        ri.latitud,
        ri.longitud,
        ri.created_at AS instalacion_created_at,
        ri.telefono,
        ri.email_contacto,
        ri.tipo_instalacion,
        ri.division_operador,
        ri.ciudad,
        ri.estado_usa,
        ri.direccion,
        ri.codigo_zip
      FROM rutas r
      LEFT JOIN ruta_instalaciones ri ON r.id = ri.ruta_id;
    `;
    
    await pool.query(createViewQuery);
    console.log("Vista 'rutas_completas' creada exitosamente.");
  } catch(e) {
    console.error("Error creando la vista:", e);
  } finally {
    pool.end();
  }
}

run();
