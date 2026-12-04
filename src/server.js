const createApp = require('./app');
const config = require('./config');
const { getDb, closeDb } = require('./db/database');
const { seedIfEmpty } = require('./db/seed');

// This is the entry point used by "npm start". It opens the database
// (creating the table if needed) and then starts listening for requests.
getDb();

if (config.seedDemoData) {
  const inserted = seedIfEmpty();
  console.log(inserted ? `Database was empty: added ${inserted} demo applications.` : 'Database already has data: skipping demo seed.');
}

const app = createApp();
// On Render, HOST=0.0.0.0 makes the app listen on every network interface, so
// Render's router can reach it from outside the container. When HOST is not
// set (e.g. on your laptop), Node picks its own default.
const server = app.listen(config.port, config.host, () => {
  console.log(`JobTrack is running on port ${config.port} (http://localhost:${config.port})`);
});

// Close the database cleanly when the process is stopped (e.g. Ctrl+C),
// so no write is left half-finished.
function shutdown() {
  server.close(() => {
    closeDb();
    process.exit(0);
  });
}
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
