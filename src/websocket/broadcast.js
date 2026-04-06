const { logger } = require('../utils/logger');

/**
 * @param {import('ws').Server} wss
 * @param {object} payload
 */
function broadcastJson(wss, payload) {
  const data = JSON.stringify(payload);
  let n = 0;
  wss.clients.forEach((client) => {
    if (client.readyState === WebSocket.OPEN) {
      client.send(data);
      n += 1;
    }
  });
  logger.debug(`WebSocket broadcast a ${n} clientes: ${payload.type || 'mensaje'}`);
}

module.exports = { broadcastJson };
