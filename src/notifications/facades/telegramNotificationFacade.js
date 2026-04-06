const { logger } = require('../../utils/logger');

/**
 * Mock de Telegram: registra el payload. Sustituir por HTTP a Bot API cuando exista token.
 * @param {import('../types').DisconnectionNotifyPayload} payload
 */
async function handle(payload) {
  logger.warn(
    '[telegram facade] MOCK — aquí iría el envío real (Bot API). Payload: ' +
      JSON.stringify({
        bankKey: payload.bankKey,
        nombre: payload.nombre,
        secondsDisconnected: payload.secondsDisconnected,
        disconnectedAtIso: payload.disconnectedAtIso,
        thresholdMinutes: payload.thresholdSeconds / 60,
      })
  );
}

module.exports = { handle };
