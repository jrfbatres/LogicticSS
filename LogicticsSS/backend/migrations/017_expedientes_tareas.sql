-- 017_expedientes_tareas.sql

-- ========================================================
-- CATÁLOGOS
-- ========================================================

CREATE TABLE ssl_cat_tipo_documento (
    id SERIAL PRIMARY KEY,
    codigo VARCHAR(50) UNIQUE NOT NULL,
    nombre VARCHAR(100) NOT NULL,
    descripcion TEXT,
    esquema_json JSONB, -- Para validar la estructura del JSON en el futuro
    activo BOOLEAN DEFAULT TRUE,
    fecha_creacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Insertar tipos de documentos base
INSERT INTO ssl_cat_tipo_documento (codigo, nombre, descripcion) VALUES
('DUI', 'Documento Único de Identidad', 'DUI salvadoreño'),
('NIT', 'Número de Identificación Tributaria', 'NIT salvadoreño'),
('PASAPORTE', 'Pasaporte', 'Pasaporte'),
('TITULO_VEHICULO', 'Título de vehículo', 'Título de propiedad del vehículo (EEUU)'),
('BILL_OF_LADING', 'Bill of Lading', 'Conocimiento de embarque (B/L)'),
('FACTURA', 'Factura Comercial', 'Factura de compra'),
('PODER', 'Poder Legal', 'Poder especial o general'),
('TARJETA_CIRCULACION', 'Tarjeta de circulación', 'Tarjeta de circulación de vehículo');

CREATE TABLE ssl_cat_tipo_expediente (
    id SERIAL PRIMARY KEY,
    codigo VARCHAR(50) UNIQUE NOT NULL,
    nombre VARCHAR(100) NOT NULL,
    descripcion TEXT,
    activo BOOLEAN DEFAULT TRUE,
    fecha_creacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

INSERT INTO ssl_cat_tipo_expediente (codigo, nombre) VALUES
('IMPORTACION_VEHICULO', 'Importación de Vehículo'),
('MENAJE_CASA', 'Menaje de Casa'),
('PODER_ESPECIAL', 'Poder Especial'),
('TRAMITE_GENERAL', 'Trámite General');

-- ========================================================
-- EXPEDIENTES
-- ========================================================

CREATE TABLE ssl_expedientes (
    id SERIAL PRIMARY KEY,
    numero_expediente VARCHAR(50) UNIQUE NOT NULL,
    cliente_id INTEGER, -- FK opcional si se vincula a clientes (asumiendo tabla actual de clientes)
    tipo_expediente_id INTEGER REFERENCES ssl_cat_tipo_expediente(id),
    descripcion TEXT,
    estado VARCHAR(50) DEFAULT 'ABIERTO', -- ABIERTO, CERRADO, PAUSADO, CANCELADO
    fecha_apertura TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    fecha_cierre TIMESTAMP,
    observaciones TEXT,
    creado_por INTEGER,
    fecha_creacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    fecha_modificacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Tabla para los documentos solicitados/entregados dentro de un expediente
CREATE TABLE ssl_expediente_documentos (
    id SERIAL PRIMARY KEY,
    expediente_id INTEGER NOT NULL REFERENCES ssl_expedientes(id) ON DELETE CASCADE,
    tipo_documento_id INTEGER NOT NULL REFERENCES ssl_cat_tipo_documento(id),
    descripcion TEXT,
    datos_json JSONB, -- Aquí vivirá la info específica (ej. {"numero_dui": "123", "vencimiento": "..."})
    estado VARCHAR(50) DEFAULT 'NO_SOLICITADO', -- NO_SOLICITADO, SOLICITADO, RECIBIDO, VALIDADO, RECHAZADO, VENCIDO
    requerido BOOLEAN DEFAULT TRUE,
    fecha_solicitado TIMESTAMP,
    fecha_recibido TIMESTAMP,
    fecha_validado TIMESTAMP,
    fecha_vencimiento DATE,
    observaciones TEXT,
    creado_por INTEGER,
    fecha_creacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    fecha_modificacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ========================================================
-- ARCHIVOS (Imágenes / PDFs)
-- ========================================================
-- Representa los archivos físicos (webp, pdf) subidos al disco y vinculados a un documento.
CREATE TABLE ssl_documento_archivos (
    id SERIAL PRIMARY KEY,
    expediente_documento_id INTEGER NOT NULL REFERENCES ssl_expediente_documentos(id) ON DELETE CASCADE,
    nombre_original VARCHAR(255) NOT NULL,
    nombre_archivo VARCHAR(255) NOT NULL, -- UUID.webp
    ruta_archivo VARCHAR(500) NOT NULL, -- Ruta relativa al STORAGE_PATH
    ruta_thumbnail VARCHAR(500),
    mime_type VARCHAR(100),
    extension VARCHAR(10),
    tamano_bytes BIGINT,
    ancho INTEGER,
    alto INTEGER,
    hash_archivo VARCHAR(255),
    orden INTEGER DEFAULT 0,
    activo BOOLEAN DEFAULT TRUE, -- Baja lógica
    fecha_creacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ========================================================
-- TAREAS GENÉRICAS
-- ========================================================

CREATE TABLE ssl_tareas (
    id SERIAL PRIMARY KEY,
    titulo VARCHAR(255) NOT NULL,
    descripcion TEXT,
    cliente_id INTEGER, -- FK opcional
    expediente_id INTEGER REFERENCES ssl_expedientes(id) ON DELETE CASCADE, -- FK opcional
    vehiculo_id VARCHAR(100), -- Opcional, puede ser texto libre o FK dependiendo de cómo manejen vehículos
    asignado_a INTEGER,
    creado_por INTEGER,
    categoria VARCHAR(100), -- Opcional
    tipo_tarea VARCHAR(100), -- Opcional
    fecha_creacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    fecha_inicio TIMESTAMP,
    fecha_limite TIMESTAMP,
    fecha_completada TIMESTAMP,
    prioridad VARCHAR(50) DEFAULT 'NORMAL', -- BAJA, NORMAL, ALTA, URGENTE
    estado VARCHAR(50) DEFAULT 'PENDIENTE', -- PENDIENTE, EN_PROCESO, COMPLETADA, CANCELADA
    porcentaje_avance INTEGER DEFAULT 0,
    recordatorio TIMESTAMP,
    recurrente BOOLEAN DEFAULT FALSE,
    regla_recurrencia VARCHAR(255),
    datos_json JSONB,
    activo BOOLEAN DEFAULT TRUE
);

-- ========================================================
-- TIMELINE (Historial de Eventos del Expediente)
-- ========================================================

CREATE TABLE ssl_evento_expediente (
    id SERIAL PRIMARY KEY,
    expediente_id INTEGER NOT NULL REFERENCES ssl_expedientes(id) ON DELETE CASCADE,
    tipo_evento VARCHAR(100) NOT NULL, -- Ej: EXPEDIENTE_CREADO, DOCUMENTO_RECIBIDO, ESTADO_CAMBIADO, TAREA_COMPLETADA
    descripcion TEXT,
    detalles_json JSONB,
    creado_por INTEGER,
    fecha_creacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
