-- Migración 023: Costo de Nuestros Servicios cuando llevan 2 vehículos ($900 total = $450 por vehículo)
SET search_path TO "LogicticSS";

INSERT INTO config_cargos_cotizacion (clave, categoria, descripcion, monto_usd)
VALUES (
    'servicio_dos_vehiculos',
    'servicios',
    'Servicio por 2 vehículos ($450 por vehículo)',
    900.00
)
ON CONFLICT (clave) DO UPDATE
SET monto_usd = EXCLUDED.monto_usd,
    descripcion = EXCLUDED.descripcion,
    categoria = EXCLUDED.categoria,
    updated_at = CURRENT_TIMESTAMP;
