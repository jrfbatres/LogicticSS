-- Migración 020: Agregar multa preventiva por mala declaración en aduana ($50, reembolsable si no se cobra)
SET search_path TO "LogicticSS";

INSERT INTO config_cargos_cotizacion (clave, categoria, descripcion, monto_usd)
VALUES (
    'aduana_multa_mala_declaracion',
    'aduana',
    'Multa por mala declaración (si no reportan exactamente la cantidad de bultos; reembolsable si no se cobra)',
    50.00
)
ON CONFLICT (clave) DO UPDATE
SET monto_usd = EXCLUDED.monto_usd,
    descripcion = EXCLUDED.descripcion,
    categoria = EXCLUDED.categoria,
    updated_at = CURRENT_TIMESTAMP;
