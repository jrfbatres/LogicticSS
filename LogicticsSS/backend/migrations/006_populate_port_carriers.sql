-- Asociar todos los puertos actuales a MSC (ID = 5), 
-- ya que es la única naviera de la cual tenemos integrada el API (Reporting / Referential).

INSERT INTO "SSL_CAT_PORT_CARRIERS" (port_id, carrier_id)
SELECT p.id, c.id 
FROM "SSL_CAT_PORTS" p
CROSS JOIN "SSL_CAT_CARRIERS" c
WHERE c.nombre LIKE '%MSC%'
ON CONFLICT (port_id, carrier_id) DO NOTHING;
