// Shared helpers for the API tests.
const request = require('supertest');
const createApp = require('../src/app');
const repo = require('../src/db/applicationRepository');
const { today, addDays } = require('../src/utils/dates');

// One app instance per test file. Supertest sends requests straight to it,
// with no real network port involved.
const app = createApp();
const api = () => request(app);

/** A valid application. Pass overrides to change just the fields a test cares about. */
function buildApplication(overrides = {}) {
  return {
    company: 'Acme Corp',
    role: 'Junior Developer',
    location: 'Remote',
    jobLink: 'https://acme.example.com/jobs/123',
    dateApplied: addDays(today(), -3),
    status: 'Applied',
    salaryMin: 50000,
    salaryMax: 65000,
    contactName: 'Jane Doe',
    notes: 'Referred by a friend',
    followUpDate: addDays(today(), 4),
    ...overrides,
  };
}

/** Insert an application directly through the repository (faster than HTTP for test setup). */
function insert(overrides = {}) {
  return repo.create({ ...buildApplication(), ...overrides });
}

/** Empty the table so every test starts from a known state. */
function resetDb() {
  repo.removeAll();
}

module.exports = { api, buildApplication, insert, resetDb, today, addDays };
