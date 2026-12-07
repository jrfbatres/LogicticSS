-- Migración 019: Cargo BL por proveedor, Descarga por tamaño de contenedor y Cargos de Aduana/Placas/Servicios
-- Schema: "LogicticSS"

SET search_path TO "LogicticSS";

-- 1. Cargo de BL por proveedor (ej. PORT TO PORT = $25, otros = $75)
ALTER TABLE proveedores_contenedores
    ADD COLUMN IF NOT EXISTS cargo_bl_usd NUMERIC(10, 2) NOT NULL DEFAULT 75.00;

UPDATE proveedores_contenedores
SET cargo_bl_usd = 25.00,
    updated_at = CURRENT_TIMESTAMP
WHERE nombre = 'PORT TO PORT';

-- 2. Cargo de descarga por tamaño de contenedor en cada yarda (10'=$175, 20'=$200, 40'=$300)
ALTER TABLE tarifas_yarda_contenedor
    ADD COLUMN IF NOT EXISTS descarga_usd NUMERIC(10, 2);

UPDATE tarifas_yarda_contenedor SET descarga_usd = 175.00, updated_at = CURRENT_TIMESTAMP WHERE tipo_contenedor = '10';
UPDATE tarifas_yarda_contenedor SET descarga_usd = 200.00, updated_at = CURRENT_TIMESTAMP WHERE tipo_contenedor = '20';
UPDATE tarifas_yarda_contenedor SET descarga_usd = 300.00, updated_at = CURRENT_TIMESTAMP WHERE tipo_contenedor = '40';

-- 3. Configuración global de cargos de Aduana, Placas y Nuestros Servicios
CREATE TABLE IF NOT EXISTS config_cargos_cotizacion (
    clave VARCHAR(60) PRIMARY KEY,
    categoria VARCHAR(40) NOT NULL,
    descripcion VARCHAR(200) NOT NULL,
    monto_usd NUMERIC(10, 2) NOT NULL,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

INSERT INTO config_cargos_cotizacion (clave, categoria, descripcion, monto_usd)
VALUES
    -- Aduana (sin importar tamaño del contenedor)
    ('aduana_menaje',              'aduana',    'Trámite aduanal menaje',                   18.00),
    ('aduana_vehiculo',            'aduana',    'Trámite aduanal si lleva vehículo',        18.00),
    ('aduana_descarga',            'aduana',    'Descarga en aduana',                       70.00),
    ('aduana_tramite_vehiculo',    'aduana',    'Trámite de vehículo en aduana',            60.00),
    ('aduana_tramite_menaje',      'aduana',    'Trámite de menaje en aduana',              55.00),
    ('aduana_conteo_menaje',       'aduana',    'Conteo de menaje en aduana',               20.00),
    -- Placas y trámites vehiculares
    ('placas_emision_gases',       'placas',    'Emisión de gases',                         20.00),
    ('placas_experticia_estandar', 'placas',    'Experticia (vehículo estándar)',           20.00),
    ('placas_experticia_grande',   'placas',    'Experticia (vehículo grande / marca)',     25.00),
    ('placas_costo',               'placas',    'Costo de placas',                          88.02),
    -- Nuestros servicios
    ('servicio_solo_contenedor',   'servicios', 'Servicio por contenedor (solo menaje)',   450.00),
    ('servicio_solo_vehiculo',     'servicios', 'Servicio solo un vehículo',               650.00),
    ('servicio_menaje_y_vehiculo', 'servicios', 'Servicio menaje y vehículo',              750.00)
ON CONFLICT (clave) DO UPDATE
SET monto_usd = EXCLUDED.monto_usd,
    descripcion = EXCLUDED.descripcion,
    categoria = EXCLUDED.categoria,
    updated_at = CURRENT_TIMESTAMP;
