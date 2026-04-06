const { config } = require('../config');
const RawLog = require('../models/RawLog');
const Connection = require('../models/Connection');
const Event = require('../models/Event');
const { parseBanxicoPayload, normalizeNombre } = require('../utils/responseParser');
const { logger } = require('../utils/logger');
const { sendDisconnectAlert } = require('./emailService');

function tryParseJson(text) {
  const t = String(text || '').trim();
  if (!t) return null;
  try {
    return JSON.parse(t);
  } catch {
    return null;
  }
}

/**
 * @param {{ status: number, text: string, contentType: string | null }} result
 * @param {(payload: object) => void} broadcast
 */
async function processBanxicoResult(result, broadcast) {
  const parsedTop = tryParseJson(result.text);
  const document = {
    httpStatus: result.status,
    contentType: result.contentType,
    rawText: result.text,
    parsed: parsedTop,
  };

  await RawLog.create({
    document,
    httpStatus: result.status,
    contentType: result.contentType || undefined,
  });

  const expectedNames = config.banks.map((b) => b.nombre);
  const { institutions, rawParsed } = parseBanxicoPayload(
    parsedTop !== null ? parsedTop : result.text,
    expectedNames
  );

  const byNombre = new Map();
  for (const i of institutions) {
    byNombre.set(normalizeNombre(i.nombre), i);
  }

  for (const bank of config.banks) {
    const key = normalizeNombre(bank.nombre);
    const inst = byNombre.get(key);
    if (!inst) {
      logger.warn(`La respuesta no incluye datos para "${bank.nombre}" (${bank.key})`);
      continue;
    }
    await applyBankState(bank, inst, rawParsed, broadcast);
  }
}

/**
 * @param {object} bank
 * @param {{ nombre: string, flag_conexion: string, periodo?: string }} inst
 * @param {unknown} rawParsed
 * @param {(payload: object) => void} broadcast
 */
async function applyBankState(bank, inst, rawParsed, broadcast) {
  const newFlag = String(inst.flag_conexion);
  const periodo = inst.periodo;

  let conn = await Connection.findOne({ bankKey: bank.key });
  const now = new Date();

  if (!conn) {
    await Connection.create({
      bankKey: bank.key,
      nombre: bank.nombre,
      flag_conexion: newFlag,
      periodo,
      disconnectedAt: newFlag === '0' ? now : null,
      alertEmailSent: false,
    });
    return;
  }

  if (conn.flag_conexion === newFlag) {
    await maybeSendThresholdEmail(conn, bank, now);
    if (periodo && periodo !== conn.periodo) {
      conn.periodo = periodo;
      await conn.save();
    }
    return;
  }

  const prev = conn.flag_conexion;
  conn.flag_conexion = newFlag;
  conn.periodo = periodo || conn.periodo;

  if (newFlag === '0') {
    conn.disconnectedAt = now;
    conn.alertEmailSent = false;
  } else {
    conn.disconnectedAt = null;
    conn.alertEmailSent = false;
  }

  await conn.save();

  const type = newFlag === '0' ? 'DESCONEXION' : 'RECONEXION';
  const ev = await Event.create({
    bankKey: bank.key,
    type,
    previousFlag: prev,
    newFlag,
    meta: { snapshot: rawParsed },
  });

  const payload = {
    type: 'connection_change',
    bankKey: bank.key,
    nombre: bank.nombre,
    previousFlag: prev,
    newFlag,
    eventId: String(ev._id),
    at: now.toISOString(),
  };
  broadcast(payload);
  logger.info(`Cambio ${type} ${bank.key}: ${prev} -> ${newFlag}`);
}

async function maybeSendThresholdEmail(conn, bank, now) {
  if (!conn || conn.flag_conexion !== '0' || !conn.disconnectedAt || conn.alertEmailSent) {
    return;
  }
  const sec = (now.getTime() - conn.disconnectedAt.getTime()) / 1000;
  if (sec < config.alertThresholdSeconds) return;

  try {
    await sendDisconnectAlert({
      bankKey: bank.key,
      nombre: bank.nombre,
      disconnectedSince: conn.disconnectedAt,
    });
    conn.alertEmailSent = true;
    await conn.save();
  } catch (e) {
    logger.error(`Error enviando email para ${bank.key}: ${e.message}`);
  }
}

module.exports = { processBanxicoResult };
