// A Mongoose validator for dates that must already have happened.
// Usage in a schema: validate: notInFuture
const notInFuture = {
  validator: (date) => date == null || date.getTime() <= Date.now(),
  message: 'Date cannot be in the future',
};

module.exports = { notInFuture };
