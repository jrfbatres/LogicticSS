SET search_path TO "LogicticSS";

-- 1. DOCUMENT TYPES
INSERT INTO "SSL_CAT_DOCUMENT_TYPES" (code, name) VALUES 
('BILL_OF_LADING', 'Bill of Lading'),
('SEA_WAYBILL', 'Sea Waybill'),
('COMMERCIAL_INVOICE', 'Commercial Invoice'),
('PACKING_LIST', 'Packing List'),
('CERTIFICATE_OF_ORIGIN', 'Certificate of Origin'),
('CUSTOMS_DECLARATION', 'Customs Declaration'),
('DELIVERY_ORDER', 'Delivery Order')
ON CONFLICT DO NOTHING;

-- 2. RATE TYPES
INSERT INTO "SSL_CAT_RATE_TYPES" (code, name) VALUES 
('OCEAN_FREIGHT', 'Ocean Freight'),
('RORO_FREIGHT', 'Ro-Ro Freight'),
('INLAND', 'Inland Transportation'),
('PICKUP', 'Pickup'),
('DELIVERY', 'Delivery'),
('HANDLING', 'Handling'),
('PORT_CHARGES', 'Port Charges'),
('STORAGE', 'Storage'),
('DOCUMENTATION', 'Documentation'),
('CUSTOMS', 'Customs Clearance'),
('OTHER', 'Other')
ON CONFLICT DO NOTHING;

-- 3. SURCHARGE TYPES
INSERT INTO "SSL_CAT_SURCHARGE_TYPES" (code, name) VALUES 
('BAF', 'Bunker Adjustment Factor'),
('CAF', 'Currency Adjustment Factor'),
('THC', 'Terminal Handling Charge'),
('PSS', 'Peak Season Surcharge'),
('EBS', 'Emergency Bunker Surcharge'),
('ISPS', 'International Ship and Port Facility Security'),
('DTHC', 'Destination Terminal Handling Charge'),
('OTHC', 'Origin Terminal Handling Charge'),
('GRI', 'General Rate Increase')
ON CONFLICT DO NOTHING;

-- 4. UNITS
INSERT INTO "SSL_CAT_UNITS" (code, name) VALUES 
('KGS', 'Kilograms'),
('LBS', 'Pounds'),
('CBM', 'Cubic Meters'),
('CBF', 'Cubic Feet'),
('TEU', 'Twenty-foot Equivalent Unit'),
('FEU', 'Forty-foot Equivalent Unit'),
('UNIT', 'Unit'),
('PC', 'Piece')
ON CONFLICT DO NOTHING;

-- 5. CURRENCIES
INSERT INTO "SSL_CAT_CURRENCIES" (code, name) VALUES 
('USD', 'US Dollar'),
('EUR', 'Euro'),
('GBP', 'British Pound'),
('GTQ', 'Guatemalan Quetzal'),
('SVC', 'Salvadoran Colón / USD'),
('HNL', 'Honduran Lempira'),
('MXN', 'Mexican Peso')
ON CONFLICT DO NOTHING;

-- 6. INCOTERMS
INSERT INTO "SSL_CAT_INCOTERMS" (code, name) VALUES 
('EXW', 'Ex Works'),
('FCA', 'Free Carrier'),
('CPT', 'Carriage Paid To'),
('CIP', 'Carriage and Insurance Paid to'),
('DAP', 'Delivered at Place'),
('DPU', 'Delivered at Place Unloaded'),
('DDP', 'Delivered Duty Paid'),
('FAS', 'Free Alongside Ship'),
('FOB', 'Free On Board'),
('CFR', 'Cost and Freight'),
('CIF', 'Cost, Insurance and Freight')
ON CONFLICT DO NOTHING;

-- 7. BASIC COUNTRIES (Central America / US basic focus based on 'LogicticSS' previous schemas)
INSERT INTO "SSL_CAT_COUNTRIES" (code, name) VALUES 
('US', 'United States'),
('SV', 'El Salvador'),
('GT', 'Guatemala'),
('HN', 'Honduras'),
('CR', 'Costa Rica'),
('NI', 'Nicaragua'),
('PA', 'Panama'),
('MX', 'Mexico'),
('CN', 'China')
ON CONFLICT DO NOTHING;

-- 8. BASIC CONTAINER SIZES
-- Requires knowing the IDs of the container types.
-- Using subqueries to safely map them.
INSERT INTO "SSL_CAT_CONTAINER_SIZES" (container_type_id, length_ft, width_ft, height_ft, volume_m3, max_weight_kg, units)
SELECT id, 20, 8, 8.5, 33.2, 28200, 'TEU' FROM "SSL_CAT_CONTAINER_TYPES" WHERE code = '20DV'
ON CONFLICT DO NOTHING;

INSERT INTO "SSL_CAT_CONTAINER_SIZES" (container_type_id, length_ft, width_ft, height_ft, volume_m3, max_weight_kg, units)
SELECT id, 40, 8, 8.5, 67.7, 28800, 'FEU' FROM "SSL_CAT_CONTAINER_TYPES" WHERE code = '40DV'
ON CONFLICT DO NOTHING;

INSERT INTO "SSL_CAT_CONTAINER_SIZES" (container_type_id, length_ft, width_ft, height_ft, volume_m3, max_weight_kg, units)
SELECT id, 40, 8, 9.5, 76.3, 28600, 'FEU' FROM "SSL_CAT_CONTAINER_TYPES" WHERE code = '40HC'
ON CONFLICT DO NOTHING;

INSERT INTO "SSL_CAT_CONTAINER_SIZES" (container_type_id, length_ft, width_ft, height_ft, volume_m3, max_weight_kg, units)
SELECT id, 45, 8, 9.5, 86.0, 27600, 'FEU' FROM "SSL_CAT_CONTAINER_TYPES" WHERE code = '45HC'
ON CONFLICT DO NOTHING;
