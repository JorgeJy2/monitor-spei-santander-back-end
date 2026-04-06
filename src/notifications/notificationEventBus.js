const { EventEmitter } = require('events');

/**
 * Bus global de notificaciones (desacoplado del scraper / stateService).
 * Eventos: `disconnection:email`, `disconnection:telegram`.
 */
class NotificationEventBus extends EventEmitter {
  constructor() {
    super();
    this.setMaxListeners(32);
  }
}

module.exports = new NotificationEventBus();
