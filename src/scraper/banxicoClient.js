const { config } = require('../config');
const { withExponentialBackoff } = require('../utils/backoff');
const { logger } = require('../utils/logger');
const { formatPeriodoYYYYMMDD } = require('../utils/timeWindow');

const UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36';

/**
 * Construye el body solo con los bancos configurados (máx. 5 en banks.json).
 */
function buildRequestBody() {
  const periodoAuto = formatPeriodoYYYYMMDD();
  return config.banks.map((b) => ({
    nombre: b.nombre,
    periodo: b.periodo === 'AUTO' ? periodoAuto : String(b.periodo),
    flag_conexion: String(b.flag_conexion),
  }));
}

/**
 * POST al endpoint de Banxico con reintentos y backoff exponencial.
 * @returns {{ status: number, text: string, contentType: string | null }}
 */
async function fetchBanxicoOnce() {
  const body = buildRequestBody();
  const controller = new AbortController();
  const t = setTimeout(() => controller.abort(), config.requestTimeoutMs || 45000);

  try {
    const res = await fetch(config.banxicoUrl, {
      method: 'POST',
      headers: {
        'User-Agent': UA,
        Accept: 'application/json, text/plain, */*',
        'Content-Type': 'application/json; charset=UTF-8',
        'Accept-Language': 'es-MX,es;q=0.9',
        Origin: 'https://www.banxico.org.mx',
        Referer: 'https://www.banxico.org.mx/monspei/',
      },
      body: JSON.stringify(body),
      signal: controller.signal,
    });

    const contentType = res.headers.get('content-type');
    const text = await res.text();
    return { status: res.status, text, contentType };
  } finally {
    clearTimeout(t);
  }
}

async function fetchBanxico() {
  const maxAttempts = config.maxFetchAttempts || 5;
  const initial = config.backoffInitialMs || 1000;
  const maxDelay = config.backoffMaxMs || 32000;

  return withExponentialBackoff({
    fn: fetchBanxicoOnce,
    maxAttempts,
    initialDelayMs: initial,
    maxDelayMs: maxDelay,
    logger,
    label: 'Banxico',
  });
}

module.exports = { fetchBanxico, buildRequestBody };
