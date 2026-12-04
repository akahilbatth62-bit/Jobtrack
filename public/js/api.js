// Every call to the back-end goes through this file. If the API ever changes
// (a new URL, an auth header...), this is the only file to update.

const BASE = '/api';

/**
 * fetch() wrapper that:
 *  - sends and receives JSON,
 *  - turns HTTP error responses into thrown errors (fetch itself only throws
 *    on network failures, NOT on 400/404/500 — a classic beginner surprise).
 */
async function request(path, options = {}) {
  const response = await fetch(BASE + path, {
    ...options,
    headers: options.body ? { 'Content-Type': 'application/json' } : undefined,
    body: options.body ? JSON.stringify(options.body) : undefined,
  });

  // 204 No Content has no body to parse.
  if (response.status === 204) return null;

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(payload.error?.message || `Request failed (${response.status})`);
    error.status = response.status;
    error.details = payload.error?.details || [];
    throw error;
  }
  return payload;
}

/** Build "?status=Applied&search=acme" from an object, skipping empty values. */
export function toQueryString(params) {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '') query.set(key, value);
  }
  const text = query.toString();
  return text ? `?${text}` : '';
}

export const api = {
  listApplications: (params) => request(`/applications${toQueryString(params)}`),
  getApplication: (id) => request(`/applications/${id}`),
  createApplication: (data) => request('/applications', { method: 'POST', body: data }),
  updateApplication: (id, data) => request(`/applications/${id}`, { method: 'PUT', body: data }),
  deleteApplication: (id) => request(`/applications/${id}`, { method: 'DELETE' }),
  getStats: () => request('/stats'),
  exportUrl: (params) => `${BASE}/applications/export${toQueryString(params)}`,
};
