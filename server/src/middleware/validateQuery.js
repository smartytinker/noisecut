const mongoose = require('mongoose');
const AppError = require('../utils/AppError');

function isRealDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}/.test(value) || Number.isNaN(Date.parse(value))) {
    return false;
  }

  // JavaScript turns 31 February into 3 March instead of refusing it, so
  // check that the day comes back unchanged.
  const day = value.slice(0, 10);
  const parsedDay = new Date(day);
  return (
    !Number.isNaN(parsedDay.getTime()) &&
    parsedDay.toISOString().slice(0, 10) === day
  );
}

// Each checker returns a message if the value is wrong, or null if it is fine.
const checkers = {
  text: () => null,
  id: (value) =>
    mongoose.isObjectIdOrHexString(value) ? null : 'Must be a valid id',
  date: (value) =>
    isRealDate(value) ? null : 'Must be a valid date, such as 2026-01-31',
};

// Checks the search and filters after the "?" in an address.
// `allowed` lists each name with 'text', 'id', 'date' or an array of choices:
//   validateQuery({ search: 'text', severity: ['Low', 'High'] })
// The checked values are put in res.locals.filters for the controller.
function validateQuery(allowed) {
  return (req, res, next) => {
    const filters = {};
    const problems = {};

    for (const [name, rawValue] of Object.entries(req.query)) {
      if (!Object.hasOwn(allowed, name)) {
        problems[name] = 'Unknown filter';
        continue;
      }

      // ?severity=Low&severity=High arrives as an array.
      if (typeof rawValue !== 'string') {
        problems[name] = 'Use this filter only once';
        continue;
      }

      const value = rawValue.trim();
      if (value === '') {
        continue; // An empty filter means "no filter".
      }

      const rule = allowed[name];
      let problem;
      if (Array.isArray(rule)) {
        problem = rule.includes(value)
          ? null
          : `Must be one of: ${rule.join(', ')}`;
      } else {
        problem = checkers[rule](value);
      }

      if (problem) {
        problems[name] = problem;
      } else {
        filters[name] = value;
      }
    }

    if (Object.keys(problems).length > 0) {
      return next(new AppError(400, 'Some filters are not valid', problems));
    }

    res.locals.filters = filters;
    next();
  };
}

module.exports = validateQuery;
