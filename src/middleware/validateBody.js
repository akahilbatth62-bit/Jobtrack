const HttpError = require('../utils/HttpError');
const { validateApplication } = require('../utils/validation');

// A middleware "factory": calling validateBody({ partial: true }) returns a
// middleware function configured for PATCH requests. On success it replaces
// req.body with the cleaned data, so the controller only sees valid input.
function validateBody(options = {}) {
  return (req, res, next) => {
    const { errors, data } = validateApplication(req.body ?? {}, options);
    if (errors.length > 0) {
      return next(new HttpError(400, 'Validation failed', errors));
    }
    req.body = data;
    return next();
  };
}

module.exports = validateBody;
