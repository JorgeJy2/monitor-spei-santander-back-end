/**
 * Configuración cargada una sola vez al iniciar Node (`src/config/index.js`).
 * Usa este módulo cuando quieras dejar explícito que no se relee disco en caliente.
 *
 * Para recargar en runtime habría que exponer `reload()` (no implementado).
 */
const { config } = require('./index');

function getRuntimeConfig() {
  return config;
}

module.exports = { getRuntimeConfig };
