SET search_path TO "LogicticSS";

INSERT INTO "SSL_CAT_COUNTRIES" (code, name) VALUES 
-- Asegurando Nicaragua (por si acaso hubo algún tema)
('NI', 'Nicaragua'),
('BZ', 'Belize'),
-- Caribe
('DO', 'Dominican Republic'),
('PR', 'Puerto Rico'),
('JM', 'Jamaica'),
('BS', 'Bahamas'),
('TT', 'Trinidad and Tobago'),
('BB', 'Barbados'),
('HT', 'Haiti'),
('CU', 'Cuba'),
-- Conexiones frecuentes en norte de Sudamérica
('CO', 'Colombia'),
('VE', 'Venezuela')
ON CONFLICT (code) DO NOTHING;
