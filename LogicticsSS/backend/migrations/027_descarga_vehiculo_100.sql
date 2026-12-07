-- Migración 027: Descarga de Vehículo de Contenedor = $100.00 (pantalla de Vehículos)
SET search_path TO "LogicticSS";

INSERT INTO config_cargos_cotizacion (clave, categoria, descripcion, monto_usd)
VALUES (
    'aduana_descarga_vehiculo_contenedor',
    'aduana',
    'Descarga de Vehículo de Contenedor',
    100.00
)
ON CONFLICT (clave) DO UPDATE
SET monto_usd = EXCLUDED.monto_usd,
    descripcion = EXCLUDED.descripcion,
    categoria = EXCLUDED.categoria,
    updated_at = CURRENT_TIMESTAMP;

UPDATE config_cargos_cotizacion
SET descripcion = 'Gestión administrativa de mercadería — póliza de menaje',
    updated_at = CURRENT_TIMESTAMP
WHERE clave = 'aduana_gestion_mercaderia_vehiculo';
