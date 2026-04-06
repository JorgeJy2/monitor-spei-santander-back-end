const { MailtrapClient } = require('mailtrap');
const { config } = require('../config');

/** Color principal de marca (botón) */
const BRAND = '#EC0000';
/** Fondo general del correo (canvas, armoniza con la tarjeta) */
const BG_OUTER = '#EBEDF0';
/** Franja del logo: difumina con el JPG del header */
const BG_HEADER = '#F0F0F0';
/** @deprecated usar {@link BG_OUTER} */
const BG_PAGE = BG_OUTER;
const TEXT_MAIN = '#1a1a1a';
const TEXT_MUTED = '#6b7280';

const MONTHS_ES = [
  'enero',
  'febrero',
  'marzo',
  'abril',
  'mayo',
  'junio',
  'julio',
  'agosto',
  'septiembre',
  'octubre',
  'noviembre',
  'diciembre',
];

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/**
 * @param {Date | string | number} d
 * @returns {string} p. ej. "A las 13:11:11 del día 11 de febrero de 2026"
 */
function formatEventDatePlain(d) {
  const date = d instanceof Date ? d : new Date(d);
  if (Number.isNaN(date.getTime())) {
    return 'Fecha no disponible';
  }
  const h = String(date.getHours()).padStart(2, '0');
  const min = String(date.getMinutes()).padStart(2, '0');
  const s = String(date.getSeconds()).padStart(2, '0');
  const day = date.getDate();
  const month = MONTHS_ES[date.getMonth()];
  const year = date.getFullYear();
  return `A las ${h}:${min}:${s} del día ${day} de ${month} de ${year}`;
}

/**
 * Logo del correo (`config.emailLogoUrl` / S3 por defecto).
 * @returns {{ src: string, useEscape: boolean }}
 */
function getEmailLogoSrc() {
  const src = (config.emailLogoUrl || '').trim();
  return { src, useEscape: true };
}

/**
 * Icono de estado: centrado, grande, sin fondo (PNG en config).
 * @param {'DESCONEXION' | 'RECONEXION'} eventType
 */
function iconCellForEvent(eventType) {
  const isOff = eventType === 'DESCONEXION';
  const iconUrl = escapeHtml(
    isOff ? config.emailIconDisconnectUrl : config.emailIconConnectUrl
  );
  const alt = isOff ? 'Estado: sin conexión al SPEI' : 'Estado: conexión al SPEI';
  return `<img src="${iconUrl}" alt="${escapeHtml(alt)}" width="104" height="104" style="display:block;margin:0 auto;width:104px;height:104px;max-width:100%;border:0;outline:none;-ms-interpolation-mode:bicubic;" />`;
}

/**
 * Plantilla HTML de notificación SPEI (producción).
 * @param {object} v
 * @param {string} v.bankName — nombre visible de la institución
 * @param {'DESCONEXION' | 'RECONEXION'} v.eventType
 * @param {Date | string | number} v.occurredAt
 * @param {string} [v.monitorUrl] — por defecto `config.monitorUrl`
 * @param {string} [v.productTitle='spei-monitor']
 * @param {string} [v.brandLabel='Monitor SPEI']
 * @param {string} [v.leadLine] — línea bajo el título del producto (opcional)
 */
function buildSpeiMonitorAlertHtml(v) {
  const logoInfo = getEmailLogoSrc();
  const logoSrc =
    logoInfo.src === ''
      ? ''
      : logoInfo.useEscape
        ? escapeHtml(logoInfo.src)
        : logoInfo.src;

  const bankName = escapeHtml(v.bankName || 'Institución');
  const eventType = v.eventType === 'RECONEXION' ? 'RECONEXION' : 'DESCONEXION';
  const monitorUrl = escapeHtml(v.monitorUrl || config.monitorUrl || 'http://localhost:3000');
  const occurredLine = escapeHtml(formatEventDatePlain(v.occurredAt));
  const pageTitle = 'Aviso de conexión al SPEI';

  const isDisconnect = eventType === 'DESCONEXION';
  const bodyHtml = isDisconnect
    ? `Sin conexi&oacute;n al SPEI en este momento.`
    : `Conexi&oacute;n restablecida al SPEI.`;

  const leadLine =
    v.leadLine != null && String(v.leadLine).trim() !== ''
      ? escapeHtml(v.leadLine)
      : 'Notificaci&oacute;n autom&aacute;tica ante cambios de conexi&oacute;n al Sistema de Pagos Electr&oacute;nicos Interbancarios (SPEI).';

  const preheader = isDisconnect
    ? `${bankName}: sin conexión al SPEI`
    : `${bankName}: conexión restablecida al SPEI`;

  return `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta http-equiv="X-UA-Compatible" content="IE=edge">
  <title>${pageTitle}</title>
  <!--[if mso]><style type="text/css">table, td { font-family: Arial, sans-serif !important; }</style><![endif]-->
  <style type="text/css">
    @media only screen and (max-width: 600px) {
      .pad { padding-left: 28px !important; padding-right: 28px !important; }
    }
  </style>
</head>
<body style="margin:0;padding:0;background:${BG_OUTER};-webkit-text-size-adjust:100%;-ms-text-size-adjust:100%;">
  <div style="display:none;max-height:0;overflow:hidden;mso-hide:all;">${escapeHtml(preheader)}</div>
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background:${BG_OUTER};">
    <tr>
      <td align="center" style="padding:48px 20px;" class="pad">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:560px;margin:0 auto;">
          <tr>
            <td style="background:#ffffff;border-radius:8px;padding:0;overflow:hidden;border:1px solid #dcdfe3;box-shadow:0 1px 3px rgba(15,23,42,0.06);">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
                <tr>
                  <td align="center" style="padding:28px 32px 24px;background:${BG_HEADER};" class="pad">
                    ${
                      logoSrc
                        ? `<img src="${logoSrc}" alt="Monitor SPEI" width="320" style="display:block;margin:0 auto;max-width:100%;width:320px;height:auto;border:0;outline:none;text-decoration:none;-ms-interpolation-mode:bicubic;" />`
                        : `<p style="margin:0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;font-size:15px;font-weight:600;color:${TEXT_MUTED};">Aviso de conexión</p>`
                    }
                  </td>
                </tr>
                <tr>
                  <td align="center" style="padding:28px 40px 24px;background:#ffffff;" class="pad">
                    <p style="margin:0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;font-size:15px;line-height:1.55;color:${TEXT_MUTED};max-width:420px;margin-left:auto;margin-right:auto;">${leadLine}</p>
                  </td>
                </tr>
                <tr><td style="padding:0 40px;background:#ffffff;"><div style="height:1px;background:#eef1f4;line-height:1px;font-size:0;">&nbsp;</div></td></tr>
                <tr>
                  <td align="center" style="padding:32px 40px 12px;background:#ffffff;" class="pad">
                    ${iconCellForEvent(eventType)}
                  </td>
                </tr>
                <tr>
                  <td align="center" style="padding:0 40px 10px;background:#ffffff;" class="pad">
                    <p style="margin:0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;font-size:22px;font-weight:600;color:${TEXT_MAIN};letter-spacing:-0.02em;">${bankName}</p>
                  </td>
                </tr>
                <tr>
                  <td align="center" style="padding:0 40px 8px;background:#ffffff;" class="pad">
                    <p style="margin:0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;font-size:16px;line-height:1.55;color:#6b7280;">${bodyHtml}</p>
                  </td>
                </tr>
                <tr>
                  <td style="padding:28px 40px 36px;background:#ffffff;" class="pad">
                    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background:#f8fafc;border-radius:6px;border:1px solid #eef1f4;">
                      <tr>
                        <td style="padding:18px 20px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;">
                          <p style="margin:0 0 8px;font-size:10px;font-weight:600;letter-spacing:0.12em;text-transform:uppercase;color:#9ca3af;">Fecha y hora del evento</p>
                          <p style="margin:0;font-size:14px;line-height:1.55;color:#4b5563;">${occurredLine}</p>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
                <tr>
                  <td align="center" style="padding:0 40px 40px;background:#ffffff;" class="pad">
                    <p style="margin:0 0 16px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;font-size:14px;color:${TEXT_MUTED};">Consulta el estado en tiempo real del monitor</p>
                    <table role="presentation" cellspacing="0" cellpadding="0" border="0" align="center">
                      <tr>
                        <td align="center" bgcolor="${BRAND}" style="background-color:${BRAND};border-radius:5px;">
                          <a href="${monitorUrl}" target="_blank" rel="noopener noreferrer" style="display:inline-block;padding:14px 36px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;font-size:15px;font-weight:600;color:#ffffff;text-decoration:none;border-radius:5px;">
                            Acceder al monitor
                          </a>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="padding:28px 12px 8px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;font-size:11px;line-height:1.55;color:#9ca3af;text-align:center;">
              Mensaje autom&aacute;tico. No respondas a este correo.
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

/**
 * @param {object} v — mismos campos que {@link buildSpeiMonitorAlertHtml}
 */
function buildSpeiMonitorAlertText(v) {
  const bankName = v.bankName || 'Institución';
  const eventType = v.eventType === 'RECONEXION' ? 'RECONEXION' : 'DESCONEXION';
  const url = v.monitorUrl || config.monitorUrl || 'http://localhost:3000';
  const product = v.productTitle || 'spei-monitor';
  const brand = v.brandLabel || 'Monitor SPEI';
  const line = formatEventDatePlain(v.occurredAt);
  const msg =
    eventType === 'DESCONEXION'
      ? `${bankName}\nSin conexión al SPEI en este momento.`
      : `${bankName}\nConexión restablecida al SPEI.`;

  return [
    `${brand} — ${product}`,
    '',
    msg,
    '',
    line,
    '',
    `Acceder al monitor: ${url}`,
    '',
    'Mensaje automático. No responder.',
  ].join('\n');
}

/**
 * @deprecated Usar {@link buildSpeiMonitorAlertHtml} con variables.
 */
function buildSpeiMonitorDemoHtml() {
  return buildSpeiMonitorAlertHtml({
    bankName: 'Santander',
    eventType: 'DESCONEXION',
    occurredAt: new Date(2026, 1, 11, 13, 11, 11),
  });
}

function buildSpeiMonitorDemoText() {
  return buildSpeiMonitorAlertText({
    bankName: 'Santander',
    eventType: 'DESCONEXION',
    occurredAt: new Date(2026, 1, 11, 13, 11, 11),
  });
}

/**
 * Cliente Mailtrap (API). Envío de notificaciones con plantilla final.
 */
class MailtrapDemo {
  /**
   * @param {object} [overrides]
   * @param {string} [overrides.token] — `KEY_EMAIL`
   * @param {string} [overrides.senderEmail]
   * @param {string} [overrides.senderName]
   * @param {string} [overrides.recipientEmail]
   * @param {Array<{ email: string, name?: string }>} [overrides.recipients]
   */
  constructor(overrides = {}) {
    const token = overrides.token ?? config.mailtrap.token;
    if (!token || String(token).trim() === '') {
      throw new Error('Falta KEY_EMAIL en .env (token de API de Mailtrap).');
    }

    this.client = new MailtrapClient({ token });

    this.sender = {
      email: overrides.senderEmail ?? config.mailtrap.senderEmail,
      name: overrides.senderName ?? config.mailtrap.senderName,
    };

    if (overrides.recipients && Array.isArray(overrides.recipients)) {
      this.recipients = overrides.recipients;
    } else {
      const email = overrides.recipientEmail ?? config.mailtrap.testRecipientEmail;
      this.recipients = [{ email }];
    }
  }

  /**
   * Envía la notificación con plantilla HTML/texto (variables de producción).
   * @param {object} [options]
   * @param {string} [options.subject] — si no, se genera según institución y tipo de evento
   * @param {string} [options.category] — p. ej. `spei-monitor-alert`
   * @param {object} [options.templateVars] — pasado a {@link buildSpeiMonitorAlertHtml}
   * @param {string} [options.html] — fuerza HTML (sustituye plantilla)
   * @param {string} [options.text] — fuerza texto plano
   * @param {{ email: string, name?: string }} [options.from]
   * @param {Array<{ email: string, name?: string }>} [options.to]
   */
  async sendAlertEmail(options = {}) {
    const vars = {
      bankName: 'Santander',
      eventType: 'DESCONEXION',
      occurredAt: new Date(),
      monitorUrl: config.monitorUrl,
      productTitle: 'spei-monitor',
      brandLabel: 'Monitor SPEI',
      ...options.templateVars,
    };

    const html = options.html ?? buildSpeiMonitorAlertHtml(vars);
    const text = options.text ?? buildSpeiMonitorAlertText(vars);

    const bank = vars.bankName || 'Institución';
    const short =
      vars.eventType === 'RECONEXION' ? 'Reconexión SPEI' : 'Desconexión SPEI';
    const subject =
      options.subject ?? `[${short}] ${bank} · spei-monitor`;

    return this.client.send({
      from: options.from ?? this.sender,
      to: options.to ?? this.recipients,
      subject,
      html,
      text,
      category: options.category ?? 'spei-monitor-alert',
    });
  }

  /**
   * Envío de prueba con valores por defecto (misma plantilla que producción).
   * @param {object} [options] — igual que {@link sendAlertEmail}; puedes pasar `templateVars`
   */
  async sendSampleEmail(options = {}) {
    return this.sendAlertEmail({
      ...options,
      templateVars: {
        bankName: 'Santander',
        eventType: 'DESCONEXION',
        occurredAt: new Date(2026, 1, 11, 13, 11, 11),
        ...options.templateVars,
      },
      category: options.category ?? 'spei-monitor-test',
    });
  }

  /**
   * Alias de {@link sendSampleEmail} para scripts de integración.
   */
  async sendSpeiMonitorTest(options = {}) {
    return this.sendSampleEmail(options);
  }
}

module.exports = {
  MailtrapDemo,
  BRAND,
  BG_OUTER,
  BG_HEADER,
  BG_PAGE,
  getEmailLogoSrc,
  formatEventDatePlain,
  buildSpeiMonitorAlertHtml,
  buildSpeiMonitorAlertText,
  /** @deprecated */
  buildSpeiMonitorDemoHtml,
  /** @deprecated */
  buildSpeiMonitorDemoText,
};
