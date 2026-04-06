const { MailtrapClient } = require('mailtrap');
const { getRuntimeConfig } = require('../../config/runtimeConfig');
const {
  buildSpeiMonitorAlertHtml,
  buildSpeiMonitorAlertText,
} = require('../../services/MailtrapDemo');
const { logger } = require('../../utils/logger');

/**
 * Envía correo vía Mailtrap cuando existe `KEY_EMAIL` y `notificationEmails`.
 * @param {import('../types').DisconnectionNotifyPayload} payload
 */
async function handle(payload) {
  const config = getRuntimeConfig();
  const emails = config.notificationEmails;
  if (!emails.length) {
    logger.warn(
      '[email facade] Lista notificationEmails vacía; omitido para ' + payload.bankKey
    );
    return;
  }

  const token = config.mailtrap?.token;
  if (!token) {
    logger.warn('[email facade] KEY_EMAIL no definido; omitido para ' + payload.bankKey);
    return;
  }

  const client = new MailtrapClient({ token });
  const to = emails.map((email) => ({ email }));
  const from = {
    email: config.mailtrap.senderEmail,
    name: config.mailtrap.senderName || 'spei-monitor',
  };

  const occurredAt = payload.disconnectedAt || new Date();
  const templateVars = {
    bankName: payload.nombre,
    eventType: 'DESCONEXION',
    occurredAt,
    monitorUrl: config.monitorUrl,
  };

  const html = buildSpeiMonitorAlertHtml(templateVars);
  const text = buildSpeiMonitorAlertText({
    bankName: payload.nombre,
    eventType: 'DESCONEXION',
    occurredAt,
    monitorUrl: config.monitorUrl,
  });

  const subject = `[SPEI] ${payload.nombre} · desconexión ${payload.secondsDisconnected}s (umbral ${payload.thresholdSeconds}s)`;

  await client.send({
    from,
    to,
    subject,
    html,
    text,
    category: 'spei-monitor-threshold-email',
  });

  logger.info(`[email facade] Enviado a ${emails.length} destinatario(s) — ${payload.bankKey}`);
}

module.exports = { handle };
