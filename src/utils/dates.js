// Date helpers. Dates are handled as 'YYYY-MM-DD' strings everywhere because
// they are easy to validate, compare (string order = date order) and store.

/** Format a Date as 'YYYY-MM-DD' using the server's LOCAL time zone. */
function toISODate(date) {
  // We avoid date.toISOString() on purpose: it converts to UTC, which would
  // give "tomorrow" in the evening for users west of UTC (or "yesterday" east).
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function today() {
  return toISODate(new Date());
}

/** Add (or subtract) whole days to a 'YYYY-MM-DD' string. */
function addDays(isoDate, days) {
  const [y, m, d] = isoDate.split('-').map(Number);
  // Using the Date constructor handles month/year roll-over (Jan 31 + 1 = Feb 1).
  return toISODate(new Date(y, m - 1, d + days));
}

/** True only for real calendar dates in 'YYYY-MM-DD' format (rejects 2024-02-30). */
function isValidISODate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [y, m, d] = value.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  // If JS had to "roll over" an impossible date, the parts will not match.
  return date.getFullYear() === y && date.getMonth() === m - 1 && date.getDate() === d;
}

module.exports = { toISODate, today, addDays, isValidISODate };
