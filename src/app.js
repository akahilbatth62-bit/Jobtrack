const path = require('path');
const express = require('express');
const applicationsRouter = require('./routes/applications');
const statsRouter = require('./routes/stats');
const notFound = require('./middleware/notFound');
const errorHandler = require('./middleware/errorHandler');

// app.js BUILDS the Express app but does not start listening on a port.
// That separation lets the tests import the app and send it fake requests
// with Supertest, without starting a real server.
function createApp() {
  const app = express();

  // Do not advertise "X-Powered-By: Express" to the world.
  app.disable('x-powered-by');

  // Parse JSON request bodies into req.body. The size limit protects the
  // server from someone sending a huge body.
  app.use(express.json({ limit: '100kb' }));

  // Serve the front-end (HTML, CSS, JS) from the public folder.
  app.use(express.static(path.join(__dirname, '..', 'public')));

  // A tiny endpoint that monitoring tools (or you) can call to check the server is up.
  app.get('/api/health', (req, res) => res.json({ status: 'ok' }));

  app.use('/api/applications', applicationsRouter);
  app.use('/api/stats', statsRouter);

  // These two MUST come last: notFound catches unmatched routes,
  // errorHandler catches every error thrown above.
  app.use('/api', notFound);
  app.use(errorHandler);

  return app;
}

module.exports = createApp;
