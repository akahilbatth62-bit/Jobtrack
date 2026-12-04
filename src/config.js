const path = require('path');

// All configuration lives in one place and comes from environment variables,
// so the same code can run on your laptop, in CI and on Render without edits.
// Each value has a sensible default for local development.
const isTest = process.env.NODE_ENV === 'test';

module.exports = {
  // Hosting platforms like Render choose the port and pass it in PORT.
  port: Number(process.env.PORT) || 3000,

  // Network interface to listen on. undefined = Node's default (all interfaces).
  host: process.env.HOST || undefined,

  // Tests use an in-memory database: it is fast, starts empty every run
  // and never touches your real data file.
  dbPath: process.env.DB_PATH || (isTest ? ':memory:' : path.join(__dirname, '..', 'data', 'jobtrack.db')),

  // On Render's free tier the disk is wiped on every restart/redeploy, so the
  // hosted demo would start empty. With SEED_DEMO_DATA=true the server adds
  // sample data on startup, but only when the database is empty.
  seedDemoData: process.env.SEED_DEMO_DATA === 'true',
};
