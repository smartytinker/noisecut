const mongoose = require('mongoose');

// Friendlier names for the types Mongoose mentions in its errors.
const TYPE_NAMES = { string: 'text value', objectid: 'id' };

// Turns Mongoose's validation errors into { fieldName: message }.
function getFieldMessages(validationError) {
  const fields = {};

  for (const [path, error] of Object.entries(validationError.errors)) {
    // A problem in a new tuning is reported as "tuningLog.2.note". The form
    // only knows the field as "note".
    const name = path.replace(/^tuningLog\.\d+\./, '');

    // A CastError means the value has the wrong type, such as text in a
    // number field. Mongoose's own wording is confusing, so we replace it.
    if (error.name === 'CastError') {
      const type = String(error.kind).toLowerCase();
      fields[name] = `Must be a valid ${TYPE_NAMES[type] || type}`;
    } else {
      fields[name] = error.message;
    }
  }

  return fields;
}

// Every error in the app ends up here, so every error response has the same
// shape: { error: { message, fields } }.
// Express knows this is an error handler because it takes four arguments.
function errorHandler(err, req, res, next) {
  if (res.headersSent) {
    return next(err);
  }

  let status = 500;
  let message = 'Something went wrong on the server';
  let fields = {};

  if (err instanceof mongoose.Error.ValidationError) {
    status = 400;
    message = 'Please fix the highlighted fields';
    fields = getFieldMessages(err);
  } else if (err.type === 'entity.parse.failed') {
    status = 400;
    message = 'The request body is not valid JSON';
  } else if (err.status >= 400 && err.status < 500) {
    // AppError, and errors Express raises itself (such as a body too large).
    status = err.status;
    message = err.message;
    fields = err.fields || {};
  }

  if (status === 500) {
    // Log the details here, but never send them to the browser.
    console.error(err);
  }

  res.status(status).json({ error: { message, fields } });
}

module.exports = errorHandler;
