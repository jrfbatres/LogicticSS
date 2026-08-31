SET search_path TO "LogicticSS";

-- 1. API_SERVICIOS (Contrato Funcional)
CREATE TABLE "API_SERVICIOS" (
    id SERIAL PRIMARY KEY,
    codigo VARCHAR(50) UNIQUE NOT NULL,
    nombre VARCHAR(100) NOT NULL,
    descripcion TEXT,
    tipo VARCHAR(50),
    version VARCHAR(20) DEFAULT '1.0',
    activa BOOLEAN DEFAULT true,
    fecha_creacion TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    fecha_modificacion TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 2. API_AUTENTICACION_PROVEEDOR (Tabla de Credenciales / Autenticación)
CREATE TABLE "API_AUTENTICACION_PROVEEDOR" (
    id SERIAL PRIMARY KEY,
    proveedor_id INTEGER REFERENCES "SSL_CAT_CARRIERS"(id),
    tipo_autenticacion VARCHAR(50) NOT NULL, -- API_KEY, OAUTH2, BASIC, BEARER
    url_auth VARCHAR(255),
    configuracion JSONB, -- Ej. {"client_id": "env:CLIENT_ID", "client_secret": "env:SECRET"}
    token_path VARCHAR(100), -- Dónde encontrar el token en la respuesta de auth
    expiration_path VARCHAR(100),
    activo BOOLEAN DEFAULT true,
    fecha_creacion TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    fecha_modificacion TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (proveedor_id)
);

-- 3. API_SERVICIO_PROVEEDOR (Implementaciones)
CREATE TABLE "API_SERVICIO_PROVEEDOR" (
    id SERIAL PRIMARY KEY,
    api_servicio_id INTEGER REFERENCES "API_SERVICIOS"(id) NOT NULL,
    proveedor_id INTEGER REFERENCES "SSL_CAT_CARRIERS"(id) NOT NULL,
    codigo_proveedor VARCHAR(50),
    nombre VARCHAR(100),
    endpoint VARCHAR(255),
    metodo_http VARCHAR(10) DEFAULT 'GET',
    version_api VARCHAR(20),
    activa BOOLEAN DEFAULT true,
    estado VARCHAR(50) DEFAULT 'ACTIVA', -- ACTIVA, INACTIVA, DESCONTINUADA
    fecha_inicio TIMESTAMP WITH TIME ZONE,
    fecha_fin TIMESTAMP WITH TIME ZONE,
    configuracion JSONB,
    fecha_creacion TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    fecha_modificacion TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (api_servicio_id, proveedor_id)
);

-- 4. API_PARAMETROS_ENTRADA (JSON de Entrada Estándar)
CREATE TABLE "API_PARAMETROS_ENTRADA" (
    id SERIAL PRIMARY KEY,
    api_servicio_id INTEGER REFERENCES "API_SERVICIOS"(id) NOT NULL,
    nombre VARCHAR(100) NOT NULL,
    codigo VARCHAR(100) NOT NULL,
    tipo_dato VARCHAR(50) NOT NULL, -- STRING, INTEGER, DECIMAL, BOOLEAN, DATE, OBJECT, ARRAY
    obligatorio BOOLEAN DEFAULT false,
    descripcion TEXT,
    valor_default VARCHAR(255),
    longitud INTEGER,
    formato VARCHAR(100),
    orden INTEGER DEFAULT 0,
    padre_id INTEGER REFERENCES "API_PARAMETROS_ENTRADA"(id),
    nivel INTEGER DEFAULT 0,
    es_array BOOLEAN DEFAULT false,
    ruta_json VARCHAR(255) NOT NULL,
    activo BOOLEAN DEFAULT true
);

-- 5. API_PARAMETROS_SALIDA (JSON de Salida Estándar)
CREATE TABLE "API_PARAMETROS_SALIDA" (
    id SERIAL PRIMARY KEY,
    api_servicio_id INTEGER REFERENCES "API_SERVICIOS"(id) NOT NULL,
    nombre VARCHAR(100) NOT NULL,
    codigo VARCHAR(100) NOT NULL,
    tipo_dato VARCHAR(50) NOT NULL,
    descripcion TEXT,
    ruta_json VARCHAR(255) NOT NULL,
    orden INTEGER DEFAULT 0,
    padre_id INTEGER REFERENCES "API_PARAMETROS_SALIDA"(id),
    nivel INTEGER DEFAULT 0,
    es_array BOOLEAN DEFAULT false,
    activo BOOLEAN DEFAULT true
);

-- 6. API_MAPEO_ENTRADA (Transformación Estándar -> Proveedor)
CREATE TABLE "API_MAPEO_ENTRADA" (
    id SERIAL PRIMARY KEY,
    api_servicio_id INTEGER REFERENCES "API_SERVICIOS"(id) NOT NULL,
    servicio_proveedor_id INTEGER REFERENCES "API_SERVICIO_PROVEEDOR"(id) NOT NULL,
    parametro_estandar_id INTEGER REFERENCES "API_PARAMETROS_ENTRADA"(id),
    parametro_proveedor VARCHAR(100) NOT NULL,
    ruta_origen VARCHAR(255),
    ruta_destino VARCHAR(255) NOT NULL,
    tipo_transformacion VARCHAR(50) DEFAULT 'COPY', -- COPY, RENAME, CONSTANT, FORMAT_DATE, etc.
    configuracion_transformacion JSONB,
    valor_default VARCHAR(255),
    activo BOOLEAN DEFAULT true
);

-- 7. API_MAPEO_SALIDA (Transformación Proveedor -> Estándar)
CREATE TABLE "API_MAPEO_SALIDA" (
    id SERIAL PRIMARY KEY,
    api_servicio_id INTEGER REFERENCES "API_SERVICIOS"(id) NOT NULL,
    servicio_proveedor_id INTEGER REFERENCES "API_SERVICIO_PROVEEDOR"(id) NOT NULL,
    parametro_estandar_id INTEGER REFERENCES "API_PARAMETROS_SALIDA"(id),
    parametro_proveedor VARCHAR(100) NOT NULL,
    ruta_origen VARCHAR(255) NOT NULL,
    ruta_destino VARCHAR(255),
    tipo_transformacion VARCHAR(50) DEFAULT 'COPY',
    configuracion_transformacion JSONB,
    activo BOOLEAN DEFAULT true
);

-- 8. API_PROVEEDOR_HEADERS (Headers dinámicos)
CREATE TABLE "API_PROVEEDOR_HEADERS" (
    id SERIAL PRIMARY KEY,
    servicio_proveedor_id INTEGER REFERENCES "API_SERVICIO_PROVEEDOR"(id) NOT NULL,
    nombre_header VARCHAR(100) NOT NULL,
    valor VARCHAR(255),
    origen VARCHAR(50) DEFAULT 'CONSTANT', -- CONSTANT, ENV, TOKEN, REQUEST
    activo BOOLEAN DEFAULT true
);
