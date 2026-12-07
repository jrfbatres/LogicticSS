-- Migración 024: Tabla de países destino para cotización de vehículos (El Salvador, Guatemala, etc.)
-- Schema: "LogicticSS"

SET search_path TO "LogicticSS";

CREATE TABLE IF NOT EXISTS paises_destino_vehiculos (
    id SERIAL PRIMARY KEY,
    codigo VARCHAR(10) NOT NULL UNIQUE,
    nombre VARCHAR(100) NOT NULL UNIQUE,
    bandera VARCHAR(16),
    puerto_principal VARCHAR(120),
    latitud NUMERIC(10, 6),
    longitud NUMERIC(10, 6),
    habilitado BOOLEAN NOT NULL DEFAULT TRUE,
    orden INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

INSERT INTO paises_destino_vehiculos (codigo, nombre, bandera, puerto_principal, latitud, longitud, habilitado, orden)
VALUES
    ('SV', 'El Salvador', '🇸🇻', 'Acajutla (SVAQJ)',               13.702500, -89.108600, TRUE, 1),
    ('GT', 'Guatemala',   '🇬🇹', 'Santo Tomás de Castilla (GTSTC)', 14.634900, -90.506900, TRUE, 2)
ON CONFLICT (codigo) DO UPDATE
SET nombre = EXCLUDED.nombre,
    bandera = EXCLUDED.bandera,
    puerto_principal = EXCLUDED.puerto_principal,
    latitud = EXCLUDED.latitud,
    longitud = EXCLUDED.longitud,
    habilitado = EXCLUDED.habilitado,
    orden = EXCLUDED.orden,
    updated_at = CURRENT_TIMESTAMP;
