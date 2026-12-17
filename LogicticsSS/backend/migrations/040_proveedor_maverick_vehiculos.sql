-- Migración 040: Nuevo proveedor MAVERICK (solo vehículos) con sus 4 yardas en USA (DE, TX, FL, CA)

DO $$
DECLARE
  v_prov_id INTEGER;
BEGIN
  SELECT id INTO v_prov_id
  FROM "LogicticSS".proveedores_contenedores
  WHERE UPPER(TRIM(nombre)) = 'MAVERICK'
  LIMIT 1;

  IF v_prov_id IS NULL THEN
    INSERT INTO "LogicticSS".proveedores_contenedores (nombre, habilitado, notas, cargo_bl_usd)
    VALUES ('MAVERICK', TRUE, 'Solo vehículos — yardas en DE, TX, FL y CA', 25.00)
    RETURNING id INTO v_prov_id;
  END IF;

  -- Yarda 1: Delaware (DE)
  IF NOT EXISTS (
    SELECT 1 FROM "LogicticSS".yardas_contenedores
    WHERE proveedor_id = v_prov_id AND codigo_estado = 'DE'
  ) THEN
    INSERT INTO "LogicticSS".yardas_contenedores
      (proveedor_id, nombre, ciudad, estado, codigo_estado, direccion, latitud, longitud, habilitado)
    VALUES
      (v_prov_id, 'New Castle', 'New Castle', 'Delaware', 'DE',
       '433 Old Airport Road, New Castle, Delaware 19720', 39.674400, -75.596400, TRUE);
  END IF;

  -- Yarda 2: Texas (TX)
  IF NOT EXISTS (
    SELECT 1 FROM "LogicticSS".yardas_contenedores
    WHERE proveedor_id = v_prov_id AND codigo_estado = 'TX'
  ) THEN
    INSERT INTO "LogicticSS".yardas_contenedores
      (proveedor_id, nombre, ciudad, estado, codigo_estado, direccion, latitud, longitud, habilitado)
    VALUES
      (v_prov_id, 'Houston', 'Houston', 'Texas', 'TX',
       '12105 Aldine Westfield Rd, Houston, TX 77093', 29.885600, -95.351900, TRUE);
  END IF;

  -- Yarda 3: Florida (FL)
  IF NOT EXISTS (
    SELECT 1 FROM "LogicticSS".yardas_contenedores
    WHERE proveedor_id = v_prov_id AND codigo_estado = 'FL'
  ) THEN
    INSERT INTO "LogicticSS".yardas_contenedores
      (proveedor_id, nombre, ciudad, estado, codigo_estado, direccion, latitud, longitud, habilitado)
    VALUES
      (v_prov_id, 'Fort Lauderdale', 'Fort Lauderdale', 'Florida', 'FL',
       '5920 SW 202nd Ave, Fort Lauderdale, FL 33332', 26.050700, -80.419800, TRUE);
  END IF;

  -- Yarda 4: California (CA)
  IF NOT EXISTS (
    SELECT 1 FROM "LogicticSS".yardas_contenedores
    WHERE proveedor_id = v_prov_id AND codigo_estado = 'CA'
  ) THEN
    INSERT INTO "LogicticSS".yardas_contenedores
      (proveedor_id, nombre, ciudad, estado, codigo_estado, direccion, latitud, longitud, habilitado)
    VALUES
      (v_prov_id, 'Gardena', 'Gardena', 'California', 'CA',
       '263 E Gardena Blvd, Gardena, CA 90248', 33.880600, -118.270900, TRUE);
  END IF;
END $$;
