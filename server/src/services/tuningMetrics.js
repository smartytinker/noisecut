// The calculations behind the dashboard.
//
// These functions take plain data and never touch the database, so they are
// easy to test. An alert here looks like this:
//
//   {
//     verdict: 'Pending' | 'True Positive' | 'False Positive',
//     triggeredAt: Date,
//     minutesSpent: 12,
//   }
//
// "Triaged" means the verdict is not Pending.

// A rule needs tuning when it reaches both of these.
const MIN_TRIAGED_ALERTS = 10;
const MIN_FALSE_POSITIVE_RATE = 0.8; // 80%

// Returns the date of the latest tuning, or null if there are none.
// Tunings can be entered in any order, so this compares the dates instead of
// taking the last entry.
function getLastTuningDate(tuningLog) {
  let latest = null;

  for (const tuning of tuningLog) {
    if (latest === null || tuning.date > latest) {
      latest = tuning.date;
    }
  }

  return latest;
}

// Returns the share of triaged alerts that are false positives, from 0 to 1.
// Pending alerts are ignored. Returns null if nothing has been triaged,
// because "no data" is not the same as 0%.
function calculateFalsePositiveRate(alerts) {
  const triaged = alerts.filter((alert) => alert.verdict !== 'Pending');

  if (triaged.length === 0) {
    return null;
  }

  const falsePositives = triaged.filter(
    (alert) => alert.verdict === 'False Positive'
  );
  return falsePositives.length / triaged.length;
}

// ---------------------------------------------------------------------------
// TODO (you): decide whether a rule needs tuning.
//
// Inputs
//   alerts          all of one rule's alerts, in any order
//   lastTuningDate  a Date, or null if the rule has never been tuned
//
// Return true or false.
//
// Rules
//   1. Count only alerts triggered at or after lastTuningDate.
//      If it is null, count all the alerts.
//   2. Ignore Pending alerts.
//   3. Return true when there are at least MIN_TRIAGED_ALERTS triaged alerts
//      AND their false positive rate is at least MIN_FALSE_POSITIVE_RATE.
//
// Tip: calculateFalsePositiveRate() above already ignores Pending alerts.
//
// To check your work, remove ".skip" from the needsTuning tests in
// tests/tuningMetrics.test.js and run "npm test".
// ---------------------------------------------------------------------------
function needsTuning(alerts, lastTuningDate) {
  return null; // null makes the dashboard show "Not calculated yet".
}

// ---------------------------------------------------------------------------
// TODO (you): compare the false positive rate before and after the last tuning.
//
// Inputs: the same as needsTuning().
//
// Return { before, after }. Each is a rate from 0 to 1, or null if that side
// has no triaged alerts.
//
// Rules
//   1. "before" uses every alert triggered earlier than lastTuningDate.
//   2. "after" uses alerts triggered at or after lastTuningDate, so an alert
//      at exactly that time counts as after.
//   3. Ignore Pending alerts.
//   4. If lastTuningDate is null, return { before: null, after: null }.
//
// To check your work, remove ".skip" from the getBeforeAfterRates tests in
// tests/tuningMetrics.test.js and run "npm test".
// ---------------------------------------------------------------------------
function getBeforeAfterRates(alerts, lastTuningDate) {
  return null; // null makes the dashboard show "Not calculated yet".
}

module.exports = {
  MIN_TRIAGED_ALERTS,
  MIN_FALSE_POSITIVE_RATE,
  getLastTuningDate,
  calculateFalsePositiveRate,
  needsTuning,
  getBeforeAfterRates,
};
