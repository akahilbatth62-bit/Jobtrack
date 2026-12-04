const HttpError = require('../utils/HttpError');

// Route parameters always arrive as strings ("/applications/abc" gives "abc").
// This middleware checks that :id is a positive whole number BEFORE the
// controller runs, so controllers can trust req.params.id.
function validateId(req, res, next) {
  const { id } = req.params;
  if (!/^[1-9]\d*$/.test(id)) {
    return next(new HttpError(400, 'Id must be a positive whole number'));
  }
  req.params.id = Number(id);
  return next();
}

module.exports = validateId;
