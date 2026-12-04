const fs = require('fs');
const path = require('path');
const Database = require('better-sqlite3');
const config = require('../config');

// We keep ONE connection for the whole app (a "singleton").
// better-sqlite3 is synchronous and very fast, so a single connection is the
// recommended setup: there is no connection pool to manage.
let db = null;

function getDb() {
  if (db) return db;

  // Make sure the folder for the database file exists (e.g. ./data).
  if (config.dbPath !== ':memory:') {
    fs.mkdirSync(path.dirname(config.dbPath), { recursive: true });
  }

  db = new Database(config.dbPath);

  // WAL mode lets reads happen while a write is in progress: better for a web server.
  if (config.dbPath !== ':memory:') db.pragma('journal_mode = WAL');

  // Create the table (if needed) every time we connect, so a fresh clone
  // of the project "just works" without a separate migration step.
  const schema = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8');
  db.exec(schema);

  return db;
}

function closeDb() {
  if (db) {
    db.close();
    db = null;
  }
}

module.exports = { getDb, closeDb };
