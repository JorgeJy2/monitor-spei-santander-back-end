const { config } = require('../config');
const { normalizeNombre } = require('./responseParser');

/**
 * Resuelve texto libre o clave al `bankKey` configurado en banks.json.
 * @param {string} input
 * @returns {string | null}
 */
function resolveBankKey(input) {
  const raw = String(input || '').trim();
  if (!raw) return null;
  const compact = raw.toUpperCase();
  for (const b of config.banks) {
    if (b.key.toUpperCase() === compact) return b.key;
    if (normalizeNombre(b.nombre) === normalizeNombre(raw.replace(/_/g, ' '))) return b.key;
  }
  return null;
}

module.exports = { resolveBankKey };
