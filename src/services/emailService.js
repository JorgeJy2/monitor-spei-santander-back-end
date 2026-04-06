const nodemailer = require('nodemailer');
const { config } = require('../config');
const { logger } = require('../utils/logger');

let transporter;

function getTransporter() {
  if (transporter) return transporter;
  if (!config.smtp?.host || !config.smtp?.user) {
    return null;
  }
  transporter = nodemailer.createTransport({
    host: config.smtp.host,
    port: config.smtp.port,
    secure: config.smtp.secure,
    auth: {
      user: config.smtp.user,
      pass: config.smtp.pass,
    },
  });
  return transporter;
}

/**
 * Un correo por cada desconexión que supere el umbral (sin recordatorios hasta reconexión).
 */
async function sendDisconnectAlert({ bankKey, nombre, disconnectedSince }) {
  const to = config.emailTo;
  const from = config.emailFrom;
  if (!to || !from) {
    logger.warn('EMAIL_TO o EMAIL_FROM no configurados; no se envía alerta.');
    return;
  }
  const tx = getTransporter();
  if (!tx) {
    logger.warn('SMTP no configurado; no se envía alerta.');
    return;
  }

  const subject = `[SPEI Monitor] Desconexión prolongada: ${nombre} (${bankKey})`;
  const text = [
    `Institución: ${nombre} (${bankKey})`,
    `Desconectado desde: ${disconnectedSince.toISOString()}`,
    `Umbral (segundos): ${config.alertThresholdSeconds}`,
    '',
    'Este mensaje se envía una sola vez por incidente de desconexión.',
  ].join('\n');

  await tx.sendMail({ from, to, subject, text });
  logger.info(`Alerta email enviada para ${bankKey}`);
}

module.exports = { sendDisconnectAlert, getTransporter };
