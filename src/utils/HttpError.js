// A normal Error only has a message. HttpError also carries the HTTP status
// code (and optional per-field details), so any code can simply
// `throw new HttpError(404, 'Not found')` and the central error handler
// knows exactly what response to send.
class HttpError extends Error {
  constructor(status, message, details) {
    super(message);
    this.name = 'HttpError';
    this.status = status;
    this.details = details;
  }
}

module.exports = HttpError;
