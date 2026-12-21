// A Mongoose validator for dates that must already have happened.
// Usage in a schema: validate: notInFuture
const notInFuture = {
  validator: (date) => date == null || date.getTime() <= Date.now(),
  message: 'Date cannot be in the future',
};

// The longest text we accept, in characters.
const SHORT_TEXT = 120; // names, sources and assets
const LONG_TEXT = 2000; // notes and descriptions

// Usage in a schema: maxlength: maxLength('Name', SHORT_TEXT)
const maxLength = (label, limit) => [
  limit,
  `${label} must be ${limit} characters or fewer`,
];

const MINUTES_IN_A_DAY = 1440;

// null means "not filled in". The schema's `required` decides if that is
// allowed, so it is not this validator's job to refuse it.
const wholeMinutes = {
  validator: (minutes) =>
    minutes == null ||
    (Number.isInteger(minutes) && minutes >= 0 && minutes <= MINUTES_IN_A_DAY),
  message: `Minutes spent must be a whole number from 0 to ${MINUTES_IN_A_DAY}`,
};

module.exports = {
  notInFuture,
  maxLength,
  wholeMinutes,
  SHORT_TEXT,
  LONG_TEXT,
};
