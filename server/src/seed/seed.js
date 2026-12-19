const mongoose = require('mongoose');
const { connectDatabase } = require('../config/database');
const { Rule } = require('../models/Rule');
const { Alert } = require('../models/Alert');
const { buildSeedData } = require('./seedData');

// Adds the sample data to the database named in server/.env.
// It stops if there is already data, unless you pass --reset, which deletes
// every rule and alert first.
async function seed() {
  const options = process.argv.slice(2);
  const unknown = options.filter((option) => option !== '--reset');
  if (unknown.length > 0) {
    throw new Error(`Unknown option: ${unknown.join(' ')}. Only --reset is supported.`);
  }
  const reset = options.includes('--reset');

  await connectDatabase();
  console.log(`Using database: ${mongoose.connection.name}`);

  const existingRules = await Rule.countDocuments();
  const existingAlerts = await Alert.countDocuments();

  if (existingRules + existingAlerts > 0 && !reset) {
    throw new Error(
      `Nothing was changed: the database already has ${existingRules} rules ` +
        `and ${existingAlerts} alerts. The README explains how to reset it.`
    );
  }

  // Check all the sample data before deleting anything, so a mistake in it
  // cannot leave you with an empty database.
  const data = buildSeedData();
  const rules = data.rules.map((rule) => new Rule(rule));
  const alerts = data.alerts.map((alert) => new Alert(alert));
  for (const document of [...rules, ...alerts]) {
    await document.validate();
  }

  if (reset) {
    await Alert.deleteMany({});
    await Rule.deleteMany({});
    console.log(`Deleted ${existingRules} rules and ${existingAlerts} alerts`);
  }

  await Rule.insertMany(rules);
  await Alert.insertMany(alerts);
  // Wait for the alert index to finish before disconnecting.
  await Alert.init();

  console.log(`Added ${rules.length} rules and ${alerts.length} alerts`);
}

seed()
  .catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
