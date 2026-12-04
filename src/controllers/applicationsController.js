const repo = require('../db/applicationRepository');
const HttpError = require('../utils/HttpError');
const { STATUSES } = require('../constants');
const { toCsv } = require('../utils/csv');
const { today } = require('../utils/dates');

// Controllers hold the "what should happen" logic for each endpoint:
// read the request, call the repository, and send a response.
// They do not contain SQL (that is the repository's job) and they do not
// format errors (that is the error handler's job).

/**
 * Validate and normalise the query string used by "list" and "export".
 * Throws a 400 error for values we do not understand, rather than silently
 * ignoring them, so API users find their mistakes quickly.
 */
function parseListQuery(query) {
  const filters = {};

  if (query.status !== undefined && query.status !== '') {
    if (!STATUSES.includes(query.status)) {
      throw new HttpError(400, `Invalid status filter. Use one of: ${STATUSES.join(', ')}`);
    }
    filters.status = query.status;
  }

  if (typeof query.search === 'string' && query.search.trim() !== '') {
    filters.search = query.search.trim();
  }

  if (query.sort !== undefined) {
    if (!Object.keys(repo.SORT_COLUMNS).includes(query.sort)) {
      throw new HttpError(400, `Invalid sort field. Use one of: ${Object.keys(repo.SORT_COLUMNS).join(', ')}`);
    }
    filters.sort = query.sort;
  }

  if (query.order !== undefined) {
    if (!['asc', 'desc'].includes(query.order)) {
      throw new HttpError(400, 'Invalid order. Use "asc" or "desc"');
    }
    filters.order = query.order;
  }

  return filters;
}

/** Find one application or throw a 404, so every endpoint handles "missing" the same way. */
function getOr404(id) {
  const application = repo.findById(id);
  if (!application) throw new HttpError(404, `Application with id ${id} not found`);
  return application;
}

// GET /api/applications
function list(req, res) {
  const applications = repo.findAll(parseListQuery(req.query));
  res.json({ count: applications.length, data: applications });
}

// GET /api/applications/:id
function getOne(req, res) {
  res.json({ data: getOr404(req.params.id) });
}

// POST /api/applications
function create(req, res) {
  const application = repo.create(req.body);
  // 201 Created + a Location header pointing to the new resource is the REST convention.
  res.status(201).location(`/api/applications/${application.id}`).json({ data: application });
}

// PUT /api/applications/:id  (full replace) and PATCH (partial update)
function update(req, res) {
  const existing = getOr404(req.params.id);

  // For a PATCH only one side of the salary range may be sent, so check the
  // range against the value already stored in the database.
  const salaryMin = req.body.salaryMin !== undefined ? req.body.salaryMin : existing.salaryMin;
  const salaryMax = req.body.salaryMax !== undefined ? req.body.salaryMax : existing.salaryMax;
  if (salaryMin !== null && salaryMax !== null && salaryMin > salaryMax) {
    throw new HttpError(400, 'Validation failed', [
      { field: 'salaryMax', message: 'Maximum salary must be greater than or equal to minimum salary' },
    ]);
  }

  res.json({ data: repo.update(req.params.id, req.body) });
}

// DELETE /api/applications/:id
function remove(req, res) {
  if (!repo.remove(req.params.id)) {
    throw new HttpError(404, `Application with id ${req.params.id} not found`);
  }
  // 204 No Content: success, and there is nothing to send back.
  res.status(204).end();
}

const CSV_COLUMNS = [
  { key: 'id', header: 'ID' },
  { key: 'company', header: 'Company' },
  { key: 'role', header: 'Role' },
  { key: 'location', header: 'Location' },
  { key: 'status', header: 'Status' },
  { key: 'dateApplied', header: 'Date Applied' },
  { key: 'followUpDate', header: 'Follow-up Date' },
  { key: 'salaryMin', header: 'Salary Min' },
  { key: 'salaryMax', header: 'Salary Max' },
  { key: 'contactName', header: 'Contact Name' },
  { key: 'jobLink', header: 'Job Link' },
  { key: 'notes', header: 'Notes' },
  { key: 'createdAt', header: 'Created At' },
  { key: 'updatedAt', header: 'Updated At' },
];

// GET /api/applications/export  (same filters as the list endpoint)
function exportCsv(req, res) {
  const applications = repo.findAll(parseListQuery(req.query));
  // The byte-order mark (BOM, U+FEFF) tells Excel the file is UTF-8, so accented
  // characters (e.g. "Zürich") display correctly when the CSV is opened on Windows.
  const csv = '\uFEFF' + toCsv(applications, CSV_COLUMNS);

  res.set('Content-Type', 'text/csv; charset=utf-8');
  // "attachment" makes the browser download the file instead of displaying it.
  res.set('Content-Disposition', `attachment; filename="jobtrack-applications-${today()}.csv"`);
  res.send(csv);
}

module.exports = { list, getOne, create, update, remove, exportCsv };
