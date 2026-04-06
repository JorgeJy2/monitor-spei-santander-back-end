const cron = require('node-cron');
const { config } = require('../config');
const RawLog = require('../models/RawLog');
const Event = require('../models/Event');
const { logger } = require('../utils/logger');

/**
 * Elimina registros más antiguos que `historyRetentionDays` (medianoche, hora local).
 * @returns {import('node-cron').ScheduledTask}
 */
function startCleanupJob() {
  const task = cron.schedule('0 0 * * *', async () => {
    try {
      const days = Number(config.historyRetentionDays);
      if (!Number.isFinite(days) || days <= 0) {
        logger.warn('historyRetentionDays inválido; se omite limpieza.');
        return;
      }
      const cutoff = new Date();
      cutoff.setDate(cutoff.getDate() - days);

      const r = await RawLog.deleteMany({ createdAt: { $lt: cutoff } });
      const e = await Event.deleteMany({ createdAt: { $lt: cutoff } });
      logger.info(
        `Limpieza nocturna: eliminados raw_logs=${r.deletedCount}, events=${e.deletedCount} (anterior a ${cutoff.toISOString()})`
      );
    } catch (err) {
      logger.error(`Error en job de limpieza: ${err.message}`, err);
    }
  });

  logger.info('Job de limpieza programado diariamente a las 00:00 (hora local del servidor)');
  return task;
}

module.exports = { startCleanupJob };
