# Database Schema Introspection (LogicticSS)

## Table: navieras
- **Rows**: 8
- **Columns**:
  - `id`: integer (PRIMARY KEY)
  - `nombre`: character varying
  - `modalidad`: character varying
  - `direccion_oficina`: text
  - `telefono`: character varying
  - `admite_roro`: boolean
  - `ruta_usa_directa_sv`: boolean
  - `ruta_usa_gt_sv`: boolean
  - `puertos_frecuentes`: text
  - `created_at`: timestamp with time zone
  - `contacto`: character varying

## Table: ruta_escalas
- **Rows**: 69
- **Columns**:
  - `id`: integer (PRIMARY KEY)
  - `ruta_id`: integer (FK -> rutas)
  - `orden_escala`: integer
  - `puerto_nombre`: character varying
  - `pais`: character varying
  - `tipo_escala`: character varying
  - `es_transbordo`: boolean
  - `tiempo_transito_aprox_dias`: integer
  - `created_at`: timestamp with time zone
  - `estado`: character varying
  - `estado_abr`: character varying
  - `latitud`: numeric
  - `longitud`: numeric

## Table: ruta_instalaciones
- **Rows**: 26
- **Columns**:
  - `id`: integer (PRIMARY KEY)
  - `ruta_id`: integer (FK -> rutas)
  - `tipo_instalacion`: character varying
  - `division_operador`: character varying
  - `ciudad`: character varying
  - `estado_usa`: character varying
  - `direccion`: text
  - `codigo_zip`: character varying
  - `latitud`: numeric
  - `longitud`: numeric
  - `telefono`: character varying
  - `email_contacto`: character varying
  - `created_at`: timestamp with time zone

## Table: rutas
- **Rows**: 17
- **Columns**:
  - `id`: integer (PRIMARY KEY)
  - `naviera_id`: integer (FK -> navieras)
  - `naviera_nombre`: character varying
  - `nombre_ruta`: character varying
  - `costa_origen`: character varying
  - `puerto_descarga_hub`: character varying
  - `admite_roro`: boolean
  - `servicio_terrestre_integrado`: text
  - `destino_final_sv`: text
  - `created_at`: timestamp with time zone
  - `tramo_terrestre_gt_sv`: text
  - `aduana_fronteriza_gt_sv`: character varying
  - `aduana_interior_sv`: character varying
  - `transporte_terrestre_incluido`: boolean
  - `modalidad_gestion_terrestre`: character varying

