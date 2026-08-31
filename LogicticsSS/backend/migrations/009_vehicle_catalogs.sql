SET search_path TO "LogicticSS";

-- 7. CATÁLOGOS DE VEHÍCULOS (API de terceros / CarAPI)
CREATE TABLE IF NOT EXISTS "SSL_CAT_VEHICLE_MAKES" (
    id SERIAL PRIMARY KEY,
    make_id VARCHAR(100) UNIQUE NOT NULL, -- ID original de CarAPI
    name VARCHAR(100) NOT NULL,
    active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS "SSL_CAT_VEHICLE_MODELS" (
    id SERIAL PRIMARY KEY,
    make_id INTEGER REFERENCES "SSL_CAT_VEHICLE_MAKES"(id),
    model_id VARCHAR(100) UNIQUE NOT NULL, -- ID original de CarAPI
    name VARCHAR(150) NOT NULL,
    year INTEGER NOT NULL,
    active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS "SSL_CAT_VEHICLE_TRIMS" (
    id SERIAL PRIMARY KEY,
    model_id INTEGER REFERENCES "SSL_CAT_VEHICLE_MODELS"(id),
    trim_id VARCHAR(100) UNIQUE NOT NULL, -- ID original de CarAPI
    name VARCHAR(150),
    length_m NUMERIC(10,3), -- Convertido de pulgadas a metros
    width_m NUMERIC(10,3),  -- Convertido de pulgadas a metros
    height_m NUMERIC(10,3), -- Convertido de pulgadas a metros
    active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Índices para optimizar las búsquedas
CREATE INDEX IF NOT EXISTS idx_vehicle_makes_name ON "SSL_CAT_VEHICLE_MAKES"(name);
CREATE INDEX IF NOT EXISTS idx_vehicle_models_make_year ON "SSL_CAT_VEHICLE_MODELS"(make_id, year);
CREATE INDEX IF NOT EXISTS idx_vehicle_trims_model ON "SSL_CAT_VEHICLE_TRIMS"(model_id);
