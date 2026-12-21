const { buildSeedData } = require('../src/seed/seedData');
const { Rule } = require('../src/models/Rule');
const { Alert } = require('../src/models/Alert');

const { rules, alerts } = buildSeedData(new Date('2026-03-01T12:00:00.000Z'));
const ruleIds = rules.map((rule) => String(rule._id));

test('there are rules and alerts to seed', () => {
  expect(rules.length).toBeGreaterThan(0);
  expect(alerts.length).toBeGreaterThan(0);
});

// validate() throws if a record is not valid, which fails the test.
test('every rule is valid', async () => {
  for (const rule of rules) {
    await new Rule(rule).validate();
  }
});

test('every alert is valid', async () => {
  for (const alert of alerts) {
    await new Alert(alert).validate();
  }
});

test('every alert belongs to a seeded rule', () => {
  for (const alert of alerts) {
    expect(ruleIds).toContain(String(alert.rule));
  }
});

test('at least one rule has no alerts', () => {
  const usedIds = alerts.map((alert) => String(alert.rule));
  const unusedIds = ruleIds.filter((id) => !usedIds.includes(id));

  expect(unusedIds.length).toBeGreaterThan(0);
});
