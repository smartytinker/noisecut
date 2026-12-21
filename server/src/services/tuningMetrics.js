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

// Decides whether a rule is noisy enough to need tuning.
// `alerts` is all of one rule's alerts, in any order. `lastTuningDate` is null
// if the rule has never been tuned.
//
// Only alerts since the last tuning count, so old noise that has already been
// dealt with does not keep the flag on.
function needsTuning(alerts, lastTuningDate) {
  const recent =
    lastTuningDate === null
      ? alerts
      : alerts.filter((alert) => alert.triggeredAt >= lastTuningDate);
  const triaged = recent.filter((alert) => alert.verdict !== 'Pending');

  // Too few alerts to judge the rule fairly.
  if (triaged.length < MIN_TRIAGED_ALERTS) {
    return false;
  }

  return calculateFalsePositiveRate(triaged) >= MIN_FALSE_POSITIVE_RATE;
}

// Compares the false positive rate before and after the last tuning.
// Returns { before, after }. Each is a rate from 0 to 1, or null if that side
// has no triaged alerts. An alert at exactly the tuning time counts as after.
function getBeforeAfterRates(alerts, lastTuningDate) {
  // Never tuned, so there is nothing to compare.
  if (lastTuningDate === null) {
    return { before: null, after: null };
  }

  const before = alerts.filter((alert) => alert.triggeredAt < lastTuningDate);
  const after = alerts.filter((alert) => alert.triggeredAt >= lastTuningDate);

  return {
    before: calculateFalsePositiveRate(before),
    after: calculateFalsePositiveRate(after),
  };
}

module.exports = {
  MIN_TRIAGED_ALERTS,
  MIN_FALSE_POSITIVE_RATE,
  getLastTuningDate,
  calculateFalsePositiveRate,
  needsTuning,
  getBeforeAfterRates,
};
