SET search_path TO "LogicticSS";

DO $$
DECLARE
    v_cma_id INTEGER;
    v_schedule_id INTEGER;
    v_vessels_id INTEGER;
    v_routing_id INTEGER;
BEGIN
    -- 1. Insertar CMA CGM si no existe
    INSERT INTO "SSL_CAT_CARRIERS" (codigo, name, scac, activo) 
    VALUES ('CMA', 'CMA CGM', 'CMDU', true) 
    ON CONFLICT (codigo) DO NOTHING;

    SELECT id INTO v_cma_id FROM "SSL_CAT_CARRIERS" WHERE codigo = 'CMA';
    SELECT id INTO v_schedule_id FROM "API_SERVICIOS" WHERE codigo = 'SCHEDULE';
    SELECT id INTO v_vessels_id FROM "API_SERVICIOS" WHERE codigo = 'VESSELS';
    SELECT id INTO v_routing_id FROM "API_SERVICIOS" WHERE codigo = 'ROUTING';

    -- 2. Configurar Autenticación para CMA (API Key en header según Swagger)
    INSERT INTO "API_AUTENTICACION_PROVEEDOR" (proveedor_id, tipo_autenticacion, activo)
    VALUES (v_cma_id, 'API_KEY', true)
    ON CONFLICT (proveedor_id) DO NOTHING;

    -- 3. Implementación de Servicios CMA CGM
    -- CMA Schedule (Services)
    INSERT INTO "API_SERVICIO_PROVEEDOR" (api_servicio_id, proveedor_id, codigo_proveedor, endpoint, metodo_http, version_api, activa, estado) VALUES
    (v_schedule_id, v_cma_id, 'CMA_SCHEDULE_V2', 'https://api.cma-cgm.com/vesseloperation/proforma/v2/services/{serviceCode}', 'GET', '2.2.1', true, 'ACTIVA')
    ON CONFLICT (api_servicio_id, proveedor_id) DO NOTHING;

    -- CMA Vessels (Fleet by Service)
    INSERT INTO "API_SERVICIO_PROVEEDOR" (api_servicio_id, proveedor_id, codigo_proveedor, endpoint, metodo_http, version_api, activa, estado) VALUES
    (v_vessels_id, v_cma_id, 'CMA_VESSELS_V2', 'https://api.cma-cgm.com/vesseloperation/proforma/v2/services/{serviceCode}/fleet', 'GET', '2.2.1', true, 'ACTIVA')
    ON CONFLICT (api_servicio_id, proveedor_id) DO NOTHING;

    -- CMA Routing (Lines)
    INSERT INTO "API_SERVICIO_PROVEEDOR" (api_servicio_id, proveedor_id, codigo_proveedor, endpoint, metodo_http, version_api, activa, estado) VALUES
    (v_routing_id, v_cma_id, 'CMA_ROUTING_V2', 'https://api.cma-cgm.com/vesseloperation/proforma/v2/lines', 'GET', '2.2.1', true, 'ACTIVA')
    ON CONFLICT (api_servicio_id, proveedor_id) DO NOTHING;

END $$;
