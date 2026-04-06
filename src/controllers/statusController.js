const Connection = require('../models/Connection');
const { logger } = require('../utils/logger');
const { resolveBankKey } = require('../utils/banks');

async function getCurrent(_req, res) {
  try {
    const rows = await Connection.find().sort({ bankKey: 1 }).lean();
    res.json({ ok: true, count: rows.length, banks: rows });
  } catch (e) {
    logger.error(e);
    res.status(500).json({ ok: false, error: 'Error interno' });
  }
}

async function getOne(req, res) {
  const raw = String(req.params.banco || '').trim();
  if (!raw) {
    return res.status(400).json({ ok: false, error: 'Parámetro banco requerido' });
  }

  const key = resolveBankKey(raw);
  if (!key) {
    return res.status(404).json({ ok: false, error: 'Banco no configurado' });
  }

  try {
    const row = await Connection.findOne({ bankKey: key }).lean();
    if (!row) {
      return res.status(404).json({ ok: false, error: 'Sin datos aún para este banco' });
    }
    res.json({ ok: true, bank: row });
  } catch (e) {
    logger.error(e);
    res.status(500).json({ ok: false, error: 'Error interno' });
  }
}

module.exports = { getCurrent, getOne };
