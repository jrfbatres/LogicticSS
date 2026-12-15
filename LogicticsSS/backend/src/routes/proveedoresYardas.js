const express = require('express');
const router = express.Router();
const ProveedoresYardasController = require('../controllers/ProveedoresYardasController');
const requireAdminJwt = require('../middleware/requireAdminJwt');

// Listar todo (proveedores + yardas + precios + cargos + flete terrestre SV) — protegido por JWT Admin
router.get('/', requireAdminJwt, ProveedoresYardasController.listarTodo);

// Yardas habilitadas de proveedores habilitados (público para cotizadores)
router.get('/cercanas', ProveedoresYardasController.listarYardasHabilitadas);

// CRUD Proveedores (Admin JWT)
router.post('/proveedores', requireAdminJwt, ProveedoresYardasController.crearProveedor);
router.patch('/proveedores/:id', requireAdminJwt, ProveedoresYardasController.actualizarProveedor);

// CRUD Yardas (Admin JWT)
router.post('/yardas', requireAdminJwt, ProveedoresYardasController.crearYarda);
router.patch('/yardas/:id', requireAdminJwt, ProveedoresYardasController.actualizarYarda);

// Guardar/actualizar precio por yarda y tipo ('pallet', '10', '20', '40', '45', '40_nor') (Admin JWT)
router.put('/tarifas', requireAdminJwt, ProveedoresYardasController.guardarTarifa);

// Guardar/actualizar tarifas por pallet (Admin JWT)
router.post('/tarifas-pallets', requireAdminJwt, ProveedoresYardasController.crearTarifaPallet);
router.put('/tarifas-pallets/:id', requireAdminJwt, ProveedoresYardasController.actualizarTarifaPallet);

// Actualizar precio de vehículo por yarda y categoría (Admin JWT)
router.put('/tarifas-vehiculos', requireAdminJwt, ProveedoresYardasController.guardarTarifaVehiculo);

// Actualizar cargo global (aduana, menaje, placas, servicios) (Admin JWT)
router.put('/cargos/:clave', requireAdminJwt, ProveedoresYardasController.actualizarCargo);

// Actualizar regla de flete terrestre El Salvador (Admin JWT)
router.put('/flete-terrestre-sv/:id', requireAdminJwt, ProveedoresYardasController.actualizarFleteTerrestreSv);

// Países destino para cotización de vehículos (público GET, Admin JWT escritura)
router.get('/paises-destino', ProveedoresYardasController.listarPaisesDestino);
router.post('/paises-destino', requireAdminJwt, ProveedoresYardasController.crearPaisDestino);
router.patch('/paises-destino/:id', requireAdminJwt, ProveedoresYardasController.actualizarPaisDestino);

// Cotizaciones guardadas (público POST desde cotizador, Admin JWT GET para historial)
router.get('/cotizaciones', requireAdminJwt, ProveedoresYardasController.listarCotizaciones);
router.post('/cotizaciones', ProveedoresYardasController.guardarCotizacion);

module.exports = router;
