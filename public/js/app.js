// Main front-end script: holds the page state, renders it, and reacts to the user.
import { api } from './api.js';
import { STATUSES, el, formatDate, formatSalary, describeFollowUp, debounce, todayISO } from './utils.js';

// ---------------------------------------------------------------------------
// State: one object describing what the page should show. Every user action
// updates the state and then re-renders — a simple version of how React works.
// ---------------------------------------------------------------------------
const state = {
  filters: { status: '', search: '', sort: 'dateApplied', order: 'desc' },
  view: localStorage.getItem('jobtrack:view') || 'table', // remember the user's choice
  applications: [],
  editingId: null, // null = adding a new application
};

// Look up DOM elements once, instead of on every render.
const $ = (selector) => document.querySelector(selector);
const dom = {
  results: $('#results'),
  resultCount: $('#result-count'),
  search: $('#search'),
  statusFilter: $('#status-filter'),
  sort: $('#sort'),
  exportBtn: $('#export-btn'),
  statusSummary: $('#status-summary'),
  modal: $('#app-modal'),
  form: $('#app-form'),
  modalTitle: $('#modal-title'),
  formError: $('#form-error'),
  saveBtn: $('#save-btn'),
  toast: $('#toast'),
};

// Phones get the card view automatically: a wide table does not fit.
const narrowScreen = window.matchMedia('(max-width: 720px)');
const currentView = () => (narrowScreen.matches ? 'cards' : state.view);

// ---------------------------------------------------------------------------
// Data loading
// ---------------------------------------------------------------------------
async function loadApplications() {
  try {
    const { data } = await api.listApplications(state.filters);
    state.applications = data;
    renderApplications();
  } catch (error) {
    dom.results.replaceChildren(el('div', { className: 'empty-state' }, `Could not load applications: ${error.message}`));
  }
  // Keep the export link in sync, so "Export CSV" downloads what you are looking at.
  dom.exportBtn.href = api.exportUrl(state.filters);
}

async function loadStats() {
  try {
    const { data } = await api.getStats();
    renderStats(data);
  } catch (error) {
    showToast(`Could not load stats: ${error.message}`, true);
  }
}

/** After any change, both the list and the dashboard numbers may be out of date. */
const refresh = () => Promise.all([loadApplications(), loadStats()]);

// ---------------------------------------------------------------------------
// Rendering: dashboard
// ---------------------------------------------------------------------------
function renderStats(stats) {
  $('#stat-total').textContent = stats.total;
  $('#stat-response').textContent = `${stats.responseRate}%`;
  $('#stat-upcoming').textContent = stats.upcomingFollowUps.length;
  const overdue = $('#stat-overdue');
  overdue.textContent = stats.overdueFollowUps.length;
  overdue.classList.toggle('has-items', stats.overdueFollowUps.length > 0);

  // Status pills double as quick filters.
  dom.statusSummary.replaceChildren(
    ...STATUSES.map((status) =>
      el(
        'button',
        {
          type: 'button',
          className: `status-pill status-${status}`,
          'aria-pressed': String(state.filters.status === status),
          onclick: () => setStatusFilter(state.filters.status === status ? '' : status),
        },
        `${status} · ${stats.byStatus[status]}`,
      ),
    ),
  );

  // Follow-up lists: only shown when there is something to follow up on.
  const fillList = (listEl, items) =>
    listEl.replaceChildren(
      ...items.map((app) =>
        el(
          'li',
          {},
          el('button', { type: 'button', onclick: () => openModal(app) }, `${app.company} — ${app.role}`),
          el('time', { dateTime: app.followUpDate }, formatDate(app.followUpDate)),
        ),
      ),
    );
  fillList($('#overdue-list'), stats.overdueFollowUps);
  fillList($('#upcoming-list'), stats.upcomingFollowUps);
  $('#overdue-panel').hidden = stats.overdueFollowUps.length === 0;
  $('#upcoming-panel').hidden = stats.upcomingFollowUps.length === 0;
  $('#followups').hidden = stats.overdueFollowUps.length + stats.upcomingFollowUps.length === 0;
}

// ---------------------------------------------------------------------------
// Rendering: list (table or cards)
// ---------------------------------------------------------------------------
const badge = (status) => el('span', { className: `badge status-${status}` }, status);

function actionButtons(app) {
  return el(
    'div',
    { className: 'actions' },
    el('button', { type: 'button', className: 'btn btn-ghost btn-small', onclick: () => openModal(app) }, 'Edit'),
    el(
      'button',
      { type: 'button', className: 'btn btn-danger-text btn-small', onclick: () => deleteApplication(app) },
      'Delete',
    ),
  );
}

/** Job links open in a new tab; rel="noopener" stops that page from controlling ours. */
const jobLink = (app, text) =>
  app.jobLink ? el('a', { href: app.jobLink, target: '_blank', rel: 'noopener noreferrer' }, text) : text;

function renderTable(apps) {
  const header = el(
    'thead',
    {},
    el('tr', {}, ...['Company / Role', 'Status', 'Applied', 'Follow-up', 'Salary', 'Location', ''].map((h) => el('th', { scope: 'col' }, h))),
  );
  const rows = apps.map((app) => {
    const followUp = describeFollowUp(app.followUpDate);
    return el(
      'tr',
      {},
      el(
        'td',
        {},
        el('div', { className: 'cell-main' }, jobLink(app, app.company)),
        el('div', { className: 'cell-sub' }, app.role),
      ),
      el('td', {}, badge(app.status)),
      el('td', {}, formatDate(app.dateApplied)),
      el('td', { className: followUp.className }, followUp.text),
      el('td', {}, formatSalary(app.salaryMin, app.salaryMax)),
      el('td', {}, app.location || '—'),
      el('td', {}, actionButtons(app)),
    );
  });
  return el('div', { className: 'table-wrap' }, el('table', {}, header, el('tbody', {}, rows)));
}

function renderCards(apps) {
  return el(
    'div',
    { className: 'card-grid' },
    apps.map((app) => {
      const followUp = describeFollowUp(app.followUpDate);
      return el(
        'article',
        { className: 'app-card' },
        el(
          'div',
          { className: 'app-card-head' },
          el('div', {}, el('h3', {}, jobLink(app, app.company)), el('div', { className: 'cell-sub' }, app.role)),
          badge(app.status),
        ),
        el(
          'dl',
          {},
          el('dt', {}, 'Applied'), el('dd', {}, formatDate(app.dateApplied)),
          el('dt', {}, 'Follow-up'), el('dd', { className: followUp.className }, followUp.text),
          el('dt', {}, 'Salary'), el('dd', {}, formatSalary(app.salaryMin, app.salaryMax)),
          el('dt', {}, 'Location'), el('dd', {}, app.location || '—'),
          app.contactName && [el('dt', {}, 'Contact'), el('dd', {}, app.contactName)],
        ),
        app.notes && el('p', { className: 'notes' }, app.notes),
        actionButtons(app),
      );
    }),
  );
}

function renderApplications() {
  const apps = state.applications;
  const filtering = state.filters.status || state.filters.search;
  dom.resultCount.textContent = `(${apps.length})`;

  if (apps.length === 0) {
    dom.results.replaceChildren(
      el(
        'div',
        { className: 'empty-state' },
        el('p', {}, filtering ? 'No applications match your filters.' : 'No applications yet.'),
        el('p', {}, filtering ? 'Try clearing the search or status filter.' : 'Click “+ Add application” to track your first one.'),
      ),
    );
    return;
  }
  dom.results.replaceChildren(currentView() === 'cards' ? renderCards(apps) : renderTable(apps));
}

// ---------------------------------------------------------------------------
// Modal form: add + edit share the same form
// ---------------------------------------------------------------------------
const FIELDS = ['company', 'role', 'status', 'location', 'dateApplied', 'followUpDate', 'salaryMin', 'salaryMax', 'contactName', 'jobLink', 'notes'];

function openModal(app = null) {
  state.editingId = app ? app.id : null;
  dom.modalTitle.textContent = app ? `Edit ${app.company}` : 'Add application';
  clearErrors();
  dom.form.reset();

  const values = app || { status: 'Applied', dateApplied: todayISO() };
  for (const name of FIELDS) {
    dom.form.elements[name].value = values[name] ?? '';
  }
  // The browser's date picker will not let you choose a future application date.
  dom.form.elements.dateApplied.max = todayISO();

  dom.modal.showModal();
  dom.form.elements.company.focus();
}

function closeModal() {
  dom.modal.close();
}

/** Read the form into the shape the API expects (numbers as numbers, blanks as null). */
function readForm() {
  const data = {};
  for (const name of FIELDS) {
    const value = dom.form.elements[name].value.trim();
    if (name === 'salaryMin' || name === 'salaryMax') data[name] = value === '' ? null : Number(value);
    else data[name] = value === '' ? null : value;
  }
  return data;
}

function clearErrors() {
  dom.formError.hidden = true;
  dom.form.querySelectorAll('.field').forEach((f) => f.classList.remove('invalid'));
  dom.form.querySelectorAll('[data-error-for]').forEach((e) => (e.textContent = ''));
}

/** Show each error next to its field. The messages come from the server's validation. */
function showErrors(details, fallbackMessage) {
  let firstInvalid = null;
  for (const { field, message } of details) {
    const errorEl = dom.form.querySelector(`[data-error-for="${field}"]`);
    if (!errorEl) continue;
    errorEl.textContent = message;
    errorEl.closest('.field').classList.add('invalid');
    firstInvalid ??= dom.form.elements[field];
  }
  if (firstInvalid) firstInvalid.focus();
  else {
    dom.formError.textContent = fallbackMessage;
    dom.formError.hidden = false;
  }
}

async function handleSubmit(event) {
  event.preventDefault(); // stop the browser's default full-page form submit
  clearErrors();

  // Quick check in the browser for instant feedback. The server validates
  // again anyway: client-side checks can always be bypassed.
  const data = readForm();
  const missing = ['company', 'role']
    .filter((f) => !data[f])
    .map((f) => ({ field: f, message: `${f[0].toUpperCase()}${f.slice(1)} is required` }));
  if (missing.length) return showErrors(missing);

  dom.saveBtn.disabled = true; // prevent double-submits while the request is in flight
  try {
    if (state.editingId) {
      await api.updateApplication(state.editingId, data);
      showToast('Application updated');
    } else {
      await api.createApplication(data);
      showToast('Application added');
    }
    closeModal();
    await refresh();
  } catch (error) {
    showErrors(error.details || [], error.message);
  } finally {
    dom.saveBtn.disabled = false;
  }
}

async function deleteApplication(app) {
  if (!window.confirm(`Delete your application to ${app.company} (${app.role})? This cannot be undone.`)) return;
  try {
    await api.deleteApplication(app.id);
    showToast('Application deleted');
    await refresh();
  } catch (error) {
    showToast(`Could not delete: ${error.message}`, true);
  }
}

// ---------------------------------------------------------------------------
// Small UI helpers
// ---------------------------------------------------------------------------
let toastTimer;
function showToast(message, isError = false) {
  dom.toast.textContent = message;
  dom.toast.classList.toggle('error', isError);
  dom.toast.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => (dom.toast.hidden = true), 3000);
}

function setStatusFilter(status) {
  state.filters.status = status;
  dom.statusFilter.value = status;
  loadApplications();
  // Update the pressed state of the dashboard pills without reloading stats.
  dom.statusSummary.querySelectorAll('.status-pill').forEach((pill) => {
    pill.setAttribute('aria-pressed', String(pill.classList.contains(`status-${status}`)));
  });
}

function setView(view) {
  state.view = view;
  localStorage.setItem('jobtrack:view', view);
  document.querySelectorAll('[data-view]').forEach((btn) => btn.setAttribute('aria-pressed', String(btn.dataset.view === view)));
  renderApplications();
}

// ---------------------------------------------------------------------------
// Wire up events and start
// ---------------------------------------------------------------------------
function init() {
  // Fill both status dropdowns from one list so they never get out of sync.
  for (const status of STATUSES) {
    dom.statusFilter.append(el('option', { value: status }, status));
    dom.form.elements.status.append(el('option', { value: status }, status));
  }

  $('#add-btn').addEventListener('click', () => openModal());
  dom.form.addEventListener('submit', handleSubmit);
  dom.modal.querySelectorAll('[data-close]').forEach((btn) => btn.addEventListener('click', closeModal));
  // Clicking the dark backdrop (outside the form) closes the modal.
  dom.modal.addEventListener('click', (e) => {
    if (e.target === dom.modal) closeModal();
  });

  dom.search.addEventListener(
    'input',
    debounce(() => {
      state.filters.search = dom.search.value.trim();
      loadApplications();
    }),
  );
  dom.statusFilter.addEventListener('change', () => setStatusFilter(dom.statusFilter.value));
  dom.sort.addEventListener('change', () => {
    state.filters.order = dom.sort.value;
    loadApplications();
  });
  document.querySelectorAll('[data-view]').forEach((btn) => btn.addEventListener('click', () => setView(btn.dataset.view)));
  narrowScreen.addEventListener('change', renderApplications);

  setView(state.view);
  refresh();
}

init();
