-- Poblar puertos principales para USA, Centroamérica y el Caribe
INSERT INTO "SSL_CAT_PORTS" (unlocode, name, city, country, latitude, longitude, active) VALUES
-- El Salvador
('SVAQJ', 'Acajutla', 'Acajutla', 'El Salvador', 13.5833, -89.8333, true),
('SVLUN', 'La Unión', 'La Unión', 'El Salvador', 13.3333, -87.8333, true),

-- Guatemala
('GTPRQ', 'Puerto Quetzal', 'San José', 'Guatemala', 13.9167, -90.7833, true),
('GTSTC', 'Santo Tomás de Castilla', 'Puerto Barrios', 'Guatemala', 15.6833, -88.6167, true),
('GTPBR', 'Puerto Barrios', 'Puerto Barrios', 'Guatemala', 15.7167, -88.6000, true),

-- Honduras
('HNPTZ', 'Puerto Cortés', 'Puerto Cortés', 'Honduras', 15.8500, -87.9333, true),
('HNSLO', 'San Lorenzo', 'San Lorenzo', 'Honduras', 13.4167, -87.4500, true),

-- Nicaragua
('NICIO', 'Corinto', 'Corinto', 'Nicaragua', 12.4833, -87.1667, true),
('NIPSN', 'Puerto Sandino', 'Puerto Sandino', 'Nicaragua', 12.1833, -86.7667, true),

-- Costa Rica
('CRCAL', 'Puerto Caldera', 'Caldera', 'Costa Rica', 9.9000, -84.7167, true),
('CRLIO', 'Puerto Limón', 'Limón', 'Costa Rica', 9.9833, -83.0333, true),

-- Panama
('PABLB', 'Balboa', 'Panama City', 'Panama', 8.9500, -79.5667, true),
('PAMIT', 'Manzanillo International Terminal', 'Colón', 'Panama', 9.3667, -79.8833, true),
('PAONX', 'Colón', 'Colón', 'Panama', 9.3500, -79.9000, true),

-- Estados Unidos
('USMIA', 'Miami', 'Miami', 'USA', 25.7617, -80.1918, true),
('USHOU', 'Houston', 'Houston', 'USA', 29.7604, -95.3698, true),
('USLAX', 'Los Angeles', 'Los Angeles', 'USA', 34.0522, -118.2437, true),
('USNYC', 'New York', 'New York', 'USA', 40.7128, -74.0060, true),
('USPEF', 'Port Everglades', 'Fort Lauderdale', 'USA', 26.0833, -80.1167, true),
('USGPT', 'Gulfport', 'Gulfport', 'USA', 30.3674, -89.0928, true),
('USOAK', 'Oakland', 'Oakland', 'USA', 37.7956, -122.2792, true),
('USSEA', 'Seattle', 'Seattle', 'USA', 47.6062, -122.3321, true),
('USBOS', 'Boston', 'Boston', 'USA', 42.3601, -71.0589, true),
('USBAL', 'Baltimore', 'Baltimore', 'USA', 39.2904, -76.6122, true),
('USORF', 'Norfolk', 'Norfolk', 'USA', 36.8508, -76.2859, true),
('USSAV', 'Savannah', 'Savannah', 'USA', 32.0809, -81.0912, true),
('USCHS', 'Charleston', 'Charleston', 'USA', 32.7765, -79.9311, true),

-- Caribe (República Dominicana y Bahamas)
('DOCAU', 'Caucedo', 'Boca Chica', 'Dominican Republic', 18.4239, -69.6267, true),
('DOHAI', 'Rio Haina', 'Santo Domingo', 'Dominican Republic', 18.4217, -70.0136, true),
('BSFPO', 'Freeport', 'Freeport', 'Bahamas', 26.5167, -78.7500, true),
('JMKIN', 'Kingston', 'Kingston', 'Jamaica', 17.9667, -76.7833, true)
ON CONFLICT (unlocode) DO NOTHING;
