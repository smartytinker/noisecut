const { Rule } = require('../models/Rule');
const { Alert } = require('../models/Alert');
const AppError = require('../utils/AppError');
const { pickFields, containsText } = require('../utils/requestHelpers');

// tuningLog is left out on purpose: it only changes through addTuning().
const RULE_FIELDS = ['name', 'source', 'severity', 'description'];
const TUNING_FIELDS = ['note', 'date'];

async function listRules({ search, severity, source }) {
  const query = {};

  if (severity) query.severity = severity;
  if (source) query.source = source;
  if (search) {
    const pattern = containsText(search);
    query.$or = [{ name: pattern }, { description: pattern }];
  }

  // The collation sorts names alphabetically without putting all the
  // capital letters first.
  return Rule.find(query).collation({ locale: 'en' }).sort({ name: 1, _id: 1 });
}

async function getRule(id) {
  const rule = await Rule.findById(id);

  if (!rule) {
    throw new AppError(404, 'Rule not found');
  }

  return rule;
}

async function createRule(body) {
  return Rule.create(pickFields(body, RULE_FIELDS));
}

async function updateRule(id, body) {
  const rule = await getRule(id);
  rule.set(pickFields(body, RULE_FIELDS));
  return rule.save();
}

async function deleteRule(id) {
  const rule = await getRule(id);
  const alertCount = await Alert.countDocuments({ rule: rule._id });

  if (alertCount > 0) {
    const alerts = alertCount === 1 ? '1 alert' : `${alertCount} alerts`;
    throw new AppError(
      409,
      `This rule has ${alerts}, so it cannot be deleted. Delete its alerts first.`
    );
  }

  await rule.deleteOne();
}

async function addTuning(id, body) {
  const rule = await getRule(id);
  rule.tuningLog.push(pickFields(body, TUNING_FIELDS));
  return rule.save();
}

module.exports = {
  listRules,
  getRule,
  createRule,
  updateRule,
  deleteRule,
  addTuning,
};
