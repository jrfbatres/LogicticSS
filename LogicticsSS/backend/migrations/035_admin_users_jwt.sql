-- Migración 035: Tabla de usuarios administradores para autenticación JWT
-- + Claves adicionales en config_cargos_cotizacion (BL Contenedor y Servicio Vehículo GT)

CREATE TABLE IF NOT EXISTS "LogicticSS".usuarios_admin (
  id             SERIAL PRIMARY KEY,
  username       VARCHAR(80) UNIQUE NOT NULL,
  nombre         VARCHAR(150) NOT NULL,
  rol            VARCHAR(40) NOT NULL DEFAULT 'ADMIN',
  password_hash  TEXT NOT NULL,
  activo         BOOLEAN NOT NULL DEFAULT TRUE,
  ultimo_login   TIMESTAMP WITHOUT TIME ZONE,
  creado_en      TIMESTAMP WITHOUT TIME ZONE NOT NULL DEFAULT NOW(),
  actualizado_en TIMESTAMP WITHOUT TIME ZONE NOT NULL DEFAULT NOW()
);

-- Asegurar claves nuevas editables desde Configuración
INSERT INTO "LogicticSS".config_cargos_cotizacion (clave, categoria, descripcion, monto_usd)
VALUES
  ('cargo_bl_contenedor', 'TRANSPORTE', 'Cargo de BL para Contenedores', 40.00),
  ('servicio_vehiculo_guatemala', 'SERVICIOS', 'Servicios profesionales por vehículo (Guatemala)', 250.00),
  ('margen_flete_maritimo_pct', 'TRANSPORTE', 'Porcentaje de margen sobre flete marítimo (%)', 0.00),
  ('ganancia_vehiculo_pct', 'SERVICIOS', 'Porcentaje de ganancia sobre total (%) para vehículos y contenedor con menaje', 25.00)
ON CONFLICT (clave) DO NOTHING;

UPDATE "LogicticSS".config_cargos_cotizacion
SET monto_usd = 850.00,
    descripcion = 'Tope máximo de ganancia — 2 Vehículos (El Salvador)',
    updated_at = CURRENT_TIMESTAMP
WHERE clave = 'servicio_dos_vehiculos' AND monto_usd = 900.00;
