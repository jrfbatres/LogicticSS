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
    
    console.log("Añadiendo columnas latitud y longitud a ruta_escalas...");
    await pool.query(`
      ALTER TABLE ruta_escalas 
      ADD COLUMN IF NOT EXISTS latitud NUMERIC,
      ADD COLUMN IF NOT EXISTS longitud NUMERIC;
    `);

    const updates = [
      { p: 'Pto. Barrios / Santo Tomás', lat: 15.6888, lon: -88.6146 },
      { p: 'Pto. Santo Tomás de Castilla', lat: 15.6888, lon: -88.6146 },
      { p: 'Los Angeles', lat: 33.7405, lon: -118.2740 },
      { p: 'Long Beach', lat: 33.7542, lon: -118.2165 },
      { p: 'Manzanillo / Lázaro Cárdenas', lat: 19.0535, lon: -104.3160 },
      { p: 'Oakland', lat: 37.7957, lon: -122.2792 },
      { p: 'Manzanillo', lat: 19.0535, lon: -104.3160 },
      { p: 'Pto. Quetzal', lat: 13.9242, lon: -90.7936 },
      { p: 'Pto. Cortés', lat: 15.8286, lon: -87.9482 },
      { p: 'Kingston', lat: 17.9712, lon: -76.8041 },
      { p: 'Pto. Acajutla', lat: 13.5830, lon: -89.8354 },
      { p: 'Norfolk', lat: 36.9463, lon: -76.3262 },
      { p: 'Cristóbal / Colon Container Terminal', lat: 9.3512, lon: -79.9079 },
      { p: 'Gulfport', lat: 30.3601, lon: -89.0927 },
      { p: 'New Orleans', lat: 29.9328, lon: -90.0636 },
      { p: 'Newark', lat: 40.6781, lon: -74.1557 },
      { p: 'Jacksonville', lat: 30.3809, lon: -81.5432 },
      { p: 'Houston', lat: 29.7404, lon: -95.2750 },
      { p: 'Manzanillo International Terminal (MIT)', lat: 9.3622, lon: -79.8821 },
      { p: 'Savannah', lat: 32.1287, lon: -81.1444 },
      { p: 'Miami', lat: 25.7760, lon: -80.1740 },
      { p: 'Port Everglades', lat: 26.0898, lon: -80.1167 },
      { p: 'Lázaro Cárdenas', lat: 17.9304, lon: -102.1764 }
    ];

    console.log("Actualizando coordenadas de los puertos...");
    for (const u of updates) {
      await pool.query(`UPDATE ruta_escalas SET latitud = $1, longitud = $2 WHERE puerto_nombre = $3`, [u.lat, u.lon, u.p]);
    }

    console.log("Creando vista 'rutas_mapeo_total'...");
    await pool.query('DROP VIEW IF EXISTS rutas_mapeo_total');
    await pool.query(`
      CREATE VIEW rutas_mapeo_total AS
      SELECT 
        r.id AS ruta_id,
        r.nombre_ruta,
        r.naviera_nombre,
        r.admite_roro,
        r.costa_origen,
        (
          SELECT COALESCE(json_agg(
            json_build_object(
              'id', ri.id,
              'tipo', ri.tipo_instalacion,
              'latitud', ri.latitud,
              'longitud', ri.longitud,
              'ciudad', ri.ciudad,
              'direccion', ri.direccion
            )
          ), '[]'::json)
          FROM ruta_instalaciones ri 
          WHERE ri.ruta_id = r.id
        ) AS instalaciones,
        (
          SELECT COALESCE(json_agg(
            json_build_object(
              'orden', re.orden_escala,
              'puerto', re.puerto_nombre,
              'latitud', re.latitud,
              'longitud', re.longitud,
              'transbordo', re.es_transbordo,
              'pais', re.pais
            ) ORDER BY re.orden_escala
          ), '[]'::json)
          FROM ruta_escalas re 
          WHERE re.ruta_id = r.id
        ) AS escalas
      FROM rutas r;
    `);
    
    console.log("Proceso completado exitosamente.");
  } catch(e) {
    console.error(e);
  } finally {
    pool.end();
  }
}
run();
