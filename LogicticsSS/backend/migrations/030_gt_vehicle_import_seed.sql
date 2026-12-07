-- ============================================================================
-- Migración 030: Datos Iniciales y Catálogos Normativos - Motor Tributario
--                de Internación de Vehículos en Guatemala
-- Esquema: "LogicticSS"
-- Fundamento legal verificado:
--   - Decreto 27-92 (Ley del IVA): Arts. 10, 13 y 55
--   - Decreto 10-2012 (Ley de Actualización Tributaria, Libro II - IPRIMA):
--     Arts. 108, 112, 113 y 114
--   - Decreto 40-2022 (Ley de Incentivos para la Movilidad Eléctrica)
--   - Arancel Centroamericano de Importación (SAC, Capítulo 87)
--   - Tarifario operativo de referencia (no tasas oficiales)
-- NOTA: No se insertan valores SAT ficticios en gt_sat_iva_values ni en
--       gt_sat_iprima_values; dichos catálogos deben cargarse desde fuentes
--       oficiales de la SAT mediante el importador del motor.
-- ============================================================================

SET search_path TO "LogicticSS";

-- ============================================================================
-- 1. CLASIFICACIONES VEHICULARES (gt_vehicle_categories)
-- ============================================================================
INSERT INTO gt_vehicle_categories
  (code, name, description, default_sac_chapter, matching_criteria, priority, legal_basis, official_source, validation_status)
VALUES
  (
    'ELECTRICO',
    'Vehículo Eléctrico (100% BEV / Hidrógeno)',
    'Vehículos automotores terrestres impulsados exclusivamente por motor eléctrico o hidrógeno.',
    '8703.80',
    '{"fuel_types": ["ELECTRICO", "ELECTRIC", "BEV", "HIDROGENO", "HYDROGEN"]}'::jsonb,
    10,
    'Decreto 10-2012 Art. 114; Decreto 40-2022 (Ley de Incentivos para la Movilidad Eléctrica)',
    'Congreso de la República de Guatemala / SAT / MEM',
    'VALIDATED_OFFICIAL'
  ),
  (
    'HIBRIDO',
    'Vehículo Híbrido (HEV / PHEV)',
    'Vehículos impulsados simultánea o alternativamente por motor de combustión interna y motor eléctrico.',
    '8703.40',
    '{"fuel_types": ["HIBRIDO", "HYBRID", "PHEV", "HEV", "HIBRIDO_ENCHUFABLE"]}'::jsonb,
    15,
    'Decreto 10-2012 Art. 114; Decreto 40-2022 (Ley de Incentivos para la Movilidad Eléctrica)',
    'Congreso de la República de Guatemala / SAT / MEM',
    'VALIDATED_OFFICIAL'
  ),
  (
    'MOTOCICLETA',
    'Motocicleta y Ciclomotor',
    'Motocicletas de cualquier cilindraje, incluidos ciclomotores y motonetas (excluye trimotos y cuatrimotos).',
    '8711',
    '{"vehicle_types": ["MOTOCICLETA", "MOTO", "MOTORCYCLE", "CICLOMOTOR", "SCOOTER"]}'::jsonb,
    20,
    'Decreto 10-2012, Libro II, Artículo 114 (10%)',
    'Congreso de la República de Guatemala / SAT',
    'VALIDATED_OFFICIAL'
  ),
  (
    'CUATRIMOTO',
    'Cuatrimoto / Cuadriciclo (ATV)',
    'Vehículos todoterreno de cuatro ruedas tipo cuadriciclo o cuatrimoto.',
    '8703.21',
    '{"vehicle_types": ["CUATRIMOTO", "CUADRICICLO", "ATV", "QUAD"]}'::jsonb,
    25,
    'Decreto 10-2012, Libro II, Artículo 114 (20%)',
    'Congreso de la República de Guatemala / SAT',
    'VALIDATED_OFFICIAL'
  ),
  (
    'TRIMOTO',
    'Trimoto / Tricimoto',
    'Vehículos motorizados de tres ruedas tipo tricimoto o trimoto.',
    '8703.21',
    '{"vehicle_types": ["TRIMOTO", "TRICIMOTO", "TRIKE", "TUKTUK"]}'::jsonb,
    26,
    'Decreto 10-2012, Libro II, Artículo 114 (20%)',
    'Congreso de la República de Guatemala / SAT',
    'VALIDATED_OFFICIAL'
  ),
  (
    'TRACTOR_CABEZAL',
    'Tractor / Cabezal de Carretera',
    'Tractores, incluidos los tractores (cabezales) de carretera para semirremolques.',
    '8701',
    '{"vehicle_types": ["TRACTOR", "CABEZAL", "TRACTOCAMION", "SEMI_TRUCK"]}'::jsonb,
    30,
    'Decreto 10-2012, Libro II, Artículo 114 (5%)',
    'Congreso de la República de Guatemala / SAT',
    'VALIDATED_OFFICIAL'
  ),
  (
    'VEHICULO_CISTERNA_FRIGORIFICO_BASURA',
    'Cisterna, Frigorífico o Recolector de Basura',
    'Vehículos automotores cisterna, frigoríficos y recolectores de basura.',
    '8704',
    '{"vehicle_types": ["CISTERNA", "FRIGORIFICO", "RECOLECTOR_BASURA", "TANKER", "REFRIGERATED_TRUCK"]}'::jsonb,
    35,
    'Decreto 10-2012, Libro II, Artículo 114 (10%)',
    'Congreso de la República de Guatemala / SAT',
    'VALIDATED_OFFICIAL'
  ),
  (
    'CAMION_CARGA_PESADA',
    'Camión de Carga (> 2.5 toneladas)',
    'Vehículos automóviles para transporte de mercancías con carga máxima superior a 2.5 toneladas.',
    '8704',
    '{"vehicle_types": ["CAMION", "TRUCK", "FURGON", "PANEL_CARGA"], "load_capacity_tons_gt": 2.5}'::jsonb,
    40,
    'Decreto 10-2012, Libro II, Artículo 114 (5%)',
    'Congreso de la República de Guatemala / SAT',
    'VALIDATED_OFFICIAL'
  ),
  (
    'PICKUP_CARGA_LIVIANA',
    'Pick-up / Carga Liviana (<= 2.5 toneladas)',
    'Vehículos automóviles tipo pick-up o transporte de mercancías con capacidad de carga máxima igual o inferior a 2.5 toneladas.',
    '8704',
    '{"vehicle_types": ["PICKUP", "PICK-UP", "PICK UP", "CAMIONETA_CARGA", "PANEL_LIVIANO"], "load_capacity_tons_lte": 2.5}'::jsonb,
    45,
    'Decreto 10-2012, Libro II, Artículo 114 (5%)',
    'Congreso de la República de Guatemala / SAT',
    'VALIDATED_OFFICIAL'
  ),
  (
    'AUTOBUS_10_MAS',
    'Autobús / Microbús (10 o más pasajeros)',
    'Vehículos automóviles concebidos para el transporte de diez o más personas, incluido el conductor.',
    '8702',
    '{"vehicle_types": ["AUTOBUS", "BUS", "MICROBUS", "COASTER", "VAN_PASAJEROS"], "passengers_min": 10}'::jsonb,
    50,
    'Decreto 10-2012, Libro II, Artículo 114 (5%)',
    'Congreso de la República de Guatemala / SAT',
    'VALIDATED_OFFICIAL'
  ),
  (
    'VEHICULO_ESPECIAL',
    'Vehículo de Uso Especial (Grúa, Taller, Mixer, Fúnebre, Golf)',
    'Vehículos para usos especiales (grúas, talleres móviles, hormigoneras/mixers, carros fúnebres, carros de golf).',
    '8705',
    '{"vehicle_types": ["ESPECIAL", "GRUA", "TALLER_MOVIL", "MIXER", "HORMIGONERA", "FUNEBRE", "GOLF", "COMPETENCIA"]}'::jsonb,
    55,
    'Decreto 10-2012, Libro II, Artículo 114 (20%)',
    'Congreso de la República de Guatemala / SAT',
    'VALIDATED_OFFICIAL'
  ),
  (
    'VEHICULO_4X4_DOBLE_RANGO',
    'Vehículo 4x4 con Caja de Transferencia de Dos Rangos',
    'Vehículos con tracción en las cuatro ruedas (4x4) equipados con caja de transferencia de dos rangos (alto y bajo / 4H-4L).',
    '8703',
    '{"traction": ["4X4", "4WD"], "two_range_transfer_case": true}'::jsonb,
    60,
    'Decreto 10-2012, Libro II, Artículo 114 (15%)',
    'Congreso de la República de Guatemala / SAT',
    'VALIDATED_OFFICIAL'
  ),
  (
    'PASAJEROS_6_A_9',
    'Vehículo de Transporte de 6 a 9 Pasajeros (SUV / Minivan)',
    'Vehículos diseñados para el transporte de 6 a 9 personas, incluido el conductor.',
    '8703',
    '{"passengers_min": 6, "passengers_max": 9}'::jsonb,
    65,
    'Decreto 10-2012, Libro II, Artículo 114 (15%)',
    'Congreso de la República de Guatemala / SAT',
    'VALIDATED_OFFICIAL'
  ),
  (
    'SUV_HASTA_5',
    'SUV / Camioneta Agrícola (hasta 5 pasajeros sin doble rango)',
    'Vehículos utilitarios deportivos (SUV) para transporte de hasta 5 personas sin caja de transferencia de dos rangos.',
    '8703',
    '{"vehicle_types": ["SUV", "CAMIONETA", "CROSSOVER", "JEEP", "WAGON"], "passengers_max": 5}'::jsonb,
    70,
    'Decreto 10-2012, Libro II, Artículo 114 (20%)',
    'Congreso de la República de Guatemala / SAT',
    'VALIDATED_OFFICIAL'
  ),
  (
    'AUTOMOVIL_TURISMO',
    'Automóvil de Turismo (hasta 5 pasajeros)',
    'Automóviles sedán, hatchback, coupé, convertible y demás vehículos de turismo diseñados para hasta 5 personas incluido el conductor.',
    '8703',
    '{"vehicle_types": ["AUTOMOVIL", "SEDAN", "HATCHBACK", "COUPE", "CONVERTIBLE", "TURISMO", "AUTO", "CAR"]}'::jsonb,
    80,
    'Decreto 10-2012, Libro II, Artículo 114 (20%)',
    'Congreso de la República de Guatemala / SAT',
    'VALIDATED_OFFICIAL'
  )
ON CONFLICT (code) DO NOTHING;

-- ============================================================================
-- 2. REGLAS TRIBUTARIAS VERSIONADAS (gt_tax_rules)
-- ============================================================================
INSERT INTO gt_tax_rules
  (rule_code, version, tax_type, vehicle_category_code, conditions, rate_percent, tax_base_method, legal_basis, official_source, effective_from, effective_to, validation_status, priority, notes)
VALUES
  -- === IVA ===
  (
    'GT_IVA_GENERAL_12',
    1,
    'IVA',
    NULL,
    '{}'::jsonb,
    12.0000,
    'IVA_SAT_OR_INVOICE_OR_CIF_PLUS_DAI',
    'Decreto 27-92 (Ley del IVA), Artículos 10, 13 numeral 1 y 55',
    'Congreso de la República de Guatemala / SAT',
    '1992-07-01',
    NULL,
    'VALIDATED_OFFICIAL',
    100,
    'Tarifa general del IVA en importaciones (12%). Base imponible: para modelos del año en curso/siguiente CIF+DAI; para usados factura original verificable y bancarizada o Tabla de Valores Imponibles SAT.'
  ),
  (
    'GT_IVA_ELECTRICO_EXENTO_40_2022',
    1,
    'IVA',
    'ELECTRICO',
    '{"max_age_years": 5, "disallowed_title_types": ["SALVAGE", "JUNK", "PARTS_ONLY"], "requires_mem_resolution": true}'::jsonb,
    0.0000,
    'EXEMPT',
    'Decreto 40-2022 (Ley de Incentivos para la Movilidad Eléctrica), exoneración escalonada IVA de importación (fase 100% primeros 5 años desde vigencia)',
    'Congreso de la República de Guatemala / MEM / SAT',
    '2022-08-30',
    '2027-08-29',
    'PENDING_OFFICIAL_VERIFICATION',
    10,
    'Requiere resolución del Ministerio de Energía y Minas (MEM) y cumplimiento de antigüedad/título limpio. Verificar calendario escalonado de exoneración posterior al año 5.'
  ),

  -- === IPRIMA (Art. 114 Decreto 10-2012 y reformas) ===
  (
    'GT_IPRIMA_ELECTRICO_EXENTO_40_2022',
    1,
    'IPRIMA',
    'ELECTRICO',
    '{"max_age_years": 5, "disallowed_title_types": ["SALVAGE", "JUNK", "PARTS_ONLY"], "requires_mem_resolution": true}'::jsonb,
    0.0000,
    'EXEMPT',
    'Decreto 40-2022 (Ley de Incentivos para la Movilidad Eléctrica)',
    'Congreso de la República de Guatemala / MEM / SAT',
    '2022-08-30',
    '2027-08-29',
    'PENDING_OFFICIAL_VERIFICATION',
    10,
    'Exoneración total del IPRIMA para vehículos 100% eléctricos/hidrógeno sujetos a resolución MEM y requisitos de antigüedad y título limpio.'
  ),
  (
    'GT_IPRIMA_ELECTRICO_BASE_5',
    1,
    'IPRIMA',
    'ELECTRICO',
    '{}'::jsonb,
    5.0000,
    'IPRIMA_SAT_OR_INVOICE',
    'Decreto 10-2012, Libro II, Artículo 114 (tasa preferencial eléctricos sin exención MEM)',
    'Congreso de la República de Guatemala / SAT',
    '2013-01-01',
    NULL,
    'VALIDATED_OFFICIAL',
    20,
    'Aplica cuando el vehículo eléctrico no cumple requisitos o no cuenta con resolución de exoneración del MEM bajo Decreto 40-2022.'
  ),
  (
    'GT_IPRIMA_HIBRIDO_EXENTO_40_2022',
    1,
    'IPRIMA',
    'HIBRIDO',
    '{"max_age_years": 5, "disallowed_title_types": ["SALVAGE", "JUNK", "PARTS_ONLY"], "requires_mem_resolution": true}'::jsonb,
    0.0000,
    'EXEMPT',
    'Decreto 40-2022 (Ley de Incentivos para la Movilidad Eléctrica)',
    'Congreso de la República de Guatemala / MEM / SAT',
    '2022-08-30',
    '2027-08-29',
    'PENDING_OFFICIAL_VERIFICATION',
    10,
    'Exoneración de IPRIMA para híbridos sujetos a resolución MEM y requisitos de antigüedad/título. Híbridos SÍ pagan IVA 12%.'
  ),
  (
    'GT_IPRIMA_HIBRIDO_BASE_5',
    1,
    'IPRIMA',
    'HIBRIDO',
    '{}'::jsonb,
    5.0000,
    'IPRIMA_SAT_OR_INVOICE',
    'Decreto 10-2012, Libro II, Artículo 114 (tasa preferencial híbridos sin exención MEM)',
    'Congreso de la República de Guatemala / SAT',
    '2013-01-01',
    NULL,
    'VALIDATED_OFFICIAL',
    20,
    'Aplica cuando el vehículo híbrido no cuenta con resolución de exoneración MEM.'
  ),
  (
    'GT_IPRIMA_AUTOMOVIL_20',
    1,
    'IPRIMA',
    'AUTOMOVIL_TURISMO',
    '{}'::jsonb,
    20.0000,
    'IPRIMA_SAT_OR_INVOICE',
    'Decreto 10-2012, Libro II, Artículo 114',
    'Congreso de la República de Guatemala / SAT',
    '2013-01-01',
    NULL,
    'VALIDATED_OFFICIAL',
    50,
    'Automóviles de turismo y transporte de hasta 5 personas.'
  ),
  (
    'GT_IPRIMA_SUV_5_20',
    1,
    'IPRIMA',
    'SUV_HASTA_5',
    '{}'::jsonb,
    20.0000,
    'IPRIMA_SAT_OR_INVOICE',
    'Decreto 10-2012, Libro II, Artículo 114',
    'Congreso de la República de Guatemala / SAT',
    '2013-01-01',
    NULL,
    'VALIDATED_OFFICIAL',
    50,
    'SUV hasta 5 pasajeros sin caja de transferencia de dos rangos.'
  ),
  (
    'GT_IPRIMA_PASAJEROS_6_9_15',
    1,
    'IPRIMA',
    'PASAJEROS_6_A_9',
    '{}'::jsonb,
    15.0000,
    'IPRIMA_SAT_OR_INVOICE',
    'Decreto 10-2012, Libro II, Artículo 114',
    'Congreso de la República de Guatemala / SAT',
    '2013-01-01',
    NULL,
    'VALIDATED_OFFICIAL',
    50,
    'Vehículos de transporte de 6 a 9 pasajeros incluido el conductor.'
  ),
  (
    'GT_IPRIMA_4X4_DOBLE_RANGO_15',
    1,
    'IPRIMA',
    'VEHICULO_4X4_DOBLE_RANGO',
    '{}'::jsonb,
    15.0000,
    'IPRIMA_SAT_OR_INVOICE',
    'Decreto 10-2012, Libro II, Artículo 114',
    'Congreso de la República de Guatemala / SAT',
    '2013-01-01',
    NULL,
    'VALIDATED_OFFICIAL',
    50,
    'Vehículos 4x4 con caja de transferencia de dos rangos (alto/bajo).'
  ),
  (
    'GT_IPRIMA_AUTOBUS_10_MAS_5',
    1,
    'IPRIMA',
    'AUTOBUS_10_MAS',
    '{}'::jsonb,
    5.0000,
    'IPRIMA_SAT_OR_INVOICE',
    'Decreto 10-2012, Libro II, Artículo 114',
    'Congreso de la República de Guatemala / SAT',
    '2013-01-01',
    NULL,
    'VALIDATED_OFFICIAL',
    50,
    'Vehículos para transporte de 10 o más personas incluido el conductor.'
  ),
  (
    'GT_IPRIMA_PICKUP_LIVIANO_5',
    1,
    'IPRIMA',
    'PICKUP_CARGA_LIVIANA',
    '{}'::jsonb,
    5.0000,
    'IPRIMA_SAT_OR_INVOICE',
    'Decreto 10-2012, Libro II, Artículo 114',
    'Congreso de la República de Guatemala / SAT',
    '2013-01-01',
    NULL,
    'VALIDATED_OFFICIAL',
    50,
    'Pick-ups y vehículos de carga <= 2.5 toneladas (sujeto a clasificación arancelaria partida 8704).'
  ),
  (
    'GT_IPRIMA_CAMION_PESADO_5',
    1,
    'IPRIMA',
    'CAMION_CARGA_PESADA',
    '{}'::jsonb,
    5.0000,
    'IPRIMA_SAT_OR_INVOICE',
    'Decreto 10-2012, Libro II, Artículo 114',
    'Congreso de la República de Guatemala / SAT',
    '2013-01-01',
    NULL,
    'VALIDATED_OFFICIAL',
    50,
    'Camiones para transporte de mercancías > 2.5 toneladas.'
  ),
  (
    'GT_IPRIMA_TRACTOR_5',
    1,
    'IPRIMA',
    'TRACTOR_CABEZAL',
    '{}'::jsonb,
    5.0000,
    'IPRIMA_SAT_OR_INVOICE',
    'Decreto 10-2012, Libro II, Artículo 114',
    'Congreso de la República de Guatemala / SAT',
    '2013-01-01',
    NULL,
    'VALIDATED_OFFICIAL',
    50,
    'Tractores y cabezales de carretera.'
  ),
  (
    'GT_IPRIMA_CISTERNA_FRIG_BASURA_10',
    1,
    'IPRIMA',
    'VEHICULO_CISTERNA_FRIGORIFICO_BASURA',
    '{}'::jsonb,
    10.0000,
    'IPRIMA_SAT_OR_INVOICE',
    'Decreto 10-2012, Libro II, Artículo 114',
    'Congreso de la República de Guatemala / SAT',
    '2013-01-01',
    NULL,
    'VALIDATED_OFFICIAL',
    50,
    'Vehículos cisternas, frigoríficos y recolectores de basura.'
  ),
  (
    'GT_IPRIMA_MOTOCICLETA_10',
    1,
    'IPRIMA',
    'MOTOCICLETA',
    '{}'::jsonb,
    10.0000,
    'IPRIMA_SAT_OR_INVOICE',
    'Decreto 10-2012, Libro II, Artículo 114',
    'Congreso de la República de Guatemala / SAT',
    '2013-01-01',
    NULL,
    'VALIDATED_OFFICIAL',
    50,
    'Motocicletas de cualquier cilindraje y ciclomotores.'
  ),
  (
    'GT_IPRIMA_CUATRIMOTO_20',
    1,
    'IPRIMA',
    'CUATRIMOTO',
    '{}'::jsonb,
    20.0000,
    'IPRIMA_SAT_OR_INVOICE',
    'Decreto 10-2012, Libro II, Artículo 114',
    'Congreso de la República de Guatemala / SAT',
    '2013-01-01',
    NULL,
    'VALIDATED_OFFICIAL',
    50,
    'Cuadriciclos y cuatrimotos.'
  ),
  (
    'GT_IPRIMA_TRIMOTO_20',
    1,
    'IPRIMA',
    'TRIMOTO',
    '{}'::jsonb,
    20.0000,
    'IPRIMA_SAT_OR_INVOICE',
    'Decreto 10-2012, Libro II, Artículo 114',
    'Congreso de la República de Guatemala / SAT',
    '2013-01-01',
    NULL,
    'VALIDATED_OFFICIAL',
    50,
    'Tricimotos y trimotos.'
  ),
  (
    'GT_IPRIMA_ESPECIAL_20',
    1,
    'IPRIMA',
    'VEHICULO_ESPECIAL',
    '{}'::jsonb,
    20.0000,
    'IPRIMA_SAT_OR_INVOICE',
    'Decreto 10-2012, Libro II, Artículo 114',
    'Congreso de la República de Guatemala / SAT',
    '2013-01-01',
    NULL,
    'VALIDATED_OFFICIAL',
    50,
    'Vehículos de uso especial (grúas, talleres móviles, mixers, carros fúnebres, carros de golf, competencias).'
  )
ON CONFLICT (rule_code, version) DO NOTHING;

-- ============================================================================
-- 3. PARTIDAS ARANCELARIAS SAC DE REFERENCIA (gt_customs_tariffs)
--    NOTA: Se registran encabezados SAC Capítulo 87 con estado
--    PENDING_OFFICIAL_VERIFICATION para exigir validación a nivel de inciso
--    de 10 dígitos en el Arancel Integrado SAT/SIECA antes de producción.
-- ============================================================================
INSERT INTO gt_customs_tariffs
  (sac_code, description, vehicle_category_code, origin_country, trade_agreement, dai_rate_percent, conditions, legal_basis, official_source, effective_from, effective_to, validation_status, notes)
VALUES
  ('8701', 'Tractores (excepto carretillas tractor de 87.09)', 'TRACTOR_CABEZAL', NULL, 'NMF', NULL, '{}'::jsonb, 'Arancel Centroamericano de Importación (SAC), Capítulo 87', 'SIECA / MINECO / SAT Guatemala', '2022-01-01', NULL, 'PENDING_OFFICIAL_VERIFICATION', 'Requiere inciso SAC a 10 dígitos para confirmar DAI aplicable según potencia/uso.'),
  ('8702', 'Vehículos automóviles para transporte de diez o más personas', 'AUTOBUS_10_MAS', NULL, 'NMF', NULL, '{}'::jsonb, 'Arancel Centroamericano de Importación (SAC), Capítulo 87', 'SIECA / MINECO / SAT Guatemala', '2022-01-01', NULL, 'PENDING_OFFICIAL_VERIFICATION', 'Requiere inciso SAC a 10 dígitos según motorización y capacidad.'),
  ('8703', 'Automóviles de turismo y demás vehículos concebidos principalmente para transporte de personas', 'AUTOMOVIL_TURISMO', NULL, 'NMF', NULL, '{}'::jsonb, 'Arancel Centroamericano de Importación (SAC), Capítulo 87', 'SIECA / MINECO / SAT Guatemala', '2022-01-01', NULL, 'PENDING_OFFICIAL_VERIFICATION', 'DAI varía según inciso de 10 dígitos (cilindrada, combustible, tracción) y origen/TLC (ej. DR-CAFTA). No asumir 0% sin inciso verificado.'),
  ('8703.80', 'Vehículos propulsados únicamente con motor eléctrico', 'ELECTRICO', NULL, 'NMF', 0.0000, '{}'::jsonb, 'Arancel Centroamericano de Importación (SAC) / Decreto 40-2022', 'SIECA / MINECO / SAT Guatemala', '2022-08-30', NULL, 'PENDING_OFFICIAL_VERIFICATION', 'Confirmar inciso exacto de 10 dígitos en arancel integrado SAT.'),
  ('8704', 'Vehículos automóviles para transporte de mercancías (pick-ups y camiones)', 'PICKUP_CARGA_LIVIANA', NULL, 'NMF', NULL, '{}'::jsonb, 'Arancel Centroamericano de Importación (SAC), Capítulo 87', 'SIECA / MINECO / SAT Guatemala', '2022-01-01', NULL, 'PENDING_OFFICIAL_VERIFICATION', 'Requiere inciso SAC a 10 dígitos según peso total con carga máxima (GVW) y combustible.'),
  ('8705', 'Vehículos automóviles para usos especiales', 'VEHICULO_ESPECIAL', NULL, 'NMF', NULL, '{}'::jsonb, 'Arancel Centroamericano de Importación (SAC), Capítulo 87', 'SIECA / MINECO / SAT Guatemala', '2022-01-01', NULL, 'PENDING_OFFICIAL_VERIFICATION', 'Requiere inciso SAC a 10 dígitos.'),
  ('8711', 'Motocicletas y velocípedos equipados con motor auxiliar', 'MOTOCICLETA', NULL, 'NMF', NULL, '{}'::jsonb, 'Arancel Centroamericano de Importación (SAC), Capítulo 87', 'SIECA / MINECO / SAT Guatemala', '2022-01-01', NULL, 'PENDING_OFFICIAL_VERIFICATION', 'Requiere inciso SAC a 10 dígitos según cilindrada.')
ON CONFLICT (sac_code, origin_country, trade_agreement, effective_from) DO NOTHING;

-- ============================================================================
-- 4. TARIFARIO INICIAL DE GASTOS OPERATIVOS Y HONORARIOS (gt_operating_fees)
--    Valores de referencia operativa (is_official_rate = FALSE)
-- ============================================================================
INSERT INTO gt_operating_fees
  (fee_code, concept, fee_group, unit_price, default_quantity, currency, conditions, provider, effective_from, effective_to, is_official_rate, validation_status, notes)
VALUES
  ('MANEJO_DOCUMENTOS', 'Manejo de documentos', 'OPERATING_FEE', 150.00, 1, 'GTQ', '{}'::jsonb, 'TARIFARIO_REFERENCIA_INTERNO', '2026-01-01', NULL, FALSE, 'ESTIMATED_REFERENCE', 'Tarifa operativa de referencia.'),
  ('DESPACHO_VEHICULOS', 'Despacho de vehículos', 'OPERATING_FEE', 1400.00, 1, 'GTQ', '{}'::jsonb, 'TARIFARIO_REFERENCIA_INTERNO', '2026-01-01', NULL, FALSE, 'ESTIMATED_REFERENCE', 'Tarifa operativa de referencia.'),
  ('ALMACENAJE', 'Almacenaje', 'OPERATING_FEE', 0.00, 1, 'GTQ', '{}'::jsonb, 'TARIFARIO_REFERENCIA_INTERNO', '2026-01-01', NULL, FALSE, 'ESTIMATED_REFERENCE', 'Variable según días en recinto fiscal/almacenadora; valor base 0.00.'),
  ('ENDOSO', 'Endoso', 'OPERATING_FEE', 0.00, 1, 'GTQ', '{}'::jsonb, 'TARIFARIO_REFERENCIA_INTERNO', '2026-01-01', NULL, FALSE, 'ESTIMATED_REFERENCE', 'Variable según naviera/agente; valor base 0.00.'),
  ('CARTA_PODER', 'Carta poder', 'OPERATING_FEE', 150.00, 1, 'GTQ', '{}'::jsonb, 'TARIFARIO_REFERENCIA_INTERNO', '2026-01-01', NULL, FALSE, 'ESTIMATED_REFERENCE', 'Tarifa operativa de referencia.'),
  ('FUMIGACION', 'Fumigación', 'OPERATING_FEE', 0.00, 1, 'GTQ', '{}'::jsonb, 'TARIFARIO_REFERENCIA_INTERNO', '2026-01-01', NULL, FALSE, 'ESTIMATED_REFERENCE', 'Variable según puerto/inspección; valor base 0.00.'),
  ('PLACAS', 'Placas', 'OPERATING_FEE', 1500.00, 1, 'GTQ', '{}'::jsonb, 'TARIFARIO_REFERENCIA_INTERNO', '2026-01-01', NULL, FALSE, 'ESTIMATED_REFERENCE', 'Tarifa operativa de referencia (gestión y distintivos).'),
  ('FOTOCOPIAS', 'Fotocopias', 'OPERATING_FEE', 25.00, 1, 'GTQ', '{}'::jsonb, 'TARIFARIO_REFERENCIA_INTERNO', '2026-01-01', NULL, FALSE, 'ESTIMATED_REFERENCE', 'Tarifa operativa de referencia.'),
  ('FORMULARIO_IPRIMA_SALVAGE', 'Formulario IPRIMA Salvage', 'OPERATING_FEE', 50.00, 1, 'GTQ', '{"title_types": ["SALVAGE"]}'::jsonb, 'TARIFARIO_REFERENCIA_INTERNO', '2026-01-01', NULL, FALSE, 'ESTIMATED_REFERENCE', 'Aplica para vehículos con título Salvage o cuando se incluya explícitamente.'),
  ('HONORARIOS_POLIZA', 'Honorarios y póliza', 'PROFESSIONAL_FEE', 850.00, 1, 'GTQ', '{}'::jsonb, 'TARIFARIO_REFERENCIA_INTERNO', '2026-01-01', NULL, FALSE, 'ESTIMATED_REFERENCE', 'Honorarios profesionales de tramitación aduanal y póliza.')
ON CONFLICT (fee_code, provider, effective_from) DO NOTHING;
