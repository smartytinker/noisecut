const mongoose = require('mongoose');
const AppError = require('../utils/AppError');

// Checks the :id in the address before a controller uses it.
function validateObjectId(req, res, next) {
  if (!mongoose.isObjectIdOrHexString(req.params.id)) {
    return next(new AppError(400, 'The id in the address is not valid'));
  }

  next();
}

module.exports = validateObjectId;
