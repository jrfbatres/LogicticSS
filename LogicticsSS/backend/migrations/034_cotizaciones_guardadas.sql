-- Migración 034: Tabla de cotizaciones guardadas (Contenedores y Vehículos)
-- Almacena datos de contacto del cliente, origen, destino, vehículos/contenedor, totales y desglose completo de costos.

CREATE TABLE IF NOT EXISTS "LogicticSS".cotizaciones_guardadas (
  id                     SERIAL PRIMARY KEY,
  cliente_nombre         VARCHAR(180) NOT NULL,
  cliente_telefono       VARCHAR(60)  NOT NULL,
  tipo_cotizacion        VARCHAR(30)  NOT NULL, -- 'VEHICULO' | 'CONTENEDOR' | 'PALLET'

  -- Origen (USA)
  origen_zip             VARCHAR(20),
  origen_ciudad          VARCHAR(120),
  origen_estado          VARCHAR(80),
  origen_completo        VARCHAR(220),

  -- Yarda / Proveedor cotizado
  proveedor_nombre       VARCHAR(120),
  yarda_nombre           VARCHAR(120),
  yarda_ubicacion        VARCHAR(150),
  distancia_millas       NUMERIC(10, 2),
  duracion_estimada      VARCHAR(80),

  -- Destino
  destino_pais           VARCHAR(120) NOT NULL,
  destino_codigo         VARCHAR(20),
  destino_departamento   VARCHAR(100),
  destino_distrito       VARCHAR(100),
  destino_municipio      VARCHAR(100),
  distancia_aduana_km    NUMERIC(10, 2),

  -- Contenedor / Pallet (si aplica)
  contenedor_tamano      VARCHAR(40),
  cantidad_pallets       INTEGER,
  incluye_vehiculo       BOOLEAN DEFAULT FALSE,

  -- Vehículos cotizados (marca, modelo, año, tipoBase, largo, alto, defensa, etc.)
  vehiculos              JSONB NOT NULL DEFAULT '[]'::jsonb,

  -- Totales y detalle completo de costos
  total_usd              NUMERIC(12, 2),
  total_sin_carga_usd    NUMERIC(12, 2),
  total_con_carga_usd    NUMERIC(12, 2),
  grua_usd               NUMERIC(12, 2) DEFAULT 0,
  margen_maritimo_pct    NUMERIC(6, 2),
  detalle_costos         JSONB NOT NULL DEFAULT '{}'::jsonb,

  creado_en              TIMESTAMP WITHOUT TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_cotizaciones_guardadas_creado_en
  ON "LogicticSS".cotizaciones_guardadas (creado_en DESC);

CREATE INDEX IF NOT EXISTS idx_cotizaciones_guardadas_telefono
  ON "LogicticSS".cotizaciones_guardadas (cliente_telefono);
