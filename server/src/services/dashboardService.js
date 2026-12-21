const { Rule } = require('../models/Rule');
const { Alert } = require('../models/Alert');
const {
  getLastTuningDate,
  calculateFalsePositiveRate,
  needsTuning,
  getBeforeAfterRates,
} = require('./tuningMetrics');

function sumFalsePositiveMinutes(alerts) {
  return alerts
    .filter((alert) => alert.verdict === 'False Positive')
    .reduce((total, alert) => total + alert.minutesSpent, 0);
}

// Puts alerts into a Map from rule id to that rule's alerts.
function groupByRule(alerts) {
  const groups = new Map();

  for (const alert of alerts) {
    const ruleId = String(alert.rule);
    if (!groups.has(ruleId)) {
      groups.set(ruleId, []);
    }
    groups.get(ruleId).push(alert);
  }

  return groups;
}

function buildRow(rule, alerts) {
  const lastTuningDate = getLastTuningDate(rule.tuningLog);

  return {
    _id: rule._id,
    name: rule.name,
    severity: rule.severity,
    falsePositiveMinutes: sumFalsePositiveMinutes(alerts),
    falsePositiveRate: calculateFalsePositiveRate(alerts),
    lastTuningDate,
    needsTuning: needsTuning(alerts, lastTuningDate),
    beforeAfterRates: getBeforeAfterRates(alerts, lastTuningDate),
  };
}

// Every rule, with the one that wastes the most minutes first. Rules with the
// same number of minutes are in name order.
async function getDashboard() {
  // lean() gives plain objects, which is all the calculations need.
  const [rules, alerts] = await Promise.all([
    Rule.find().lean(),
    Alert.find().select('rule verdict minutesSpent triggeredAt').lean(),
  ]);
  const alertsByRule = groupByRule(alerts);

  return rules
    .map((rule) => buildRow(rule, alertsByRule.get(String(rule._id)) ?? []))
    .sort(
      (a, b) =>
        b.falsePositiveMinutes - a.falsePositiveMinutes ||
        a.name.localeCompare(b.name)
    );
}

module.exports = { getDashboard };
