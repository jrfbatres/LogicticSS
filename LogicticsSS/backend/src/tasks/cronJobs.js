const cron = require('node-cron');
const SyncOrchestrator = require('../services/sync/SyncOrchestrator');

const initCronJobs = () => {
  // '0 2 * * *' = 2:00 AM todos los días
  const schedule = process.env.SYNC_CRON_SCHEDULE || '0 2 * * *';
  
  cron.schedule(schedule, async () => {
    console.log('[CRON] Iniciando tarea programada: SyncOrchestrator');
    await SyncOrchestrator.runSync('ALL', 'ALL');
  }, {
    scheduled: true,
    timezone: 'America/El_Salvador'
  });

  // Tarea para sincronizar CarAPI desactivada: ya no corre todas las noches
  if (process.env.ENABLE_CARAPI_CRON === 'true') {
    cron.schedule('0 3 * * *', async () => {
      console.log('[CRON] Iniciando sincronización de catálogo de vehículos (CarAPI)');
      const carApiService = require('../services/CarApiService');
      const currentYear = new Date().getFullYear();
      // Siempre mantenemos actualizados los últimos 10 años
      await carApiService.syncVehicleCatalogs(currentYear - 10, currentYear);
    }, {
      scheduled: true,
      timezone: 'America/El_Salvador'
    });
  } else {
    console.log('[CRON] Sincronización nocturna de CarAPI desactivada.');
  }

  console.log(`[CRON] Jobs inicializados. Schedule: ${schedule} (America/El_Salvador)`);
};

module.exports = { initCronJobs };
