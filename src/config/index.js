const path = require('path');
const fs = require('fs');
const dotenv = require('dotenv');

dotenv.config();

const ROOT = path.join(__dirname, '..', '..');

function readJson(relativePath) {
  const full = path.join(ROOT, relativePath);
  const raw = fs.readFileSync(full, 'utf8');
  return JSON.parse(raw);
}

const fileConfig = readJson('config/config.json');
const banksFile = readJson('config/banks.json');

const alertThresholdSeconds = Number(
  process.env.ALERT_THRESHOLD_SECONDS ?? fileConfig.alertThresholdSeconds ?? 60
);

const notificationEmailAfterSeconds = Number(
  process.env.NOTIFICATION_EMAIL_AFTER_SECONDS ??
    fileConfig.notificationEmailAfterSeconds ??
    alertThresholdSeconds ??
    30
);

const notificationTelegramAfterMinutes = Number(
  process.env.NOTIFICATION_TELEGRAM_AFTER_MINUTES ??
    fileConfig.notificationTelegramAfterMinutes ??
    1
);

function parseNotificationEmails() {
  const fromEnv = (process.env.NOTIFICATION_EMAILS || '').trim();
  if (fromEnv) {
    return fromEnv
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
  }
  const fromFile = fileConfig.notificationEmails;
  return Array.isArray(fromFile) ? fromFile.map(String).filter(Boolean) : [];
}

const operationStartHour = Number(
  process.env.SCRAPER_START_HOUR ?? fileConfig.operationStartHour ?? 9
);

const operationEndHour = Number(
  process.env.SCRAPER_END_HOUR ?? fileConfig.operationEndHour ?? 18
);

const EMAIL_ASSETS_BASE =
  (process.env.EMAIL_ASSETS_BASE || '').trim() ||
  'http://my-portfolio-jajf.s3-website-us-east-1.amazonaws.com';

const config = {
  ...fileConfig,
  alertThresholdSeconds,
  notificationEmailAfterSeconds,
  notificationTelegramAfterMinutes,
  notificationEmails: parseNotificationEmails(),
  operationStartHour,
  operationEndHour,
  port: Number(process.env.PORT || 3000),
  mongoUri: process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/spei-monitor',
  smtp: {
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 587),
    secure: process.env.SMTP_SECURE === 'true',
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
  emailFrom: process.env.EMAIL_FROM,
  emailTo: process.env.EMAIL_TO,
  /** URL pública del monitor (dashboard, frontend, etc.) — usada en correos y plantillas. */
  monitorUrl: (process.env.MONITOR_URL || '').trim() || 'http://localhost:3000',

  /** Base pública de assets para correos (S3 static site por defecto). */
  emailAssetsBase: EMAIL_ASSETS_BASE,

  /** Logo del correo. Override: `EMAIL_LOGO_URL`. */
  emailLogoUrl:
    (process.env.EMAIL_LOGO_URL || '').trim() ||
    `${EMAIL_ASSETS_BASE}/monitor-spei-logo.jpg`,

  /** Icono desconexión. Override: `EMAIL_ICON_DESCONEXION_URL`. */
  emailIconDisconnectUrl:
    (process.env.EMAIL_ICON_DESCONEXION_URL || '').trim() ||
    `${EMAIL_ASSETS_BASE}/desconexion-icon.png`,

  /** Icono conexión. Override: `EMAIL_ICON_CONEXION_URL`. */
  emailIconConnectUrl:
    (process.env.EMAIL_ICON_CONEXION_URL || '').trim() ||
    `${EMAIL_ASSETS_BASE}/conexion-icon.png`,
  mailtrap: {
    token: process.env.KEY_EMAIL,
    senderEmail: process.env.MAILTRAP_SENDER_EMAIL || 'hello@demomailtrap.co',
    senderName: process.env.MAILTRAP_SENDER_NAME || 'Mailtrap Test',
    testRecipientEmail: process.env.MAILTRAP_TEST_RECIPIENT || 'jorgejacobo.jf@gmail.com',
  },
  banks: banksFile.banks,
};

module.exports = { config, ROOT };
