const { logger } = require('./logger');

function normalizeNombre(s) {
  return String(s || '')
    .trim()
    .toUpperCase()
    .replace(/\s+/g, ' ');
}

/**
 * Extrae lista de instituciones desde la respuesta de Banxico (JSON flexible).
 * @param {unknown} parsed
 * @returns {Array<{ nombre: string, flag_conexion?: string, periodo?: string }>}
 */
function extractInstitutions(parsed) {
  if (!parsed) return [];

  if (Array.isArray(parsed)) {
    return parsed.filter((x) => x && typeof x === 'object');
  }

  if (typeof parsed === 'object') {
    const o = /** @type {Record<string, unknown>} */ (parsed);
    const keys = [
      'instituciones',
      'bancos',
      'resultado',
      'data',
      'lista',
      'rows',
      'items',
    ];
    for (const k of keys) {
      const v = o[k];
      if (Array.isArray(v)) return v.filter((x) => x && typeof x === 'object');
    }
  }

  return [];
}

/**
 * @param {unknown} rawBody texto o objeto ya parseado
 * @param {string[]} expectedNames nombres configurados (ej. COMPARTAMOS)
 * @returns {{ institutions: Array<{ nombre: string, flag_conexion: string, periodo?: string }>, rawParsed: unknown }}
 */
function parseBanxicoPayload(rawBody, expectedNames) {
  let parsed = rawBody;

  if (typeof rawBody === 'string') {
    const t = rawBody.trim();
    if (!t) {
      return { institutions: [], rawParsed: null };
    }
    try {
      parsed = JSON.parse(t);
    } catch (e) {
      logger.warn(`Respuesta no es JSON válido: ${e.message}`);
      return { institutions: [], rawParsed: rawBody };
    }
  }

  const list = extractInstitutions(parsed);
  const wanted = new Set(expectedNames.map(normalizeNombre));
  const out = [];

  for (const row of list) {
    const nombre = row.nombre ?? row.institucion ?? row.descripcion ?? row.name;
    if (!nombre) continue;
    const n = normalizeNombre(nombre);
    if (!wanted.has(n)) continue;

    const flag =
      row.flag_conexion !== undefined && row.flag_conexion !== null
        ? String(row.flag_conexion)
        : row.conectado === true
          ? '1'
          : row.conectado === false
            ? '0'
            : '0';

    out.push({
      nombre: String(nombre).trim(),
      flag_conexion: flag,
      periodo: row.periodo ? String(row.periodo) : undefined,
    });
  }

  return { institutions: out, rawParsed: parsed };
}

module.exports = { parseBanxicoPayload, normalizeNombre };
