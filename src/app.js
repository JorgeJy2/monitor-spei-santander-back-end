const http = require('http');
const express = require('express');
const mongoose = require('mongoose');
const rateLimit = require('express-rate-limit');
const WebSocket = require('ws');

const { config } = require('./config');
const { logger } = require('./utils/logger');
const { broadcastJson } = require('./websocket/broadcast');
const { getCurrent, getOne } = require('./controllers/statusController');
const { getHistory } = require('./controllers/historyController');
const { startScraperJob } = require('./jobs/scraperJob');
const { startCleanupJob } = require('./jobs/cleanupJob');
const { registerNotificationFacades } = require('./notifications/notificationBootstrap');

registerNotificationFacades();

if (!Array.isArray(config.banks) || config.banks.length !== 5) {
  logger.error('config/banks.json debe contener exactamente 5 bancos.');
  process.exit(1);
}

const app = express();
app.set('trust proxy', 1);

const limiter = rateLimit({
  windowMs: Number(config.rateLimitWindowMs) || 15 * 60 * 1000,
  max: Number(config.rateLimitMax) || 100,
  standardHeaders: true,
  legacyHeaders: false,
});

app.use(express.json({ limit: '512kb' }));
app.use('/api/', limiter);

app.get('/health', (_req, res) => {
  res.json({ ok: true, service: 'spei-monitor' });
});

app.get('/api/status/current', getCurrent);
app.get('/api/status/:banco', getOne);
app.get('/api/history', getHistory);

app.use((err, _req, res, _next) => {
  logger.error(err);
  res.status(500).json({ ok: false, error: 'Error interno' });
});

const server = http.createServer(app);

const wss = new WebSocket.Server({ noServer: true });

wss.on('connection', (ws) => {
  ws.on('error', (err) => {
    logger.warn(`WebSocket cliente error: ${err.message}`);
  });
});

server.on('upgrade', (request, socket, head) => {
  const pathname = request.url ? request.url.split('?')[0] : '';
  if (pathname === '/ws') {
    wss.handleUpgrade(request, socket, head, (ws) => {
      wss.emit('connection', ws, request);
    });
  } else {
    socket.destroy();
  }
});

function broadcast(payload) {
  broadcastJson(wss, payload);
}

const scraperTask = startScraperJob(broadcast);
const cleanupTask = startCleanupJob();

let shuttingDown = false;

async function shutdown(signal) {
  if (shuttingDown) return;
  shuttingDown = true;
  logger.info(`Señal ${signal}: cierre ordenado...`);

  try {
    scraperTask.stop();
  } catch (e) {
    logger.warn(`Error deteniendo scraper: ${e.message}`);
  }
  try {
    cleanupTask.stop();
  } catch (e) {
    logger.warn(`Error deteniendo limpieza: ${e.message}`);
  }

  await new Promise((resolve) => {
    server.close((err) => {
      if (err) logger.warn(`Error cerrando HTTP: ${err.message}`);
      resolve(undefined);
    });
  });

  wss.clients.forEach((client) => {
    try {
      client.terminate();
    } catch (_) {
      // ignore
    }
  });
  await new Promise((resolve) => {
    wss.close(() => resolve(undefined));
  });

  try {
    await mongoose.connection.close();
    logger.info('MongoDB desconectado');
  } catch (e) {
    logger.warn(`Error cerrando MongoDB: ${e.message}`);
  }

  process.exit(0);
}

process.on('SIGINT', () => {
  shutdown('SIGINT').catch((e) => {
    logger.error(e);
    process.exit(1);
  });
});
process.on('SIGTERM', () => {
  shutdown('SIGTERM').catch((e) => {
    logger.error(e);
    process.exit(1);
  });
});

async function main() {
  mongoose.connection.on('error', (err) => {
    logger.error(`MongoDB error: ${err.message}`);
  });

  await mongoose.connect(config.mongoUri);
  logger.info('MongoDB conectado');

  server.listen(config.port, () => {
    logger.info(`HTTP + WebSocket (/ws) en puerto ${config.port}`);
  });
}

main().catch((e) => {
  logger.error(e);
  process.exit(1);
});
