-- Migración 018: Proveedores, Yardas y Tarifas por Tipo de Contenedor / Pallet
-- Schema: "LogicticSS"

SET search_path TO "LogicticSS";

-- 1. Proveedores de contenedores
CREATE TABLE IF NOT EXISTS proveedores_contenedores (
    id SERIAL PRIMARY KEY,
    nombre VARCHAR(150) NOT NULL UNIQUE,
    habilitado BOOLEAN NOT NULL DEFAULT TRUE,
    notas TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 2. Yardas específicas por proveedor
CREATE TABLE IF NOT EXISTS yardas_contenedores (
    id SERIAL PRIMARY KEY,
    proveedor_id INTEGER NOT NULL REFERENCES proveedores_contenedores(id) ON DELETE CASCADE,
    nombre VARCHAR(150) NOT NULL,
    ciudad VARCHAR(100) NOT NULL,
    estado VARCHAR(100) NOT NULL,
    codigo_estado VARCHAR(10),
    direccion TEXT,
    latitud NUMERIC(10, 6) NOT NULL,
    longitud NUMERIC(10, 6) NOT NULL,
    habilitado BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (proveedor_id, nombre)
);

-- 3. Precios por yarda y tipo de contenedor/carga ('pallet', '10', '20', '40')
CREATE TABLE IF NOT EXISTS tarifas_yarda_contenedor (
    id SERIAL PRIMARY KEY,
    yarda_id INTEGER NOT NULL REFERENCES yardas_contenedores(id) ON DELETE CASCADE,
    tipo_contenedor VARCHAR(20) NOT NULL CHECK (tipo_contenedor IN ('pallet', '10', '20', '40')),
    precio_usd NUMERIC(10, 2), -- NULL cuando aún no tiene precio definido (ej. pallet)
    habilitado BOOLEAN NOT NULL DEFAULT TRUE,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (yarda_id, tipo_contenedor)
);

-- =========================================================================
-- SEED INICIAL: Proveedor "PORT TO PORT" con 3 yardas (Delaware, Miami, Houston)
-- Precios temporales: 10' = $1,600 | 20' = $2,500 | 40' = $4,950 | pallet = NULL
-- =========================================================================

INSERT INTO proveedores_contenedores (nombre, habilitado, notas)
VALUES ('PORT TO PORT', TRUE, 'Proveedor inicial con yardas en Delaware, Miami y Houston')
ON CONFLICT (nombre) DO NOTHING;

WITH prov AS (
    SELECT id FROM proveedores_contenedores WHERE nombre = 'PORT TO PORT' LIMIT 1
)
INSERT INTO yardas_contenedores (proveedor_id, nombre, ciudad, estado, codigo_estado, latitud, longitud, habilitado)
SELECT prov.id, v.nombre, v.ciudad, v.estado, v.codigo_estado, v.latitud, v.longitud, TRUE
FROM prov
CROSS JOIN (
    VALUES
        ('Delaware', 'Wilmington', 'Delaware', 'DE', 39.739100, -75.539800),
        ('Miami',    'Miami',      'Florida',  'FL', 25.761700, -80.191800),
        ('Houston',  'Houston',    'Texas',    'TX', 29.760400, -95.369800)
) AS v(nombre, ciudad, estado, codigo_estado, latitud, longitud)
ON CONFLICT (proveedor_id, nombre) DO NOTHING;

WITH yardas AS (
    SELECT y.id
    FROM yardas_contenedores y
    JOIN proveedores_contenedores p ON p.id = y.proveedor_id
    WHERE p.nombre = 'PORT TO PORT'
)
INSERT INTO tarifas_yarda_contenedor (yarda_id, tipo_contenedor, precio_usd, habilitado)
SELECT yardas.id, t.tipo_contenedor, t.precio_usd, TRUE
FROM yardas
CROSS JOIN (
    VALUES
        ('pallet', NULL::NUMERIC(10,2)),
        ('10',     1600.00::NUMERIC(10,2)),
        ('20',     2500.00::NUMERIC(10,2)),
        ('40',     4950.00::NUMERIC(10,2))
) AS t(tipo_contenedor, precio_usd)
ON CONFLICT (yarda_id, tipo_contenedor) DO NOTHING;
