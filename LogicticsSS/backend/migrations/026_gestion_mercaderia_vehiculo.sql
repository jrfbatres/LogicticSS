-- Migración 026: Gestión administrativa por mercadería dentro de vehículo (póliza aparte en El Salvador = $60)
SET search_path TO "LogicticSS";

INSERT INTO config_cargos_cotizacion (clave, categoria, descripcion, monto_usd)
VALUES (
    'aduana_gestion_mercaderia_vehiculo',
    'aduana',
    'Gestión administrativa por mercadería en vehículo (póliza aparte)',
    60.00
)
ON CONFLICT (clave) DO UPDATE
SET monto_usd = EXCLUDED.monto_usd,
    descripcion = EXCLUDED.descripcion,
    categoria = EXCLUDED.categoria,
    updated_at = CURRENT_TIMESTAMP;
