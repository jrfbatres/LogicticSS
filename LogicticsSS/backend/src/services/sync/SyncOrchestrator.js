const pool = require('../../config/db');
const VesselSyncService = require('./VesselSyncService');
const crypto = require('crypto');

class SyncOrchestrator {
  /**
   * Ejecuta el proceso de sincronización.
   * @param {string} carrier - MSC, MAERSK, ALL
   * @param {string} catalog - VESSELS, PORTS, ALL
   */
  static async runSync(carrier = 'ALL', catalog = 'ALL') {
    const runId = crypto.randomUUID();
    console.log(`[SyncOrchestrator] Iniciando proceso nocturno. RunID: ${runId}`);

    // Mecanismo de Lock (PostgreSQL Advisory Lock) 
    // Usamos un número arbitrario para el lock (ej. 1001)
    const LOCK_ID = 1001; 
    const dbClient = await pool.connect();
    
    try {
      const lockRes = await dbClient.query('SELECT pg_try_advisory_lock($1) AS locked', [LOCK_ID]);
      if (!lockRes.rows[0].locked) {
        console.warn(`[SyncOrchestrator] El proceso ya está en ejecución (Lock ocupado). Saliendo...`);
        return { status: 'LOCKED', message: 'Sync is already running' };
      }

      const tasksToRun = this._buildTaskList(carrier, catalog);
      const results = {
        status: 'SUCCESS',
        runId,
        startedAt: new Date().toISOString(),
        finishedAt: null,
        durationMs: 0,
        totalTasks: tasksToRun.length,
        successfulTasks: 0,
        failedTasks: 0,
        tasks: []
      };

      const startTime = Date.now();

      for (const task of tasksToRun) {
        const taskResult = await this._runSingleTask(task, runId, dbClient);
        results.tasks.push(taskResult);
        if (taskResult.status === 'SUCCESS') {
          results.successfulTasks++;
        } else {
          results.failedTasks++;
          results.status = 'PARTIAL_SUCCESS';
        }
      }

      if (results.failedTasks === results.totalTasks && results.totalTasks > 0) {
        results.status = 'FAILED';
      }

      results.finishedAt = new Date().toISOString();
      results.durationMs = Date.now() - startTime;

      console.log(`[SyncOrchestrator] Finalizado. RunID: ${runId}. Status: ${results.status}`);
      return results;

    } catch (error) {
      console.error(`[SyncOrchestrator] Error crítico:`, error);
      return { status: 'FAILED', error: error.message };
    } finally {
      // Liberar el lock
      await dbClient.query('SELECT pg_advisory_unlock($1)', [LOCK_ID]);
      dbClient.release();
    }
  }

  static _buildTaskList(carrier, catalog) {
    const allCarriers = ['MSC']; // Solo MSC por ahora
    const allCatalogs = ['VESSELS']; // Solo VESSELS por ahora

    const carriers = carrier === 'ALL' ? allCarriers : [carrier];
    const catalogs = catalog === 'ALL' ? allCatalogs : [catalog];

    const tasks = [];
    for (const c of carriers) {
      for (const cat of catalogs) {
        tasks.push({ carrier: c, catalog: cat });
      }
    }
    return tasks;
  }

  static async _runSingleTask(task, runId, dbClient) {
    const { carrier, catalog } = task;
    console.log(`[SyncOrchestrator] Sincronizando ${carrier} -> ${catalog}`);
    const taskStart = new Date();
    const taskStartTimeMs = Date.now();
    
    let summary = {
      recordsRead: 0, recordsInserted: 0, recordsUpdated: 0, recordsDeactivated: 0
    };
    let status = 'SUCCESS';
    let errorMessage = null;

    try {
      if (catalog === 'VESSELS') {
        summary = await this._withTimeoutAndRetry(() => VesselSyncService.sync(carrier), 3, 30000);
      } else {
        throw new Error(`Catalog ${catalog} no está implementado aún.`);
      }
    } catch (error) {
      console.error(`[SyncOrchestrator] Error en tarea ${carrier}->${catalog}:`, error.message);
      status = 'FAILED';
      errorMessage = error.message;
    }

    const taskEnd = new Date();
    const durationMs = Date.now() - taskStartTimeMs;

    // Registrar en SSL_SYNC_EXECUTIONS (se hace en transaccion independiente autocommit)
    try {
      await dbClient.query(`
        INSERT INTO "SSL_SYNC_EXECUTIONS" (
          run_id, carrier, catalog, status, start_time, end_time, duration_ms,
          records_read, records_inserted, records_updated, records_deactivated, error_message
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
      `, [
        runId, carrier, catalog, status, taskStart, taskEnd, durationMs,
        summary.recordsRead, summary.recordsInserted, summary.recordsUpdated, summary.recordsDeactivated, errorMessage
      ]);
    } catch (dbError) {
      console.error(`[SyncOrchestrator] Error guardando log en BD:`, dbError);
    }

    return {
      carrier,
      catalog,
      status,
      ...summary,
      error: errorMessage
    };
  }

  static async _withTimeoutAndRetry(fn, maxRetries = 3, timeoutMs = 30000) {
    let attempt = 0;
    while (attempt < maxRetries) {
      attempt++;
      try {
        // Envolver en promesa con timeout
        const result = await new Promise((resolve, reject) => {
          const timer = setTimeout(() => {
            reject(new Error(`Timeout de ${timeoutMs}ms excedido`));
          }, timeoutMs);

          fn().then(res => {
            clearTimeout(timer);
            resolve(res);
          }).catch(err => {
            clearTimeout(timer);
            reject(err);
          });
        });
        return result;
      } catch (error) {
        if (attempt >= maxRetries) {
          throw error;
        }
        console.warn(`[SyncOrchestrator] Intento ${attempt} falló, reintentando...`);
        // Backoff simple
        await new Promise(r => setTimeout(r, 2000 * attempt));
      }
    }
  }
}

module.exports = SyncOrchestrator;
