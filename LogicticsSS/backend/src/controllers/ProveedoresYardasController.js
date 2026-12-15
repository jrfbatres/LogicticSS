const pool = require('../config/db');

function haversineMiles(lat1, lon1, lat2, lon2) {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 3958.8; // Earth radius in miles
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Number((R * c).toFixed(1));
}

async function loadCargosMap() {
  const res = await pool.query(`SELECT clave, monto_usd FROM "LogicticSS".config_cargos_cotizacion`);
  const map = {};
  for (const row of res.rows) {
    map[row.clave] = parseFloat(row.monto_usd);
  }
  return map;
}

async function loadFleteTerrestreSv() {
  try {
    const res = await pool.query(`
      SELECT id, pais_codigo, origen_aduana, tipo_contenedor, km_min, km_max,
             tarifa_base_usd, precio_por_km_usd, margen_porcentaje, tarifa_minima_usd,
             habilitado, notas
      FROM "LogicticSS".catalogo_flete_terrestre_sv
      WHERE habilitado = TRUE
      ORDER BY km_min ASC, id ASC
    `);
    return res.rows.map((r) => ({
      id: r.id,
      pais_codigo: r.pais_codigo,
      origen_aduana: r.origen_aduana,
      tipo_contenedor: r.tipo_contenedor,
      km_min: parseFloat(r.km_min),
      km_max: r.km_max !== null ? parseFloat(r.km_max) : null,
      tarifa_base_usd: parseFloat(r.tarifa_base_usd),
      precio_por_km_usd: parseFloat(r.precio_por_km_usd),
      margen_porcentaje: parseFloat(r.margen_porcentaje),
      tarifa_minima_usd: parseFloat(r.tarifa_minima_usd),
      notas: r.notas || null
    }));
  } catch (err) {
    console.warn('[ProveedoresYardasController] catalogo_flete_terrestre_sv no disponible:', err.message);
    return [];
  }
}

class ProveedoresYardasController {
  // GET /api/v1/proveedores-yardas
  // Lista completa de proveedores con sus yardas, precios y cargos globales
  static async listarTodo(req, res) {
    try {
      const [provRes, yardasRes, tarifasRes, tarifasPalletRes, tarifasVehRes, cargos, fleteTerrestreSv] = await Promise.all([
        pool.query(`SELECT * FROM "LogicticSS".proveedores_contenedores ORDER BY id ASC`),
        pool.query(`SELECT * FROM "LogicticSS".yardas_contenedores ORDER BY proveedor_id ASC, id ASC`),
        pool.query(`SELECT * FROM "LogicticSS".tarifas_yarda_contenedor ORDER BY yarda_id ASC, destino_codigo ASC, id ASC`),
        pool.query(`SELECT * FROM "LogicticSS".tarifas_yarda_pallet ORDER BY yarda_id ASC, destino_codigo ASC, cantidad_min ASC, id ASC`),
        pool.query(`SELECT * FROM "LogicticSS".tarifas_yarda_vehiculo ORDER BY yarda_id ASC, orden ASC, id ASC`),
        loadCargosMap(),
        loadFleteTerrestreSv()
      ]);

      const tarifasByYardaDest = {};
      for (const t of tarifasRes.rows) {
        const dest = t.destino_codigo || 'SV';
        if (!tarifasByYardaDest[t.yarda_id]) tarifasByYardaDest[t.yarda_id] = {};
        if (!tarifasByYardaDest[t.yarda_id][dest]) tarifasByYardaDest[t.yarda_id][dest] = {};
        tarifasByYardaDest[t.yarda_id][dest][t.tipo_contenedor] = {
          id: t.id,
          destino_codigo: dest,
          tipo_contenedor: t.tipo_contenedor,
          precio_usd: t.precio_usd !== null ? parseFloat(t.precio_usd) : null,
          descarga_usd: t.descarga_usd !== null && t.descarga_usd !== undefined ? parseFloat(t.descarga_usd) : null,
          moneda: t.moneda || 'USD',
          fecha_actualizacion: t.fecha_actualizacion,
          vigencia_confirmada: Boolean(t.vigencia_confirmada),
          notas: t.notas || null,
          habilitado: t.habilitado
        };
      }

      const palletsByYardaDest = {};
      for (const tp of tarifasPalletRes.rows) {
        const dest = tp.destino_codigo || 'SV';
        if (!palletsByYardaDest[tp.yarda_id]) palletsByYardaDest[tp.yarda_id] = {};
        if (!palletsByYardaDest[tp.yarda_id][dest]) palletsByYardaDest[tp.yarda_id][dest] = [];
        palletsByYardaDest[tp.yarda_id][dest].push({
          id: tp.id,
          destino_codigo: dest,
          cantidad_min: tp.cantidad_min,
          cantidad_max: tp.cantidad_max,
          tipo_calculo: tp.tipo_calculo,
          precio_usd: tp.precio_usd !== null ? parseFloat(tp.precio_usd) : null,
          moneda: tp.moneda || 'USD',
          pendiente_confirmacion: Boolean(tp.pendiente_confirmacion),
          fecha_actualizacion: tp.fecha_actualizacion,
          vigencia_confirmada: Boolean(tp.vigencia_confirmada),
          notas: tp.notas || null,
          habilitado: tp.habilitado
        });
      }

      const tarifasVehByYarda = {};
      for (const tv of tarifasVehRes.rows) {
        const pais = tv.pais_destino_codigo || 'SV';
        if (!tarifasVehByYarda[tv.yarda_id]) tarifasVehByYarda[tv.yarda_id] = {};
        if (!tarifasVehByYarda[tv.yarda_id][pais]) tarifasVehByYarda[tv.yarda_id][pais] = {};
        tarifasVehByYarda[tv.yarda_id][pais][tv.categoria_codigo] = {
          id: tv.id,
          pais_destino_codigo: pais,
          categoria_codigo: tv.categoria_codigo,
          categoria_nombre: tv.categoria_nombre,
          descripcion: tv.descripcion,
          largo_max_pies: tv.largo_max_pies !== null ? parseFloat(tv.largo_max_pies) : null,
          alto_max_pies: tv.alto_max_pies !== null ? parseFloat(tv.alto_max_pies) : null,
          precio_usd: parseFloat(tv.precio_usd),
          habilitado: tv.habilitado,
          orden: tv.orden
        };
      }

      const yardasByProv = {};
      for (const y of yardasRes.rows) {
        if (!yardasByProv[y.proveedor_id]) yardasByProv[y.proveedor_id] = [];
        const porDest = tarifasByYardaDest[y.id] || {};
        const palletsPorDest = palletsByYardaDest[y.id] || {};
        const porPais = tarifasVehByYarda[y.id] || {};
        yardasByProv[y.proveedor_id].push({
          ...y,
          latitud: parseFloat(y.latitud),
          longitud: parseFloat(y.longitud),
          tarifas: porDest['SV'] || {},
          tarifas_por_destino: porDest,
          tarifas_pallets_por_destino: palletsPorDest,
          tarifas_vehiculos: porPais['SV'] || {},
          tarifas_vehiculos_por_pais: porPais
        });
      }

      const data = provRes.rows.map((p) => ({
        ...p,
        cargo_bl_usd: p.cargo_bl_usd !== null && p.cargo_bl_usd !== undefined ? parseFloat(p.cargo_bl_usd) : 75,
        yardas: yardasByProv[p.id] || []
      }));

      res.json({ success: true, data, cargos, flete_terrestre_sv: fleteTerrestreSv });
    } catch (err) {
      console.error('[ProveedoresYardasController] listarTodo error:', err);
      res.status(500).json({ success: false, error: 'Error al consultar proveedores y yardas' });
    }
  }

  // GET /api/v1/proveedores-yardas/cercanas?lat=...&lng=...
  // Solo yardas habilitadas de proveedores habilitados, con BL, descarga, tarifas y cargos globales
  static async listarYardasHabilitadas(req, res) {
    try {
      const lat = req.query.lat !== undefined ? parseFloat(req.query.lat) : null;
      const lng = req.query.lng !== undefined ? parseFloat(req.query.lng) : null;
      const hasCoords = lat !== null && lng !== null && !isNaN(lat) && !isNaN(lng);

      const [yardasRes, cargos, fleteTerrestreSv] = await Promise.all([
        pool.query(`
          SELECT
            y.id,
            y.proveedor_id,
            p.nombre AS proveedor_nombre,
            p.cargo_bl_usd,
            y.nombre,
            y.ciudad,
            y.estado,
            y.codigo_estado,
            y.direccion,
            y.latitud,
            y.longitud,
            y.habilitado
          FROM "LogicticSS".yardas_contenedores y
          JOIN "LogicticSS".proveedores_contenedores p ON p.id = y.proveedor_id
          WHERE p.habilitado = TRUE
            AND y.habilitado = TRUE
          ORDER BY p.id ASC, y.id ASC
        `),
        loadCargosMap(),
        loadFleteTerrestreSv()
      ]);

      const yardaIds = yardasRes.rows.map((y) => y.id);
      const tarifasByYardaDest = {};
      const palletsByYardaDest = {};
      const tarifasVehByYarda = {};

      if (yardaIds.length > 0) {
        const [tarifasRes, tarifasPalletRes, tarifasVehRes] = await Promise.all([
          pool.query(`SELECT * FROM "LogicticSS".tarifas_yarda_contenedor WHERE yarda_id = ANY($1::int[])`, [yardaIds]),
          pool.query(`SELECT * FROM "LogicticSS".tarifas_yarda_pallet WHERE yarda_id = ANY($1::int[]) ORDER BY cantidad_min ASC, id ASC`, [yardaIds]),
          pool.query(`SELECT * FROM "LogicticSS".tarifas_yarda_vehiculo WHERE yarda_id = ANY($1::int[]) ORDER BY orden ASC, id ASC`, [yardaIds])
        ]);
        for (const t of tarifasRes.rows) {
          const dest = t.destino_codigo || 'SV';
          if (!tarifasByYardaDest[t.yarda_id]) tarifasByYardaDest[t.yarda_id] = {};
          if (!tarifasByYardaDest[t.yarda_id][dest]) tarifasByYardaDest[t.yarda_id][dest] = {};
          tarifasByYardaDest[t.yarda_id][dest][t.tipo_contenedor] = {
            id: t.id,
            destino_codigo: dest,
            tipo_contenedor: t.tipo_contenedor,
            precio_usd: t.precio_usd !== null ? parseFloat(t.precio_usd) : null,
            descarga_usd: t.descarga_usd !== null && t.descarga_usd !== undefined ? parseFloat(t.descarga_usd) : null,
            moneda: t.moneda || 'USD',
            fecha_actualizacion: t.fecha_actualizacion,
            vigencia_confirmada: Boolean(t.vigencia_confirmada),
            notas: t.notas || null,
            habilitado: t.habilitado
          };
        }
        for (const tp of tarifasPalletRes.rows) {
          const dest = tp.destino_codigo || 'SV';
          if (!palletsByYardaDest[tp.yarda_id]) palletsByYardaDest[tp.yarda_id] = {};
          if (!palletsByYardaDest[tp.yarda_id][dest]) palletsByYardaDest[tp.yarda_id][dest] = [];
          palletsByYardaDest[tp.yarda_id][dest].push({
            id: tp.id,
            destino_codigo: dest,
            cantidad_min: tp.cantidad_min,
            cantidad_max: tp.cantidad_max,
            tipo_calculo: tp.tipo_calculo,
            precio_usd: tp.precio_usd !== null ? parseFloat(tp.precio_usd) : null,
            moneda: tp.moneda || 'USD',
            pendiente_confirmacion: Boolean(tp.pendiente_confirmacion),
            fecha_actualizacion: tp.fecha_actualizacion,
            vigencia_confirmada: Boolean(tp.vigencia_confirmada),
            notas: tp.notas || null,
            habilitado: tp.habilitado
          });
        }
        for (const tv of tarifasVehRes.rows) {
          const pais = tv.pais_destino_codigo || 'SV';
          if (!tarifasVehByYarda[tv.yarda_id]) tarifasVehByYarda[tv.yarda_id] = {};
          if (!tarifasVehByYarda[tv.yarda_id][pais]) tarifasVehByYarda[tv.yarda_id][pais] = {};
          tarifasVehByYarda[tv.yarda_id][pais][tv.categoria_codigo] = {
            id: tv.id,
            pais_destino_codigo: pais,
            categoria_codigo: tv.categoria_codigo,
            categoria_nombre: tv.categoria_nombre,
            descripcion: tv.descripcion,
            largo_max_pies: tv.largo_max_pies !== null ? parseFloat(tv.largo_max_pies) : null,
            alto_max_pies: tv.alto_max_pies !== null ? parseFloat(tv.alto_max_pies) : null,
            precio_usd: parseFloat(tv.precio_usd),
            habilitado: tv.habilitado,
            orden: tv.orden
          };
        }
      }

      const paisFiltro = (req.query.paisDestino || 'SV').toString().trim().toUpperCase();
      const destContFiltro = (req.query.destino || 'SV').toString().trim().toUpperCase();
      const yardas = yardasRes.rows.map((y) => {
        const yLat = parseFloat(y.latitud);
        const yLng = parseFloat(y.longitud);
        const porDest = tarifasByYardaDest[y.id] || {};
        const palletsPorDest = palletsByYardaDest[y.id] || {};
        const porPais = tarifasVehByYarda[y.id] || {};
        return {
          id: y.id,
          proveedor_id: y.proveedor_id,
          proveedor_nombre: y.proveedor_nombre,
          cargo_bl_usd: y.cargo_bl_usd !== null && y.cargo_bl_usd !== undefined ? parseFloat(y.cargo_bl_usd) : 75,
          nombre: y.nombre,
          ciudad: y.ciudad,
          estado: y.estado,
          codigo_estado: y.codigo_estado,
          direccion: y.direccion,
          latitude: yLat,
          longitude: yLng,
          distance_miles: hasCoords ? haversineMiles(lat, lng, yLat, yLng) : null,
          tarifas: porDest[destContFiltro] || porDest['SV'] || {},
          tarifas_por_destino: porDest,
          tarifas_pallets_por_destino: palletsPorDest,
          tarifas_vehiculos: porPais[paisFiltro] || {},
          tarifas_vehiculos_por_pais: porPais
        };
      });

      if (hasCoords) {
        yardas.sort((a, b) => (a.distance_miles ?? 99999) - (b.distance_miles ?? 99999));
      }

      res.json({ success: true, data: yardas, cargos, flete_terrestre_sv: fleteTerrestreSv });
    } catch (err) {
      console.error('[ProveedoresYardasController] listarYardasHabilitadas error:', err);
      res.status(500).json({ success: false, error: 'Error al consultar yardas habilitadas' });
    }
  }

  // POST /api/v1/proveedores-yardas/proveedores
  static async crearProveedor(req, res) {
    try {
      const { nombre, habilitado = true, cargo_bl_usd = 75, notas = null } = req.body;
      if (!nombre || !nombre.trim()) {
        return res.status(400).json({ success: false, error: 'El nombre del proveedor es requerido' });
      }
      const result = await pool.query(
        `INSERT INTO "LogicticSS".proveedores_contenedores (nombre, habilitado, cargo_bl_usd, notas)
         VALUES ($1, $2, $3, $4)
         RETURNING *`,
        [nombre.trim(), Boolean(habilitado), cargo_bl_usd, notas]
      );
      res.status(201).json({ success: true, data: result.rows[0] });
    } catch (err) {
      console.error('[ProveedoresYardasController] crearProveedor error:', err);
      res.status(500).json({ success: false, error: err.message });
    }
  }

  // PATCH /api/v1/proveedores-yardas/proveedores/:id
  static async actualizarProveedor(req, res) {
    try {
      const { id } = req.params;
      const { nombre, habilitado, cargo_bl_usd, notas } = req.body;
      const result = await pool.query(
        `UPDATE "LogicticSS".proveedores_contenedores
         SET nombre = COALESCE($1, nombre),
             habilitado = COALESCE($2, habilitado),
             cargo_bl_usd = COALESCE($3, cargo_bl_usd),
             notas = COALESCE($4, notas),
             updated_at = CURRENT_TIMESTAMP
         WHERE id = $5
         RETURNING *`,
        [nombre ?? null, typeof habilitado === 'boolean' ? habilitado : null, cargo_bl_usd !== undefined ? cargo_bl_usd : null, notas ?? null, id]
      );
      if (result.rows.length === 0) {
        return res.status(404).json({ success: false, error: 'Proveedor no encontrado' });
      }
      res.json({ success: true, data: result.rows[0] });
    } catch (err) {
      console.error('[ProveedoresYardasController] actualizarProveedor error:', err);
      res.status(500).json({ success: false, error: err.message });
    }
  }

  // POST /api/v1/proveedores-yardas/yardas
  static async crearYarda(req, res) {
    try {
      const { proveedor_id, nombre, ciudad, estado, codigo_estado = null, direccion = null, latitud, longitud, habilitado = true } = req.body;
      if (!proveedor_id || !nombre || !ciudad || !estado || latitud === undefined || longitud === undefined) {
        return res.status(400).json({ success: false, error: 'Faltan campos requeridos para la yarda' });
      }
      const result = await pool.query(
        `INSERT INTO "LogicticSS".yardas_contenedores
          (proveedor_id, nombre, ciudad, estado, codigo_estado, direccion, latitud, longitud, habilitado)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
         RETURNING *`,
        [proveedor_id, nombre.trim(), ciudad.trim(), estado.trim(), codigo_estado, direccion, latitud, longitud, Boolean(habilitado)]
      );
      res.status(201).json({ success: true, data: result.rows[0] });
    } catch (err) {
      console.error('[ProveedoresYardasController] crearYarda error:', err);
      res.status(500).json({ success: false, error: err.message });
    }
  }

  // PATCH /api/v1/proveedores-yardas/yardas/:id
  static async actualizarYarda(req, res) {
    try {
      const { id } = req.params;
      const { nombre, ciudad, estado, codigo_estado, direccion, latitud, longitud, habilitado } = req.body;
      const result = await pool.query(
        `UPDATE "LogicticSS".yardas_contenedores
         SET nombre = COALESCE($1, nombre),
             ciudad = COALESCE($2, ciudad),
             estado = COALESCE($3, estado),
             codigo_estado = COALESCE($4, codigo_estado),
             direccion = COALESCE($5, direccion),
             latitud = COALESCE($6, latitud),
             longitud = COALESCE($7, longitud),
             habilitado = COALESCE($8, habilitado),
             updated_at = CURRENT_TIMESTAMP
         WHERE id = $9
         RETURNING *`,
        [
          nombre ?? null,
          ciudad ?? null,
          estado ?? null,
          codigo_estado ?? null,
          direccion ?? null,
          latitud !== undefined ? latitud : null,
          longitud !== undefined ? longitud : null,
          typeof habilitado === 'boolean' ? habilitado : null,
          id
        ]
      );
      if (result.rows.length === 0) {
        return res.status(404).json({ success: false, error: 'Yarda no encontrada' });
      }
      res.json({ success: true, data: result.rows[0] });
    } catch (err) {
      console.error('[ProveedoresYardasController] actualizarYarda error:', err);
      res.status(500).json({ success: false, error: err.message });
    }
  }

  // PUT /api/v1/proveedores-yardas/tarifas
  static async guardarTarifa(req, res) {
    try {
      const { yarda_id, destino_codigo = 'SV', tipo_contenedor, precio_usd = null, descarga_usd = null, habilitado = true, notas = null } = req.body;
      const tiposValidos = ['pallet', '10', '20', '40', '45', '40_nor'];
      if (!yarda_id || !tiposValidos.includes(tipo_contenedor)) {
        return res.status(400).json({ success: false, error: 'yarda_id y tipo_contenedor (pallet, 10, 20, 40, 45, 40_nor) son requeridos' });
      }
      const dest = String(destino_codigo).trim().toUpperCase();
      const result = await pool.query(
        `INSERT INTO "LogicticSS".tarifas_yarda_contenedor (yarda_id, destino_codigo, tipo_contenedor, precio_usd, descarga_usd, notas, habilitado)
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         ON CONFLICT (yarda_id, destino_codigo, tipo_contenedor)
         DO UPDATE SET
           precio_usd = EXCLUDED.precio_usd,
           descarga_usd = COALESCE(EXCLUDED.descarga_usd, tarifas_yarda_contenedor.descarga_usd),
           notas = COALESCE(EXCLUDED.notas, tarifas_yarda_contenedor.notas),
           habilitado = EXCLUDED.habilitado,
           updated_at = CURRENT_TIMESTAMP
         RETURNING *`,
        [yarda_id, dest, tipo_contenedor, precio_usd === '' ? null : precio_usd, descarga_usd === '' ? null : descarga_usd, notas, Boolean(habilitado)]
      );
      res.json({ success: true, data: result.rows[0] });
    } catch (err) {
      console.error('[ProveedoresYardasController] guardarTarifa error:', err);
      res.status(500).json({ success: false, error: err.message });
    }
  }

  // POST /api/v1/proveedores-yardas/tarifas-pallets
  static async crearTarifaPallet(req, res) {
    try {
      const {
        yarda_id,
        destino_codigo = 'SV',
        cantidad_min = 1,
        cantidad_max = null,
        tipo_calculo = 'TOTAL_FIJO',
        precio_usd = null,
        pendiente_confirmacion = false,
        notas = null
      } = req.body || {};
      if (!yarda_id) {
        return res.status(400).json({ success: false, error: 'yarda_id es requerido' });
      }
      const dest = String(destino_codigo).trim().toUpperCase();
      const tipo = tipo_calculo === 'POR_PALLET' ? 'POR_PALLET' : 'TOTAL_FIJO';
      const result = await pool.query(
        `INSERT INTO "LogicticSS".tarifas_yarda_pallet
          (yarda_id, destino_codigo, cantidad_min, cantidad_max, tipo_calculo, precio_usd, pendiente_confirmacion, notas, habilitado)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, TRUE)
         RETURNING *`,
        [
          parseInt(yarda_id, 10),
          dest,
          parseInt(cantidad_min, 10) || 1,
          cantidad_max === '' || cantidad_max === null ? null : parseInt(cantidad_max, 10),
          tipo,
          precio_usd === '' || precio_usd === null ? null : parseFloat(precio_usd),
          Boolean(pendiente_confirmacion),
          notas
        ]
      );
      res.status(201).json({ success: true, data: result.rows[0] });
    } catch (err) {
      console.error('[ProveedoresYardasController] crearTarifaPallet error:', err);
      res.status(500).json({ success: false, error: err.message });
    }
  }

  // PUT /api/v1/proveedores-yardas/tarifas-pallets/:id
  static async actualizarTarifaPallet(req, res) {
    try {
      const { id } = req.params;
      const {
        cantidad_min,
        cantidad_max,
        tipo_calculo,
        precio_usd,
        pendiente_confirmacion,
        notas,
        habilitado
      } = req.body || {};
      const result = await pool.query(
        `UPDATE "LogicticSS".tarifas_yarda_pallet
         SET cantidad_min = COALESCE($1, cantidad_min),
             cantidad_max = $2,
             tipo_calculo = COALESCE($3, tipo_calculo),
             precio_usd = $4,
             pendiente_confirmacion = COALESCE($5, pendiente_confirmacion),
             notas = COALESCE($6, notas),
             habilitado = COALESCE($7, habilitado),
             updated_at = CURRENT_TIMESTAMP
         WHERE id = $8
         RETURNING *`,
        [
          cantidad_min !== undefined ? parseInt(cantidad_min, 10) : null,
          cantidad_max === '' || cantidad_max === null || cantidad_max === undefined ? null : parseInt(cantidad_max, 10),
          tipo_calculo ? (tipo_calculo === 'POR_PALLET' ? 'POR_PALLET' : 'TOTAL_FIJO') : null,
          precio_usd === '' || precio_usd === null || precio_usd === undefined ? null : parseFloat(precio_usd),
          typeof pendiente_confirmacion === 'boolean' ? pendiente_confirmacion : null,
          notas ?? null,
          typeof habilitado === 'boolean' ? habilitado : null,
          id
        ]
      );
      if (result.rows.length === 0) {
        return res.status(404).json({ success: false, error: 'Tarifa de pallet no encontrada' });
      }
      res.json({ success: true, data: result.rows[0] });
    } catch (err) {
      console.error('[ProveedoresYardasController] actualizarTarifaPallet error:', err);
      res.status(500).json({ success: false, error: err.message });
    }
  }

  // PUT /api/v1/proveedores-yardas/tarifas-vehiculos
  static async guardarTarifaVehiculo(req, res) {
    try {
      const {
        yarda_id,
        pais_destino_codigo = 'SV',
        categoria_codigo,
        categoria_nombre = categoria_codigo,
        descripcion = '',
        largo_max_pies = null,
        alto_max_pies = null,
        precio_usd,
        habilitado = true,
        orden = 0
      } = req.body;
      if (!yarda_id || !categoria_codigo || precio_usd === undefined || isNaN(parseFloat(precio_usd))) {
        return res.status(400).json({ success: false, error: 'yarda_id, categoria_codigo y precio_usd son requeridos' });
      }
      const pais = String(pais_destino_codigo).trim().toUpperCase();
      const result = await pool.query(
        `INSERT INTO "LogicticSS".tarifas_yarda_vehiculo
          (yarda_id, pais_destino_codigo, categoria_codigo, categoria_nombre, descripcion, largo_max_pies, alto_max_pies, precio_usd, habilitado, orden)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
         ON CONFLICT (yarda_id, pais_destino_codigo, categoria_codigo)
         DO UPDATE SET
           precio_usd = EXCLUDED.precio_usd,
           habilitado = EXCLUDED.habilitado,
           categoria_nombre = COALESCE(NULLIF(EXCLUDED.categoria_nombre, ''), tarifas_yarda_vehiculo.categoria_nombre),
           descripcion = COALESCE(NULLIF(EXCLUDED.descripcion, ''), tarifas_yarda_vehiculo.descripcion),
           updated_at = CURRENT_TIMESTAMP
         RETURNING *`,
        [yarda_id, pais, categoria_codigo, categoria_nombre, descripcion, largo_max_pies, alto_max_pies, parseFloat(precio_usd), Boolean(habilitado), orden]
      );
      res.json({ success: true, data: result.rows[0] });
    } catch (err) {
      console.error('[ProveedoresYardasController] guardarTarifaVehiculo error:', err);
      res.status(500).json({ success: false, error: err.message });
    }
  }

  // PUT /api/v1/proveedores-yardas/cargos/:clave
  static async actualizarCargo(req, res) {
    try {
      const { clave } = req.params;
      const { monto_usd } = req.body;
      if (monto_usd === undefined || isNaN(parseFloat(monto_usd))) {
        return res.status(400).json({ success: false, error: 'monto_usd numérico es requerido' });
      }
      const result = await pool.query(
        `UPDATE "LogicticSS".config_cargos_cotizacion
         SET monto_usd = $1, updated_at = CURRENT_TIMESTAMP
         WHERE clave = $2
         RETURNING *`,
        [parseFloat(monto_usd), clave]
      );
      if (result.rows.length === 0) {
        return res.status(404).json({ success: false, error: 'Cargo no encontrado' });
      }
      res.json({ success: true, data: result.rows[0] });
    } catch (err) {
      console.error('[ProveedoresYardasController] actualizarCargo error:', err);
      res.status(500).json({ success: false, error: err.message });
    }
  }

  // PUT /api/v1/proveedores-yardas/flete-terrestre-sv/:id
  static async actualizarFleteTerrestreSv(req, res) {
    try {
      const { id } = req.params;
      const { tarifa_base_usd, precio_por_km_usd, margen_porcentaje, tarifa_minima_usd, notas } = req.body || {};
      const result = await pool.query(
        `UPDATE "LogicticSS".catalogo_flete_terrestre_sv
         SET tarifa_base_usd = COALESCE($1, tarifa_base_usd),
             precio_por_km_usd = COALESCE($2, precio_por_km_usd),
             margen_porcentaje = COALESCE($3, margen_porcentaje),
             tarifa_minima_usd = COALESCE($4, tarifa_minima_usd),
             notas = COALESCE($5, notas),
             updated_at = CURRENT_TIMESTAMP
         WHERE id = $6
         RETURNING *`,
        [
          tarifa_base_usd !== undefined ? parseFloat(tarifa_base_usd) : null,
          precio_por_km_usd !== undefined ? parseFloat(precio_por_km_usd) : null,
          margen_porcentaje !== undefined ? parseFloat(margen_porcentaje) : null,
          tarifa_minima_usd !== undefined ? parseFloat(tarifa_minima_usd) : null,
          notas ?? null,
          id
        ]
      );
      if (result.rows.length === 0) {
        return res.status(404).json({ success: false, error: 'Regla de flete terrestre no encontrada' });
      }
      res.json({ success: true, data: result.rows[0] });
    } catch (err) {
      console.error('[ProveedoresYardasController] actualizarFleteTerrestreSv error:', err);
      res.status(500).json({ success: false, error: err.message });
    }
  }

  // GET /api/v1/proveedores-yardas/paises-destino
  static async listarPaisesDestino(req, res) {
    try {
      const incluirTodos = req.query.todos === 'true';
      const query = incluirTodos
        ? `SELECT * FROM "LogicticSS".paises_destino_vehiculos ORDER BY orden ASC, id ASC`
        : `SELECT * FROM "LogicticSS".paises_destino_vehiculos WHERE habilitado = TRUE ORDER BY orden ASC, id ASC`;
      const result = await pool.query(query);
      const data = result.rows.map((p) => ({
        ...p,
        latitud: p.latitud !== null ? parseFloat(p.latitud) : null,
        longitud: p.longitud !== null ? parseFloat(p.longitud) : null
      }));
      res.json({ success: true, data });
    } catch (err) {
      console.error('[ProveedoresYardasController] listarPaisesDestino error:', err);
      res.status(500).json({ success: false, error: 'Error al consultar países destino' });
    }
  }

  // POST /api/v1/proveedores-yardas/paises-destino
  static async crearPaisDestino(req, res) {
    try {
      const { codigo, nombre, bandera = null, puerto_principal = null, latitud = null, longitud = null, habilitado = true, orden = 10 } = req.body;
      if (!codigo || !nombre) {
        return res.status(400).json({ success: false, error: 'codigo y nombre son requeridos' });
      }
      const result = await pool.query(
        `INSERT INTO "LogicticSS".paises_destino_vehiculos (codigo, nombre, bandera, puerto_principal, latitud, longitud, habilitado, orden)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
         RETURNING *`,
        [codigo.trim().toUpperCase(), nombre.trim(), bandera, puerto_principal, latitud, longitud, Boolean(habilitado), orden]
      );
      res.status(201).json({ success: true, data: result.rows[0] });
    } catch (err) {
      console.error('[ProveedoresYardasController] crearPaisDestino error:', err);
      res.status(500).json({ success: false, error: err.message });
    }
  }

  // PATCH /api/v1/proveedores-yardas/paises-destino/:id
  static async actualizarPaisDestino(req, res) {
    try {
      const { id } = req.params;
      const { nombre, bandera, puerto_principal, latitud, longitud, habilitado, orden } = req.body;
      const result = await pool.query(
        `UPDATE "LogicticSS".paises_destino_vehiculos
         SET nombre = COALESCE($1, nombre),
             bandera = COALESCE($2, bandera),
             puerto_principal = COALESCE($3, puerto_principal),
             latitud = COALESCE($4, latitud),
             longitud = COALESCE($5, longitud),
             habilitado = COALESCE($6, habilitado),
             orden = COALESCE($7, orden),
             updated_at = CURRENT_TIMESTAMP
         WHERE id = $8
         RETURNING *`,
        [
          nombre ?? null,
          bandera ?? null,
          puerto_principal ?? null,
          latitud !== undefined ? latitud : null,
          longitud !== undefined ? longitud : null,
          typeof habilitado === 'boolean' ? habilitado : null,
          orden !== undefined ? orden : null,
          id
        ]
      );
      if (result.rows.length === 0) {
        return res.status(404).json({ success: false, error: 'País destino no encontrado' });
      }
      res.json({ success: true, data: result.rows[0] });
    } catch (err) {
      console.error('[ProveedoresYardasController] actualizarPaisDestino error:', err);
      res.status(500).json({ success: false, error: err.message });
    }
  }

  // POST /api/v1/proveedores-yardas/cotizaciones
  static async guardarCotizacion(req, res) {
    try {
      const {
        cliente_nombre,
        cliente_telefono,
        tipo_cotizacion,
        origen_zip = null,
        origen_ciudad = null,
        origen_estado = null,
        origen_completo = null,
        proveedor_nombre = null,
        yarda_nombre = null,
        yarda_ubicacion = null,
        distancia_millas = null,
        duracion_estimada = null,
        destino_pais,
        destino_codigo = null,
        destino_departamento = null,
        destino_distrito = null,
        destino_municipio = null,
        distancia_aduana_km = null,
        contenedor_tamano = null,
        cantidad_pallets = null,
        incluye_vehiculo = false,
        vehiculos = [],
        total_usd = null,
        total_sin_carga_usd = null,
        total_con_carga_usd = null,
        grua_usd = 0,
        margen_maritimo_pct = null,
        detalle_costos = {}
      } = req.body || {};

      if (!cliente_nombre || !String(cliente_nombre).trim()) {
        return res.status(400).json({ success: false, error: 'El nombre del cliente es requerido.' });
      }
      if (!cliente_telefono || !String(cliente_telefono).trim()) {
        return res.status(400).json({ success: false, error: 'El número de teléfono es requerido.' });
      }

      const result = await pool.query(
        `INSERT INTO "LogicticSS".cotizaciones_guardadas (
          cliente_nombre, cliente_telefono, tipo_cotizacion,
          origen_zip, origen_ciudad, origen_estado, origen_completo,
          proveedor_nombre, yarda_nombre, yarda_ubicacion, distancia_millas, duracion_estimada,
          destino_pais, destino_codigo, destino_departamento, destino_distrito, destino_municipio, distancia_aduana_km,
          contenedor_tamano, cantidad_pallets, incluye_vehiculo, vehiculos,
          total_usd, total_sin_carga_usd, total_con_carga_usd, grua_usd, margen_maritimo_pct, detalle_costos
        ) VALUES (
          $1, $2, $3,
          $4, $5, $6, $7,
          $8, $9, $10, $11, $12,
          $13, $14, $15, $16, $17, $18,
          $19, $20, $21, $22::jsonb,
          $23, $24, $25, $26, $27, $28::jsonb
        )
        RETURNING *`,
        [
          String(cliente_nombre).trim(),
          String(cliente_telefono).trim(),
          String(tipo_cotizacion || 'VEHICULO').trim().toUpperCase(),
          origen_zip ? String(origen_zip).trim() : null,
          origen_ciudad ? String(origen_ciudad).trim() : null,
          origen_estado ? String(origen_estado).trim() : null,
          origen_completo ? String(origen_completo).trim() : null,
          proveedor_nombre || null,
          yarda_nombre || null,
          yarda_ubicacion || null,
          distancia_millas !== null && distancia_millas !== undefined && !isNaN(Number(distancia_millas)) ? Number(distancia_millas) : null,
          duracion_estimada || null,
          String(destino_pais || 'El Salvador').trim(),
          destino_codigo || null,
          destino_departamento || null,
          destino_distrito || null,
          destino_municipio || null,
          distancia_aduana_km !== null && distancia_aduana_km !== undefined && !isNaN(Number(distancia_aduana_km)) ? Number(distancia_aduana_km) : null,
          contenedor_tamano || null,
          cantidad_pallets !== null && cantidad_pallets !== undefined && !isNaN(Number(cantidad_pallets)) ? parseInt(cantidad_pallets, 10) : null,
          Boolean(incluye_vehiculo),
          JSON.stringify(Array.isArray(vehiculos) ? vehiculos : []),
          total_usd !== null && total_usd !== undefined && !isNaN(Number(total_usd)) ? Number(total_usd) : null,
          total_sin_carga_usd !== null && total_sin_carga_usd !== undefined && !isNaN(Number(total_sin_carga_usd)) ? Number(total_sin_carga_usd) : null,
          total_con_carga_usd !== null && total_con_carga_usd !== undefined && !isNaN(Number(total_con_carga_usd)) ? Number(total_con_carga_usd) : null,
          grua_usd !== null && grua_usd !== undefined && !isNaN(Number(grua_usd)) ? Number(grua_usd) : 0,
          margen_maritimo_pct !== null && margen_maritimo_pct !== undefined && !isNaN(Number(margen_maritimo_pct)) ? Number(margen_maritimo_pct) : null,
          JSON.stringify(detalle_costos && typeof detalle_costos === 'object' ? detalle_costos : {})
        ]
      );

      res.status(201).json({ success: true, data: result.rows[0] });
    } catch (err) {
      console.error('[ProveedoresYardasController] guardarCotizacion error:', err);
      res.status(500).json({ success: false, error: 'Error al guardar la cotización.' });
    }
  }

  // GET /api/v1/proveedores-yardas/cotizaciones
  static async listarCotizaciones(req, res) {
    try {
      const limit = Math.min(200, Math.max(1, parseInt(req.query.limit, 10) || 50));
      const result = await pool.query(
        `SELECT * FROM "LogicticSS".cotizaciones_guardadas ORDER BY creado_en DESC, id DESC LIMIT $1`,
        [limit]
      );
      res.json({ success: true, data: result.rows });
    } catch (err) {
      console.error('[ProveedoresYardasController] listarCotizaciones error:', err);
      res.status(500).json({ success: false, error: 'Error al listar cotizaciones guardadas.' });
    }
  }
}

module.exports = ProveedoresYardasController;
