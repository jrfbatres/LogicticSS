-- Migración 042: Proveedor BROKER JORGE CHAPIN (Interport California)
-- BL Vehículos: $75.00
-- Yarda Vehículos: 2059 Mt Vernon Ave, Pomona, CA 91768 (destinos SV y GT Puerto Santo Tomás de Castilla; HN deshabilitado por ahora)
-- Yarda Contenedores/Mudanza: 20915 Lamberton Ave, Unit B, Carson, CA 90810 (sin tarifas de contenedor aún)
-- Carga de menaje dentro del vehículo: $200.00 (configurable desde Admin)
-- Recargos opcionales: Camper ($100), Llantas Altas ($100), Estructura de Hierro ($100)

DO $$
DECLARE
  v_prov_id   INTEGER;
  v_pomona_id INTEGER;
  v_carson_id INTEGER;
BEGIN
  SELECT id INTO v_prov_id
  FROM "LogicticSS".proveedores_contenedores
  WHERE UPPER(TRIM(nombre)) = 'BROKER JORGE CHAPIN'
  LIMIT 1;

  IF v_prov_id IS NULL THEN
    INSERT INTO "LogicticSS".proveedores_contenedores (nombre, habilitado, notas, cargo_bl_usd)
    VALUES (
      'BROKER JORGE CHAPIN',
      TRUE,
      'Interport California — Vehículos desde Pomona, CA hacia SV y GT (Puerto Santo Tomás de Castilla); Contenedores/Mudanza en Carson, CA (pendiente tarifas)',
      75.00
    )
    RETURNING id INTO v_prov_id;
  ELSE
    UPDATE "LogicticSS".proveedores_contenedores
    SET cargo_bl_usd = 75.00,
        habilitado = TRUE,
        notas = 'Interport California — Vehículos desde Pomona, CA hacia SV y GT (Puerto Santo Tomás de Castilla); Contenedores/Mudanza en Carson, CA (pendiente tarifas)'
    WHERE id = v_prov_id;
  END IF;

  -- Yarda 1: Pomona, CA (Para carga de Vehículos)
  SELECT id INTO v_pomona_id
  FROM "LogicticSS".yardas_contenedores
  WHERE proveedor_id = v_prov_id AND UPPER(TRIM(ciudad)) = 'POMONA'
  LIMIT 1;

  IF v_pomona_id IS NULL THEN
    INSERT INTO "LogicticSS".yardas_contenedores
      (proveedor_id, nombre, ciudad, estado, codigo_estado, direccion, latitud, longitud, habilitado)
    VALUES
      (v_prov_id, 'Pomona', 'Pomona', 'California', 'CA',
       '2059 Mt Vernon Ave, Pomona, CA 91768', 34.041900, -117.783400, TRUE)
    RETURNING id INTO v_pomona_id;
  END IF;

  -- Yarda 2: Carson, CA (Yarda Interport California — Para carga de Contenedores de Mudanza, pendiente tarifas)
  SELECT id INTO v_carson_id
  FROM "LogicticSS".yardas_contenedores
  WHERE proveedor_id = v_prov_id AND UPPER(TRIM(ciudad)) = 'CARSON'
  LIMIT 1;

  IF v_carson_id IS NULL THEN
    INSERT INTO "LogicticSS".yardas_contenedores
      (proveedor_id, nombre, ciudad, estado, codigo_estado, direccion, latitud, longitud, habilitado)
    VALUES
      (v_prov_id, 'Carson (Interport Mudanza)', 'Carson', 'California', 'CA',
       '20915 Lamberton Ave, Unit B, Carson, CA 90810', 33.840400, -118.215600, TRUE)
    RETURNING id INTO v_carson_id;
  END IF;

  -- Tarifas de Vehículos desde Pomona, CA hacia El Salvador (SV) y Guatemala (GT - Puerto Santo Tomás de Castilla)
  INSERT INTO "LogicticSS".tarifas_yarda_vehiculo
    (yarda_id, pais_destino_codigo, categoria_codigo, categoria_nombre, descripcion, largo_max_pies, alto_max_pies, precio_usd, habilitado, orden)
  VALUES
    -- EL SALVADOR (SV)
    (v_pomona_id, 'SV', 'pequenos',                'Pequeños (A)',                    'Corollas, Elantras, Civics — Pomona, CA',            15.00, 5.00, 1255.00, TRUE, 1),
    (v_pomona_id, 'SV', 'pequenos_2',              'Pequeños II (B)',                 'Honda Accords, Altimas, Acuras, Sonatas — Pomona',   15.00, 5.25, 1550.00, TRUE, 2),
    (v_pomona_id, 'SV', 'medianos',                'Medianos / SUV (C)',              'SUV RAV4, Nissan Rogue, CR-V — Pomona, CA',          16.00, 5.50, 1550.00, TRUE, 3),
    (v_pomona_id, 'SV', 'grandes',                 'Grandes / 4x4 Doble Cabina (D)',  '4x4 doble cabina — Pomona, CA',                      16.92, NULL, 1955.00, TRUE, 4),
    (v_pomona_id, 'SV', 'extragrandes',            'Extragrandes (E)',                'F-150 cabina y media, Tundras — Pomona, CA',         17.92, NULL, 2160.00, TRUE, 5),
    (v_pomona_id, 'SV', 'extragrandes_1',          'Extragrandes I (F)',              'F-150 doble cabina — Pomona, CA',                    18.92, NULL, 2190.00, TRUE, 6),
    (v_pomona_id, 'SV', 'carga_repuestos',         'Carga dentro del vehículo',       'Menaje / carga dentro del vehículo (configurable)',  NULL,  NULL,  200.00, TRUE, 11),
    (v_pomona_id, 'SV', 'extra_camper',            'Recargo: Camper',                 'Vehículo con camper instalado',                      NULL,  NULL,  100.00, TRUE, 12),
    (v_pomona_id, 'SV', 'extra_llantas_altas',     'Recargo: Llantas Altas',          'Vehículo con llantas altas / lift',                  NULL,  NULL,  100.00, TRUE, 13),
    (v_pomona_id, 'SV', 'extra_estructura_hierro', 'Recargo: Estructura de Hierro',   'Vehículo con estructura de hierro / rack',           NULL,  NULL,  100.00, TRUE, 14),

    -- GUATEMALA (GT — Puerto Santo Tomás de Castilla)
    (v_pomona_id, 'GT', 'pequenos',                'Pequeños (A)',                    'Corollas, Elantras, Civics — GT Santo Tomás',        15.00, 5.00, 1255.00, TRUE, 1),
    (v_pomona_id, 'GT', 'pequenos_2',              'Pequeños II (B)',                 'Honda Accords, Altimas, Acuras, Sonatas — GT',       15.00, 5.25, 1550.00, TRUE, 2),
    (v_pomona_id, 'GT', 'medianos',                'Medianos / SUV (C)',              'SUV RAV4, Nissan Rogue, CR-V — GT Santo Tomás',      16.00, 5.50, 1550.00, TRUE, 3),
    (v_pomona_id, 'GT', 'grandes',                 'Grandes / 4x4 Doble Cabina (D)',  '4x4 doble cabina — GT Santo Tomás de Castilla',      16.92, NULL, 1955.00, TRUE, 4),
    (v_pomona_id, 'GT', 'extragrandes',            'Extragrandes (E)',                'F-150 cabina y media, Tundras — GT Santo Tomás',     17.92, NULL, 2160.00, TRUE, 5),
    (v_pomona_id, 'GT', 'extragrandes_1',          'Extragrandes I (F)',              'F-150 doble cabina — GT Santo Tomás de Castilla',    18.92, NULL, 2190.00, TRUE, 6),
    (v_pomona_id, 'GT', 'carga_repuestos',         'Carga dentro del vehículo',       'Menaje / carga dentro del vehículo (configurable)',  NULL,  NULL,  200.00, TRUE, 11),
    (v_pomona_id, 'GT', 'extra_camper',            'Recargo: Camper',                 'Vehículo con camper instalado',                      NULL,  NULL,  100.00, TRUE, 12),
    (v_pomona_id, 'GT', 'extra_llantas_altas',     'Recargo: Llantas Altas',          'Vehículo con llantas altas / lift',                  NULL,  NULL,  100.00, TRUE, 13),
    (v_pomona_id, 'GT', 'extra_estructura_hierro', 'Recargo: Estructura de Hierro',   'Vehículo con estructura de hierro / rack',           NULL,  NULL,  100.00, TRUE, 14)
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

  -- No cotiza sobredimensionados ni Honduras (HN) por ahora
  DELETE FROM "LogicticSS".tarifas_yarda_vehiculo
  WHERE yarda_id = v_pomona_id
    AND (categoria_codigo = 'sobredimensionados' OR pais_destino_codigo = 'HN');
END $$;
