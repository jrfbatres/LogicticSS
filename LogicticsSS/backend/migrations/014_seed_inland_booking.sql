SET search_path TO "LogicticSS";

-- 1. Insertar la API Funcional INLAND
INSERT INTO "API_SERVICIOS" (codigo, nombre, descripcion, tipo, version) VALUES
('INLAND', 'Transporte Terrestre (Inland)', 'Cotización y rutas de transporte terrestre desde/hacia puertos', 'OPERATIONAL', '1.0')
ON CONFLICT (codigo) DO NOTHING;

DO $$
DECLARE
    v_maersk_id INTEGER;
    v_booking_id INTEGER;
    v_inland_id INTEGER;
BEGIN
    SELECT id INTO v_maersk_id FROM "SSL_CAT_CARRIERS" WHERE codigo = 'MAERSK' OR name ILIKE '%Maersk%';
    SELECT id INTO v_booking_id FROM "API_SERVICIOS" WHERE codigo = 'BOOKING';
    SELECT id INTO v_inland_id FROM "API_SERVICIOS" WHERE codigo = 'INLAND';

    -- Maersk Booking v2 Implementación (DCSA)
    INSERT INTO "API_SERVICIO_PROVEEDOR" (api_servicio_id, proveedor_id, codigo_proveedor, endpoint, metodo_http, version_api, activa, estado) VALUES
    (v_booking_id, v_maersk_id, 'MAERSK_BOOKING_V2', 'https://api.maersk.com/dcsa/v2/bookings', 'POST', '2.0', true, 'ACTIVA')
    ON CONFLICT (api_servicio_id, proveedor_id) DO NOTHING;

    -- Maersk Inland Implementación
    INSERT INTO "API_SERVICIO_PROVEEDOR" (api_servicio_id, proveedor_id, codigo_proveedor, endpoint, metodo_http, version_api, activa, estado) VALUES
    (v_inland_id, v_maersk_id, 'MAERSK_INLAND_V1', 'https://api.maersk.com/inland/v1/rates', 'POST', '1.0', true, 'ACTIVA')
    ON CONFLICT (api_servicio_id, proveedor_id) DO NOTHING;

END $$;
