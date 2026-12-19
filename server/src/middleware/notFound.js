const AppError = require('../utils/AppError');

// Runs when no route matched the request.
function notFound(req, res, next) {
  next(new AppError(404, `Nothing found at ${req.method} ${req.path}`));
}

module.exports = notFound;
