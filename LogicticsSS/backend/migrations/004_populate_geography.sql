SET search_path TO "LogicticSS";

-- ==========================
-- REGIONS (DEPARTMENTS / STATES)
-- ==========================

-- El Salvador (SV)
INSERT INTO "SSL_CAT_REGIONS" (country_id, code, name)
SELECT id, 'SS', 'San Salvador' FROM "SSL_CAT_COUNTRIES" WHERE code = 'SV' ON CONFLICT DO NOTHING;
INSERT INTO "SSL_CAT_REGIONS" (country_id, code, name)
SELECT id, 'LI', 'La Libertad' FROM "SSL_CAT_COUNTRIES" WHERE code = 'SV' ON CONFLICT DO NOTHING;
INSERT INTO "SSL_CAT_REGIONS" (country_id, code, name)
SELECT id, 'SO', 'Sonsonate' FROM "SSL_CAT_COUNTRIES" WHERE code = 'SV' ON CONFLICT DO NOTHING;
INSERT INTO "SSL_CAT_REGIONS" (country_id, code, name)
SELECT id, 'SA', 'Santa Ana' FROM "SSL_CAT_COUNTRIES" WHERE code = 'SV' ON CONFLICT DO NOTHING;

-- Guatemala (GT)
INSERT INTO "SSL_CAT_REGIONS" (country_id, code, name)
SELECT id, 'GU', 'Guatemala' FROM "SSL_CAT_COUNTRIES" WHERE code = 'GT' ON CONFLICT DO NOTHING;
INSERT INTO "SSL_CAT_REGIONS" (country_id, code, name)
SELECT id, 'ES', 'Escuintla' FROM "SSL_CAT_COUNTRIES" WHERE code = 'GT' ON CONFLICT DO NOTHING;
INSERT INTO "SSL_CAT_REGIONS" (country_id, code, name)
SELECT id, 'IZ', 'Izabal' FROM "SSL_CAT_COUNTRIES" WHERE code = 'GT' ON CONFLICT DO NOTHING;

-- Honduras (HN)
INSERT INTO "SSL_CAT_REGIONS" (country_id, code, name)
SELECT id, 'CR', 'Cortes' FROM "SSL_CAT_COUNTRIES" WHERE code = 'HN' ON CONFLICT DO NOTHING;
INSERT INTO "SSL_CAT_REGIONS" (country_id, code, name)
SELECT id, 'FM', 'Francisco Morazan' FROM "SSL_CAT_COUNTRIES" WHERE code = 'HN' ON CONFLICT DO NOTHING;

-- United States (US)
INSERT INTO "SSL_CAT_REGIONS" (country_id, code, name)
SELECT id, 'FL', 'Florida' FROM "SSL_CAT_COUNTRIES" WHERE code = 'US' ON CONFLICT DO NOTHING;
INSERT INTO "SSL_CAT_REGIONS" (country_id, code, name)
SELECT id, 'TX', 'Texas' FROM "SSL_CAT_COUNTRIES" WHERE code = 'US' ON CONFLICT DO NOTHING;
INSERT INTO "SSL_CAT_REGIONS" (country_id, code, name)
SELECT id, 'CA', 'California' FROM "SSL_CAT_COUNTRIES" WHERE code = 'US' ON CONFLICT DO NOTHING;


-- ==========================
-- CITIES
-- ==========================

-- El Salvador
INSERT INTO "SSL_CAT_CITIES" (region_id, code, name)
SELECT r.id, 'SSAL', 'San Salvador' FROM "SSL_CAT_REGIONS" r JOIN "SSL_CAT_COUNTRIES" c ON r.country_id = c.id WHERE c.code = 'SV' AND r.name = 'San Salvador' ON CONFLICT DO NOTHING;
INSERT INTO "SSL_CAT_CITIES" (region_id, code, name)
SELECT r.id, 'ACA', 'Acajutla' FROM "SSL_CAT_REGIONS" r JOIN "SSL_CAT_COUNTRIES" c ON r.country_id = c.id WHERE c.code = 'SV' AND r.name = 'Sonsonate' ON CONFLICT DO NOTHING;

-- Guatemala
INSERT INTO "SSL_CAT_CITIES" (region_id, code, name)
SELECT r.id, 'GUA', 'Guatemala City' FROM "SSL_CAT_REGIONS" r JOIN "SSL_CAT_COUNTRIES" c ON r.country_id = c.id WHERE c.code = 'GT' AND r.name = 'Guatemala' ON CONFLICT DO NOTHING;
INSERT INTO "SSL_CAT_CITIES" (region_id, code, name)
SELECT r.id, 'PRQ', 'Puerto Quetzal' FROM "SSL_CAT_REGIONS" r JOIN "SSL_CAT_COUNTRIES" c ON r.country_id = c.id WHERE c.code = 'GT' AND r.name = 'Escuintla' ON CONFLICT DO NOTHING;
INSERT INTO "SSL_CAT_CITIES" (region_id, code, name)
SELECT r.id, 'PBR', 'Puerto Barrios' FROM "SSL_CAT_REGIONS" r JOIN "SSL_CAT_COUNTRIES" c ON r.country_id = c.id WHERE c.code = 'GT' AND r.name = 'Izabal' ON CONFLICT DO NOTHING;

-- Honduras
INSERT INTO "SSL_CAT_CITIES" (region_id, code, name)
SELECT r.id, 'PTZ', 'Puerto Cortes' FROM "SSL_CAT_REGIONS" r JOIN "SSL_CAT_COUNTRIES" c ON r.country_id = c.id WHERE c.code = 'HN' AND r.name = 'Cortes' ON CONFLICT DO NOTHING;
INSERT INTO "SSL_CAT_CITIES" (region_id, code, name)
SELECT r.id, 'SAP', 'San Pedro Sula' FROM "SSL_CAT_REGIONS" r JOIN "SSL_CAT_COUNTRIES" c ON r.country_id = c.id WHERE c.code = 'HN' AND r.name = 'Cortes' ON CONFLICT DO NOTHING;

-- US
INSERT INTO "SSL_CAT_CITIES" (region_id, code, name)
SELECT r.id, 'MIA', 'Miami' FROM "SSL_CAT_REGIONS" r JOIN "SSL_CAT_COUNTRIES" c ON r.country_id = c.id WHERE c.code = 'US' AND r.name = 'Florida' ON CONFLICT DO NOTHING;
INSERT INTO "SSL_CAT_CITIES" (region_id, code, name)
SELECT r.id, 'HOU', 'Houston' FROM "SSL_CAT_REGIONS" r JOIN "SSL_CAT_COUNTRIES" c ON r.country_id = c.id WHERE c.code = 'US' AND r.name = 'Texas' ON CONFLICT DO NOTHING;
INSERT INTO "SSL_CAT_CITIES" (region_id, code, name)
SELECT r.id, 'LAX', 'Los Angeles' FROM "SSL_CAT_REGIONS" r JOIN "SSL_CAT_COUNTRIES" c ON r.country_id = c.id WHERE c.code = 'US' AND r.name = 'California' ON CONFLICT DO NOTHING;

