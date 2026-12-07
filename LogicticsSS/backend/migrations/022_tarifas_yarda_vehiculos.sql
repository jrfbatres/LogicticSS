-- Migración 022: Tarifas de Vehículos por Yarda y Categoría (PORT TO PORT: Delaware, Miami/Florida, Houston/Texas)
-- Schema: "LogicticSS"

SET search_path TO "LogicticSS";

CREATE TABLE IF NOT EXISTS tarifas_yarda_vehiculo (
    id SERIAL PRIMARY KEY,
    yarda_id INTEGER NOT NULL REFERENCES yardas_contenedores(id) ON DELETE CASCADE,
    categoria_codigo VARCHAR(40) NOT NULL,
    categoria_nombre VARCHAR(100) NOT NULL,
    descripcion VARCHAR(200) NOT NULL,
    largo_max_pies NUMERIC(6, 2),
    alto_max_pies NUMERIC(6, 2),
    precio_usd NUMERIC(10, 2) NOT NULL,
    habilitado BOOLEAN NOT NULL DEFAULT TRUE,
    orden INTEGER NOT NULL DEFAULT 0,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (yarda_id, categoria_codigo)
);

-- =========================================================================
-- SEED: PORT TO PORT — DELAWARE (Wilmington, DE)
-- =========================================================================
WITH y AS (
    SELECT yc.id
    FROM yardas_contenedores yc
    JOIN proveedores_contenedores p ON p.id = yc.proveedor_id
    WHERE p.nombre = 'PORT TO PORT' AND yc.nombre = 'Delaware'
    LIMIT 1
)
INSERT INTO tarifas_yarda_vehiculo (yarda_id, categoria_codigo, categoria_nombre, descripcion, largo_max_pies, alto_max_pies, precio_usd, orden)
SELECT y.id, v.codigo, v.nombre, v.desc_txt, v.largo, v.alto, v.precio, v.ord
FROM y
CROSS JOIN (
    VALUES
        ('pequenos',           'Pequeños',           'Hasta 15'' / No pasar de 5'' de altura',                15.00::NUMERIC, 5.00::NUMERIC,  1395.00::NUMERIC, 1),
        ('pequenos_2',         'Pequeños II',        'Hasta 15'' / No pasar de 5''3" de altura',              15.00::NUMERIC, 5.25::NUMERIC,  1495.00::NUMERIC, 2),
        ('medianos',           'Medianos',           'Hasta 16'' / No pasar de 5''6" de altura',              16.00::NUMERIC, 5.50::NUMERIC,  1525.00::NUMERIC, 3),
        ('grandes',            'Grandes',            'Hasta 16''11"',                                         16.92::NUMERIC, NULL::NUMERIC,  1650.00::NUMERIC, 4),
        ('extragrandes',       'Extragrandes',       'Hasta 17''11"',                                         17.92::NUMERIC, NULL::NUMERIC,  1775.00::NUMERIC, 5),
        ('extragrandes_1',     'Extragrandes I',     'Hasta 18''11"',                                         18.92::NUMERIC, NULL::NUMERIC,  1950.00::NUMERIC, 6),
        ('sobredimensionados', 'Sobredimensionados', '19'' - 21''',                                           21.00::NUMERIC, NULL::NUMERIC,  1995.00::NUMERIC, 7),
        ('moto_piso_7',        'Moto Sobre Piso',    'Hasta 7'' (No aplica Harley, Jetski, ATV, etc.)',        7.00::NUMERIC, NULL::NUMERIC,  1045.00::NUMERIC, 8),
        ('moto_piso_7_up',     'Moto Sobre Piso 7''+','Desde 7''1" en adelante (Harley, Jetski, ATV, etc.)',  NULL::NUMERIC,  NULL::NUMERIC,  1150.00::NUMERIC, 9),
        ('moto_pickup',        'Motocicletas',       'Sobre PickUp',                                          NULL::NUMERIC,  NULL::NUMERIC,   795.00::NUMERIC, 10),
        ('carga_repuestos',    'Carga',              'Solo Repuestos',                                        NULL::NUMERIC,  NULL::NUMERIC,   475.00::NUMERIC, 11)
) AS v(codigo, nombre, desc_txt, largo, alto, precio, ord)
ON CONFLICT (yarda_id, categoria_codigo) DO UPDATE
SET categoria_nombre = EXCLUDED.categoria_nombre,
    descripcion = EXCLUDED.descripcion,
    largo_max_pies = EXCLUDED.largo_max_pies,
    alto_max_pies = EXCLUDED.alto_max_pies,
    precio_usd = EXCLUDED.precio_usd,
    orden = EXCLUDED.orden,
    updated_at = CURRENT_TIMESTAMP;

-- =========================================================================
-- SEED: PORT TO PORT — FLORIDA (Miami, FL) y TEXAS (Houston, TX)
-- =========================================================================
WITH ys AS (
    SELECT yc.id
    FROM yardas_contenedores yc
    JOIN proveedores_contenedores p ON p.id = yc.proveedor_id
    WHERE p.nombre = 'PORT TO PORT' AND yc.nombre IN ('Miami', 'Houston')
)
INSERT INTO tarifas_yarda_vehiculo (yarda_id, categoria_codigo, categoria_nombre, descripcion, largo_max_pies, alto_max_pies, precio_usd, orden)
SELECT ys.id, v.codigo, v.nombre, v.desc_txt, v.largo, v.alto, v.precio, v.ord
FROM ys
CROSS JOIN (
    VALUES
        ('pequenos',           'Pequeños',           'Hasta 15'' / No pasar de 5'' de altura',                15.00::NUMERIC, 5.00::NUMERIC,  1545.00::NUMERIC, 1),
        ('pequenos_2',         'Pequeños II',        'Hasta 15'' / No pasar de 5''3" de altura',              15.00::NUMERIC, 5.25::NUMERIC,  1645.00::NUMERIC, 2),
        ('medianos',           'Medianos',           'Hasta 16'' / No pasar de 5''6" de altura',              16.00::NUMERIC, 5.50::NUMERIC,  1545.00::NUMERIC, 3),
        ('grandes',            'Grandes',            'Hasta 16''11"',                                         16.92::NUMERIC, NULL::NUMERIC,  1645.00::NUMERIC, 4),
        ('extragrandes',       'Extragrandes',       'Hasta 17''11"',                                         17.92::NUMERIC, NULL::NUMERIC,  1850.00::NUMERIC, 5),
        ('extragrandes_1',     'Extragrandes I',     'Hasta 18''11"',                                         18.92::NUMERIC, NULL::NUMERIC,  1975.00::NUMERIC, 6),
        ('sobredimensionados', 'Sobredimensionados', '19'' - 21''',                                           21.00::NUMERIC, NULL::NUMERIC,  2150.00::NUMERIC, 7),
        ('moto_piso_7',        'Moto Sobre Piso',    'Hasta 7'' (No aplica Harley, Jetski, ATV, etc.)',        7.00::NUMERIC, NULL::NUMERIC,  1050.00::NUMERIC, 8),
        ('moto_piso_7_up',     'Moto Sobre Piso 7''+','Después de 7'' (Harley, Jetski, ATV, etc.)',           NULL::NUMERIC,  NULL::NUMERIC,  1150.00::NUMERIC, 9),
        ('moto_pickup',        'Motocicletas',       'Sobre PickUp',                                          NULL::NUMERIC,  NULL::NUMERIC,   695.00::NUMERIC, 10),
        ('carga_repuestos',    'Carga',              'Solo Repuestos',                                        NULL::NUMERIC,  NULL::NUMERIC,   475.00::NUMERIC, 11)
) AS v(codigo, nombre, desc_txt, largo, alto, precio, ord)
ON CONFLICT (yarda_id, categoria_codigo) DO UPDATE
SET categoria_nombre = EXCLUDED.categoria_nombre,
    descripcion = EXCLUDED.descripcion,
    largo_max_pies = EXCLUDED.largo_max_pies,
    alto_max_pies = EXCLUDED.alto_max_pies,
    precio_usd = EXCLUDED.precio_usd,
    orden = EXCLUDED.orden,
    updated_at = CURRENT_TIMESTAMP;
