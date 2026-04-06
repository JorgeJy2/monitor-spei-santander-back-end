const cron = require('node-cron');
const { config } = require('../config');
const { fetchBanxico } = require('../scraper/banxicoClient');
const { processBanxicoResult } = require('../services/stateService');
const { isWithinOperatingHours } = require('../utils/timeWindow');
const { logger } = require('../utils/logger');

/**
 * @param {(p: object) => void} broadcastFn
 * @returns {import('node-cron').ScheduledTask}
 */
function startScraperJob(broadcastFn) {
  const sec = Math.max(5, Math.min(300, Number(config.scraperIntervalSeconds) || 30));
  const cronExpr = `*/${sec} * * * * *`;

  const task = cron.schedule(cronExpr, async () => {
    if (!isWithinOperatingHours(config.operationStartHour, config.operationEndHour)) {
      return;
    }
    try {
      const result = await fetchBanxico();
      await processBanxicoResult(result, broadcastFn);
    } catch (e) {
      logger.error(`Scraper error: ${e.message}`, e);
    }
  });

  logger.info(
    `Job scraper programado cada ${sec}s (horario ${config.operationStartHour}:00–${config.operationEndHour}:00)`
  );
  return task;
}

module.exports = { startScraperJob };
