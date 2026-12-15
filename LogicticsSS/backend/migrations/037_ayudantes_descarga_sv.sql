-- Migración 037: Costo por ayudante de descarga en El Salvador (4 en 40', 2 en 20'/10')

INSERT INTO "LogicticSS".config_cargos_cotizacion (clave, categoria, descripcion, monto_usd)
VALUES
  ('ayudante_descarga_sv_usd', 'TRANSPORTE', 'Costo por ayudante de descarga en El Salvador (USD c/u)', 25.00)
ON CONFLICT (clave) DO NOTHING;
