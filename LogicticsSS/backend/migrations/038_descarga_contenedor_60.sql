-- Migración 038: Unificar descarga de contenedores a $60.00 USD para todas las yardas, tamaños y destinos

UPDATE "LogicticSS".tarifas_yarda_contenedor
SET descarga_usd = 60.00,
    updated_at = CURRENT_TIMESTAMP
WHERE tipo_contenedor <> 'pallet';
