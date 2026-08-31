require('dotenv').config();
const pool = require('../src/config/db');

const vehicleMakes = [
    { id: 1, name: 'Acura' }, { id: 2, name: 'Alfa Romeo' }, { id: 3, name: 'Audi' },
    { id: 4, name: 'BMW' }, { id: 5, name: 'Buick' }, { id: 6, name: 'Cadillac' },
    { id: 7, name: 'Chevrolet' }, { id: 8, name: 'Chrysler' }, { id: 9, name: 'Dodge' },
    { id: 10, name: 'Fiat' }, { id: 11, name: 'Ford' }, { id: 12, name: 'GMC' },
    { id: 13, name: 'Honda' }, { id: 14, name: 'Hyundai' }, { id: 15, name: 'Infiniti' },
    { id: 16, name: 'Jaguar' }, { id: 17, name: 'Jeep' }, { id: 18, name: 'Kia' },
    { id: 19, name: 'Land Rover' }, { id: 20, name: 'Lexus' }, { id: 21, name: 'Lincoln' },
    { id: 22, name: 'Maserati' }, { id: 23, name: 'Mazda' }, { id: 24, name: 'Mercedes-Benz' },
    { id: 25, name: 'Mini' }, { id: 26, name: 'Mitsubishi' }, { id: 27, name: 'Nissan' },
    { id: 28, name: 'Porsche' }, { id: 29, name: 'Ram' }, { id: 30, name: 'Subaru' },
    { id: 31, name: 'Tesla' }, { id: 32, name: 'Toyota' }, { id: 33, name: 'Volkswagen' },
    { id: 34, name: 'Volvo' }, { id: 35, name: 'Can-Am' },
    { id: 36, name: 'Yamaha' }, { id: 37, name: 'Kawasaki' }, { id: 38, name: 'Harley-Davidson' }
];

const FALLBACK_DIMENSIONS = {
  'tacoma': { l: 5.39, a: 1.79 },
  'f-150': { l: 5.89, a: 1.96 },
  'f150': { l: 5.89, a: 1.96 },
  'f-250': { l: 6.35, a: 2.07 },
  'f250': { l: 6.35, a: 2.07 },
  'silverado': { l: 5.89, a: 1.92 },
  'ram 1500': { l: 5.91, a: 1.97 },
  'tundra': { l: 5.93, a: 1.98 },
  'ranger': { l: 5.35, a: 1.81 },
  'colorado': { l: 5.40, a: 1.79 },
  'maverick': { l: 5.07, a: 1.74 },
  'sierra': { l: 5.89, a: 1.92 },
  'hrv': { l: 4.33, a: 1.61 },
  'hr-v': { l: 4.33, a: 1.61 },
  'rav4': { l: 4.60, a: 1.68 },
  'cr-v': { l: 4.69, a: 1.68 },
  'crv': { l: 4.69, a: 1.68 },
  'rogue': { l: 4.65, a: 1.68 },
  'equinox': { l: 4.65, a: 1.66 },
  'explorer': { l: 5.05, a: 1.78 },
  'grand cherokee': { l: 4.91, a: 1.80 },
  'highlander': { l: 4.95, a: 1.73 },
  'wrangler': { l: 4.78, a: 1.87 },
  'cx-5': { l: 4.55, a: 1.68 },
  'cx5': { l: 4.55, a: 1.68 },
  'tucson': { l: 4.63, a: 1.67 },
  'escape': { l: 4.58, a: 1.68 },
  '4runner': { l: 4.83, a: 1.82 },
  'tahoe': { l: 5.35, a: 1.92 },
  'suburban': { l: 5.73, a: 1.92 },
  'sportage': { l: 4.66, a: 1.66 },
  'sorento': { l: 4.81, a: 1.70 },
  'telluride': { l: 5.00, a: 1.75 },
  'santa fe': { l: 4.78, a: 1.71 },
  'palisade': { l: 4.98, a: 1.75 },
  'forte': { l: 4.64, a: 1.43 },
  'k4': { l: 4.71, a: 1.42 },
  'optima': { l: 4.85, a: 1.46 },
  'k5': { l: 4.90, a: 1.44 },
  'soul': { l: 4.19, a: 1.60 },
  'mazda3': { l: 4.66, a: 1.44 },
  'mazda6': { l: 4.87, a: 1.45 },
  'cx-3': { l: 4.27, a: 1.53 },
  'cx-30': { l: 4.39, a: 1.54 },
  'cx-50': { l: 4.72, a: 1.62 },
  'cx-70': { l: 5.12, a: 1.73 },
  'cx-90': { l: 5.12, a: 1.73 },
  'mx-5': { l: 3.91, a: 1.23 },
  'lancer': { l: 4.62, a: 1.48 },
  'mirage': { l: 3.84, a: 1.51 },
  'outlander': { l: 4.71, a: 1.74 },
  'eclipse cross': { l: 4.40, a: 1.68 },
  'camry': { l: 4.88, a: 1.44 },
  'corolla': { l: 4.63, a: 1.43 },
  'civic': { l: 4.65, a: 1.41 },
  'accord': { l: 4.97, a: 1.45 },
  'elantra': { l: 4.65, a: 1.41 },
  'sentra': { l: 4.64, a: 1.45 },
  'jetta': { l: 4.74, a: 1.46 },
  'mustang': { l: 4.79, a: 1.38 },
  'odyssey': { l: 5.21, a: 1.77 },
  'sienna': { l: 5.17, a: 1.74 }
};

async function seed() {
  console.log('Iniciando script de migración...');
  
  try {
    // 1. Truncar y poblar "SSL_CAT_VEHICLE_MAKES"
    console.log('Trunkando tabla SSL_CAT_VEHICLE_MAKES...');
    await pool.query('TRUNCATE TABLE "SSL_CAT_VEHICLE_MAKES" RESTART IDENTITY CASCADE');
    
    console.log('Insertando 38 marcas maestras...');
    const makesInsertQuery = `INSERT INTO "SSL_CAT_VEHICLE_MAKES" (id, make_id, name) VALUES ($1, $2, $3)`;
    for (const make of vehicleMakes) {
      await pool.query(makesInsertQuery, [make.id, make.id, make.name]);
    }
    
    // 2. Crear tabla "SSL_CAT_VEHICLE_DIMENSIONS_FALLBACK"
    console.log('Creando tabla SSL_CAT_VEHICLE_DIMENSIONS_FALLBACK...');
    await pool.query(`
      CREATE TABLE IF NOT EXISTS "SSL_CAT_VEHICLE_DIMENSIONS_FALLBACK" (
        id SERIAL PRIMARY KEY,
        model_keyword VARCHAR(100) NOT NULL,
        length_m NUMERIC(5,2) NOT NULL,
        height_m NUMERIC(5,2) NOT NULL
      )
    `);
    
    console.log('Trunkando tabla SSL_CAT_VEHICLE_DIMENSIONS_FALLBACK...');
    await pool.query('TRUNCATE TABLE "SSL_CAT_VEHICLE_DIMENSIONS_FALLBACK" RESTART IDENTITY CASCADE');
    
    // 3. Poblar tabla
    console.log('Insertando dimensiones de rescate...');
    const fallbackInsertQuery = `
      INSERT INTO "SSL_CAT_VEHICLE_DIMENSIONS_FALLBACK" (model_keyword, length_m, height_m) 
      VALUES ($1, $2, $3)
    `;
    
    for (const [key, dims] of Object.entries(FALLBACK_DIMENSIONS)) {
      await pool.query(fallbackInsertQuery, [key, dims.l, dims.a]);
    }
    
    console.log('Migración completada con éxito.');
  } catch (error) {
    console.error('Error durante la migración:', error);
  } finally {
    pool.end();
  }
}

seed();
