const createApp = require('./app');
const config = require('./config');
const { getDb, closeDb } = require('./db/database');

// This is the entry point used by "npm start". It opens the database
// (creating the table if needed) and then starts listening for requests.
getDb();

const app = createApp();
const server = app.listen(config.port, () => {
  console.log(`JobTrack is running at http://localhost:${config.port}`);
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
