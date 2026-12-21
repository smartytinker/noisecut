const request = require('supertest');
const app = require('../src/app');
const { createRule, createAlert } = require('./helpers');

// These tests check the dashboard with alerts and tunings saved in the
// database. tuningMetrics.test.js covers the calculations in more detail.

const falsePositive = (minutesSpent) => ({
  verdict: 'False Positive',
  minutesSpent,
});
const truePositive = (minutesSpent) => ({
  verdict: 'True Positive',
  minutesSpent,
});

async function getDashboard() {
  const res = await request(app).get('/api/dashboard');
  expect(res.status).toBe(200);
  return res.body;
}

test('is an empty list when there are no rules', async () => {
  expect(await getDashboard()).toEqual([]);
});

test('puts the rule with the most false positive minutes first', async () => {
  const quiet = await createRule({ name: 'Quiet' });
  const noisy = await createRule({ name: 'Noisy' });
  await createAlert(quiet, falsePositive(5));
  await createAlert(noisy, falsePositive(20));
  await createAlert(noisy, falsePositive(10));

  const rows = await getDashboard();

  expect(rows.map((row) => [row.name, row.falsePositiveMinutes])).toEqual([
    ['Noisy', 30],
    ['Quiet', 5],
  ]);
});

test('puts rules with the same minutes in name order', async () => {
  await createRule({ name: 'Beta' });
  await createRule({ name: 'alpha' });

  const rows = await getDashboard();

  expect(rows.map((row) => row.name)).toEqual(['alpha', 'Beta']);
});

test('counts only minutes spent on false positives', async () => {
  const rule = await createRule();
  await createAlert(rule, falsePositive(7));
  await createAlert(rule, truePositive(100));
  await createAlert(rule, { verdict: 'Pending', minutesSpent: 50 });

  const [row] = await getDashboard();

  expect(row.falsePositiveMinutes).toBe(7);
});

test('leaves pending alerts out of the false positive rate', async () => {
  const rule = await createRule();
  await createAlert(rule, falsePositive(5));
  await createAlert(rule, truePositive(5));
  await createAlert(rule, { verdict: 'Pending' });
  await createAlert(rule, { verdict: 'Pending' });

  const [row] = await getDashboard();

  expect(row.falsePositiveRate).toBe(0.5);
});

test('has no rate, rather than 0, when nothing is triaged', async () => {
  const rule = await createRule();
  await createAlert(rule, { verdict: 'Pending' });

  const [row] = await getDashboard();

  expect(row.falsePositiveRate).toBeNull();
  expect(row.falsePositiveMinutes).toBe(0);
});

test('uses the latest tuning date, whatever order they were entered', async () => {
  await createRule({
    tuningLog: [
      { note: 'Later', date: '2026-01-20' },
      { note: 'Earlier, entered afterwards', date: '2026-01-10' },
    ],
  });

  const [row] = await getDashboard();

  expect(row.lastTuningDate).toBe('2026-01-20T00:00:00.000Z');
});

describe('the flag and the before and after rates', () => {
  // 10 triaged alerts, 80% of them false positives: just enough for the flag.
  async function createNoisyRule() {
    const rule = await createRule();
    const triggeredAt = '2026-01-15T10:00:00.000Z';
    for (let i = 0; i < 8; i += 1) {
      await createAlert(rule, { ...falsePositive(5), triggeredAt });
    }
    for (let i = 0; i < 2; i += 1) {
      await createAlert(rule, { ...truePositive(5), triggeredAt });
    }
    return rule;
  }

  test('flags a noisy rule that has never been tuned', async () => {
    await createNoisyRule();

    const [row] = await getDashboard();

    expect(row.needsTuning).toBe(true);
    expect(row.lastTuningDate).toBeNull();
    expect(row.beforeAfterRates).toEqual({ before: null, after: null });
  });

  test('recording a tuning clears the flag and splits the rates', async () => {
    const rule = await createNoisyRule();
    const tunedAt = '2026-01-20T12:00:00.000Z';

    await request(app)
      .post(`/api/rules/${rule.id}/tunings`)
      .send({ note: 'Raised the limit', date: tunedAt })
      .expect(201);

    const [tuned] = await getDashboard();
    expect(tuned.needsTuning).toBe(false);
    expect(tuned.beforeAfterRates).toEqual({ before: 0.8, after: null });

    // An alert at exactly the tuning time counts as after.
    await createAlert(rule, { ...falsePositive(5), triggeredAt: tunedAt });

    const [later] = await getDashboard();
    expect(later.beforeAfterRates).toEqual({ before: 0.8, after: 1 });
  });
});
