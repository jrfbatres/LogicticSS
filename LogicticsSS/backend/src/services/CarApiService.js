const db = require('../config/db');
const { GoogleGenerativeAI } = require('@google/generative-ai');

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
                if (response.status === 401 || response.status === 403) {
                    this.token = null; // Forzar re-autenticación si el token fue rechazado
                }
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
     * Plan C: Búsqueda con IA (Google Gemini) en caso de que CarAPI no tenga el año o modelo
     */
    async searchWithGeminiAI(makeName, modelName, year) {
        const apiKey = process.env.GEMINI_API_KEY;
        if (!apiKey) {
            console.warn('[Gemini] GEMINI_API_KEY no configurada');
            return null;
        }

        try {
            console.log(`[Gemini] Plan C: Consultando a la IA dimensiones para ${makeName} ${modelName} ${year}...`);
            const genAI = new GoogleGenerativeAI(apiKey);
            const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });

            const prompt = `Act as an automotive database and technical specifications expert.
Provide the official exterior dimensions (overall length and overall height in meters) for the vehicle:
Make: ${makeName}
Model: ${modelName}
Year: ${year}

Respond strictly with a JSON object in this exact format, with no markdown fences, no backticks, and no explanation text:
{"length_m": 5.42, "height_m": 1.91, "width_m": 1.95, "trim": "Versión / Carrocería"}

Rules:
- IMPORTANT: If this make, model, and year has multiple variants, trims, cab styles, or bed/wheelbase lengths (for example: Crew Cab Long Box vs Short Box, Extended/Max/LWB vs Standard), you MUST ALWAYS return the LARGEST (maximum overall length_m and maximum overall height_m) among all factory variants of that model/year.
- length_m must be a realistic number in meters (usually between 3.5 and 6.8).
- height_m must be a realistic number in meters (usually between 1.3 and 2.3).
- trim must be a concise string indicating the largest version or cab/body style.
- Only valid JSON.`;

            const result = await model.generateContent(prompt);
            const responseText = result.response.text();
            
            // Limpiar bloques markdown si la IA los incluye (```json ... ```)
            const cleaned = responseText.replace(/```json/gi, '').replace(/```/g, '').trim();
            const parsed = JSON.parse(cleaned);

            if (parsed && parsed.length_m && parsed.height_m) {
                const l = parseFloat(parsed.length_m);
                const a = parseFloat(parsed.height_m);
                const w = parsed.width_m ? parseFloat(parsed.width_m) : null;
                
                if (!isNaN(l) && l > 0 && !isNaN(a) && a > 0) {
                    console.log(`[Gemini] Plan C exitoso para ${makeName} ${modelName} ${year}: ${l}m x ${a}m`);
                    const trimName = (parsed.trim ? parsed.trim + ' ' : '') + '(Búsqueda IA - Plan C)';
                    return {
                        length_m: l.toFixed(2),
                        height_m: a.toFixed(2),
                        width_m: w ? w.toFixed(2) : null,
                        trim: trimName,
                        isAI: true
                    };
                }
            }
            return null;
        } catch (err) {
            console.error('[Gemini] Error en búsqueda con IA Plan C:', err.message);
            return null;
        }
    }

    /**
     * Búsqueda bajo demanda: Solo cuando se proporcionan Marca, Modelo y Año.
     * 1. Verifica en la base de datos local (año exacto o año cercano).
     * 2. Si no existe en la base, consulta CarAPI /bodies/v2.
     * 3. Si CarAPI no lo tiene o el año es muy nuevo (ej. 2024-2026), activa Plan C (Gemini IA).
     * 4. Guarda el resultado en la BD local para futuras consultas.
     */
    async searchAndSyncVehicle(makeName, modelName, year) {
        if (!makeName || !modelName || !year) return null;

        const cleanMake = String(makeName).trim();
        const cleanModel = String(modelName).trim();
        const numYear = parseInt(year, 10);
        if (cleanMake.length < 2 || cleanModel.length < 2 || isNaN(numYear)) return null;

        try {
            // 0. Búsqueda local para evitar llamadas a la API
            const localClient = await db.connect();
            try {
                // 0.1 Coincidencia exacta de año en DB local (si hay varias versiones/trims, tomar siempre la medida más grande)
                const localCheck = await localClient.query(`
                    SELECT t.length_m, t.width_m, t.height_m, t.name as trim_name
                    FROM "SSL_CAT_VEHICLE_MAKES" mk
                    JOIN "SSL_CAT_VEHICLE_MODELS" md ON mk.id = md.make_id
                    JOIN "SSL_CAT_VEHICLE_TRIMS" t ON md.id = t.model_id
                    WHERE LOWER(mk.name) = LOWER($1) 
                      AND LOWER(md.name) = LOWER($2) 
                      AND md.year = $3
                      AND t.length_m IS NOT NULL
                    ORDER BY t.length_m DESC, COALESCE(t.height_m, 0) DESC
                    LIMIT 1
                `, [cleanMake, cleanModel, numYear]);
                
                if (localCheck.rows.length > 0) {
                    console.log(`[CarAPI] Búsqueda bajo demanda resuelta LOCALMENTE para ${cleanMake} ${cleanModel} ${numYear}`);
                    return {
                        make: cleanMake,
                        model: cleanModel,
                        trim: localCheck.rows[0].trim_name,
                        length_m: localCheck.rows[0].length_m,
                        width_m: localCheck.rows[0].width_m,
                        height_m: localCheck.rows[0].height_m
                    };
                }

                // 0.2 Coincidencia en DB local por modelo y año muy cercano (+/- 1 año), tomando la medida más grande
                const localCheckApprox = await localClient.query(`
                    SELECT t.length_m, t.width_m, t.height_m, t.name as trim_name, md.year as matched_year
                    FROM "SSL_CAT_VEHICLE_MAKES" mk
                    JOIN "SSL_CAT_VEHICLE_MODELS" md ON mk.id = md.make_id
                    JOIN "SSL_CAT_VEHICLE_TRIMS" t ON md.id = t.model_id
                    WHERE LOWER(mk.name) = LOWER($1) 
                      AND LOWER(md.name) = LOWER($2) 
                      AND t.length_m IS NOT NULL
                      AND ABS(md.year - $3) <= 1
                    ORDER BY ABS(md.year - $3) ASC, t.length_m DESC, COALESCE(t.height_m, 0) DESC
                    LIMIT 1
                `, [cleanMake, cleanModel, numYear]);

                if (localCheckApprox.rows.length > 0) {
                    console.log(`[CarAPI] Búsqueda resuelta LOCALMENTE (año aprox ${localCheckApprox.rows[0].matched_year}) para ${cleanMake} ${cleanModel} ${numYear}`);
                    return {
                        make: cleanMake,
                        model: cleanModel,
                        trim: localCheckApprox.rows[0].trim_name,
                        length_m: localCheckApprox.rows[0].length_m,
                        width_m: localCheckApprox.rows[0].width_m,
                        height_m: localCheckApprox.rows[0].height_m
                    };
                }
            } catch (err) {
                console.error('[CarAPI] Error al verificar DB local:', err);
            } finally {
                localClient.release();
            }

            console.log(`[CarAPI] No encontrado en BD local. Consultando CarAPI /bodies/v2 para ${cleanMake} ${cleanModel} ${numYear}...`);

            // 1. Consultar CarAPI /bodies/v2 con make, model y año
            let bodiesData = await this.fetchFromAPI(`/bodies/v2?make=${encodeURIComponent(cleanMake)}&model=${encodeURIComponent(cleanModel)}&year=${numYear}`);

            // Si no hay datos con el año exacto, intentar sin filtrar por año para ver qué años hay en CarAPI
            if (!bodiesData || !bodiesData.data || bodiesData.data.length === 0) {
                console.log(`[CarAPI] Sin datos exactos para año ${numYear}, buscando años disponibles en CarAPI...`);
                bodiesData = await this.fetchFromAPI(`/bodies/v2?make=${encodeURIComponent(cleanMake)}&model=${encodeURIComponent(cleanModel)}`);
            }

            let foundFromCarAPI = false;
            let selectedBody = null;

            if (bodiesData && bodiesData.data && bodiesData.data.length > 0) {
                const candidates = bodiesData.data.filter(b => b.length && parseFloat(b.length) > 0);
                if (candidates.length > 0) {
                    // Priorizar año más cercano y, entre las variantes de ese año, tomar SIEMPRE la medida más grande (largo y alto)
                    candidates.sort((a, b) => {
                        const yearDiff = Math.abs(a.year - numYear) - Math.abs(b.year - numYear);
                        if (yearDiff !== 0) return yearDiff;
                        const lenDiff = (parseFloat(b.length) || 0) - (parseFloat(a.length) || 0);
                        if (Math.abs(lenDiff) > 0.01) return lenDiff;
                        return (parseFloat(b.height) || 0) - (parseFloat(a.height) || 0);
                    });
                    selectedBody = candidates[0];
                    // Si el año disponible en CarAPI está cerca del solicitado (hasta 2 años de diferencia)
                    if (Math.abs(selectedBody.year - numYear) <= 2) {
                        foundFromCarAPI = true;
                    }
                }
            }

            let returnData = null;

            if (foundFromCarAPI && selectedBody) {
                const length_m = (parseFloat(selectedBody.length) * 0.0254).toFixed(2);
                const height_m = selectedBody.height ? (parseFloat(selectedBody.height) * 0.0254).toFixed(2) : null;
                const width_m = selectedBody.width ? (parseFloat(selectedBody.width) * 0.0254).toFixed(2) : null;
                const trimName = selectedBody.trim_description || selectedBody.trim || 'Base';

                returnData = {
                    make: selectedBody.make || cleanMake,
                    model: selectedBody.model || cleanModel,
                    trim: trimName,
                    length_m,
                    width_m,
                    height_m,
                    source: 'CarAPI'
                };
            } else {
                // 2. PLAN C: Búsqueda con IA en Internet (Google Gemini)
                console.log(`[CarAPI] No disponible en CarAPI para año ${numYear}. Activando Plan C (Búsqueda IA Gemini)...`);
                const aiResult = await this.searchWithGeminiAI(cleanMake, cleanModel, numYear);
                
                if (aiResult) {
                    returnData = {
                        make: cleanMake,
                        model: cleanModel,
                        trim: aiResult.trim,
                        length_m: aiResult.length_m,
                        width_m: aiResult.width_m,
                        height_m: aiResult.height_m,
                        source: 'GeminiAI',
                        isAI: true
                    };
                } else if (selectedBody) {
                    // Si la IA falló pero CarAPI tenía un año anterior, usamos ese como respaldo
                    const length_m = (parseFloat(selectedBody.length) * 0.0254).toFixed(2);
                    const height_m = selectedBody.height ? (parseFloat(selectedBody.height) * 0.0254).toFixed(2) : null;
                    const width_m = selectedBody.width ? (parseFloat(selectedBody.width) * 0.0254).toFixed(2) : null;
                    returnData = {
                        make: selectedBody.make || cleanMake,
                        model: selectedBody.model || cleanModel,
                        trim: (selectedBody.trim_description || selectedBody.trim || 'Base') + ` (${selectedBody.year})`,
                        length_m,
                        width_m,
                        height_m,
                        source: 'CarAPI_Approx'
                    };
                }
            }

            if (!returnData) {
                console.log(`[CarAPI] Ni CarAPI ni IA encontraron datos para ${cleanMake} ${cleanModel} ${numYear}`);
                return null;
            }

            // 3. Guardar en base de datos local para que las próximas consultas sean 100% locales
            const client = await db.connect();
            try {
                await client.query('BEGIN');

                const makeApiId = `m_${cleanMake.toLowerCase().replace(/[^a-z0-9]/g, '')}`;
                const modelApiId = `mod_${cleanMake.toLowerCase()}_${cleanModel.toLowerCase().replace(/[^a-z0-9]/g, '')}_${numYear}`;
                const trimApiId = `t_${modelApiId}_${Date.now()}`;

                // Upsert Make
                const makeRes = await client.query(`
                    INSERT INTO "SSL_CAT_VEHICLE_MAKES" (make_id, name)
                    VALUES ($1, $2)
                    ON CONFLICT (make_id) DO UPDATE SET name = EXCLUDED.name
                    RETURNING id;
                `, [makeApiId, returnData.make]);
                const localMakeId = makeRes.rows[0].id;

                // Upsert Model
                const modelRes = await client.query(`
                    INSERT INTO "SSL_CAT_VEHICLE_MODELS" (make_id, model_id, name, year)
                    VALUES ($1, $2, $3, $4)
                    ON CONFLICT (model_id) DO UPDATE SET name = EXCLUDED.name, year = EXCLUDED.year
                    RETURNING id;
                `, [localMakeId, modelApiId, returnData.model, numYear]);
                const localModelId = modelRes.rows[0].id;

                // Upsert Trim
                await client.query(`
                    INSERT INTO "SSL_CAT_VEHICLE_TRIMS" (model_id, trim_id, name, length_m, width_m, height_m)
                    VALUES ($1, $2, $3, $4, $5, $6)
                    ON CONFLICT (trim_id) DO UPDATE SET 
                        length_m = EXCLUDED.length_m, 
                        width_m = EXCLUDED.width_m, 
                        height_m = EXCLUDED.height_m;
                `, [localModelId, trimApiId, returnData.trim, returnData.length_m, returnData.width_m, returnData.height_m]);

                await client.query('COMMIT');
                console.log(`[Cache BD] Guardado exitosamente en BD local (${returnData.source}): ${cleanMake} ${cleanModel} ${numYear} (${returnData.length_m}m x ${returnData.height_m}m)`);
            } catch (saveErr) {
                await client.query('ROLLBACK');
                console.error('[Cache BD] Error al guardar en BD local:', saveErr.message);
            } finally {
                client.release();
            }

            return returnData;
        } catch (error) {
            console.error('[CarAPI] Error en searchAndSyncVehicle:', error);
            return null;
        }
    }
}

module.exports = new CarApiService();
