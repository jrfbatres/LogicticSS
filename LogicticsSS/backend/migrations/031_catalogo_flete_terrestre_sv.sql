-- ============================================================================
-- Migración 031: Catálogo de Flete Terrestre desde Aduana San Bartolo (El Salvador)
-- Esquema: "LogicticSS"
-- Calibración con costos reales del proveedor:
--   - Cojutepeque (25.0 km): $160.00  -> $110.00 base + (25.0 × $2.00/km) = $160.00
--   - La Unión   (170.1 km): $450.00  -> $110.00 base + (170.1 × $2.00/km) = $450.20
-- Margen de seguridad parametrizable: 20% (por si el transportista cobra más).
-- ============================================================================

SET search_path TO "LogicticSS";

CREATE TABLE IF NOT EXISTS catalogo_flete_terrestre_sv (
    id SERIAL PRIMARY KEY,
    pais_codigo VARCHAR(10) NOT NULL DEFAULT 'SV',
    origen_aduana VARCHAR(120) NOT NULL DEFAULT 'Aduana San Bartolo',
    tipo_contenedor VARCHAR(20), -- NULL = aplica a todos los tamaños
    km_min NUMERIC(10, 2) NOT NULL DEFAULT 0,
    km_max NUMERIC(10, 2),       -- NULL = sin límite superior
    tarifa_base_usd NUMERIC(10, 2) NOT NULL DEFAULT 110.00,
    precio_por_km_usd NUMERIC(10, 4) NOT NULL DEFAULT 2.0000,
    margen_porcentaje NUMERIC(5, 2) NOT NULL DEFAULT 20.00,
    tarifa_minima_usd NUMERIC(10, 2) NOT NULL DEFAULT 120.00,
    habilitado BOOLEAN NOT NULL DEFAULT TRUE,
    notas TEXT,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_catalogo_flete_sv_rango UNIQUE (pais_codigo, origen_aduana, km_min)
);

INSERT INTO catalogo_flete_terrestre_sv
    (pais_codigo, origen_aduana, tipo_contenedor, km_min, km_max, tarifa_base_usd, precio_por_km_usd, margen_porcentaje, tarifa_minima_usd, habilitado, notas)
VALUES
    (
        'SV',
        'Aduana San Bartolo',
        NULL,
        0.00,
        NULL,
        110.00,
        2.0000,
        20.00,
        120.00,
        TRUE,
        'Calibrado con Cojutepeque (25 km = $160 -> $192 con 20%) y La Unión (170.1 km = $450.20 -> $540.24 con 20%). Fórmula: MAX(tarifa_minima, tarifa_base + km * precio_por_km) * (1 + margen/100).'
    )
ON CONFLICT (pais_codigo, origen_aduana, km_min)
DO UPDATE SET
    tarifa_base_usd = EXCLUDED.tarifa_base_usd,
    precio_por_km_usd = EXCLUDED.precio_por_km_usd,
    margen_porcentaje = EXCLUDED.margen_porcentaje,
    tarifa_minima_usd = EXCLUDED.tarifa_minima_usd,
    notas = EXCLUDED.notas,
    updated_at = CURRENT_TIMESTAMP;
