const path = require('path');

// All configuration lives in one place and comes from environment variables,
// so the same code can run on your laptop, in CI and in production
// without edits. Each value has a sensible default for local development.
const isTest = process.env.NODE_ENV === 'test';

module.exports = {
  port: Number(process.env.PORT) || 3000,

  // Tests use an in-memory database: it is fast, starts empty every run
  // and never touches your real data file.
  dbPath: process.env.DB_PATH || (isTest ? ':memory:' : path.join(__dirname, '..', 'data', 'jobtrack.db')),
};
