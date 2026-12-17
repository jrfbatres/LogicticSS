-- Migración 041: Tarifas homologadas de vehículos para MAVERICK hacia El Salvador (SV)
-- Yardas MAVERICK: New Castle (DE), Houston (TX), Fort Lauderdale (FL), Gardena (CA)
-- Nota MAVERICK: Silverado y Colorado enviar a cotización; carga máx. 15 bultos ($350).

DO $$
DECLARE
  v_prov_id INTEGER;
  v_de_id   INTEGER;
  v_tx_id   INTEGER;
  v_fl_id   INTEGER;
  v_ca_id   INTEGER;
BEGIN
  SELECT id INTO v_prov_id FROM "LogicticSS".proveedores_contenedores WHERE UPPER(TRIM(nombre)) = 'MAVERICK' LIMIT 1;
  IF v_prov_id IS NULL THEN
    RAISE EXCEPTION 'Proveedor MAVERICK no encontrado. Ejecute primero la migración 040.';
  END IF;

  SELECT id INTO v_de_id FROM "LogicticSS".yardas_contenedores WHERE proveedor_id = v_prov_id AND codigo_estado = 'DE' LIMIT 1;
  SELECT id INTO v_tx_id FROM "LogicticSS".yardas_contenedores WHERE proveedor_id = v_prov_id AND codigo_estado = 'TX' LIMIT 1;
  SELECT id INTO v_fl_id FROM "LogicticSS".yardas_contenedores WHERE proveedor_id = v_prov_id AND codigo_estado = 'FL' LIMIT 1;
  SELECT id INTO v_ca_id FROM "LogicticSS".yardas_contenedores WHERE proveedor_id = v_prov_id AND codigo_estado = 'CA' LIMIT 1;

  INSERT INTO "LogicticSS".tarifas_yarda_vehiculo
    (yarda_id, pais_destino_codigo, categoria_codigo, categoria_nombre, descripcion, largo_max_pies, alto_max_pies, precio_usd, habilitado, orden)
  VALUES
    -- FLORIDA (Fort Lauderdale, FL)
    (v_fl_id, 'SV', 'pequenos',           'Pequeños (Sedán)',             'MAVERICK Sedán — Florida',                          15.00, 5.00, 1250.00, TRUE, 1),
    (v_fl_id, 'SV', 'pequenos_2',         'Pequeños II (Especial)',       'MAVERICK Especial — Florida',                       15.00, 5.25, 1350.00, TRUE, 2),
    (v_fl_id, 'SV', 'medianos',           'Medianos (Mediano)',           'MAVERICK Mediano — Florida',                        16.00, 5.50, 1450.00, TRUE, 3),
    (v_fl_id, 'SV', 'grandes',            'Grandes (Grande)',             'MAVERICK Grande — Florida',                         16.92, NULL, 1950.00, TRUE, 4),
    (v_fl_id, 'SV', 'extragrandes',       'Extragrandes',                 'MAVERICK Vehículo Extra Grande — Florida',          17.92, NULL, 1950.00, TRUE, 5),
    (v_fl_id, 'SV', 'extragrandes_1',     'Extragrandes I',               'MAVERICK Vehículo Extra Grande — Florida',          18.92, NULL, 1950.00, TRUE, 6),
    (v_fl_id, 'SV', 'sobredimensionados', 'Sobredimensionados',           'MAVERICK Vehículo Extra Grande — Florida',          21.92, NULL, 1950.00, TRUE, 7),
    (v_fl_id, 'SV', 'carga_repuestos',    'Carga dentro del vehículo',    'MAVERICK Carga (máximo 15 bultos; >15 cotizar)',    NULL,  NULL,  350.00, TRUE, 11),

    -- DELAWARE (New Castle, DE)
    (v_de_id, 'SV', 'pequenos',           'Pequeños (Sedán)',             'MAVERICK Sedán — Delaware',                         15.00, 5.00, 1350.00, TRUE, 1),
    (v_de_id, 'SV', 'pequenos_2',         'Pequeños II (Especial)',       'MAVERICK Especial — Delaware',                      15.00, 5.25, 1450.00, TRUE, 2),
    (v_de_id, 'SV', 'medianos',           'Medianos (Mediano)',           'MAVERICK Mediano — Delaware',                       16.00, 5.50, 1550.00, TRUE, 3),
    (v_de_id, 'SV', 'grandes',            'Grandes (Grande)',             'MAVERICK Grande — Delaware',                        16.92, NULL, 1950.00, TRUE, 4),
    (v_de_id, 'SV', 'extragrandes',       'Extragrandes',                 'MAVERICK Vehículo Extra Grande — Delaware',         17.92, NULL, 1950.00, TRUE, 5),
    (v_de_id, 'SV', 'extragrandes_1',     'Extragrandes I',               'MAVERICK Vehículo Extra Grande — Delaware',         18.92, NULL, 1950.00, TRUE, 6),
    (v_de_id, 'SV', 'sobredimensionados', 'Sobredimensionados',           'MAVERICK Vehículo Extra Grande — Delaware',         21.92, NULL, 1950.00, TRUE, 7),
    (v_de_id, 'SV', 'carga_repuestos',    'Carga dentro del vehículo',    'MAVERICK Carga (máximo 15 bultos; >15 cotizar)',    NULL,  NULL,  350.00, TRUE, 11),

    -- TEXAS (Houston, TX)
    (v_tx_id, 'SV', 'pequenos',           'Pequeños (Sedán)',             'MAVERICK Sedán — Texas',                            15.00, 5.00, 1350.00, TRUE, 1),
    (v_tx_id, 'SV', 'pequenos_2',         'Pequeños II (Especial)',       'MAVERICK Especial — Texas',                         15.00, 5.25, 1450.00, TRUE, 2),
    (v_tx_id, 'SV', 'medianos',           'Medianos (Mediano)',           'MAVERICK Mediano — Texas',                          16.00, 5.50, 1550.00, TRUE, 3),
    (v_tx_id, 'SV', 'grandes',            'Grandes (Grande)',             'MAVERICK Grande — Texas',                           16.92, NULL, 2000.00, TRUE, 4),
    (v_tx_id, 'SV', 'extragrandes',       'Extragrandes',                 'MAVERICK Vehículo Extra Grande — Texas',            17.92, NULL, 2000.00, TRUE, 5),
    (v_tx_id, 'SV', 'extragrandes_1',     'Extragrandes I',               'MAVERICK Vehículo Extra Grande — Texas',            18.92, NULL, 2000.00, TRUE, 6),
    (v_tx_id, 'SV', 'sobredimensionados', 'Sobredimensionados',           'MAVERICK Vehículo Extra Grande — Texas',            21.92, NULL, 2000.00, TRUE, 7),
    (v_tx_id, 'SV', 'carga_repuestos',    'Carga dentro del vehículo',    'MAVERICK Carga (máximo 15 bultos; >15 cotizar)',    NULL,  NULL,  350.00, TRUE, 11),

    -- CALIFORNIA (Gardena, CA)
    (v_ca_id, 'SV', 'pequenos',           'Pequeños (Sedán)',             'MAVERICK Sedán — California',                       15.00, 5.00, 1450.00, TRUE, 1),
    (v_ca_id, 'SV', 'pequenos_2',         'Pequeños II (Especial)',       'MAVERICK Especial — California',                    15.00, 5.25, 1550.00, TRUE, 2),
    (v_ca_id, 'SV', 'medianos',           'Medianos (Mediano)',           'MAVERICK Mediano — California',                     16.00, 5.50, 1650.00, TRUE, 3),
    (v_ca_id, 'SV', 'grandes',            'Grandes (Grande)',             'MAVERICK Grande — California',                      16.92, NULL, 2150.00, TRUE, 4),
    (v_ca_id, 'SV', 'extragrandes',       'Extragrandes',                 'MAVERICK Vehículo Extra Grande — California',       17.92, NULL, 2150.00, TRUE, 5),
    (v_ca_id, 'SV', 'extragrandes_1',     'Extragrandes I',               'MAVERICK Vehículo Extra Grande — California',       18.92, NULL, 2150.00, TRUE, 6),
    (v_ca_id, 'SV', 'sobredimensionados', 'Sobredimensionados',           'MAVERICK Vehículo Extra Grande — California',       21.92, NULL, 2150.00, TRUE, 7),
    (v_ca_id, 'SV', 'carga_repuestos',    'Carga dentro del vehículo',    'MAVERICK Carga (máximo 15 bultos; >15 cotizar)',    NULL,  NULL,  350.00, TRUE, 11)
  ON CONFLICT (yarda_id, pais_destino_codigo, categoria_codigo)
  DO UPDATE SET
    categoria_nombre = EXCLUDED.categoria_nombre,
    descripcion      = EXCLUDED.descripcion,
    largo_max_pies   = EXCLUDED.largo_max_pies,
    alto_max_pies    = EXCLUDED.alto_max_pies,
    precio_usd       = EXCLUDED.precio_usd,
    habilitado       = EXCLUDED.habilitado,
    orden            = EXCLUDED.orden,
    updated_at       = CURRENT_TIMESTAMP;
END $$;
