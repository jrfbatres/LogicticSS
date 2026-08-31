SET search_path TO "LogicticSS";

-- 1. Insertar las APIs Funcionales faltantes
INSERT INTO "API_SERVICIOS" (codigo, nombre, descripcion, tipo, version) VALUES
('TRACKING', 'Tracking de Contenedores', 'Obtiene el estado y ubicación de un booking o contenedor', 'OPERATIONAL', '1.0'),
('PORTS', 'Catálogo de Puertos', 'Obtiene los puertos disponibles', 'REFERENTIAL', '1.0'),
('VESSELS', 'Catálogo de Buques', 'Obtiene la información técnica de los buques', 'REFERENTIAL', '1.0'),
('ROUTING', 'Rutas Marítimas', 'Obtiene las rutas entre origen y destino', 'OPERATIONAL', '1.0'),
('EQUIPMENT', 'Códigos de Equipo (Yardas)', 'Obtiene las terminales y yardas disponibles', 'REFERENTIAL', '1.0'),
('HS_CODES', 'Códigos Arancelarios (HS)', 'Obtiene el sistema armonizado de aduanas', 'REFERENTIAL', '1.0'),
('REPORTING', 'Reportes de Uso', 'Obtiene estadísticas de uso de APIs', 'REPORTING', '1.0')
ON CONFLICT (codigo) DO NOTHING;

DO $$
DECLARE
    v_msc_id INTEGER;
    v_maersk_id INTEGER;
    
    v_tracking_id INTEGER;
    v_ports_id INTEGER;
    v_vessels_id INTEGER;
    v_routing_id INTEGER;
    v_equipment_id INTEGER;
    v_hscodes_id INTEGER;
    v_reporting_id INTEGER;
BEGIN
    SELECT id INTO v_msc_id FROM "SSL_CAT_CARRIERS" WHERE codigo = 'MSC' OR name ILIKE '%Mediterranean%';
    SELECT id INTO v_maersk_id FROM "SSL_CAT_CARRIERS" WHERE codigo = 'MAERSK' OR name ILIKE '%Maersk%';

    SELECT id INTO v_tracking_id FROM "API_SERVICIOS" WHERE codigo = 'TRACKING';
    SELECT id INTO v_ports_id FROM "API_SERVICIOS" WHERE codigo = 'PORTS';
    SELECT id INTO v_vessels_id FROM "API_SERVICIOS" WHERE codigo = 'VESSELS';
    SELECT id INTO v_routing_id FROM "API_SERVICIOS" WHERE codigo = 'ROUTING';
    SELECT id INTO v_equipment_id FROM "API_SERVICIOS" WHERE codigo = 'EQUIPMENT';
    SELECT id INTO v_hscodes_id FROM "API_SERVICIOS" WHERE codigo = 'HS_CODES';
    SELECT id INTO v_reporting_id FROM "API_SERVICIOS" WHERE codigo = 'REPORTING';

    -- MSC Implementaciones
    INSERT INTO "API_SERVICIO_PROVEEDOR" (api_servicio_id, proveedor_id, codigo_proveedor, endpoint, metodo_http, version_api, activa, estado) VALUES
    (v_tracking_id, v_msc_id, 'MSC_TRACKING_V1', 'https://portal.api.msc.com/dpo/tracking/v1', 'GET', '1.0', true, 'ACTIVA'),
    (v_ports_id, v_msc_id, 'MSC_PORTS_V1', 'https://portal.api.msc.com/dpo/referential/v1/unlocationcodes', 'GET', '1.0', true, 'ACTIVA'),
    (v_vessels_id, v_msc_id, 'MSC_VESSELS_V1', 'https://portal.api.msc.com/dpo/referential/v1/vessels', 'GET', '1.0', true, 'ACTIVA'),
    (v_equipment_id, v_msc_id, 'MSC_EQUIPMENT_V1', 'https://portal.api.msc.com/dpo/referential/v1/equipment-activity-codes', 'GET', '1.0', true, 'ACTIVA'),
    (v_hscodes_id, v_msc_id, 'MSC_HSCODES_V1', 'https://portal.api.msc.com/dpo/referential/v1/harmonizedsystemcodes', 'GET', '1.0', true, 'ACTIVA'),
    (v_reporting_id, v_msc_id, 'MSC_REPORTING_V1', 'https://portal.api.msc.com/dpo/ovconnectstatistics/v1/report', 'GET', '1.0', true, 'ACTIVA')
    ON CONFLICT (api_servicio_id, proveedor_id) DO NOTHING;

    -- Maersk Implementaciones
    INSERT INTO "API_SERVICIO_PROVEEDOR" (api_servicio_id, proveedor_id, codigo_proveedor, endpoint, metodo_http, version_api, activa, estado) VALUES
    (v_tracking_id, v_maersk_id, 'MAERSK_TRACKING_V2', 'https://api.maersk.com/dcsa/v2/events', 'GET', '2.0', true, 'ACTIVA'),
    (v_vessels_id, v_maersk_id, 'MAERSK_VESSELS_V2', 'https://api.maersk.com/dcsa/v2/vessels', 'GET', '2.0', true, 'ACTIVA')
    ON CONFLICT (api_servicio_id, proveedor_id) DO NOTHING;

END $$;
