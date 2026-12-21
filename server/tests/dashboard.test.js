const request = require('supertest');
const app = require('../src/app');
const { createRule, createAlert } = require('./helpers');

// These tests do not check the values of needsTuning or beforeAfterRates, so
// they pass both before and after you write those functions.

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

test('includes a place for the flag and the before and after rates', async () => {
  await createRule();

  const [row] = await getDashboard();

  expect(row.lastTuningDate).toBeNull();
  expect(row).toHaveProperty('needsTuning');
  expect(row).toHaveProperty('beforeAfterRates');
});
