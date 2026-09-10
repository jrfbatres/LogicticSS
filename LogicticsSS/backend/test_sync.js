require('dotenv').config();
const syncService = require('./src/services/sync/VehicleDimensionsSyncService');
const db = require('./src/config/db');

async function runTest() {
    console.log('--- Iniciando sincronización masiva (Toda la base de datos priorizando marcas) ---');
    await syncService.startSync({ batchSize: 50, limit: 5000, concurrency: 3, forceRefresh: false });
    
    console.log('--- Sincronización completa terminada. Verificando DB ---');
    const client = await db.connect();
    try {
        const res = await client.query(`
            SELECT mk.name as make, mod.name as model, mod.year, mod.length_mm, mod.width_mm, mod.height_mm, mod.curb_weight_kg, mod.dimensions_status, mod.source_dimensions
            FROM "SSL_CAT_VEHICLE_MODELS" mod
            JOIN "SSL_CAT_VEHICLE_MAKES" mk ON mod.make_id = mk.id
            WHERE mod.dimensions_status = 'VERIFIED'
            LIMIT 5
        `);
        console.log('Registros actualizados:');
        console.table(res.rows);
    } finally {
        client.release();
        process.exit(0);
    }
}

runTest();
