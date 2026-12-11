-- Migración 033: Tarifas de vehículos Port to Port hacia Ciudad de Guatemala (GT)
-- Orígenes: Delaware (yarda_id=1), Florida / Port Everglades (yarda_id=2), Texas / Houston (yarda_id=3)
-- Valores expresados en USD (costos del proveedor; el margen comercial se aplica en el motor de cotización).
-- Idempotente: ON CONFLICT (yarda_id, pais_destino_codigo, categoria_codigo) DO UPDATE.

INSERT INTO "LogicticSS".tarifas_yarda_vehiculo
  (yarda_id, pais_destino_codigo, categoria_codigo, categoria_nombre, descripcion, largo_max_pies, alto_max_pies, precio_usd, habilitado, orden)
VALUES
  -- =========================================================
  -- YARDA 1: DELAWARE (Wilmington, DE) -> Ciudad de Guatemala (GT)
  -- ETD 19 de agosto de 2026
  -- =========================================================
  (1, 'GT', 'pequenos',           'Sedán pequeño hasta 15''',        'Sedán pequeño hasta 15'' (ETD 19-ago-2026)',                      15.00, 5.00, 1475.00, TRUE, 1),
  (1, 'GT', 'pequenos_2',         'Pequeño (15''1" a 15''6")',       'Pequeño | 15''1" a 15''6" (ETD 19-ago-2026)',                     15.50, 5.25, 1475.00, TRUE, 2),
  (1, 'GT', 'medianos',           'Mediano (15''7" a 16''6")',       'Mediano | 15''7" a 16''6" (ETD 19-ago-2026)',                     16.50, 5.50, 1625.00, TRUE, 3),
  (1, 'GT', 'grandes',            'Mediano I (16''7" a 17'')',       'Mediano I | 16''7" a 17'' (ETD 19-ago-2026)',                     17.00, NULL, 1745.00, TRUE, 4),
  (1, 'GT', 'extragrandes',       'Grande (17''1" a 17''11")',       'Grande | 17''1" a 17''11" (ETD 19-ago-2026)',                     17.92, NULL, 2045.00, TRUE, 5),
  (1, 'GT', 'extragrandes_1',     'Extragrande (18'' a 19''11")',    'Extragrande | 18'' a 19''11" (ETD 19-ago-2026)',                  19.92, NULL, 2245.00, TRUE, 6),
  (1, 'GT', 'sobredimensionados', 'Sobredimensionado (20''-21''11")','Sobredimensionado | 20'' a 21''11" (ETD 19-ago-2026)',           21.92, NULL, 2345.00, TRUE, 7),
  (1, 'GT', 'moto_piso_7',        'Moto sobre piso hasta 7''',       'Moto sobre piso hasta 7 pies (excluye Harley, jet skis y ATV)',    7.00, NULL, 1200.00, TRUE, 8),
  (1, 'GT', 'moto_piso_7_up',     'Moto sobre piso desde 7''1"',     'Moto sobre piso desde 7''1"',                                      NULL, NULL, 1295.00, TRUE, 9),
  (1, 'GT', 'moto_pickup',        'Motocicleta sobre pickup',        'Motocicleta sobre pickup',                                         NULL, NULL,  795.00, TRUE, 10),
  (1, 'GT', 'carga_repuestos',    'Carga dentro del vehículo',       'Carga dentro del vehículo',                                        NULL, NULL,  395.00, TRUE, 11),
  (1, 'GT', 'cuatrimoto_7',       'Cuatrimoto hasta 7''',            'Cuatrimoto / ATV hasta 7 pies',                                    7.00, NULL, 1025.00, TRUE, 12),
  (1, 'GT', 'cuatrimoto_7_10',    'Cuatrimoto 7''1" a 10''',         'Cuatrimoto / ATV después de 7 pies hasta 10 pies',                10.00, NULL, 1175.00, TRUE, 13),
  (1, 'GT', 'cuatrimoto_10_up',   'Cuatrimoto > 10'' (auto)',        'Cuatrimoto / ATV más de 10 pies (se considera auto)',              NULL, NULL, 1445.00, TRUE, 14),

  -- =========================================================
  -- YARDA 2: FLORIDA / MIAMI (Port Everglades, FL) -> Ciudad de Guatemala (GT)
  -- ETD 7 de agosto de 2026
  -- =========================================================
  (2, 'GT', 'pequenos',           'Sedán hasta 15''',                'Sedán hasta 15 pies (Port Everglades, ETD 7-ago-2026)',           15.00, 5.00, 1395.00, TRUE, 1),
  (2, 'GT', 'pequenos_2',         'SUV hasta 15''',                  'SUV hasta 15 pies / Sedán Excep. hasta 16 pies ($1,460)',         15.00, 5.25, 1460.00, TRUE, 2),
  (2, 'GT', 'medianos',           'SUV Excep. / Pickup 16''',        'SUV Excep. hasta 16 pies / Pickup sencillo hasta 16 pies',        16.00, 5.50, 1510.00, TRUE, 3),
  (2, 'GT', 'grandes',            'Pickup XCab / Minivan 17''',      'Pickup XCab / minivan hasta 17 pies',                             17.00, NULL, 1550.00, TRUE, 4),
  (2, 'GT', 'extragrandes',       'Pickup XCab / Doble Cabina 18''', 'Pickup XCab / doble cabina de 18 pies',                           18.00, NULL, 1795.00, TRUE, 5),
  (2, 'GT', 'extragrandes_1',     'Pickup Full Size 20''',           'Pickup Full Size de 20 pies',                                     20.00, NULL, 2095.00, TRUE, 6),
  (2, 'GT', 'sobredimensionados', 'Sobredimensionado hasta 21''',    'Vehículo sobredimensionado hasta 21 pies',                        21.00, NULL, 2295.00, TRUE, 7),
  (2, 'GT', 'moto_piso_7',        'Moto sobre piso hasta 7''',       'Moto sobre piso hasta 7 pies',                                     7.00, NULL, 1125.00, TRUE, 8),
  (2, 'GT', 'moto_piso_7_up',     'Moto sobre piso desde 7''1"',     'Moto sobre piso desde 7''1"',                                      NULL, NULL, 1295.00, TRUE, 9),
  (2, 'GT', 'moto_pickup',        'Moto en pickup',                  'Moto en pickup',                                                   NULL, NULL,  695.00, TRUE, 10),
  (2, 'GT', 'carga_repuestos',    'Carga dentro del vehículo',       'Carga dentro del vehículo',                                        NULL, NULL,  500.00, TRUE, 11),
  (2, 'GT', 'cuatrimoto_7',       'Cuatrimoto hasta 7''',            'Cuatrimoto / ATV hasta 7 pies',                                    7.00, NULL, 1025.00, TRUE, 12),
  (2, 'GT', 'cuatrimoto_7_10',    'Cuatrimoto 7''1" a 10''',         'Cuatrimoto / ATV después de 7 pies hasta 10 pies',                10.00, NULL, 1175.00, TRUE, 13),
  (2, 'GT', 'cuatrimoto_10_up',   'Cuatrimoto > 10'' (auto)',        'Cuatrimoto / ATV más de 10 pies (se considera auto)',              NULL, NULL, 1445.00, TRUE, 14),

  -- =========================================================
  -- YARDA 3: TEXAS (Houston, TX) -> Ciudad de Guatemala (GT)
  -- =========================================================
  (3, 'GT', 'pequenos',           'Sedán hasta 15''',                'Sedan Hasta 15''',                                                15.00, 5.00, 1290.00, TRUE, 1),
  (3, 'GT', 'pequenos_2',         'SUV hasta 15''',                  'SUV Hasta 15'' / Sedan Excep. Hasta 16'' ($1,385)',               15.00, 5.25, 1385.00, TRUE, 2),
  (3, 'GT', 'medianos',           'SUV Excep. / Pickup 16''',        'SUV Excep. Hasta 16'' / Pickup Sencillo Hasta 16''',              16.00, 5.50, 1450.00, TRUE, 3),
  (3, 'GT', 'grandes',            'PickUp Xcab / Mini Van 17''',     'PickUp Xcab/Mini Van Hasta 17''',                                 17.00, NULL, 1630.00, TRUE, 4),
  (3, 'GT', 'extragrandes',       '17''4" a 18''5"',                 '17''4" Hasta 18''5" (17''1" Hasta 17''3": $1,750)',               18.42, NULL, 1850.00, TRUE, 5),
  (3, 'GT', 'extragrandes_1',     '18''6" a 18''11"',                '18''6" a 18''11"',                                                18.92, NULL, 2000.00, TRUE, 6),
  (3, 'GT', 'sobredimensionados', 'Sobredimensionados 19''-21''',    'Sobredimensionados 19'' Hasta 21''',                              21.00, NULL, 2150.00, TRUE, 7),
  (3, 'GT', 'moto_piso_7',        'Moto en piso hasta 7''00"',       'Moto en Piso Hasta 7''00"',                                        7.00, NULL,  935.00, TRUE, 8),
  (3, 'GT', 'moto_piso_7_up',     'Moto en piso desde 7''1"+',       'Moto en Piso Desde 7''1" and Up',                                  NULL, NULL, 1290.00, TRUE, 9),
  (3, 'GT', 'moto_pickup',        'Moto en PickUp',                  'Moto en PickUp',                                                   NULL, NULL,  820.00, TRUE, 10),
  (3, 'GT', 'carga_repuestos',    'Carga dentro de vehículos',       'Carga Dentro de Vehículos',                                        NULL, NULL,  790.00, TRUE, 11),
  (3, 'GT', 'cuatrimoto_7',       'Cuatrimoto hasta 7''',            'Cuatrimoto / ATV hasta 7 pies',                                    7.00, NULL, 1025.00, TRUE, 12),
  (3, 'GT', 'cuatrimoto_7_10',    'Cuatrimoto 7''1" a 10''',         'Cuatrimoto / ATV después de 7 pies hasta 10 pies',                10.00, NULL, 1175.00, TRUE, 13),
  (3, 'GT', 'cuatrimoto_10_up',   'Cuatrimoto > 10'' (auto)',        'Cuatrimoto / ATV más de 10 pies (se considera auto)',              NULL, NULL, 1445.00, TRUE, 14)
ON CONFLICT (yarda_id, pais_destino_codigo, categoria_codigo)
DO UPDATE SET
  categoria_nombre = EXCLUDED.categoria_nombre,
  descripcion      = EXCLUDED.descripcion,
  largo_max_pies   = EXCLUDED.largo_max_pies,
  alto_max_pies    = EXCLUDED.alto_max_pies,
  precio_usd       = EXCLUDED.precio_usd,
  habilitado       = EXCLUDED.habilitado,
  orden            = EXCLUDED.orden,
  updated_at       = NOW();
