const {
  getLastTuningDate,
  calculateFalsePositiveRate,
  needsTuning,
  getBeforeAfterRates,
} = require('../src/services/tuningMetrics');

const TUNED = new Date('2026-02-01T12:00:00.000Z');
const BEFORE = new Date('2026-01-15T12:00:00.000Z');
const AFTER = new Date('2026-02-15T12:00:00.000Z');
const JUST_BEFORE = new Date(TUNED.getTime() - 1); // 1 millisecond earlier

// Makes `count` alerts that are all the same.
function makeAlerts(count, verdict, triggeredAt = AFTER) {
  return Array.from({ length: count }, () => ({
    verdict,
    triggeredAt,
    minutesSpent: verdict === 'Pending' ? undefined : 5,
  }));
}

describe('getLastTuningDate', () => {
  test('is null when there are no tunings', () => {
    expect(getLastTuningDate([])).toBeNull();
  });

  test('finds the latest date in any order', () => {
    const log = [{ date: BEFORE }, { date: AFTER }, { date: TUNED }];
    expect(getLastTuningDate(log)).toEqual(AFTER);
  });
});

describe('calculateFalsePositiveRate', () => {
  test('is null when nothing is triaged', () => {
    expect(calculateFalsePositiveRate([])).toBeNull();
    expect(calculateFalsePositiveRate(makeAlerts(3, 'Pending'))).toBeNull();
  });

  test('ignores pending alerts', () => {
    const alerts = [
      ...makeAlerts(3, 'False Positive'),
      ...makeAlerts(1, 'True Positive'),
      ...makeAlerts(6, 'Pending'),
    ];
    expect(calculateFalsePositiveRate(alerts)).toBe(0.75);
  });

  test('is 0 when every triaged alert is real', () => {
    expect(calculateFalsePositiveRate(makeAlerts(2, 'True Positive'))).toBe(0);
  });
});

// ---------------------------------------------------------------------------
// TODO (you): these tests check the functions you write in
// src/services/tuningMetrics.js. Remove ".skip" when you are ready.
// ---------------------------------------------------------------------------
describe.skip('needsTuning', () => {
  test('is false when there are no alerts', () => {
    expect(needsTuning([], null)).toBe(false);
  });

  test('is false with 9 triaged alerts', () => {
    expect(needsTuning(makeAlerts(9, 'False Positive'), null)).toBe(false);
  });

  test('is true with 10 triaged alerts', () => {
    expect(needsTuning(makeAlerts(10, 'False Positive'), null)).toBe(true);
  });

  test('is true at exactly 80% false positives', () => {
    const alerts = [
      ...makeAlerts(8, 'False Positive'),
      ...makeAlerts(2, 'True Positive'),
    ];
    expect(needsTuning(alerts, null)).toBe(true);
  });

  test('is false at 79% false positives', () => {
    const alerts = [
      ...makeAlerts(79, 'False Positive'),
      ...makeAlerts(21, 'True Positive'),
    ];
    expect(needsTuning(alerts, null)).toBe(false);
  });

  test('does not count pending alerts towards the 10', () => {
    const alerts = [
      ...makeAlerts(9, 'False Positive'),
      ...makeAlerts(5, 'Pending'),
    ];
    expect(needsTuning(alerts, null)).toBe(false);
  });

  test('does not let pending alerts lower the rate', () => {
    const alerts = [
      ...makeAlerts(10, 'False Positive'),
      ...makeAlerts(10, 'Pending'),
    ];
    expect(needsTuning(alerts, null)).toBe(true);
  });

  test('ignores alerts from before the last tuning', () => {
    const alerts = [
      ...makeAlerts(20, 'False Positive', BEFORE),
      ...makeAlerts(9, 'False Positive', AFTER),
    ];
    expect(needsTuning(alerts, TUNED)).toBe(false);
  });

  test('does not let older real alerts hide new noise', () => {
    const alerts = [
      ...makeAlerts(20, 'True Positive', BEFORE),
      ...makeAlerts(10, 'False Positive', AFTER),
    ];
    expect(needsTuning(alerts, TUNED)).toBe(true);
  });

  test('counts an alert at exactly the tuning time', () => {
    const alerts = [
      ...makeAlerts(9, 'False Positive', AFTER),
      ...makeAlerts(1, 'False Positive', TUNED),
    ];
    expect(needsTuning(alerts, TUNED)).toBe(true);
  });

  test('does not count an alert just before the tuning time', () => {
    const alerts = [
      ...makeAlerts(9, 'False Positive', AFTER),
      ...makeAlerts(1, 'False Positive', JUST_BEFORE),
    ];
    expect(needsTuning(alerts, TUNED)).toBe(false);
  });
});

// TODO (you): remove ".skip" here too.
describe.skip('getBeforeAfterRates', () => {
  test('works out each side separately', () => {
    const alerts = [
      ...makeAlerts(3, 'False Positive', BEFORE),
      ...makeAlerts(1, 'True Positive', BEFORE),
      ...makeAlerts(1, 'False Positive', AFTER),
      ...makeAlerts(3, 'True Positive', AFTER),
    ];
    expect(getBeforeAfterRates(alerts, TUNED)).toEqual({
      before: 0.75,
      after: 0.25,
    });
  });

  test('ignores pending alerts on both sides', () => {
    const alerts = [
      ...makeAlerts(1, 'False Positive', BEFORE),
      ...makeAlerts(4, 'Pending', BEFORE),
      ...makeAlerts(1, 'True Positive', AFTER),
      ...makeAlerts(4, 'Pending', AFTER),
    ];
    expect(getBeforeAfterRates(alerts, TUNED)).toEqual({ before: 1, after: 0 });
  });

  test('counts an alert at exactly the tuning time as after', () => {
    const alerts = [
      ...makeAlerts(1, 'True Positive', JUST_BEFORE),
      ...makeAlerts(1, 'False Positive', TUNED),
    ];
    expect(getBeforeAfterRates(alerts, TUNED)).toEqual({ before: 0, after: 1 });
  });

  test('uses null for a side with no triaged alerts', () => {
    const onlyBefore = makeAlerts(2, 'False Positive', BEFORE);
    const onlyAfter = [
      ...makeAlerts(2, 'Pending', BEFORE),
      ...makeAlerts(2, 'False Positive', AFTER),
    ];
    expect(getBeforeAfterRates(onlyBefore, TUNED)).toEqual({
      before: 1,
      after: null,
    });
    expect(getBeforeAfterRates(onlyAfter, TUNED)).toEqual({
      before: null,
      after: 1,
    });
  });

  test('has no rates when the rule has never been tuned', () => {
    const alerts = makeAlerts(5, 'False Positive');
    expect(getBeforeAfterRates(alerts, null)).toEqual({
      before: null,
      after: null,
    });
  });
});
