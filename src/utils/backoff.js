/**
 * Ejecuta fn con reintentos y backoff exponencial entre intentos.
 * @param {object} opts
 * @param {() => Promise<any>} opts.fn
 * @param {number} opts.maxAttempts
 * @param {number} opts.initialDelayMs
 * @param {number} opts.maxDelayMs
 * @param {import('winston').Logger} opts.logger
 * @param {string} [opts.label]
 */
async function withExponentialBackoff({
  fn,
  maxAttempts,
  initialDelayMs,
  maxDelayMs,
  logger,
  label = 'request',
}) {
  let delay = initialDelayMs;
  let lastErr;
  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      return await fn();
    } catch (err) {
      lastErr = err;
      logger.warn(`${label} intento ${attempt}/${maxAttempts} fallido: ${err.message}`);
      if (attempt >= maxAttempts) break;
      await sleep(delay);
      delay = Math.min(delay * 2, maxDelayMs);
    }
  }
  throw lastErr;
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

module.exports = { withExponentialBackoff, sleep };
