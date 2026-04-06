const bus = require('./notificationEventBus');
const emailFacade = require('./facades/emailNotificationFacade');
const telegramFacade = require('./facades/telegramNotificationFacade');
const { logger } = require('../utils/logger');

/**
 * Registra listeners una sola vez al arrancar la app.
 */
function registerNotificationFacades() {
  bus.on('disconnection:email', (payload) => {
    emailFacade.handle(payload).catch((err) => {
      logger.error(`[notifications] email: ${err.message}`, err);
    });
  });

  bus.on('disconnection:telegram', (payload) => {
    telegramFacade.handle(payload).catch((err) => {
      logger.error(`[notifications] telegram: ${err.message}`, err);
    });
  });

  logger.info('Notificaciones: fachadas email + Telegram (mock) registradas.');
}

module.exports = { registerNotificationFacades };
