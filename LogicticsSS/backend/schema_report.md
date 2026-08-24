# Database Schema Introspection

## Table: catalogo_codigos
- **Rows**: 173
- **Columns**:
  - `id`: integer (PRIMARY KEY)
  - `nombre`: character varying
  - `abreviatura`: character varying
  - `categoria`: character varying
  - `descripcion`: text
  - `creado_en`: timestamp with time zone
  - `total_preguntas`: integer
  - `preguntas_facil`: integer
  - `preguntas_intermedio`: integer
  - `preguntas_dificil`: integer
  - `preguntas_trampa`: integer
  - `cantidad_preguntas`: integer
  - `porcentaje`: numeric
  - `ban_estudiar`: character varying

## Table: usuario_pagos
- **Rows**: 24
- **Columns**:
  - `id`: integer (PRIMARY KEY)
  - `usuario_id`: uuid
  - `identificador_enlace`: character varying
  - `url_enlace`: character varying
  - `monto`: numeric
  - `nombre_producto`: character varying
  - `meses_duracion`: integer
  - `estado`: character varying
  - `fecha_creacion`: timestamp without time zone
  - `fecha_pago`: timestamp without time zone
  - `fecha_vencimiento`: timestamp without time zone
  - `id_wompi`: integer

## Table: usuarios
- **Rows**: 3
- **Columns**:
  - `id`: uuid (PRIMARY KEY)
  - `id`: integer (PRIMARY KEY)
  - `id`: uuid (PRIMARY KEY)
  - `nombre`: character varying
  - `nombre`: character varying
  - `email`: character varying
  - `clave`: character varying
  - `password_hash`: character varying
  - `correo`: character varying
  - `clave`: character varying
  - `ban_asistente`: character
  - `rol`: character varying
  - `fecha_pago`: date
  - `creado_en`: timestamp with time zone
  - `ban_asesor`: character
  - `fecha_vence`: date
  - `ban_nodos_libres`: character varying
  - `ban_administrador`: character
  - `fecha_vigencia`: timestamp without time zone
  - `ban_pago`: character varying
  - `usuario_id`: character varying
  - `creado_en`: timestamp with time zone
  - `actualizado_en`: timestamp with time zone
  - `ultima_nota`: numeric
  - `rol`: character varying
  - `ban_fundador`: boolean
  - `cantidad_invitaciones`: integer
  - `ban_plan`: character varying
  - `ban_cambiar_clave`: boolean

## Table: resultados_examenes
- **Rows**: 0
- **Columns**:
  - `id`: uuid (PRIMARY KEY)
  - `usuario_id`: uuid (FK -> usuarios)
  - `examen_id`: uuid (FK -> examenes)
  - `puntaje`: integer
  - `estado`: character varying
  - `completado_en`: timestamp with time zone

## Table: preguntas
- **Rows**: 2344
- **Columns**:
  - `id`: uuid (PRIMARY KEY)
  - `id`: uuid (PRIMARY KEY)
  - `ley_id`: integer (FK -> leyes)
  - `examen_id`: uuid (FK -> examenes)
  - `texto_pregunta`: text
  - `nodo_id`: character varying (FK -> nodos)
  - `referencia_legal`: text
  - `texto_pregunta`: text
  - `referencia_legal`: text
  - `creado_en`: timestamp with time zone
  - `articulo`: text
  - `codigo`: text
  - `articulo`: text
  - `explicacion`: text
  - `nivel`: character varying
  - `tema`: text
  - `orden`: integer
  - `creado_en`: timestamp with time zone
  - `nivel`: character varying
  - `examen_id`: uuid (FK -> examenes)
  - `explicacion`: text
  - `orden`: integer
  - `ban_mostrar`: character
  - `codigo_id`: integer
  - `temas_grupo`: text
  - `area`: text
  - `titulo_seccion`: text
  - `tema_especifico`: text
  - `subtema`: text

## Table: opciones
- **Rows**: 8814
- **Columns**:
  - `id`: uuid (PRIMARY KEY)
  - `id`: uuid (PRIMARY KEY)
  - `pregunta_id`: uuid (FK -> preguntas)
  - `pregunta_id`: uuid (FK -> preguntas)
  - `texto_opcion`: text
  - `texto_opcion`: text
  - `es_correcta`: boolean
  - `es_correcta`: boolean
  - `orden`: integer
  - `orden`: integer

## Table: sesiones_estudio
- **Rows**: 50
- **Columns**:
  - `id`: uuid (PRIMARY KEY)
  - `usuario_id`: uuid (FK -> usuarios)
  - `tipo_sesion`: character varying
  - `tema_especifico`: character varying
  - `nivel_dificultad`: character varying
  - `puntaje_obtenido`: integer
  - `total_preguntas`: integer
  - `estado`: character varying
  - `creado_en`: timestamp with time zone
  - `completado_en`: timestamp with time zone

## Table: respuestas_usuario
- **Rows**: 44
- **Columns**:
  - `id`: uuid (PRIMARY KEY)
  - `usuario_id`: uuid (FK -> usuarios)
  - `sesion_id`: uuid (FK -> sesiones_estudio)
  - `pregunta_id`: uuid (FK -> preguntas)
  - `opcion_seleccionada_id`: uuid (FK -> opciones)
  - `es_correcta`: boolean
  - `creado_en`: timestamp with time zone

## Table: progreso_temas
- **Rows**: 43
- **Columns**:
  - `usuario_id`: uuid (PRIMARY KEY) (FK -> usuarios)
  - `tema`: character varying (PRIMARY KEY)
  - `nivel_actual`: character varying
  - `preguntas_completadas_nivel`: integer
  - `aciertos_totales`: integer
  - `intentos_totales`: integer
  - `ultima_actividad`: timestamp with time zone

## Table: simulacros_preguntas
- **Rows**: 513
- **Columns**:
  - `id`: uuid (PRIMARY KEY)
  - `sesion_id`: uuid (FK -> sesiones_estudio)
  - `pregunta_id`: uuid (FK -> preguntas)
  - `creado_en`: timestamp with time zone

## Table: articulos
- **Rows**: 2263
- **Columns**:
  - `id`: integer (PRIMARY KEY)
  - `id`: integer (PRIMARY KEY)
  - `ley_id`: integer (FK -> leyes)
  - `codigo_id`: integer (FK -> catalogo_codigos)
  - `nodo_id`: character varying (FK -> nodos)
  - `numero_articulo`: character varying
  - `tema`: character varying
  - `numero`: character varying
  - `resumen`: text
  - `tema`: text
  - `contenido`: text
  - `idea_clave`: text
  - `palabras_clave`: text
  - `resumen`: text
  - `idea_clave`: text
  - `errores_comunes`: text
  - `palabras_clave`: text
  - `truco_memoria`: text
  - `nivel_importancia`: character varying
  - `errores_comunes`: text
  - `creado_en`: timestamp with time zone
  - `truco_memoria`: text
  - `nivel_importancia`: character varying
  - `contenido`: text
  - `creado_en`: timestamp with time zone
  - `titulo_seccion`: text
  - `tema_especifico`: text
  - `subtema`: text

## Table: wompi_config
- **Rows**: 1
- **Columns**:
  - `id`: integer (PRIMARY KEY)
  - `app_id`: character varying
  - `api_secret`: character varying
  - `created_at`: timestamp without time zone
  - `url_serenotario`: character varying
  - `url_webhook`: character varying

## Table: analisis_cobertura_legal
- **Rows**: 161
- **Columns**:
  - `codigo_id`: integer
  - `nombre_codigo`: character varying
  - `area`: text
  - `total_preguntas`: bigint

## Table: wompi_transactions
- **Rows**: 0
- **Columns**:
  - `id`: integer (PRIMARY KEY)
  - `id_transaccion`: character varying
  - `identificador_enlace_comercio`: character varying
  - `monto`: numeric
  - `resultado_transaccion`: character varying
  - `es_productiva`: boolean
  - `payload`: jsonb
  - `created_at`: timestamp without time zone

## Table: medallas
- **Rows**: 0
- **Columns**:
  - `id`: uuid (PRIMARY KEY)
  - `usuario_id`: uuid (FK -> usuarios)
  - `tipo_medalla`: character varying
  - `titulo`: character varying
  - `descripcion`: text
  - `icono`: character varying
  - `creado_en`: timestamp with time zone

