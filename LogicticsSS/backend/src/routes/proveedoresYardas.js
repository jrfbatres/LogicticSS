const express = require('express');
const router = express.Router();
const ProveedoresYardasController = require('../controllers/ProveedoresYardasController');

// Listar todo (proveedores + yardas + precios, incluyendo deshabilitados)
router.get('/', ProveedoresYardasController.listarTodo);

// Yardas habilitadas de proveedores habilitados (ordenadas por cercanía si viene lat/lng)
router.get('/cercanas', ProveedoresYardasController.listarYardasHabilitadas);

// CRUD Proveedores
router.post('/proveedores', ProveedoresYardasController.crearProveedor);
router.patch('/proveedores/:id', ProveedoresYardasController.actualizarProveedor);

// CRUD Yardas
router.post('/yardas', ProveedoresYardasController.crearYarda);
router.patch('/yardas/:id', ProveedoresYardasController.actualizarYarda);

// Guardar/actualizar precio por yarda y tipo ('pallet', '10', '20', '40')
router.put('/tarifas', ProveedoresYardasController.guardarTarifa);

// Actualizar precio de vehículo por yarda y categoría
router.put('/tarifas-vehiculos', ProveedoresYardasController.guardarTarifaVehiculo);

// Actualizar cargo global (aduana, placas, servicios)
router.put('/cargos/:clave', ProveedoresYardasController.actualizarCargo);

// Países destino para cotización de vehículos (El Salvador, Guatemala, etc.)
router.get('/paises-destino', ProveedoresYardasController.listarPaisesDestino);
router.post('/paises-destino', ProveedoresYardasController.crearPaisDestino);
router.patch('/paises-destino/:id', ProveedoresYardasController.actualizarPaisDestino);

// Cotizaciones guardadas (Contenedores y Vehículos)
router.get('/cotizaciones', ProveedoresYardasController.listarCotizaciones);
router.post('/cotizaciones', ProveedoresYardasController.guardarCotizacion);

module.exports = router;
