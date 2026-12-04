const { STATUSES } = require('../constants');
const { isValidISODate, today } = require('./dates');

// Validation rules for each field. Keeping rules as data (instead of a long
// chain of if-statements) makes them easy to read, extend and test.
const TEXT_FIELDS = {
  company: { required: true, max: 100, label: 'Company' },
  role: { required: true, max: 100, label: 'Role' },
  location: { max: 100, label: 'Location' },
  contactName: { max: 100, label: 'Contact name' },
  notes: { max: 2000, label: 'Notes' },
};
const ALL_FIELDS = [
  ...Object.keys(TEXT_FIELDS),
  'jobLink',
  'dateApplied',
  'status',
  'salaryMin',
  'salaryMax',
  'followUpDate',
];
const MAX_SALARY = 10_000_000;

const isBlank = (value) => value === undefined || value === null || (typeof value === 'string' && value.trim() === '');

/**
 * Validate (and clean up) the body of a create/update request.
 *
 * @param {object}  body
 * @param {object}  options
 * @param {boolean} options.partial  true for PATCH: only check the fields that were sent.
 * @returns {{ errors: Array<{field: string, message: string}>, data: object }}
 *   `data` contains only known fields, with strings trimmed and blanks turned into null.
 */
function validateApplication(body, { partial = false } = {}) {
  const errors = [];
  const data = {};

  if (body === null || typeof body !== 'object' || Array.isArray(body)) {
    return { errors: [{ field: 'body', message: 'Request body must be a JSON object' }], data };
  }

  // Reject fields we do not know about. This catches typos like "compnay"
  // that would otherwise be silently ignored and confuse the API user.
  for (const key of Object.keys(body)) {
    if (!ALL_FIELDS.includes(key)) {
      errors.push({ field: key, message: `Unknown field "${key}"` });
    }
  }

  // In a full create/replace every field is considered; in a partial update
  // only the fields present in the body are.
  const shouldCheck = (field) => !partial || Object.prototype.hasOwnProperty.call(body, field);

  // --- Text fields -------------------------------------------------------
  for (const [field, rule] of Object.entries(TEXT_FIELDS)) {
    if (!shouldCheck(field)) continue;
    const value = body[field];

    if (isBlank(value)) {
      if (rule.required) errors.push({ field, message: `${rule.label} is required` });
      else data[field] = null;
      continue;
    }
    if (typeof value !== 'string') {
      errors.push({ field, message: `${rule.label} must be a string` });
      continue;
    }
    const trimmed = value.trim();
    if (trimmed.length > rule.max) {
      errors.push({ field, message: `${rule.label} must be at most ${rule.max} characters` });
      continue;
    }
    data[field] = trimmed;
  }

  // --- Job link: optional, but if given it must be a real http(s) URL ----
  if (shouldCheck('jobLink')) {
    const value = body.jobLink;
    if (isBlank(value)) {
      data.jobLink = null;
    } else if (typeof value !== 'string' || !isHttpUrl(value.trim())) {
      errors.push({ field: 'jobLink', message: 'Job link must be a valid URL starting with http:// or https://' });
    } else if (value.trim().length > 500) {
      errors.push({ field: 'jobLink', message: 'Job link must be at most 500 characters' });
    } else {
      data.jobLink = value.trim();
    }
  }

  // --- Status: must be one of the allowed values -------------------------
  if (shouldCheck('status')) {
    const value = body.status;
    if (isBlank(value)) {
      // Creating without a status is allowed: "Applied" is the most common case.
      if (partial) errors.push({ field: 'status', message: 'Status cannot be empty' });
      else data.status = 'Applied';
    } else if (!STATUSES.includes(value)) {
      errors.push({ field: 'status', message: `Status must be one of: ${STATUSES.join(', ')}` });
    } else {
      data.status = value;
    }
  }

  // --- Dates -------------------------------------------------------------
  if (shouldCheck('dateApplied')) {
    const value = body.dateApplied;
    if (isBlank(value)) {
      data.dateApplied = null;
    } else if (!isValidISODate(value)) {
      errors.push({ field: 'dateApplied', message: 'Date applied must be a valid date in YYYY-MM-DD format' });
    } else if (value > today()) {
      // String comparison works because both are 'YYYY-MM-DD'.
      errors.push({ field: 'dateApplied', message: 'Date applied cannot be in the future' });
    } else {
      data.dateApplied = value;
    }
  }

  if (shouldCheck('followUpDate')) {
    const value = body.followUpDate;
    if (isBlank(value)) {
      data.followUpDate = null;
    } else if (!isValidISODate(value)) {
      errors.push({ field: 'followUpDate', message: 'Follow-up date must be a valid date in YYYY-MM-DD format' });
    } else {
      data.followUpDate = value;
    }
  }

  // --- Salary range ------------------------------------------------------
  for (const [field, label] of [['salaryMin', 'Minimum salary'], ['salaryMax', 'Maximum salary']]) {
    if (!shouldCheck(field)) continue;
    const value = body[field];
    if (isBlank(value)) {
      data[field] = null;
    } else if (!Number.isInteger(value) || value < 0 || value > MAX_SALARY) {
      errors.push({ field, message: `${label} must be a whole number between 0 and ${MAX_SALARY}` });
    } else {
      data[field] = value;
    }
  }

  // Cross-field rule: only checkable when both values are known here.
  // (For PATCH requests the controller re-checks against the stored row.)
  if (Number.isInteger(data.salaryMin) && Number.isInteger(data.salaryMax) && data.salaryMin > data.salaryMax) {
    errors.push({ field: 'salaryMax', message: 'Maximum salary must be greater than or equal to minimum salary' });
  }

  return { errors, data };
}

function isHttpUrl(text) {
  try {
    const url = new URL(text);
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false; // new URL() throws on anything that is not a URL
  }
}

module.exports = { validateApplication, STATUSES };
