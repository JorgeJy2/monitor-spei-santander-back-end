/**
 * Indica si la hora local actual está dentro del horario de operación [start, end).
 * @param {number} startHour 0-23
 * @param {number} endHour 0-23
 */
function isWithinOperatingHours(startHour, endHour) {
  const now = new Date();
  const h = now.getHours();
  if (startHour === endHour) return false;
  if (startHour < endHour) {
    return h >= startHour && h < endHour;
  }
  // ventana que cruza medianoche
  return h >= startHour || h < endHour;
}

function formatPeriodoYYYYMMDD(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}${m}${d}`;
}

module.exports = { isWithinOperatingHours, formatPeriodoYYYYMMDD };
