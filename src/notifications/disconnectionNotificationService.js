const bus = require('./notificationEventBus');
const { getRuntimeConfig } = require('../config/runtimeConfig');
const { logger } = require('../utils/logger');

/**
 * @param {import('mongoose').Document} conn
 * @param {{ key: string, nombre: string }} bank
 * @param {Date} now
 * @returns {import('./types').DisconnectionNotifyPayload}
 */
function buildPayload(channel, conn, bank, now, thresholdSeconds, thresholdUnit) {
  const disconnectedAt = conn.disconnectedAt;
  const sec = disconnectedAt
    ? (now.getTime() - disconnectedAt.getTime()) / 1000
    : 0;

  return {
    channel,
    bankKey: bank.key,
    nombre: bank.nombre,
    disconnectedAt,
    disconnectedAtIso: disconnectedAt ? disconnectedAt.toISOString() : '',
    secondsDisconnected: Math.floor(sec),
    thresholdSeconds,
    thresholdUnit,
    lastSeenConnectedAtIso: conn.lastConnectedAt
      ? new Date(conn.lastConnectedAt).toISOString()
      : null,
  };
}

/**
 * Evalúa umbrales de desconexión y emite eventos al bus (las fachadas envían email/Telegram).
 * Marca `alertEmailSent` / `telegramAlertSent` en `conn`; el llamador debe `save()` si aplica.
 *
 * @param {import('mongoose').Document} conn
 * @param {{ key: string, nombre: string }} bank
 * @param {Date} now
 */
function evaluateDisconnectionThresholds(conn, bank, now) {
  if (!conn || conn.flag_conexion !== '0' || !conn.disconnectedAt) {
    return;
  }

  const cfg = getRuntimeConfig();
  const sec = (now.getTime() - conn.disconnectedAt.getTime()) / 1000;
  const emailAfter = Number(cfg.notificationEmailAfterSeconds);
  const telegramAfterSec = Number(cfg.notificationTelegramAfterMinutes) * 60;

  if (sec >= emailAfter && !conn.alertEmailSent) {
    const payload = buildPayload('email', conn, bank, now, emailAfter, 'seconds');
    bus.emit('disconnection:email', payload);
    conn.alertEmailSent = true;
    logger.info(
      `Umbral email (${emailAfter}s) — ${bank.key}, ${payload.secondsDisconnected}s desconectado`
    );
  }

  if (sec >= telegramAfterSec && !conn.telegramAlertSent) {
    const payload = buildPayload(
      'telegram',
      conn,
      bank,
      now,
      telegramAfterSec,
      'minutes'
    );
    bus.emit('disconnection:telegram', payload);
    conn.telegramAlertSent = true;
    logger.info(
      `Umbral Telegram (${cfg.notificationTelegramAfterMinutes}m) — ${bank.key}`
    );
  }
}

module.exports = { evaluateDisconnectionThresholds, buildPayload };
