const db = require('../../config/db');
const NHTSAProvider = require('../../providers/vehicle/NHTSASpecificationProvider');

class VehicleDimensionsSyncService {
    constructor() {
        // Por ahora usamos NHTSA, pero podríamos instanciar más proveedores
        this.providers = [NHTSAProvider];
        
        // Estado de sincronización actual
        this.isSyncing = false;
        this.stats = {
            total: 0,
            processed: 0,
            updated: 0,
            partial: 0,
            notFound: 0,
            ambiguous: 0,
            errors: 0
        };

        this.cache = new Map(); // Para evitar múltiples requests de Make+Model+Year
    }

    async getStatus() {
        const client = await db.connect();
        try {
            const countRes = await client.query(`
                SELECT 
                    COUNT(*) as total,
                    SUM(CASE WHEN dimensions_status = 'VERIFIED' THEN 1 ELSE 0 END) as complete,
                    SUM(CASE WHEN dimensions_status = 'PARTIAL' THEN 1 ELSE 0 END) as partial,
                    SUM(CASE WHEN dimensions_status IS NULL OR dimensions_status = 'PENDING' THEN 1 ELSE 0 END) as pending,
                    SUM(CASE WHEN dimensions_status = 'NOT_FOUND' THEN 1 ELSE 0 END) as not_found,
                    SUM(CASE WHEN dimensions_status = 'AMBIGUOUS' THEN 1 ELSE 0 END) as ambiguous,
                    SUM(CASE WHEN dimensions_status = 'ERROR' THEN 1 ELSE 0 END) as errors
                FROM "SSL_CAT_VEHICLE_MODELS"
            `);
            const row = countRes.rows[0];
            return {
                isSyncing: this.isSyncing,
                total: parseInt(row.total || 0),
                complete: parseInt(row.complete || 0),
                partial: parseInt(row.partial || 0),
                pending: parseInt(row.pending || 0),
                notFound: parseInt(row.not_found || 0),
                ambiguous: parseInt(row.ambiguous || 0),
                errors: parseInt(row.errors || 0),
                currentRunStats: this.stats
            };
        } finally {
            client.release();
        }
    }

    async startSync({ forceRefresh = false, batchSize = 25, concurrency = 3, limit = null } = {}) {
        if (this.isSyncing) {
            console.log('[VehicleSync] A sync process is already running.');
            return false; // Ya está corriendo
        }

        this.isSyncing = true;
        this.cache.clear();
        this.stats = { total: 0, processed: 0, updated: 0, partial: 0, notFound: 0, ambiguous: 0, errors: 0 };

        console.log(`[VehicleSync] Starting sync. forceRefresh=${forceRefresh}, batchSize=${batchSize}`);

        try {
            await this._processSync(forceRefresh, batchSize, concurrency, limit);
        } catch (error) {
            console.error('[VehicleSync] Critical error during sync:', error);
        } finally {
            this.isSyncing = false;
            console.log('[VehicleSync] Sync finished.', this.stats);
        }
        
        return true;
    }

    async _processSync(forceRefresh, batchSize, concurrency, queryLimit) {
        let hasMore = true;
        let offset = 0;

        // Construir query. 
        // Filtramos para buscar registros donde dimensions_status sea NULL, PENDING, PENDING_VERIFICATION, PARTIAL, ERROR
        // Y ordenamos priorizando is_auto, is_moto, etc.
        let statusCondition = `dimensions_status IS NULL OR dimensions_status IN ('PENDING', 'PENDING_VERIFICATION', 'PARTIAL', 'ERROR')`;
        if (forceRefresh) {
            statusCondition = `1=1`; // Todo
        }

        const client = await db.connect();
        try {
            while (hasMore) {
                let limitClause = `LIMIT ${batchSize} OFFSET ${offset}`;
                if (queryLimit && this.stats.processed + batchSize > queryLimit) {
                    const remaining = queryLimit - this.stats.processed;
                    if (remaining <= 0) break;
                    limitClause = `LIMIT ${remaining} OFFSET ${offset}`;
                }

                const query = `
                    SELECT mod.id, mk.name as make, mod.name as model, mod.year, mod.length_mm, mod.width_mm, mod.height_mm, mod.curb_weight_kg
                    FROM "SSL_CAT_VEHICLE_MODELS" mod
                    JOIN "SSL_CAT_VEHICLE_MAKES" mk ON mod.make_id = mk.id
                    WHERE ${statusCondition}
                    ORDER BY 
                        CASE WHEN UPPER(mk.name) IN ('FORD', 'TOYOTA', 'HONDA', 'HYUNDAI', 'JEEP', 'KIA', 'NISSAN') THEN 1 ELSE 2 END ASC,
                        (mod.is_auto OR mod.is_moto OR mod.is_atv OR mod.is_camion OR mod.is_rv) DESC,
                        mk.name ASC, 
                        mod.year DESC
                    ${limitClause}
                `;

                const res = await client.query(query);
                const records = res.rows;

                if (records.length === 0) {
                    hasMore = false;
                    break;
                }

                console.log(`[VehicleSync] Processing batch of ${records.length} records (Offset: ${offset})...`);
                await this._processBatch(records, concurrency, forceRefresh);

                this.stats.processed += records.length;
                offset += batchSize;

                if (queryLimit && this.stats.processed >= queryLimit) {
                    hasMore = false;
                }
            }
        } finally {
            client.release();
        }
    }

    async _processBatch(records, concurrency, forceRefresh) {
        // Helper simple para limitar concurrencia usando Promises
        const limitConcurrency = async (items, limit, asyncFn) => {
            const results = [];
            const executing = [];
            for (const item of items) {
                const p = Promise.resolve().then(() => asyncFn(item));
                results.push(p);
                if (limit <= items.length) {
                    const e = p.then(() => executing.splice(executing.indexOf(e), 1));
                    executing.push(e);
                    if (executing.length >= limit) {
                        await Promise.race(executing);
                    }
                }
            }
            return Promise.all(results);
        };

        await limitConcurrency(records, concurrency, async (record) => {
            const key = `${record.make}-${record.model}-${record.year}`.toLowerCase();
            let result;

            if (this.cache.has(key)) {
                result = this.cache.get(key);
            } else {
                // Consultar API (usaremos solo NHTSA por ahora)
                result = await NHTSAProvider.fetchDimensions({ make: record.make, model: record.model, year: record.year });
                this.cache.set(key, result);
                
                // Retraso artificial más holgado para evitar bloqueos en procesos en segundo plano
                await new Promise(r => setTimeout(r, 1500)); 
            }

            // Update stats
            if (result.status === 'VERIFIED') this.stats.updated++;
            else if (result.status === 'PARTIAL') this.stats.partial++;
            else if (result.status === 'AMBIGUOUS') this.stats.ambiguous++; // NHTSAProvider resolvió el más grande y lo pone en VERIFIED, pero si tuviéramos un caso AMBIGUOUS lo contaría
            else if (result.status === 'NOT_FOUND') this.stats.notFound++;
            else if (result.status === 'ERROR') this.stats.errors++;

            // Preparar el guardado sin sobreescribir datos ya existentes si forceRefresh es false
            const updateData = {
                length_mm: forceRefresh || record.length_mm == null ? result.length_mm : record.length_mm,
                width_mm: forceRefresh || record.width_mm == null ? result.width_mm : record.width_mm,
                height_mm: forceRefresh || record.height_mm == null ? result.height_mm : record.height_mm,
                curb_weight_kg: forceRefresh || record.curb_weight_kg == null ? result.curb_weight_kg : record.curb_weight_kg,
            };

            console.log(`[${result.status}] ${record.make} | ${record.model} | ${record.year} -> L:${updateData.length_mm} W:${updateData.width_mm} H:${updateData.height_mm} KG:${updateData.curb_weight_kg}`);

            // Commit a la base de datos
            const client = await db.connect();
            try {
                await client.query(`
                    UPDATE "SSL_CAT_VEHICLE_MODELS"
                    SET 
                        length_mm = $1,
                        width_mm = $2,
                        height_mm = $3,
                        curb_weight_kg = $4,
                        dimensions_status = $5,
                        source_dimensions = $6,
                        updated_at = CURRENT_TIMESTAMP
                    WHERE id = $7
                `, [
                    updateData.length_mm, 
                    updateData.width_mm, 
                    updateData.height_mm, 
                    updateData.curb_weight_kg, 
                    result.status, 
                    result.source, 
                    record.id
                ]);
            } catch (err) {
                console.error(`[VehicleSync] Error updating DB for ${record.id}:`, err);
                this.stats.errors++;
            } finally {
                client.release();
            }
        });
    }
}

module.exports = new VehicleDimensionsSyncService();
