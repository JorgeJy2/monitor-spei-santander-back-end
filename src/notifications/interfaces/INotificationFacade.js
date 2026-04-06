/**
 * Contrato para fachadas de notificación (email, Telegram, etc.).
 * Implementaciones en `facades/`; no dependen del scraper ni de Mongoose.
 *
 * @interface INotificationFacade
 */

/**
 * @name INotificationFacade#handle
 * @function
 * @param {import('../types').DisconnectionNotifyPayload} payload
 * @returns {Promise<void>}
 */

module.exports = {};
