-- Migración 021: Costos de Nuestros Servicios por tamaño de contenedor y pallets
SET search_path TO "LogicticSS";

INSERT INTO config_cargos_cotizacion (clave, categoria, descripcion, monto_usd)
VALUES
    ('servicio_contenedor_10',  'servicios', 'Servicio por contenedor de 10 pies',      300.00),
    ('servicio_contenedor_20',  'servicios', 'Servicio por contenedor de 20 pies',      375.00),
    ('servicio_contenedor_40',  'servicios', 'Servicio por contenedor de 40 pies',      450.00),
    ('servicio_pallet_unidad',  'servicios', 'Servicio por cada pallet',                 75.00),
    ('servicio_pallet_minimo',  'servicios', 'Servicio mínimo para envío por pallets',  150.00)
ON CONFLICT (clave) DO UPDATE
SET monto_usd = EXCLUDED.monto_usd,
    descripcion = EXCLUDED.descripcion,
    categoria = EXCLUDED.categoria,
    updated_at = CURRENT_TIMESTAMP;
