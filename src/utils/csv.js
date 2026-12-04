// Turn a list of objects into CSV text (the format Excel and Google Sheets import).

/**
 * Make one value safe to put inside a CSV cell.
 * - null/undefined become an empty cell.
 * - Values starting with = + - @ are prefixed with ' so spreadsheet apps
 *   do not run them as formulas ("CSV injection").
 * - Values containing a comma, quote or line break are wrapped in quotes,
 *   and inner quotes are doubled, as the CSV standard (RFC 4180) requires.
 */
function escapeCell(value) {
  if (value === null || value === undefined) return '';
  let text = String(value);
  if (typeof value === 'string' && /^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  if (/[",\r\n]/.test(text)) text = `"${text.replace(/"/g, '""')}"`;
  return text;
}

/**
 * @param {Array<object>} rows    the data
 * @param {Array<{key: string, header: string}>} columns  which fields to export, in order
 */
function toCsv(rows, columns) {
  const header = columns.map((c) => escapeCell(c.header)).join(',');
  const lines = rows.map((row) => columns.map((c) => escapeCell(row[c.key])).join(','));
  // CRLF line endings are what the CSV standard (and Excel on Windows) expects.
  return [header, ...lines].join('\r\n') + '\r\n';
}

module.exports = { toCsv, escapeCell };
