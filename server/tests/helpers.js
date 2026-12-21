const { Rule } = require('../src/models/Rule');
const { Alert } = require('../src/models/Alert');

// Saves a valid rule. Pass overrides to change some of its fields.
function createRule(overrides = {}) {
  return Rule.create({
    name: 'Multiple failed logins',
    source: 'SIEM',
    severity: 'Medium',
    description: 'Many failed logins for one account.',
    ...overrides,
  });
}

// Saves a valid, pending alert for the given rule.
function createAlert(rule, overrides = {}) {
  return Alert.create({
    rule: rule._id,
    asset: 'SRV-AUTH-01',
    triggeredAt: '2026-01-15T10:00:00.000Z',
    verdict: 'Pending',
    ...overrides,
  });
}

module.exports = { createRule, createAlert };
