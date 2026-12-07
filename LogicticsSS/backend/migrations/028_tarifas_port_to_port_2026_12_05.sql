-- Migración 028: Actualización oficial de tarifas Port to Port (2026-12-05)
-- Destinos: El Salvador (SV), Ciudad de Guatemala (GT_CITY), Puerto Barrios (GT_PB)
-- Incluye: historial de tarifas anteriores, contenedores convencionales/45'/40' NOR, y tabla exacta de pallets
-- Schema: "LogicticSS"

SET search_path TO "LogicticSS";

-- 1. Catálogo de destinos para contenedores y pallets
CREATE TABLE IF NOT EXISTS destinos_contenedores (
    codigo VARCHAR(20) PRIMARY KEY,
    nombre VARCHAR(120) NOT NULL UNIQUE,
    pais_codigo VARCHAR(10) NOT NULL,
    habilitado BOOLEAN NOT NULL DEFAULT TRUE,
    orden INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

INSERT INTO destinos_contenedores (codigo, nombre, pais_codigo, habilitado, orden)
VALUES
    ('SV',      'El Salvador',               'SV', TRUE, 1),
    ('GT_CITY', 'Ciudad de Guatemala',       'GT', TRUE, 2),
    ('GT_PB',   'Puerto Barrios, Guatemala', 'GT', TRUE, 3)
ON CONFLICT (codigo) DO UPDATE
SET nombre = EXCLUDED.nombre,
    pais_codigo = EXCLUDED.pais_codigo,
    habilitado = EXCLUDED.habilitado,
    orden = EXCLUDED.orden;

-- 2. Tabla de historial para conservar tarifas anteriores (sin borrar ni perder histórico)
CREATE TABLE IF NOT EXISTS tarifas_yarda_contenedor_historial (
    id SERIAL PRIMARY KEY,
    tarifa_id INTEGER,
    yarda_id INTEGER NOT NULL,
    destino_codigo VARCHAR(20) NOT NULL DEFAULT 'SV',
    tipo_contenedor VARCHAR(20) NOT NULL,
    precio_anterior_usd NUMERIC(10, 2),
    descarga_anterior_usd NUMERIC(10, 2),
    fecha_tarifa_anterior DATE,
    fecha_archivo TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    motivo VARCHAR(200)
);

-- 3. Extender tarifas_yarda_contenedor para soportar destinos, 45', 40' NOR, fecha y vigencia
ALTER TABLE tarifas_yarda_contenedor
    ADD COLUMN IF NOT EXISTS destino_codigo VARCHAR(20) NOT NULL DEFAULT 'SV',
    ADD COLUMN IF NOT EXISTS moneda VARCHAR(10) NOT NULL DEFAULT 'USD',
    ADD COLUMN IF NOT EXISTS fecha_actualizacion DATE NOT NULL DEFAULT '2026-12-05',
    ADD COLUMN IF NOT EXISTS vigencia_confirmada BOOLEAN NOT NULL DEFAULT FALSE,
    ADD COLUMN IF NOT EXISTS notas TEXT;

-- Ampliar CHECK de tipo_contenedor para diferenciar convencionales (10, 20, 40, 45), NOR (40_nor) y pallet
ALTER TABLE tarifas_yarda_contenedor
    DROP CONSTRAINT IF EXISTS tarifas_yarda_contenedor_tipo_contenedor_check;

ALTER TABLE tarifas_yarda_contenedor
    ADD CONSTRAINT tarifas_yarda_contenedor_tipo_contenedor_check
    CHECK (tipo_contenedor IN ('pallet', '10', '20', '40', '45', '40_nor'));

-- Llave foránea a destinos_contenedores
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'fk_tarifas_contenedor_destino'
    ) THEN
        ALTER TABLE tarifas_yarda_contenedor
            ADD CONSTRAINT fk_tarifas_contenedor_destino
            FOREIGN KEY (destino_codigo)
            REFERENCES destinos_contenedores(codigo)
            ON UPDATE CASCADE;
    END IF;
END $$;

-- Reemplazar UNIQUE(yarda_id, tipo_contenedor) por UNIQUE(yarda_id, destino_codigo, tipo_contenedor)
ALTER TABLE tarifas_yarda_contenedor
    DROP CONSTRAINT IF EXISTS tarifas_yarda_contenedor_yarda_id_tipo_contenedor_key;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'tarifas_yarda_contenedor_yarda_dest_tipo_key'
    ) THEN
        ALTER TABLE tarifas_yarda_contenedor
            ADD CONSTRAINT tarifas_yarda_contenedor_yarda_dest_tipo_key
            UNIQUE (yarda_id, destino_codigo, tipo_contenedor);
    END IF;
END $$;

-- 4. Archivar tarifas anteriores de PORT TO PORT en historial (solo si no se archivaron ya hoy)
INSERT INTO tarifas_yarda_contenedor_historial
    (tarifa_id, yarda_id, destino_codigo, tipo_contenedor, precio_anterior_usd, descarga_anterior_usd, fecha_tarifa_anterior, motivo)
SELECT
    t.id,
    t.yarda_id,
    t.destino_codigo,
    t.tipo_contenedor,
    t.precio_usd,
    t.descarga_usd,
    t.updated_at::DATE,
    'Respaldo previo a actualización Port to Port 2026-12-05'
FROM tarifas_yarda_contenedor t
JOIN yardas_contenedores y ON y.id = t.yarda_id
JOIN proveedores_contenedores p ON p.id = y.proveedor_id
WHERE p.nombre = 'PORT TO PORT'
  AND NOT EXISTS (
      SELECT 1 FROM tarifas_yarda_contenedor_historial h
      WHERE h.tarifa_id = t.id
        AND h.motivo = 'Respaldo previo a actualización Port to Port 2026-12-05'
  );

-- 5. Actualizar / insertar tarifas de contenedores PORT TO PORT (2026-12-05, USD, vigencia pendiente)
--    Conservando descarga_usd existente en El Salvador (10'=175, 20'=200, 40'=300)
WITH yardas_ptp AS (
    SELECT y.id, y.nombre
    FROM yardas_contenedores y
    JOIN proveedores_contenedores p ON p.id = y.proveedor_id
    WHERE p.nombre = 'PORT TO PORT'
),
nuevas(yarda_nombre, destino_codigo, tipo_contenedor, precio_usd, descarga_usd, notas) AS (
    VALUES
        -- 1. Destino: Ciudad de Guatemala (GT_CITY)
        ('Delaware', 'GT_CITY', '10',     1400.00::NUMERIC, NULL::NUMERIC, 'Tarifa proveedor PTP 2026-12-05. Vigencia pendiente de confirmación.'),
        ('Delaware', 'GT_CITY', '20',     2050.00::NUMERIC, NULL::NUMERIC, 'Tarifa proveedor PTP 2026-12-05. Vigencia pendiente de confirmación.'),
        ('Delaware', 'GT_CITY', '40',     4100.00::NUMERIC, NULL::NUMERIC, 'Tarifa proveedor PTP 2026-12-05. Vigencia pendiente de confirmación.'),
        ('Delaware', 'GT_CITY', '45',     4300.00::NUMERIC, NULL::NUMERIC, 'Tarifa proveedor PTP 2026-12-05. Vigencia pendiente de confirmación.'),
        ('Houston',  'GT_CITY', '10',     1350.00::NUMERIC, NULL::NUMERIC, 'Tarifa proveedor PTP 2026-12-05 (Texas). Vigencia pendiente de confirmación.'),
        ('Houston',  'GT_CITY', '20',     1750.00::NUMERIC, NULL::NUMERIC, 'Tarifa proveedor PTP 2026-12-05 (Texas). Vigencia pendiente de confirmación.'),
        ('Houston',  'GT_CITY', '40',     3550.00::NUMERIC, NULL::NUMERIC, 'Tarifa proveedor PTP 2026-12-05 (Texas). Vigencia pendiente de confirmación.'),
        ('Houston',  'GT_CITY', '45',     3750.00::NUMERIC, NULL::NUMERIC, 'Tarifa proveedor PTP 2026-12-05 (Texas). Vigencia pendiente de confirmación.'),
        ('Miami',    'GT_CITY', '10',     1550.00::NUMERIC, NULL::NUMERIC, 'Tarifa proveedor PTP 2026-12-05 (Florida). Vigencia pendiente de confirmación.'),
        ('Miami',    'GT_CITY', '20',     1700.00::NUMERIC, NULL::NUMERIC, 'Tarifa proveedor PTP 2026-12-05 (Florida). Vigencia pendiente de confirmación.'),
        ('Miami',    'GT_CITY', '40',     3200.00::NUMERIC, NULL::NUMERIC, 'Tarifa proveedor PTP 2026-12-05 (Florida). Vigencia pendiente de confirmación.'),
        ('Miami',    'GT_CITY', '45',     3650.00::NUMERIC, NULL::NUMERIC, 'Tarifa proveedor PTP 2026-12-05 (Florida). Vigencia pendiente de confirmación.'),

        -- 2. Destino: Puerto Barrios, Guatemala (GT_PB) — NULL significa tarifa no proporcionada (nunca 0)
        ('Delaware', 'GT_PB',   '40_nor', NULL::NUMERIC,    NULL::NUMERIC, 'Tarifa 40'' NOR no proporcionada por proveedor (NULL).'),
        ('Delaware', 'GT_PB',   '40',     3350.00::NUMERIC, NULL::NUMERIC, 'Tarifa proveedor PTP 2026-12-05. Vigencia pendiente de confirmación.'),
        ('Delaware', 'GT_PB',   '45',     3500.00::NUMERIC, NULL::NUMERIC, 'Tarifa proveedor PTP 2026-12-05. Vigencia pendiente de confirmación.'),
        ('Houston',  'GT_PB',   '40_nor', NULL::NUMERIC,    NULL::NUMERIC, 'Tarifa 40'' NOR no proporcionada por proveedor (NULL).'),
        ('Houston',  'GT_PB',   '40',     2660.00::NUMERIC, NULL::NUMERIC, 'Tarifa proveedor PTP 2026-12-05 (Texas). Vigencia pendiente de confirmación.'),
        ('Houston',  'GT_PB',   '45',     2900.00::NUMERIC, NULL::NUMERIC, 'Tarifa proveedor PTP 2026-12-05 (Texas). Vigencia pendiente de confirmación.'),
        ('Miami',    'GT_PB',   '40_nor', 2200.00::NUMERIC, NULL::NUMERIC, 'Tarifa proveedor PTP 2026-12-05 (Florida 40'' NOR). Vigencia pendiente de confirmación.'),
        ('Miami',    'GT_PB',   '40',     2350.00::NUMERIC, NULL::NUMERIC, 'Tarifa proveedor PTP 2026-12-05 (Florida). Vigencia pendiente de confirmación.'),
        ('Miami',    'GT_PB',   '45',     2850.00::NUMERIC, NULL::NUMERIC, 'Tarifa proveedor PTP 2026-12-05 (Florida). Vigencia pendiente de confirmación.'),

        -- 3. Destino: El Salvador (SV)
        ('Delaware', 'SV',      '10',     1250.00::NUMERIC, 175.00::NUMERIC, 'Tarifa proveedor PTP 2026-12-05. Vigencia pendiente de confirmación.'),
        ('Delaware', 'SV',      '20',     2395.00::NUMERIC, 200.00::NUMERIC, 'Tarifa proveedor PTP 2026-12-05. Vigencia pendiente de confirmación.'),
        ('Delaware', 'SV',      '40',     4690.00::NUMERIC, 300.00::NUMERIC, 'Tarifa proveedor PTP 2026-12-05. Vigencia pendiente de confirmación.'),
        ('Houston',  'SV',      '10',     1470.00::NUMERIC, 175.00::NUMERIC, 'Tarifa proveedor PTP 2026-12-05 (Texas). Vigencia pendiente de confirmación.'),
        ('Houston',  'SV',      '20',     2285.00::NUMERIC, 200.00::NUMERIC, 'Tarifa proveedor PTP 2026-12-05 (Texas). Vigencia pendiente de confirmación.'),
        ('Houston',  'SV',      '40',     4750.00::NUMERIC, 300.00::NUMERIC, 'Tarifa proveedor PTP 2026-12-05 (Texas). Vigencia pendiente de confirmación.'),
        ('Miami',    'SV',      '10',     1600.00::NUMERIC, 175.00::NUMERIC, 'Tarifa proveedor PTP 2026-12-05 (Florida). Vigencia pendiente de confirmación.'),
        ('Miami',    'SV',      '20',     2280.00::NUMERIC, 200.00::NUMERIC, 'Tarifa proveedor PTP 2026-12-05 (Florida). Vigencia pendiente de confirmación.'),
        ('Miami',    'SV',      '40',     4700.00::NUMERIC, 300.00::NUMERIC, 'Tarifa proveedor PTP 2026-12-05 (Florida). Vigencia pendiente de confirmación.')
)
INSERT INTO tarifas_yarda_contenedor
    (yarda_id, destino_codigo, tipo_contenedor, precio_usd, descarga_usd, moneda, fecha_actualizacion, vigencia_confirmada, notas, habilitado)
SELECT
    y.id,
    n.destino_codigo,
    n.tipo_contenedor,
    n.precio_usd,
    n.descarga_usd,
    'USD',
    '2026-12-05',
    FALSE,
    n.notas,
    TRUE
FROM nuevas n
JOIN yardas_ptp y ON y.nombre = n.yarda_nombre
ON CONFLICT (yarda_id, destino_codigo, tipo_contenedor)
DO UPDATE SET
    precio_usd = EXCLUDED.precio_usd,
    descarga_usd = COALESCE(EXCLUDED.descarga_usd, tarifas_yarda_contenedor.descarga_usd),
    moneda = EXCLUDED.moneda,
    fecha_actualizacion = EXCLUDED.fecha_actualizacion,
    vigencia_confirmada = EXCLUDED.vigencia_confirmada,
    notas = EXCLUDED.notas,
    updated_at = CURRENT_TIMESTAMP;

-- 6. Tabla específica para tarifas de PALLETS (lookup exacto / tramos, sin fórmula lineal)
CREATE TABLE IF NOT EXISTS tarifas_yarda_pallet (
    id SERIAL PRIMARY KEY,
    yarda_id INTEGER NOT NULL REFERENCES yardas_contenedores(id) ON DELETE CASCADE,
    destino_codigo VARCHAR(20) NOT NULL REFERENCES destinos_contenedores(codigo) ON UPDATE CASCADE,
    cantidad_min INTEGER NOT NULL,
    cantidad_max INTEGER, -- NULL = "o más"
    tipo_calculo VARCHAR(20) NOT NULL CHECK (tipo_calculo IN ('TOTAL_FIJO', 'POR_PALLET')),
    precio_usd NUMERIC(10, 2), -- NULL = tarifa pendiente / no proporcionada
    moneda VARCHAR(10) NOT NULL DEFAULT 'USD',
    pendiente_confirmacion BOOLEAN NOT NULL DEFAULT FALSE,
    fecha_actualizacion DATE NOT NULL DEFAULT '2026-12-05',
    vigencia_confirmada BOOLEAN NOT NULL DEFAULT FALSE,
    notas TEXT,
    habilitado BOOLEAN NOT NULL DEFAULT TRUE,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (yarda_id, destino_codigo, cantidad_min, tipo_calculo)
);

WITH yardas_ptp AS (
    SELECT y.id, y.nombre
    FROM yardas_contenedores y
    JOIN proveedores_contenedores p ON p.id = y.proveedor_id
    WHERE p.nombre = 'PORT TO PORT'
),
pallets_data(yarda_nombre, destino_codigo, cmin, cmax, tipo_calc, precio, pend_conf, notas) AS (
    VALUES
        -- Delaware -> El Salvador (tarifa total exacta según cantidad, SIN fórmula lineal)
        ('Delaware', 'SV', 1, 1, 'TOTAL_FIJO', 1045.00::NUMERIC, FALSE, 'Tarifa total exacta para 1 pallet (Delaware -> El Salvador). Vigencia pendiente.'),
        ('Delaware', 'SV', 2, 2, 'TOTAL_FIJO', 1425.00::NUMERIC, FALSE, 'Tarifa total exacta para 2 pallets (Delaware -> El Salvador). Vigencia pendiente.'),
        ('Delaware', 'SV', 3, 3, 'TOTAL_FIJO', 2420.00::NUMERIC, FALSE, 'Tarifa total exacta para 3 pallets (Delaware -> El Salvador). Vigencia pendiente.'),
        ('Delaware', 'SV', 4, 4, 'TOTAL_FIJO', 3150.00::NUMERIC, FALSE, 'Tarifa total exacta para 4 pallets (Delaware -> El Salvador). Vigencia pendiente.'),
        ('Delaware', 'SV', 5, 5, 'TOTAL_FIJO', 4145.00::NUMERIC, FALSE, 'Tarifa total exacta para 5 pallets (Delaware -> El Salvador). Vigencia pendiente.'),

        -- Texas (Houston) -> El Salvador (1 pallet = $1,045; 2+ pallets = $700/pallet provisional)
        ('Houston',  'SV', 1, 1,    'TOTAL_FIJO', 1045.00::NUMERIC, FALSE, 'Tarifa para 1 pallet (Texas -> El Salvador). Vigencia pendiente.'),
        ('Houston',  'SV', 2, NULL, 'POR_PALLET',  700.00::NUMERIC, TRUE,  'Interpretación provisional: $700 por pallet cuando se envían 2 o más. Pendiente de confirmación con el proveedor.'),

        -- Florida (Miami) -> El Salvador (1 pallet = $1,045; 2+ pallets = $700/pallet provisional)
        ('Miami',    'SV', 1, 1,    'TOTAL_FIJO', 1045.00::NUMERIC, FALSE, 'Tarifa para 1 pallet (Florida -> El Salvador). Vigencia pendiente.'),
        ('Miami',    'SV', 2, NULL, 'POR_PALLET',  700.00::NUMERIC, TRUE,  'Interpretación provisional: $700 por pallet cuando se envían 2 o más. Pendiente de confirmación con el proveedor.'),

        -- Pallets destino Guatemala: pendiente de recibir tarifas (NULL, NO usar precios de El Salvador)
        ('Delaware', 'GT_CITY', 1, NULL, 'TOTAL_FIJO', NULL::NUMERIC, TRUE, 'Pendiente de recibir tarifas de pallets para Ciudad de Guatemala. No usar precios de El Salvador.'),
        ('Houston',  'GT_CITY', 1, NULL, 'TOTAL_FIJO', NULL::NUMERIC, TRUE, 'Pendiente de recibir tarifas de pallets para Ciudad de Guatemala. No usar precios de El Salvador.'),
        ('Miami',    'GT_CITY', 1, NULL, 'TOTAL_FIJO', NULL::NUMERIC, TRUE, 'Pendiente de recibir tarifas de pallets para Ciudad de Guatemala. No usar precios de El Salvador.'),
        ('Delaware', 'GT_PB',   1, NULL, 'TOTAL_FIJO', NULL::NUMERIC, TRUE, 'Pendiente de recibir tarifas de pallets para Puerto Barrios. No usar precios de El Salvador.'),
        ('Houston',  'GT_PB',   1, NULL, 'TOTAL_FIJO', NULL::NUMERIC, TRUE, 'Pendiente de recibir tarifas de pallets para Puerto Barrios. No usar precios de El Salvador.'),
        ('Miami',    'GT_PB',   1, NULL, 'TOTAL_FIJO', NULL::NUMERIC, TRUE, 'Pendiente de recibir tarifas de pallets para Puerto Barrios. No usar precios de El Salvador.')
)
INSERT INTO tarifas_yarda_pallet
    (yarda_id, destino_codigo, cantidad_min, cantidad_max, tipo_calculo, precio_usd, moneda, pendiente_confirmacion, fecha_actualizacion, vigencia_confirmada, notas, habilitado)
SELECT
    y.id,
    pd.destino_codigo,
    pd.cmin,
    pd.cmax,
    pd.tipo_calc,
    pd.precio,
    'USD',
    pd.pend_conf,
    '2026-12-05',
    FALSE,
    pd.notas,
    TRUE
FROM pallets_data pd
JOIN yardas_ptp y ON y.nombre = pd.yarda_nombre
ON CONFLICT (yarda_id, destino_codigo, cantidad_min, tipo_calculo)
DO UPDATE SET
    cantidad_max = EXCLUDED.cantidad_max,
    precio_usd = EXCLUDED.precio_usd,
    pendiente_confirmacion = EXCLUDED.pendiente_confirmacion,
    fecha_actualizacion = EXCLUDED.fecha_actualizacion,
    vigencia_confirmada = EXCLUDED.vigencia_confirmada,
    notas = EXCLUDED.notas,
    updated_at = CURRENT_TIMESTAMP;
