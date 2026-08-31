SET search_path TO "LogicticSS";

-- 1. Insertar VGM
INSERT INTO "API_SERVICIOS" (codigo, nombre, descripcion, tipo, version) VALUES
('VGM', 'VGM (Peso Bruto Verificado)', 'Somete el Peso Bruto Verificado para contenedores de exportación (Regulación SOLAS)', 'OPERATIONAL', '1.2.0')
ON CONFLICT (codigo) DO NOTHING;

DO $$
DECLARE
    v_maersk_id INTEGER;
    v_vgm_id INTEGER;
BEGIN
    SELECT id INTO v_maersk_id FROM "SSL_CAT_CARRIERS" WHERE codigo = 'MAERSK' OR name ILIKE '%Maersk%';
    SELECT id INTO v_vgm_id FROM "API_SERVICIOS" WHERE codigo = 'VGM';

    -- Maersk Implementaciones
    INSERT INTO "API_SERVICIO_PROVEEDOR" (api_servicio_id, proveedor_id, codigo_proveedor, endpoint, metodo_http, version_api, activa, estado) VALUES
    (v_vgm_id, v_maersk_id, 'MAERSK_VGM_V1', 'https://api.maersk.com/vgm/shipments/{shipmentNumber}/containers/{containerNumber}', 'PUT', '1.2.0', true, 'ACTIVA')
    ON CONFLICT (api_servicio_id, proveedor_id) DO NOTHING;

END $$;
