const db = require('../config/db');

// Usamos fetch nativo de Node si está disponible (Node 18+)
const fetchClient = globalThis.fetch;

class CarApiService {
    constructor() {
        this.baseUrl = 'https://carapi.app/api';
        this.token = null;
        this.tokenExpires = null;
    }

    async authenticate() {
        // Evita re-autenticar si el token sigue siendo válido
        if (this.token && this.tokenExpires && new Date() < this.tokenExpires) {
            return this.token;
        }

        const apiToken = process.env.CARAPI_TOKEN;
        const apiSecret = process.env.CARAPI_SECRET;

        if (!apiToken || !apiSecret) {
            console.warn('⚠️ Credenciales de CarAPI no configuradas en .env');
            return null;
        }

        try {
            const response = await fetchClient(`${this.baseUrl}/auth/login`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    api_token: apiToken,
                    api_secret: apiSecret
                })
            });

            if (!response.ok) {
                throw new Error(`Error en autenticación CarAPI: ${response.statusText}`);
            }

            const data = await response.text();
            this.token = data; // CarAPI /auth/login devuelve el JWT directamente en texto
            // Asumiremos 1 hora de validez por si acaso, aunque CarAPI dura más.
            this.tokenExpires = new Date(new Date().getTime() + 55 * 60 * 1000); 
            
            return this.token;
        } catch (error) {
            console.error('Error al obtener token de CarAPI:', error.message);
            return null;
        }
    }

    async fetchFromAPI(endpoint) {
        const token = await this.authenticate();
        const headers = { 'Accept': 'application/json' };
        
        if (token) {
            headers['Authorization'] = `Bearer ${token}`;
        }

        try {
            const response = await fetchClient(`${this.baseUrl}${endpoint}`, { headers });
            if (!response.ok) {
                console.error(`Error de red al consultar ${endpoint}: ${response.status}`);
                return null;
            }
            return await response.json();
        } catch (error) {
            console.error(`Error al procesar ${endpoint}:`, error.message);
            return null;
        }
    }

    /**
     * Sincroniza Marcas, Modelos y Trims desde el año startYear hasta endYear.
     */
    async syncVehicleCatalogs(startYear = 2018, endYear = 2027) {
        console.log(`[CarAPI] Iniciando sincronización de vehículos desde ${startYear} hasta ${endYear}...`);
        
        try {
            // 1. Obtener todas las Marcas
            console.log(`[CarAPI] Consultando marcas...`);
            const makesData = await this.fetchFromAPI('/makes');
            
            if (!makesData || !makesData.data) {
                console.error('[CarAPI] No se pudieron obtener las marcas.');
                return;
            }

            const makes = makesData.data;
            console.log(`[CarAPI] Se encontraron ${makes.length} marcas. Guardando en BD...`);
            
            const client = await db.connect();
            try {
                await client.query('BEGIN');
                
                // Procesaremos cada marca
                for (const make of makes) {
                    const makeId = make.id.toString();
                    const makeName = make.name;
                    
                    // Upsert Marca
                    const makeRes = await client.query(`
                        INSERT INTO "SSL_CAT_VEHICLE_MAKES" (make_id, name)
                        VALUES ($1, $2)
                        ON CONFLICT (make_id) DO UPDATE SET name = EXCLUDED.name, updated_at = CURRENT_TIMESTAMP
                        RETURNING id;
                    `, [makeId, makeName]);
                    const localMakeId = makeRes.rows[0].id;

                    // Para esta marca, iteramos los años solicitados
                    for (let year = startYear; year <= endYear; year++) {
                        // 2. Obtener Modelos por Marca y Año
                        // CarAPI deprecated /models in favor of /models/v2?make_id=...&year=... or something similar. Let's try /models/v2 ? wait, maybe we can just try it. If it fails, we fall back.
                        let modelsData = await this.fetchFromAPI(`/models?make_id=${makeId}&year=${year}`);
                        // If it fails with 403, try v2 if available or check error handling
                        if (!modelsData) {
                            modelsData = await this.fetchFromAPI(`/models/v2?make_id=${makeId}&year=${year}`);
                        }
                        
                        if (modelsData && modelsData.data && modelsData.data.length > 0) {
                            for (const model of modelsData.data) {
                                const modelApiId = model.id.toString();
                                const modelName = model.name;
                                
                                // Upsert Modelo
                                const modelRes = await client.query(`
                                    INSERT INTO "SSL_CAT_VEHICLE_MODELS" (make_id, model_id, name, year)
                                    VALUES ($1, $2, $3, $4)
                                    ON CONFLICT (model_id) DO UPDATE SET name = EXCLUDED.name, year = EXCLUDED.year, updated_at = CURRENT_TIMESTAMP
                                    RETURNING id;
                                `, [localMakeId, modelApiId, modelName, year]);
                                const localModelId = modelRes.rows[0].id;

                                // 3. Obtener Trims para sacar Dimensiones
                                let trimsData = await this.fetchFromAPI(`/trims?model_id=${modelApiId}&year=${year}`);
                                if (!trimsData) {
                                    trimsData = await this.fetchFromAPI(`/trims/v2?model_id=${modelApiId}&year=${year}`);
                                }
                                if (trimsData && trimsData.data) {
                                    for (const trim of trimsData.data) {
                                        const trimApiId = trim.id.toString();
                                        const trimName = trim.description || trim.name || 'Base';
                                        
                                        // Dimensiones vienen en pulgadas, convertimos a metros (1 pulgada = 0.0254 metros)
                                        const length_m = trim.length ? (trim.length * 0.0254).toFixed(3) : null;
                                        const width_m = trim.width ? (trim.width * 0.0254).toFixed(3) : null;
                                        const height_m = trim.height ? (trim.height * 0.0254).toFixed(3) : null;

                                        await client.query(`
                                            INSERT INTO "SSL_CAT_VEHICLE_TRIMS" (model_id, trim_id, name, length_m, width_m, height_m)
                                            VALUES ($1, $2, $3, $4, $5, $6)
                                            ON CONFLICT (trim_id) DO UPDATE SET 
                                                name = EXCLUDED.name, 
                                                length_m = EXCLUDED.length_m, 
                                                width_m = EXCLUDED.width_m, 
                                                height_m = EXCLUDED.height_m,
                                                updated_at = CURRENT_TIMESTAMP;
                                        `, [localModelId, trimApiId, trimName, length_m, width_m, height_m]);
                                    }
                                }
                            }
                        }
                    }
                }
                
                await client.query('COMMIT');
                console.log('[CarAPI] Sincronización completada exitosamente.');
            } catch (err) {
                await client.query('ROLLBACK');
                console.error('[CarAPI] Error transaccional al guardar catálogos:', err);
            } finally {
                client.release();
            }

        } catch (error) {
            console.error('[CarAPI] Error fatal en la sincronización:', error);
        }
    }

    /**
     * Búsqueda bajo demanda: Si un usuario ingresa una marca/modelo que no está localmente,
     * consultamos CarAPI para ver si existe, lo guardamos y devolvemos las medidas.
     */
    async searchAndSyncVehicle(makeName, modelName, year) {
        if (!makeName || !modelName || !year) return null;

        try {
            // 0. Búsqueda local para evitar llamadas a la API
            const localClient = await db.connect();
            try {
                const localCheck = await localClient.query(`
                    SELECT t.length_m, t.width_m, t.height_m, t.name as trim_name
                    FROM "SSL_CAT_VEHICLE_MAKES" mk
                    JOIN "SSL_CAT_VEHICLE_MODELS" md ON mk.id = md.make_id
                    JOIN "SSL_CAT_VEHICLE_TRIMS" t ON md.id = t.model_id
                    WHERE LOWER(mk.name) = LOWER($1) 
                      AND LOWER(md.name) = LOWER($2) 
                      AND md.year = $3
                    LIMIT 1
                `, [makeName, modelName, year]);
                
                if (localCheck.rows.length > 0) {
                    console.log(`[CarAPI] Búsqueda bajo demanda resuelta LOCALMENTE para ${makeName} ${modelName} ${year}`);
                    return {
                        make: makeName,
                        model: modelName,
                        trim: localCheck.rows[0].trim_name,
                        length_m: localCheck.rows[0].length_m,
                        width_m: localCheck.rows[0].width_m,
                        height_m: localCheck.rows[0].height_m
                    };
                }
            } catch (err) {
                console.error('[CarAPI] Error al verificar DB local:', err);
            } finally {
                localClient.release();
            }

            console.log(`[CarAPI] Búsqueda bajo demanda en API para ${makeName} ${modelName} ${year}...`);
            // 1. Buscar Marca en CarAPI
            const makesData = await this.fetchFromAPI(`/makes`);
            if (!makesData || !makesData.data) return null;

            const make = makesData.data.find(m => m.name.toLowerCase() === makeName.toLowerCase());
            if (!make) return null; // La marca no existe ni en CarAPI

            const makeId = make.id.toString();

            // 2. Buscar Modelo
            let modelsData = await this.fetchFromAPI(`/models?make_id=${makeId}&year=${year}`);
            if (!modelsData) {
                modelsData = await this.fetchFromAPI(`/models/v2?make_id=${makeId}&year=${year}`);
            }
            if (!modelsData || !modelsData.data) return null;

            const model = modelsData.data.find(m => m.name.toLowerCase() === modelName.toLowerCase());
            if (!model) return null; // El modelo no existe en CarAPI para ese año

            const modelApiId = model.id.toString();

            // 3. Buscar Trims y sincronizar en DB local
            const client = await db.connect();
            let returnData = null;
            try {
                await client.query('BEGIN');
                
                // Asegurar que la marca exista localmente
                const makeRes = await client.query(`
                    INSERT INTO "SSL_CAT_VEHICLE_MAKES" (make_id, name)
                    VALUES ($1, $2)
                    ON CONFLICT (make_id) DO UPDATE SET name = EXCLUDED.name
                    RETURNING id;
                `, [makeId, make.name]);
                const localMakeId = makeRes.rows[0].id;

                // Asegurar que el modelo exista localmente
                const modelRes = await client.query(`
                    INSERT INTO "SSL_CAT_VEHICLE_MODELS" (make_id, model_id, name, year)
                    VALUES ($1, $2, $3, $4)
                    ON CONFLICT (model_id) DO UPDATE SET name = EXCLUDED.name, year = EXCLUDED.year
                    RETURNING id;
                `, [localMakeId, modelApiId, model.name, year]);
                const localModelId = modelRes.rows[0].id;

                // Buscar Trims
                let trimsData = await this.fetchFromAPI(`/trims?model_id=${modelApiId}&year=${year}`);
                if (!trimsData) {
                    trimsData = await this.fetchFromAPI(`/trims/v2?model_id=${modelApiId}&year=${year}`);
                }

                if (trimsData && trimsData.data && trimsData.data.length > 0) {
                    // Guardamos todos los trims pero devolvemos el primero o el "Base" para el cotizador
                    const baseTrim = trimsData.data[0]; 
                    
                    const length_m = baseTrim.length ? (baseTrim.length * 0.0254).toFixed(3) : null;
                    const width_m = baseTrim.width ? (baseTrim.width * 0.0254).toFixed(3) : null;
                    const height_m = baseTrim.height ? (baseTrim.height * 0.0254).toFixed(3) : null;

                    returnData = {
                        make: make.name,
                        model: model.name,
                        trim: baseTrim.description || baseTrim.name || 'Base',
                        length_m,
                        width_m,
                        height_m
                    };

                    for (const t of trimsData.data) {
                        const tApiId = t.id.toString();
                        const tName = t.description || t.name || 'Base';
                        const tL = t.length ? (t.length * 0.0254).toFixed(3) : null;
                        const tW = t.width ? (t.width * 0.0254).toFixed(3) : null;
                        const tH = t.height ? (t.height * 0.0254).toFixed(3) : null;

                        await client.query(`
                            INSERT INTO "SSL_CAT_VEHICLE_TRIMS" (model_id, trim_id, name, length_m, width_m, height_m)
                            VALUES ($1, $2, $3, $4, $5, $6)
                            ON CONFLICT (trim_id) DO UPDATE SET 
                                length_m = EXCLUDED.length_m, 
                                width_m = EXCLUDED.width_m, 
                                height_m = EXCLUDED.height_m;
                        `, [localModelId, tApiId, tName, tL, tW, tH]);
                    }
                }

                await client.query('COMMIT');
                return returnData;
            } catch (err) {
                await client.query('ROLLBACK');
                console.error('[CarAPI] Error al guardar búsqueda bajo demanda:', err);
                return null;
            } finally {
                client.release();
            }

        } catch (error) {
            console.error('[CarAPI] Error en searchAndSyncVehicle:', error);
            return null;
        }
    }
}

module.exports = new CarApiService();
