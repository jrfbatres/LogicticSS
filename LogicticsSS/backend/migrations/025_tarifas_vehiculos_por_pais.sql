-- Migración 025: Asociar país destino a tarifas_yarda_vehiculo (los precios actuales corresponden a El Salvador 'SV')
-- Schema: "LogicticSS"

SET search_path TO "LogicticSS";

-- 1. Agregar columna pais_destino_codigo referenciando paises_destino_vehiculos(codigo)
ALTER TABLE tarifas_yarda_vehiculo
    ADD COLUMN IF NOT EXISTS pais_destino_codigo VARCHAR(10) NOT NULL DEFAULT 'SV';

-- Asegurar que todas las tarifas existentes queden marcadas como El Salvador ('SV')
UPDATE tarifas_yarda_vehiculo
SET pais_destino_codigo = 'SV'
WHERE pais_destino_codigo IS NULL OR pais_destino_codigo = '';

-- 2. Agregar llave foránea si no existe
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'fk_tarifas_vehiculo_pais_destino'
    ) THEN
        ALTER TABLE tarifas_yarda_vehiculo
            ADD CONSTRAINT fk_tarifas_vehiculo_pais_destino
            FOREIGN KEY (pais_destino_codigo)
            REFERENCES paises_destino_vehiculos(codigo)
            ON UPDATE CASCADE;
    END IF;
END $$;

-- 3. Reemplazar restricción UNIQUE(yarda_id, categoria_codigo) por UNIQUE(yarda_id, pais_destino_codigo, categoria_codigo)
ALTER TABLE tarifas_yarda_vehiculo
    DROP CONSTRAINT IF EXISTS tarifas_yarda_vehiculo_yarda_id_categoria_codigo_key;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'tarifas_yarda_vehiculo_yarda_pais_cat_key'
    ) THEN
        ALTER TABLE tarifas_yarda_vehiculo
            ADD CONSTRAINT tarifas_yarda_vehiculo_yarda_pais_cat_key
            UNIQUE (yarda_id, pais_destino_codigo, categoria_codigo);
    END IF;
END $$;
