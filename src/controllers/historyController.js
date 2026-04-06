const Event = require('../models/Event');
const { logger } = require('../utils/logger');
const { resolveBankKey } = require('../utils/banks');

function parseDayStart(s) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s || '').trim());
  if (!m) return null;
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 0, 0, 0, 0);
  return Number.isNaN(d.getTime()) ? null : d;
}

function parseDayEnd(s) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s || '').trim());
  if (!m) return null;
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 23, 59, 59, 999);
  return Number.isNaN(d.getTime()) ? null : d;
}

async function getHistory(req, res) {
  const bank = String(req.query.bank || '').trim();
  const from = String(req.query.from || '').trim();
  const to = String(req.query.to || '').trim();

  if (!bank) {
    return res.status(400).json({ ok: false, error: 'Query bank es requerido' });
  }
  if (!from || !to) {
    return res.status(400).json({ ok: false, error: 'Query from y to son requeridos (YYYY-MM-DD)' });
  }

  const start = parseDayStart(from);
  const end = parseDayEnd(to);
  if (!start || !end || start > end) {
    return res.status(400).json({ ok: false, error: 'Rango de fechas inválido' });
  }

  const bankKey = resolveBankKey(bank);
  if (!bankKey) {
    return res.status(400).json({ ok: false, error: 'Banco no reconocido' });
  }

  try {
    const events = await Event.find({
      bankKey,
      createdAt: { $gte: start, $lte: end },
    })
      .sort({ createdAt: -1 })
      .lean();

    res.json({
      ok: true,
      bankKey,
      from: start.toISOString(),
      to: end.toISOString(),
      count: events.length,
      events,
    });
  } catch (e) {
    logger.error(e);
    res.status(500).json({ ok: false, error: 'Error interno' });
  }
}

module.exports = { getHistory };
