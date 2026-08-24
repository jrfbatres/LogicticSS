require('dotenv').config();
const pool = require('../src/config/db');

const citiesData = [
  // El Salvador
  { country: 'SV', region: 'Sonsonate', city: 'Acajutla' },
  { country: 'SV', region: 'La Unión', city: 'La Unión' },
  
  // Guatemala
  { country: 'GT', region: 'Escuintla', city: 'San José' },
  { country: 'GT', region: 'Izabal', city: 'Puerto Barrios' },
  { country: 'GT', region: 'Izabal', city: 'Santo Tomás de Castilla' },
  
  // Honduras
  { country: 'HN', region: 'Cortes', city: 'Puerto Cortés' },
  { country: 'HN', region: 'Valle', city: 'San Lorenzo' }, // Valle no estaba, se creará
  
  // Nicaragua
  { country: 'NI', region: 'Chinandega', city: 'Corinto' },
  { country: 'NI', region: 'León', city: 'Puerto Sandino' },
  
  // Costa Rica
  { country: 'CR', region: 'Puntarenas', city: 'Caldera' },
  { country: 'CR', region: 'Limón', city: 'Limón' },
  
  // Panama
  { country: 'PA', region: 'Panamá', city: 'Panama City' },
  { country: 'PA', region: 'Colón', city: 'Colón' },
  
  // USA
  { country: 'US', region: 'Florida', city: 'Miami' },
  { country: 'US', region: 'Florida', city: 'Fort Lauderdale' },
  { country: 'US', region: 'Texas', city: 'Houston' },
  { country: 'US', region: 'California', city: 'Los Angeles' },
  { country: 'US', region: 'New York', city: 'New York' },
  { country: 'US', region: 'Mississippi', city: 'Gulfport' },
  
  // Mexico
  { country: 'MX', region: 'Veracruz', city: 'Veracruz' },
  { country: 'MX', region: 'Colima', city: 'Manzanillo' },
  { country: 'MX', region: 'Tamaulipas', city: 'Altamira' },
  
  // Caribbean
  { country: 'DO', region: 'Santo Domingo', city: 'Boca Chica' },
  { country: 'DO', region: 'Santo Domingo', city: 'Santo Domingo' },
  { country: 'BS', region: 'Grand Bahama', city: 'Freeport' },
  { country: 'JM', region: 'Surrey', city: 'Kingston' }
];

async function run() {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    
    // Get all countries
    const countriesRes = await client.query('SELECT id, code FROM "SSL_CAT_COUNTRIES"');
    const countryMap = {};
    countriesRes.rows.forEach(c => countryMap[c.code] = c.id);

    for (const item of citiesData) {
      const countryId = countryMap[item.country];
      if (!countryId) {
        console.warn(`País ${item.country} no encontrado, saltando ${item.city}...`);
        continue;
      }

      // Buscar o crear región
      let regionRes = await client.query('SELECT id FROM "SSL_CAT_REGIONS" WHERE country_id = $1 AND name = $2', [countryId, item.region]);
      let regionId;
      if (regionRes.rows.length === 0) {
        const insertReg = await client.query('INSERT INTO "SSL_CAT_REGIONS" (country_id, code, name, active) VALUES ($1, $2, $3, true) RETURNING id', [countryId, item.region.substring(0, 5).toUpperCase(), item.region]);
        regionId = insertReg.rows[0].id;
      } else {
        regionId = regionRes.rows[0].id;
      }

      // Buscar o crear ciudad
      let cityRes = await client.query('SELECT id FROM "SSL_CAT_CITIES" WHERE region_id = $1 AND name = $2', [regionId, item.city]);
      if (cityRes.rows.length === 0) {
        await client.query('INSERT INTO "SSL_CAT_CITIES" (region_id, code, name, population, active) VALUES ($1, $2, $3, 0, true)', [regionId, item.city.substring(0, 5).toUpperCase(), item.city]);
        console.log(`Ciudad creada: ${item.city} (${item.region})`);
      } else {
        console.log(`Ciudad ya existe: ${item.city}`);
      }
    }

    await client.query('COMMIT');
    console.log('Finalizado exitosamente.');
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Error poblando ciudades:', err);
  } finally {
    client.release();
    process.exit(0);
  }
}

run();
