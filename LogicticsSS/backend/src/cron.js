const cron = require('node-cron');
const syncService = require('./services/sync/VehicleDimensionsSyncService');

// Ejecutar todos los días a las 2:00 AM
cron.schedule('0 2 * * *', async () => {
    console.log('[Cron] Iniciando sincronización nocturna de dimensiones de vehículos...');
    try {
        // Ejecutará 500 registros cada noche con el delay seguro de 1.5s
        await syncService.startSync({ 
            forceRefresh: false, 
            batchSize: 25, 
            limit: 500, 
            concurrency: 3 
        });
        console.log('[Cron] Sincronización nocturna finalizada con éxito.');
    } catch (error) {
        console.error('[Cron] Error en la sincronización nocturna:', error);
    }
});

console.log('[Cron] Tareas programadas inicializadas.');
