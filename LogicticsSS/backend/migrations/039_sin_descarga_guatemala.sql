-- Migración 039: Quitar descarga de contenedores para Guatemala (GT_CITY y GT_PB)

UPDATE "LogicticSS".tarifas_yarda_contenedor
SET descarga_usd = 0.00,
    updated_at = CURRENT_TIMESTAMP
WHERE destino_codigo IN ('GT_CITY', 'GT_PB');
