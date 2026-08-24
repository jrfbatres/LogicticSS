const express = require('express');
const router = express.Router();
const pool = require('../config/db');

router.get('/health', (req, res) => {
  res.json({ status: 'ok', message: 'Backend is running successfully.' });
});

router.get('/db-test', async (req, res) => {
  try {
    const result = await pool.query('SELECT NOW()');
    res.json({ status: 'ok', time: result.rows[0].now });
  } catch (error) {
    console.error(error);
    res.status(500).json({ status: 'error', message: 'Fallo al conectar con la base de datos' });
  }
});

router.get('/rutas', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM rutas ORDER BY id ASC');
    res.json(result.rows);
  } catch (error) {
    console.error('Error obteniendo rutas:', error);
    res.status(500).json({ status: 'error', message: 'Fallo al obtener las rutas' });
  }
});

router.get('/rutas/:id/instalaciones', async (req, res) => {
  const { id } = req.params;
  try {
    const result = await pool.query(
      'SELECT * FROM ruta_instalaciones WHERE ruta_id = $1 ORDER BY id ASC',
      [id]
    );
    res.json(result.rows);
  } catch (error) {
    console.error(`Error obteniendo instalaciones para ruta ${id}:`, error);
    res.status(500).json({ status: 'error', message: 'Fallo al obtener las instalaciones de la ruta' });
  }
});

router.get('/rutas-completas', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM rutas_completas ORDER BY ruta_id ASC, instalacion_id ASC');
    res.json(result.rows);
  } catch (error) {
    console.error('Error obteniendo rutas completas:', error);
    res.status(500).json({ status: 'error', message: 'Fallo al obtener las rutas completas' });
  }
});

router.get('/rutas-mapeo-total', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM "LogicticSS".rutas_mapeo_total');
    res.json(result.rows);
  } catch (err) {
    console.error('Error fetching rutas_mapeo_total:', err);
    res.status(500).json({ error: 'Error fetching map data' });
  }
});

router.post('/temp-execute', async (req, res) => {
  try {
    const { query, values } = req.body;
    const result = await pool.query(query, values);
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/map-data', async (req, res) => {
  try {
    const rutasRes = await pool.query('SELECT * FROM rutas');
    const instalacionesRes = await pool.query('SELECT * FROM ruta_instalaciones');
    
    const rutas = rutasRes.rows.map(ruta => {
      const instalaciones = instalacionesRes.rows.filter(inst => inst.ruta_id === ruta.id);
      return { ...ruta, instalaciones };
    });
    
    res.json(rutas);
  } catch (error) {
    console.error('Error obteniendo map-data:', error);
    res.status(500).json({ status: 'error', message: 'Fallo al obtener la data para el mapa' });
  }
});

module.exports = router;
