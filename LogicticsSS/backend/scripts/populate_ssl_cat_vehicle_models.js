require('dotenv').config();
const fs = require('fs');
const pool = require('../src/config/db');
const csv = require('csv-parser');

const CSV_FILE_PATH = 'C:/Users/jrfba/OneDrive/Desktop/SSLogistics/SSL_CAT_VEHICLE_MODELS_2018_2026.csv';

async function run() {
  try {
    console.log('Altering table "SSL_CAT_VEHICLE_MODELS" to add new columns...');
    const alterQuery = `
      ALTER TABLE "SSL_CAT_VEHICLE_MODELS"
      ADD COLUMN IF NOT EXISTS country_code VARCHAR(10),
      ADD COLUMN IF NOT EXISTS flag VARCHAR(10),
      ADD COLUMN IF NOT EXISTS is_auto BOOLEAN DEFAULT false,
      ADD COLUMN IF NOT EXISTS is_moto BOOLEAN DEFAULT false,
      ADD COLUMN IF NOT EXISTS is_camion BOOLEAN DEFAULT false,
      ADD COLUMN IF NOT EXISTS is_atv BOOLEAN DEFAULT false,
      ADD COLUMN IF NOT EXISTS is_rv BOOLEAN DEFAULT false,
      ADD COLUMN IF NOT EXISTS length_mm NUMERIC(10,2),
      ADD COLUMN IF NOT EXISTS width_mm NUMERIC(10,2),
      ADD COLUMN IF NOT EXISTS height_mm NUMERIC(10,2),
      ADD COLUMN IF NOT EXISTS curb_weight_kg NUMERIC(10,2),
      ADD COLUMN IF NOT EXISTS dimensions_status VARCHAR(50),
      ADD COLUMN IF NOT EXISTS source_models VARCHAR(255),
      ADD COLUMN IF NOT EXISTS source_dimensions VARCHAR(255);
    `;
    await pool.query(alterQuery);

    console.log('Truncating table "SSL_CAT_VEHICLE_MODELS"...');
    await pool.query('TRUNCATE TABLE "SSL_CAT_VEHICLE_MODELS" RESTART IDENTITY CASCADE;');

    console.log('Fetching makes to map BRAND to make_id...');
    const makesRes = await pool.query('SELECT id, name FROM "SSL_CAT_VEHICLE_MAKES"');
    const makeMap = {};
    makesRes.rows.forEach(row => {
      makeMap[row.name.toLowerCase()] = row.id;
    });

    console.log('Parsing CSV and inserting records...');
    const results = [];
    
    fs.createReadStream(CSV_FILE_PATH)
      .pipe(csv())
      .on('data', (data) => results.push(data))
      .on('end', async () => {
        let inserted = 0;
        let skipped = 0;
        console.log(`Found ${results.length} rows in CSV.`);

        // Insert in batches of 500 to avoid query size limits
        const batchSize = 500;
        for (let i = 0; i < results.length; i += batchSize) {
          const batch = results.slice(i, i + batchSize);
          const values = [];
          
          for (const row of batch) {
            // Check for BRAND with or without BOM
            const brandKey = Object.keys(row).find(k => k.includes('BRAND'));
            const makeName = row[brandKey] ? row[brandKey].toLowerCase() : '';
            const makeId = makeMap[makeName];
            
            if (!makeId) {
              skipped++;
              continue; // Skip if brand not found
            }

            const modelIdStr = (row[brandKey] + '-' + row.MODEL + '-' + row.MODEL_YEAR).toLowerCase().replace(/\\s+/g, '-').replace(/[^a-z0-9-]/g, '');
            const name = row.MODEL ? row.MODEL.replace(/'/g, "''") : '';
            const year = parseInt(row.MODEL_YEAR) || 0;
            const countryCode = row.COUNTRY_CODE || '';
            const flag = row.FLAG || '';
            const isAuto = row.BAN_AUTO === '1';
            const isMoto = row.BAN_MOTO === '1';
            const isCamion = row.BAN_CAMION === '1';
            const isAtv = row.BAN_ATV === '1';
            const isRv = row.BAN_RV === '1';
            const lengthMm = row.LENGTH_MM ? parseFloat(row.LENGTH_MM) : null;
            const widthMm = row.WIDTH_MM ? parseFloat(row.WIDTH_MM) : null;
            const heightMm = row.HEIGHT_MM ? parseFloat(row.HEIGHT_MM) : null;
            const curbWeightKg = row.CURB_WEIGHT_KG ? parseFloat(row.CURB_WEIGHT_KG) : null;
            const dimensionsStatus = row.DIMENSIONS_STATUS || '';
            const sourceModels = row.SOURCE_MODELS || '';
            const sourceDimensions = row.SOURCE_DIMENSIONS || '';

            values.push(`(
              ${makeId}, 
              '${modelIdStr}', 
              '${name}', 
              ${year}, 
              true, 
              '${countryCode}', 
              '${flag}', 
              ${isAuto}, 
              ${isMoto}, 
              ${isCamion}, 
              ${isAtv}, 
              ${isRv}, 
              ${lengthMm !== null ? lengthMm : 'NULL'}, 
              ${widthMm !== null ? widthMm : 'NULL'}, 
              ${heightMm !== null ? heightMm : 'NULL'}, 
              ${curbWeightKg !== null ? curbWeightKg : 'NULL'}, 
              '${dimensionsStatus.replace(/'/g, "''")}', 
              '${sourceModels.replace(/'/g, "''")}', 
              '${sourceDimensions.replace(/'/g, "''")}'
            )`);
            inserted++;
          }

          if (values.length > 0) {
            const query = `
              INSERT INTO "SSL_CAT_VEHICLE_MODELS" (
                make_id, model_id, name, year, active, country_code, flag, is_auto, is_moto, is_camion, is_atv, is_rv, length_mm, width_mm, height_mm, curb_weight_kg, dimensions_status, source_models, source_dimensions
              ) VALUES ${values.join(', ')};
            `;
            await pool.query(query);
          }
        }

        console.log(`Finished inserting. Inserted: ${inserted}, Skipped (brand not found): ${skipped}`);
        process.exit(0);
      });

  } catch (error) {
    console.error('Error in script:', error);
    process.exit(1);
  }
}

run();
