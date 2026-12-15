-- Migración 036: Parámetro configurable de IVA sobre Nuestros Servicios (%)

INSERT INTO "LogicticSS".config_cargos_cotizacion (clave, categoria, descripcion, monto_usd)
VALUES
  ('iva_servicios_pct', 'SERVICIOS', 'IVA sobre Nuestros Servicios (%)', 13.00)
ON CONFLICT (clave) DO NOTHING;
