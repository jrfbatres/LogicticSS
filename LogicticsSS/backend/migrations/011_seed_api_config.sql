SET search_path TO "LogicticSS";

-- 1. Insertar APIs Funcionales (Contrato Base)
INSERT INTO "API_SERVICIOS" (codigo, nombre, descripcion, tipo, version) VALUES
('SCHEDULE', 'Itinerarios de Buques', 'Obtiene los itinerarios de los buques por puerto o IMO.', 'OPERATIONAL', '1.0'),
('RATES', 'Cotización de Fletes', 'Obtiene tarifas y ofertas disponibles.', 'OPERATIONAL', '1.0'),
('BOOKING', 'Reservas', 'Crea y gestiona reservas de espacio.', 'OPERATIONAL', '1.0')
ON CONFLICT (codigo) DO NOTHING;

-- Obtener IDs
DO $$
DECLARE
    v_schedule_id INTEGER;
    v_rates_id INTEGER;
    v_msc_id INTEGER;
    v_maersk_id INTEGER;
    v_msc_schedule_id INTEGER;
    v_maersk_schedule_id INTEGER;
    v_msc_rates_id INTEGER;
BEGIN
    SELECT id INTO v_schedule_id FROM "API_SERVICIOS" WHERE codigo = 'SCHEDULE';
    SELECT id INTO v_rates_id FROM "API_SERVICIOS" WHERE codigo = 'RATES';

    -- Obtener IDs de navieras (Asumiendo que MSC y MAERSK existen por 001_initial_ssl_catalogs.sql)
    -- Si no existen las insertamos temporalmente para que la referencia exista.
    INSERT INTO "SSL_CAT_CARRIERS" (codigo, name, scac, activo) 
    VALUES ('MSC', 'Mediterranean Shipping Company', 'MSCU', true) 
    ON CONFLICT DO NOTHING;
    
    INSERT INTO "SSL_CAT_CARRIERS" (codigo, name, scac, activo) 
    VALUES ('MAERSK', 'Maersk Line', 'MAEU', true) 
    ON CONFLICT DO NOTHING;

    SELECT id INTO v_msc_id FROM "SSL_CAT_CARRIERS" WHERE codigo = 'MSC' OR name ILIKE '%Mediterranean%';
    SELECT id INTO v_maersk_id FROM "SSL_CAT_CARRIERS" WHERE codigo = 'MAERSK' OR name ILIKE '%Maersk%';

    -- 2. Insertar Configuración de Autenticación
    -- MSC (API Key enviada en Header)
    INSERT INTO "API_AUTENTICACION_PROVEEDOR" (proveedor_id, tipo_autenticacion, activo)
    VALUES (v_msc_id, 'API_KEY', true)
    ON CONFLICT (proveedor_id) DO NOTHING;

    -- Maersk (OAuth2 Client Credentials)
    INSERT INTO "API_AUTENTICACION_PROVEEDOR" (proveedor_id, tipo_autenticacion, url_auth, configuracion, token_path, expiration_path, activo)
    VALUES (
        v_maersk_id, 
        'OAUTH2', 
        'https://api.maersk.com/oauth2/token', 
        '{"client_id": "ENV:MAERSK_CLIENT_ID", "client_secret": "ENV:MAERSK_CLIENT_SECRET", "grant_type": "client_credentials"}', 
        'access_token', 
        'expires_in', 
        true
    )
    ON CONFLICT (proveedor_id) DO NOTHING;

    -- 3. Insertar Implementaciones de Servicios
    -- MSC Schedule
    INSERT INTO "API_SERVICIO_PROVEEDOR" (api_servicio_id, proveedor_id, codigo_proveedor, endpoint, metodo_http, version_api, activa, estado)
    VALUES (v_schedule_id, v_msc_id, 'MSC_SCHEDULE_V3', 'https://portal.api.msc.com/dpo/vesselschedule/v3.0/service-schedules', 'GET', '3.0', true, 'ACTIVA')
    RETURNING id INTO v_msc_schedule_id;

    -- Maersk Schedule
    INSERT INTO "API_SERVICIO_PROVEEDOR" (api_servicio_id, proveedor_id, codigo_proveedor, endpoint, metodo_http, version_api, activa, estado)
    VALUES (v_schedule_id, v_maersk_id, 'MAERSK_SCHEDULE_V2', 'https://api.maersk.com/dcsa/v2/schedules', 'GET', '2.0', true, 'ACTIVA')
    RETURNING id INTO v_maersk_schedule_id;

    -- MSC Rates
    INSERT INTO "API_SERVICIO_PROVEEDOR" (api_servicio_id, proveedor_id, codigo_proveedor, endpoint, metodo_http, version_api, activa, estado)
    VALUES (v_rates_id, v_msc_id, 'MSC_RATES_V1', 'https://portal.api.msc.com/dpo/quooffer/v1/mscOffer', 'GET', '1.0', true, 'ACTIVA')
    RETURNING id INTO v_msc_rates_id;

    -- 4. Headers Dinámicos
    INSERT INTO "API_PROVEEDOR_HEADERS" (servicio_proveedor_id, nombre_header, valor, origen) VALUES
    (v_msc_schedule_id, 'Ocp-Apim-Subscription-Key', 'ENV:MSC_API_SUBSCRIPTION_KEY', 'ENV'),
    (v_msc_schedule_id, 'Content-Type', 'application/json', 'CONSTANT'),
    (v_maersk_schedule_id, 'Authorization', 'Bearer {TOKEN}', 'TOKEN'),
    (v_maersk_schedule_id, 'Content-Type', 'application/json', 'CONSTANT'),
    (v_msc_rates_id, 'Ocp-Apim-Subscription-Key', 'ENV:MSC_API_SUBSCRIPTION_KEY', 'ENV'),
    (v_msc_rates_id, 'Content-Type', 'application/json', 'CONSTANT');

    -- 5. Parámetros de Entrada Estándar para SCHEDULE
    -- Recibe: imo, portCode, startDate
    INSERT INTO "API_PARAMETROS_ENTRADA" (api_servicio_id, nombre, codigo, tipo_dato, ruta_json, obligatorio) VALUES
    (v_schedule_id, 'IMO del Buque', 'imo', 'STRING', '$.imo', false),
    (v_schedule_id, 'Código de Puerto', 'portCode', 'STRING', '$.portCode', false),
    (v_schedule_id, 'Fecha Inicio', 'startDate', 'DATE', '$.startDate', false);

    -- 6. Parámetros de Salida Estándar para SCHEDULE
    -- Retorna un array de schedules con vessel.imo, vessel.name, departureDate, arrivalDate
    INSERT INTO "API_PARAMETROS_SALIDA" (api_servicio_id, nombre, codigo, tipo_dato, ruta_json, es_array) VALUES
    (v_schedule_id, 'Schedules', 'schedules', 'ARRAY', '$.schedules', true);
    
    -- (Nota: Para simplificar el SEED, no detallamos todos los sub-campos del JSON de salida. 
    -- La lógica de transformación recorrerá las rutas relativas especificadas en los mapeos).

    -- 7. Mapeos de Entrada (MSC Schedule)
    INSERT INTO "API_MAPEO_ENTRADA" (api_servicio_id, servicio_proveedor_id, parametro_estandar_id, parametro_proveedor, ruta_origen, ruta_destino)
    SELECT v_schedule_id, v_msc_schedule_id, id, 'vesselIMONumber', '$.imo', 'vesselIMONumber'
    FROM "API_PARAMETROS_ENTRADA" WHERE api_servicio_id = v_schedule_id AND codigo = 'imo';

    -- 8. Mapeos de Entrada (Maersk Schedule)
    INSERT INTO "API_MAPEO_ENTRADA" (api_servicio_id, servicio_proveedor_id, parametro_estandar_id, parametro_proveedor, ruta_origen, ruta_destino)
    SELECT v_schedule_id, v_maersk_schedule_id, id, 'UNLocationCode', '$.portCode', 'UNLocationCode'
    FROM "API_PARAMETROS_ENTRADA" WHERE api_servicio_id = v_schedule_id AND codigo = 'portCode';

    INSERT INTO "API_MAPEO_ENTRADA" (api_servicio_id, servicio_proveedor_id, parametro_estandar_id, parametro_proveedor, ruta_origen, ruta_destino)
    SELECT v_schedule_id, v_maersk_schedule_id, id, 'vesselIMONumber', '$.imo', 'vesselIMONumber'
    FROM "API_PARAMETROS_ENTRADA" WHERE api_servicio_id = v_schedule_id AND codigo = 'imo';

    -- 9. Mapeos de Salida (Se configurarían usando las rutas JSON devueltas por el proveedor, mapeadas al estándar).
    -- Ej. MSC devuelve { "schedules": [ { "vesselName": "...", "imoNumber": "..." } ] } -> lo pasamos a $.schedules[*].vessel.name
    
END $$;
