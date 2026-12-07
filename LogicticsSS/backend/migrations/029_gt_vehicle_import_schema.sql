-- ============================================================================
-- Migración 029: Esquema de Base de Datos - Motor Tributario de Internación
--                de Vehículos en Guatemala
-- Esquema: "LogicticSS"
-- Descripción: Tablas independientes, parametrizables y versionadas para
--              reglas tributarias, clasificaciones vehiculares, valores SAT
--              (IVA e IPRIMA), aranceles SAC (DAI), tipos de cambio y gastos
--              operativos. No modifica ninguna tabla existente.
-- ============================================================================

SET search_path TO "LogicticSS";

-- 1. Clasificaciones vehiculares tributarias (Art. 114 Decreto 10-2012 y SAC)
CREATE TABLE IF NOT EXISTS gt_vehicle_categories (
  id SERIAL PRIMARY KEY,
  code VARCHAR(60) NOT NULL UNIQUE,
  name VARCHAR(150) NOT NULL,
  description TEXT,
  default_sac_chapter VARCHAR(20),
  matching_criteria JSONB NOT NULL DEFAULT '{}'::jsonb,
  priority INTEGER NOT NULL DEFAULT 100,
  legal_basis TEXT NOT NULL,
  official_source TEXT NOT NULL,
  validation_status VARCHAR(40) NOT NULL DEFAULT 'VALIDATED_OFFICIAL'
    CHECK (validation_status IN ('VALIDATED_OFFICIAL', 'PENDING_OFFICIAL_VERIFICATION', 'ESTIMATED_REFERENCE', 'DEPRECATED')),
  active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Reglas tributarias parametrizables y versionadas (IVA, IPRIMA, DAI, OTROS)
CREATE TABLE IF NOT EXISTS gt_tax_rules (
  id SERIAL PRIMARY KEY,
  rule_code VARCHAR(80) NOT NULL,
  version INTEGER NOT NULL DEFAULT 1,
  tax_type VARCHAR(30) NOT NULL
    CHECK (tax_type IN ('IVA', 'IPRIMA', 'DAI', 'OTHER')),
  vehicle_category_code VARCHAR(60) REFERENCES gt_vehicle_categories(code) ON UPDATE CASCADE,
  conditions JSONB NOT NULL DEFAULT '{}'::jsonb,
  rate_percent NUMERIC(7, 4), -- NULL = tasa no definida / pendiente (nunca asumir 0)
  tax_base_method VARCHAR(60) NOT NULL,
  legal_basis TEXT NOT NULL,
  official_source TEXT NOT NULL,
  effective_from DATE NOT NULL,
  effective_to DATE, -- NULL = vigente indefinidamente
  validation_status VARCHAR(40) NOT NULL DEFAULT 'VALIDATED_OFFICIAL'
    CHECK (validation_status IN ('VALIDATED_OFFICIAL', 'PENDING_OFFICIAL_VERIFICATION', 'ESTIMATED_REFERENCE', 'DEPRECATED')),
  priority INTEGER NOT NULL DEFAULT 100,
  notes TEXT,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_gt_tax_rules_code_version UNIQUE (rule_code, version),
  CONSTRAINT chk_gt_tax_rules_dates CHECK (effective_to IS NULL OR effective_to >= effective_from),
  CONSTRAINT chk_gt_tax_rules_rate CHECK (rate_percent IS NULL OR (rate_percent >= 0 AND rate_percent <= 100))
);

CREATE INDEX IF NOT EXISTS idx_gt_tax_rules_lookup
  ON gt_tax_rules (tax_type, vehicle_category_code, effective_from, effective_to)
  WHERE active = TRUE;

-- 3. Tabla oficial SAT de Valores Imponibles para IVA
--    (Se alimenta exclusivamente vía importación de catálogos oficiales SAT)
CREATE TABLE IF NOT EXISTS gt_sat_iva_values (
  id SERIAL PRIMARY KEY,
  fiscal_year INTEGER NOT NULL,
  agreement_number VARCHAR(100),
  brand VARCHAR(100) NOT NULL,
  line VARCHAR(150) NOT NULL,
  model_year INTEGER NOT NULL,
  vehicle_type VARCHAR(80),
  vehicle_class VARCHAR(80),
  passengers INTEGER,
  doors INTEGER,
  engine_cc INTEGER,
  cylinders INTEGER,
  fuel_type VARCHAR(50),
  traction VARCHAR(40),
  taxable_value_gtq NUMERIC(14, 2) NOT NULL CHECK (taxable_value_gtq > 0),
  effective_from DATE NOT NULL,
  effective_to DATE,
  source_document TEXT NOT NULL,
  validation_status VARCHAR(40) NOT NULL DEFAULT 'VALIDATED_OFFICIAL'
    CHECK (validation_status IN ('VALIDATED_OFFICIAL', 'PENDING_OFFICIAL_VERIFICATION', 'ESTIMATED_REFERENCE', 'DEPRECATED')),
  raw_metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT chk_gt_sat_iva_dates CHECK (effective_to IS NULL OR effective_to >= effective_from)
);

CREATE INDEX IF NOT EXISTS idx_gt_sat_iva_search
  ON gt_sat_iva_values (UPPER(brand), UPPER(line), model_year, fiscal_year);

-- 4. Tabla oficial SAT de Valores Imponibles para IPRIMA
--    (Independiente de la tabla de IVA)
CREATE TABLE IF NOT EXISTS gt_sat_iprima_values (
  id SERIAL PRIMARY KEY,
  fiscal_year INTEGER NOT NULL,
  agreement_number VARCHAR(100),
  brand VARCHAR(100) NOT NULL,
  line VARCHAR(150) NOT NULL,
  model_year INTEGER NOT NULL,
  vehicle_type VARCHAR(80),
  vehicle_class VARCHAR(80),
  passengers INTEGER,
  doors INTEGER,
  engine_cc INTEGER,
  cylinders INTEGER,
  fuel_type VARCHAR(50),
  traction VARCHAR(40),
  taxable_value_gtq NUMERIC(14, 2) NOT NULL CHECK (taxable_value_gtq > 0),
  effective_from DATE NOT NULL,
  effective_to DATE,
  source_document TEXT NOT NULL,
  validation_status VARCHAR(40) NOT NULL DEFAULT 'VALIDATED_OFFICIAL'
    CHECK (validation_status IN ('VALIDATED_OFFICIAL', 'PENDING_OFFICIAL_VERIFICATION', 'ESTIMATED_REFERENCE', 'DEPRECATED')),
  raw_metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT chk_gt_sat_iprima_dates CHECK (effective_to IS NULL OR effective_to >= effective_from)
);

CREATE INDEX IF NOT EXISTS idx_gt_sat_iprima_search
  ON gt_sat_iprima_values (UPPER(brand), UPPER(line), model_year, fiscal_year);

-- 5. Partidas y tarifas arancelarias SAC (DAI)
CREATE TABLE IF NOT EXISTS gt_customs_tariffs (
  id SERIAL PRIMARY KEY,
  sac_code VARCHAR(20) NOT NULL,
  description TEXT NOT NULL,
  vehicle_category_code VARCHAR(60) REFERENCES gt_vehicle_categories(code) ON UPDATE CASCADE,
  origin_country VARCHAR(60), -- NULL = aplica general (NMF); o código ISO / país (ej. 'US', 'MX')
  trade_agreement VARCHAR(80), -- ej. 'DR-CAFTA', 'NMF', 'TLC-MX'
  dai_rate_percent NUMERIC(7, 4), -- NULL = pendiente de verificación oficial (nunca asumir 0)
  conditions JSONB NOT NULL DEFAULT '{}'::jsonb,
  legal_basis TEXT NOT NULL,
  official_source TEXT NOT NULL,
  effective_from DATE NOT NULL,
  effective_to DATE,
  validation_status VARCHAR(40) NOT NULL DEFAULT 'PENDING_OFFICIAL_VERIFICATION'
    CHECK (validation_status IN ('VALIDATED_OFFICIAL', 'PENDING_OFFICIAL_VERIFICATION', 'ESTIMATED_REFERENCE', 'DEPRECATED')),
  notes TEXT,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_gt_customs_tariffs_key UNIQUE (sac_code, origin_country, trade_agreement, effective_from),
  CONSTRAINT chk_gt_customs_tariffs_dates CHECK (effective_to IS NULL OR effective_to >= effective_from),
  CONSTRAINT chk_gt_customs_tariffs_rate CHECK (dai_rate_percent IS NULL OR (dai_rate_percent >= 0 AND dai_rate_percent <= 100))
);

CREATE INDEX IF NOT EXISTS idx_gt_customs_tariffs_sac
  ON gt_customs_tariffs (sac_code, effective_from, effective_to)
  WHERE active = TRUE;

-- 6. Tipos de cambio (Oficial Banguat y Comercial)
CREATE TABLE IF NOT EXISTS gt_exchange_rates (
  id SERIAL PRIMARY KEY,
  rate_date DATE NOT NULL,
  rate_type VARCHAR(30) NOT NULL
    CHECK (rate_type IN ('OFFICIAL_BANGUAT', 'COMMERCIAL')),
  currency_from VARCHAR(10) NOT NULL DEFAULT 'USD',
  currency_to VARCHAR(10) NOT NULL DEFAULT 'GTQ',
  rate NUMERIC(12, 6) NOT NULL CHECK (rate > 0),
  source TEXT NOT NULL,
  validation_status VARCHAR(40) NOT NULL DEFAULT 'VALIDATED_OFFICIAL'
    CHECK (validation_status IN ('VALIDATED_OFFICIAL', 'PENDING_OFFICIAL_VERIFICATION', 'ESTIMATED_REFERENCE', 'DEPRECATED')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_gt_exchange_rates_date_type UNIQUE (rate_date, rate_type, currency_from, currency_to)
);

CREATE INDEX IF NOT EXISTS idx_gt_exchange_rates_lookup
  ON gt_exchange_rates (rate_type, rate_date DESC);

-- 7. Tarifario de gastos operativos y honorarios (referencia operativa)
CREATE TABLE IF NOT EXISTS gt_operating_fees (
  id SERIAL PRIMARY KEY,
  fee_code VARCHAR(60) NOT NULL,
  concept VARCHAR(150) NOT NULL,
  fee_group VARCHAR(30) NOT NULL DEFAULT 'OPERATING_FEE'
    CHECK (fee_group IN ('OPERATING_FEE', 'PROFESSIONAL_FEE')),
  unit_price NUMERIC(12, 2) NOT NULL CHECK (unit_price >= 0),
  default_quantity NUMERIC(10, 2) NOT NULL DEFAULT 1 CHECK (default_quantity >= 0),
  currency VARCHAR(10) NOT NULL DEFAULT 'GTQ' CHECK (currency IN ('GTQ', 'USD')),
  conditions JSONB NOT NULL DEFAULT '{}'::jsonb,
  provider VARCHAR(120) NOT NULL DEFAULT 'TARIFARIO_REFERENCIA_INTERNO',
  effective_from DATE NOT NULL,
  effective_to DATE,
  is_official_rate BOOLEAN NOT NULL DEFAULT FALSE,
  validation_status VARCHAR(40) NOT NULL DEFAULT 'ESTIMATED_REFERENCE'
    CHECK (validation_status IN ('VALIDATED_OFFICIAL', 'PENDING_OFFICIAL_VERIFICATION', 'ESTIMATED_REFERENCE', 'DEPRECATED')),
  notes TEXT,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_gt_operating_fees_code_from UNIQUE (fee_code, provider, effective_from),
  CONSTRAINT chk_gt_operating_fees_dates CHECK (effective_to IS NULL OR effective_to >= effective_from)
);

CREATE INDEX IF NOT EXISTS idx_gt_operating_fees_active
  ON gt_operating_fees (fee_group, effective_from, effective_to)
  WHERE active = TRUE;
