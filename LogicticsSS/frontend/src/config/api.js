// Configuración centralizada de la URL del backend (local y VPS / EasyPanel).
// En EasyPanel define la variable de entorno en tiempo de build:
//   VITE_API_URL=https://tu-backend.tudominio.com
// Si frontend y backend comparten dominio con proxy /api, puede quedar vacía.
const envUrl = (import.meta.env.VITE_API_URL || '').trim().replace(/\/+$/, '');
const isLocalhost =
  typeof window !== 'undefined' &&
  (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');

const DEFAULT_PROD_API_URL = 'https://tramitadorass-backend.3hzy53.easypanel.host';

export const API_BASE_URL = envUrl || (isLocalhost ? 'http://localhost:5001' : DEFAULT_PROD_API_URL);
