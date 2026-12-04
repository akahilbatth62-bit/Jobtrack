const { getDb } = require('./database');

// The "repository" is the ONLY place that writes SQL for applications.
// Controllers call these functions and never see SQL, which keeps database
// details in one file and makes the rest of the code easier to read and test.

// Map between the API's camelCase names and the database's snake_case columns.
const COLUMN_MAP = {
  company: 'company',
  role: 'role',
  location: 'location',
  jobLink: 'job_link',
  dateApplied: 'date_applied',
  status: 'status',
  salaryMin: 'salary_min',
  salaryMax: 'salary_max',
  contactName: 'contact_name',
  notes: 'notes',
  followUpDate: 'follow_up_date',
};

// Sorting is user-controlled, and column names cannot be passed as SQL
// parameters (only values can). So we only ever insert a column name that
// comes from this whitelist: that is what keeps sorting safe from SQL injection.
const SORT_COLUMNS = {
  dateApplied: 'date_applied',
  company: 'company',
  followUpDate: 'follow_up_date',
  createdAt: 'created_at',
};

/** Convert a database row (snake_case) into the API shape (camelCase). */
function toApi(row) {
  if (!row) return null;
  return {
    id: row.id,
    company: row.company,
    role: row.role,
    location: row.location,
    jobLink: row.job_link,
    dateApplied: row.date_applied,
    status: row.status,
    salaryMin: row.salary_min,
    salaryMax: row.salary_max,
    contactName: row.contact_name,
    notes: row.notes,
    followUpDate: row.follow_up_date,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

/** Escape LIKE wildcards so a search for "50%" matches the text "50%" literally. */
function escapeLike(text) {
  return text.replace(/[\\%_]/g, (ch) => `\\${ch}`);
}

/**
 * List applications with optional filtering, searching and sorting.
 * Every user value goes in as a "?" parameter, never glued into the SQL string.
 */
function findAll({ status, search, sort = 'dateApplied', order = 'desc' } = {}) {
  const where = [];
  const params = [];

  if (status) {
    where.push('status = ?');
    params.push(status);
  }
  if (search) {
    where.push("(company LIKE ? ESCAPE '\\' OR role LIKE ? ESCAPE '\\')");
    const pattern = `%${escapeLike(search)}%`;
    params.push(pattern, pattern);
  }

  const column = SORT_COLUMNS[sort] || SORT_COLUMNS.dateApplied;
  const direction = order === 'asc' ? 'ASC' : 'DESC';

  // "column IS NULL" sorts rows without a value (e.g. Wishlist items with no
  // date applied) to the bottom, whichever direction you sort in.
  // "id" is a tie-breaker so the order is always predictable.
  const sql = `
    SELECT * FROM applications
    ${where.length ? `WHERE ${where.join(' AND ')}` : ''}
    ORDER BY ${column} IS NULL, ${column} ${direction}, id ${direction}
  `;

  return getDb().prepare(sql).all(...params).map(toApi);
}

function findById(id) {
  const row = getDb().prepare('SELECT * FROM applications WHERE id = ?').get(id);
  return toApi(row);
}

function create(data) {
  const fields = Object.keys(COLUMN_MAP).filter((key) => data[key] !== undefined);
  const columns = fields.map((key) => COLUMN_MAP[key]);
  const placeholders = fields.map(() => '?').join(', ');

  const result = getDb()
    .prepare(`INSERT INTO applications (${columns.join(', ')}) VALUES (${placeholders})`)
    .run(...fields.map((key) => data[key]));

  return findById(result.lastInsertRowid);
}

/** Update only the fields provided. Returns the updated row, or null if the id does not exist. */
function update(id, data) {
  const fields = Object.keys(COLUMN_MAP).filter((key) => data[key] !== undefined);
  if (fields.length === 0) return findById(id);

  const assignments = fields.map((key) => `${COLUMN_MAP[key]} = ?`);
  assignments.push("updated_at = datetime('now')");

  const result = getDb()
    .prepare(`UPDATE applications SET ${assignments.join(', ')} WHERE id = ?`)
    .run(...fields.map((key) => data[key]), id);

  return result.changes === 0 ? null : findById(id);
}

/** Delete one application. Returns true if a row was actually deleted. */
function remove(id) {
  const result = getDb().prepare('DELETE FROM applications WHERE id = ?').run(id);
  return result.changes > 0;
}

/** Delete everything. Used by the seed script and the tests. */
function removeAll() {
  getDb().prepare('DELETE FROM applications').run();
  // Reset the AUTOINCREMENT counter so ids start at 1 again.
  getDb().prepare("DELETE FROM sqlite_sequence WHERE name = 'applications'").run();
}

/** Count applications grouped by status, e.g. [{ status: 'Applied', count: 4 }]. */
function countByStatus() {
  return getDb().prepare('SELECT status, COUNT(*) AS count FROM applications GROUP BY status').all();
}

/**
 * Applications with a follow-up date in [from, to] (inclusive), excluding
 * rejected ones: there is nothing to follow up on after a rejection.
 */
function findFollowUpsBetween(from, to) {
  return getDb()
    .prepare(
      `SELECT * FROM applications
       WHERE follow_up_date BETWEEN ? AND ? AND status != 'Rejected'
       ORDER BY follow_up_date ASC, id ASC`,
    )
    .all(from, to)
    .map(toApi);
}

/** Applications whose follow-up date is before `today` (and not rejected). */
function findFollowUpsBefore(today) {
  return getDb()
    .prepare(
      `SELECT * FROM applications
       WHERE follow_up_date < ? AND status != 'Rejected'
       ORDER BY follow_up_date ASC, id ASC`,
    )
    .all(today)
    .map(toApi);
}

module.exports = {
  findAll,
  findById,
  create,
  update,
  remove,
  removeAll,
  countByStatus,
  findFollowUpsBetween,
  findFollowUpsBefore,
  SORT_COLUMNS,
};
