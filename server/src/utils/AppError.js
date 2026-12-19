// An error we expect and want to explain to the user, with an HTTP status.
// Example: throw new AppError(404, 'Rule not found');
// `fields` is optional: { fieldName: 'what is wrong with it' }
class AppError extends Error {
  constructor(status, message, fields = {}) {
    super(message);
    this.name = 'AppError';
    this.status = status;
    this.fields = fields;
  }
}

module.exports = AppError;
