/**
 * @typedef {'email' | 'telegram'} NotificationChannel
 */

/**
 * Evento emitido al cruzar un umbral de desconexión (no confundir con {@link import('../models/Event')}.
 *
 * @typedef {object} DisconnectionNotifyPayload
 * @property {NotificationChannel} channel
 * @property {string} bankKey
 * @property {string} nombre
 * @property {Date} disconnectedAt
 * @property {string} disconnectedAtIso
 * @property {number} secondsDisconnected
 * @property {number} thresholdSeconds — umbral configurado que se acaba de superar
 * @property {'seconds' | 'minutes'} thresholdUnit
 * @property {string | null} lastSeenConnectedAtIso — última vez conocida como conectado (opcional)
 */

module.exports = {};
