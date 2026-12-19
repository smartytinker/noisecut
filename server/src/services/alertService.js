const { Alert } = require('../models/Alert');
const { Rule } = require('../models/Rule');
const AppError = require('../utils/AppError');
const { pickFields, containsText } = require('../utils/requestHelpers');

const ALERT_FIELDS = [
  'rule',
  'asset',
  'triggeredAt',
  'verdict',
  'minutesSpent',
  'notes',
];

// Alerts store only their rule's id. populate() swaps that id for these
// details of the rule, so a page can show the rule's name.
const RULE_DETAILS = { path: 'rule', select: 'name severity' };

async function findAlert(id) {
  const alert = await Alert.findById(id);

  if (!alert) {
    throw new AppError(404, 'Alert not found');
  }

  return alert;
}

async function checkRuleExists(ruleId) {
  if (!(await Rule.exists({ _id: ruleId }))) {
    throw new AppError(400, 'Please fix the highlighted fields', {
      rule: 'Choose a rule that exists',
    });
  }
}

async function listAlerts({ search, rule, verdict, from, to }) {
  const query = {};

  if (rule) query.rule = rule;
  if (verdict) query.verdict = verdict;
  if (search) {
    const pattern = containsText(search);
    query.$or = [{ asset: pattern }, { notes: pattern }];
  }
  if (from || to) {
    query.triggeredAt = {};
    if (from) query.triggeredAt.$gte = new Date(from);
    if (to) query.triggeredAt.$lte = endOfRange(to);
  }

  return Alert.find(query).sort({ triggeredAt: -1, _id: -1 }).populate(RULE_DETAILS);
}

// A date with no time, such as 2026-01-31, means midnight at the start of that
// day (UTC). For the end of a range we want the whole day included.
function endOfRange(value) {
  const date = new Date(value);

  if (value.length === 'YYYY-MM-DD'.length) {
    date.setUTCHours(23, 59, 59, 999);
  }

  return date;
}

async function getAlert(id) {
  const alert = await findAlert(id);
  return alert.populate(RULE_DETAILS);
}

async function createAlert(body) {
  const alert = new Alert(pickFields(body, ALERT_FIELDS));

  // Check the fields first, so we never look up a rule with a broken id.
  await alert.validate();
  await checkRuleExists(alert.rule);

  await alert.save();
  return alert.populate(RULE_DETAILS);
}

async function updateAlert(id, body) {
  const alert = await findAlert(id);

  // Change the alert and then save() it, so the "minutes spent is required"
  // check sees the whole alert and not just the fields that were sent.
  alert.set(pickFields(body, ALERT_FIELDS));
  await alert.validate();

  if (alert.isModified('rule')) {
    await checkRuleExists(alert.rule);
  }

  await alert.save();
  return alert.populate(RULE_DETAILS);
}

async function deleteAlert(id) {
  const alert = await findAlert(id);
  await alert.deleteOne();
}

module.exports = {
  listAlerts,
  getAlert,
  createAlert,
  updateAlert,
  deleteAlert,
};
