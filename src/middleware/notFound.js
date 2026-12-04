const HttpError = require('../utils/HttpError');

// Runs only if no route matched the request. It is registered AFTER all
// routes in app.js, which is why it is reached only as a last resort.
function notFound(req, res, next) {
  next(new HttpError(404, `Route not found: ${req.method} ${req.originalUrl}`));
}

module.exports = notFound;
