const express = require('express');
const path = require('path');
const cors = require('cors');

const legacyRoutes = require('./routes/legacy');
const bookingRoutes = require('./routes/bookings');

const app = express();

app.use(cors());
app.use(express.json());

// Legacy routes (mounted at /api)
app.use('/api', legacyRoutes);

// New Booking API routes
app.use('/api/v1/bookings', bookingRoutes);

// New Tracking API routes
const trackingRoutes = require('./routes/tracking');
app.use('/api/v1/tracking', trackingRoutes);
// Alias for specific MSC endpoints requested by frontend
app.use('/api/msc', trackingRoutes);

// New Rates API routes
const ratesRoutes = require('./routes/rates');
app.use('/api/v1/rates', ratesRoutes);

// New Referential API routes
const referentialRoutes = require('./routes/referential');
app.use('/api/v1/referential', referentialRoutes);

// SSL Catalogs API routes
const sslCatalogsRoutes = require('./routes/sslCatalogsRoutes');
app.use('/api/v1/catalogs', sslCatalogsRoutes);

// Reporting API routes
const reportingRoutes = require('./routes/reportingRoutes');
app.use('/api/v1/reporting', reportingRoutes);
// Admin API routes
const adminRoutes = require('./routes/adminRoutes');
app.use('/api/v1/admin', adminRoutes);

// Schedule API routes
const scheduleRoutes = require('./routes/scheduleRoutes');
app.use('/api/v1/schedules', scheduleRoutes);

// Routes API
const routesApi = require('./routes/routesApi');
app.use('/api/v1/routes', routesApi);

// Quotes API routes
const quotesRoutes = require('./routes/quotesRoutes');
app.use('/api/v1/quotes/menaje', quotesRoutes);

// Dynamic API Engine Routes
const dynamicApiRoutes = require('./routes/dynamicApiRoutes');
app.use('/api/v1/dynamic/test', dynamicApiRoutes);

// Agent AI Chat Routes
const agentRoutes = require('./routes/agentRoutes');
app.use('/api/v1/agent', agentRoutes);

// Tareas API Routes
const tareasRoutes = require('./routes/tareas');
app.use('/api/v1/tareas', tareasRoutes);

// Expedientes API Routes
const expedientesRoutes = require('./routes/expedientes');
app.use('/api/v1/expedientes', expedientesRoutes);

// Proveedores y Yardas de Contenedores API Routes
const proveedoresYardasRoutes = require('./routes/proveedoresYardas');
app.use('/api/v1/proveedores-yardas', proveedoresYardasRoutes);

// Autenticación JWT de Administrador
const authRoutes = require('./routes/auth');
app.use('/api/v1/auth', authRoutes);

// Configuración editable en tiempo real de la Página Principal + imágenes subidas
app.use('/uploads/landing', express.static(path.join(__dirname, '..', 'uploads', 'landing')));
const landingConfigRoutes = require('./routes/landingConfig');
app.use('/api/v1/landing-config', landingConfigRoutes);

module.exports = app;
