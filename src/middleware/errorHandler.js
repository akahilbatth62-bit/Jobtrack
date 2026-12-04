const HttpError = require('../utils/HttpError');

// Express recognises error-handling middleware by its FOUR parameters
// (err, req, res, next). Any error thrown in a route — or passed to next(err) —
// ends up here, so every error response in the app has the same JSON shape:
//   { "error": { "message": "...", "details": [...] } }
// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, _next) {
  // Invalid JSON in the request body (thrown by express.json()).
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: { message: 'Request body contains invalid JSON' } });
  }
  // Body bigger than the limit set in app.js.
  if (err.type === 'entity.too.large') {
    return res.status(413).json({ error: { message: 'Request body is too large' } });
  }

  // Errors we created on purpose: we know the right status code.
  if (err instanceof HttpError) {
    const body = { error: { message: err.message } };
    if (err.details) body.error.details = err.details;
    return res.status(err.status).json(body);
  }

  // Anything else is a bug. Log the details for the developer, but never send
  // stack traces to the client: they can leak information about the server.
  if (process.env.NODE_ENV !== 'test') console.error(err);
  return res.status(500).json({ error: { message: 'Something went wrong on the server' } });
}

module.exports = errorHandler;
