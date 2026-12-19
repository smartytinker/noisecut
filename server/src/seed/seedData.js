const mongoose = require('mongoose');

// Fictional sample data. Every rule, computer and note here is made up.
// Dates are worked out from `now`, so the data always looks recent.

const DAY = 24 * 60 * 60 * 1000;

function buildSeedData(now = new Date()) {
  const rules = [];
  const alerts = [];

  const daysAgo = (days) => new Date(now.getTime() - days * DAY);

  function addRule(details) {
    const rule = {
      _id: new mongoose.Types.ObjectId(),
      tuningLog: [],
      ...details,
    };
    rules.push(rule);
    return rule;
  }

  // Adds alerts for one rule, spread evenly from `from` days ago up to (but
  // not including) `to` days ago. The oldest are false positives, then true
  // positives, then pending ones.
  function addAlerts(rule, options) {
    const {
      from,
      to,
      falsePositives = 0,
      truePositives = 0,
      pending = 0,
      minutes = 10,
      assets,
    } = options;

    const verdicts = [
      ...Array(falsePositives).fill('False Positive'),
      ...Array(truePositives).fill('True Positive'),
      ...Array(pending).fill('Pending'),
    ];
    const gap = (from - to) / verdicts.length;

    verdicts.forEach((verdict, index) => {
      const alert = {
        rule: rule._id,
        asset: assets[index % assets.length],
        triggeredAt: daysAgo(from - index * gap),
        verdict,
        notes: '',
      };

      if (verdict === 'False Positive') {
        alert.minutesSpent = minutes + (index % 3) * 2;
        alert.notes = 'Expected activity, closed as a false positive.';
      } else if (verdict === 'True Positive') {
        alert.minutesSpent = minutes * 3;
        alert.notes = 'Confirmed and passed to incident response.';
      }

      alerts.push(alert);
    });
  }

  // 1. Noisy and never tuned: 12 of 14 triaged alerts are false positives.
  const impossibleTravel = addRule({
    name: 'Impossible travel sign-in',
    source: 'Identity logs',
    severity: 'High',
    description:
      'Two sign-ins for one account from places too far apart to travel between.',
  });
  addAlerts(impossibleTravel, {
    from: 40,
    to: 1,
    falsePositives: 12,
    truePositives: 2,
    pending: 2,
    minutes: 18,
    assets: ['user-mira.example', 'user-tomas.example', 'user-leila.example'],
  });

  // 2. Improved by tuning: 11 of 12 before, 3 of 10 after.
  const encodedPowerShell = addRule({
    name: 'Encoded PowerShell command',
    source: 'Endpoint detection',
    severity: 'High',
    description: 'PowerShell started with an encoded command line.',
    tuningLog: [
      {
        note: 'Excluded the software deployment service account.',
        date: daysAgo(30),
      },
    ],
  });
  addAlerts(encodedPowerShell, {
    from: 60,
    to: 31,
    falsePositives: 11,
    truePositives: 1,
    minutes: 12,
    assets: ['WS-FIN-014', 'WS-HR-003', 'SRV-DEPLOY-01'],
  });
  addAlerts(encodedPowerShell, {
    from: 29,
    to: 1,
    falsePositives: 3,
    truePositives: 7,
    pending: 1,
    minutes: 12,
    assets: ['WS-FIN-014', 'WS-ENG-022'],
  });

  // 3. Still noisy after tuning: 9 of 10 before, 10 of 12 after.
  // The log is deliberately out of order: the last tuning is the one with the
  // latest date, not the last one in the list.
  const failedLogins = addRule({
    name: 'Multiple failed logins',
    source: 'SIEM',
    severity: 'Medium',
    description: 'Many failed logins for one account in a short time.',
    tuningLog: [
      { note: 'Raised the threshold from 5 to 10 failures.', date: daysAgo(25) },
      { note: 'Ignored the office printer account.', date: daysAgo(50) },
    ],
  });
  addAlerts(failedLogins, {
    from: 48,
    to: 26,
    falsePositives: 9,
    truePositives: 1,
    minutes: 8,
    assets: ['SRV-AUTH-01', 'SRV-FILE-02'],
  });
  addAlerts(failedLogins, {
    from: 24,
    to: 1,
    falsePositives: 10,
    truePositives: 2,
    pending: 3,
    minutes: 8,
    assets: ['SRV-AUTH-01', 'SRV-MAIL-01'],
  });

  // 4. Exactly on both limits: 10 triaged, 8 of them false positives (80%).
  const rareParent = addRule({
    name: 'Command prompt with a rare parent process',
    source: 'Endpoint detection',
    severity: 'Medium',
    description: 'A command prompt opened by a program that rarely does so.',
  });
  addAlerts(rareParent, {
    from: 35,
    to: 2,
    falsePositives: 8,
    truePositives: 2,
    minutes: 10,
    assets: ['WS-ENG-008', 'WS-ENG-022', 'WS-OPS-005'],
  });

  // 5. All false positives, but only 9 triaged: too few to flag.
  const usbStorage = addRule({
    name: 'USB storage device connected',
    source: 'Endpoint detection',
    severity: 'Low',
    description: 'A USB storage device was plugged in to a company computer.',
  });
  addAlerts(usbStorage, {
    from: 28,
    to: 1,
    falsePositives: 9,
    pending: 4,
    minutes: 4,
    assets: ['WS-HR-003', 'WS-OPS-011'],
  });

  // 6. Healthy: 1 of 10 triaged alerts is a false positive.
  const ransomNote = addRule({
    name: 'Ransom note file created',
    source: 'File monitoring',
    severity: 'Critical',
    description: 'A file was created with a name commonly used for ransom notes.',
  });
  addAlerts(ransomNote, {
    from: 45,
    to: 3,
    falsePositives: 1,
    truePositives: 9,
    minutes: 15,
    assets: ['SRV-FILE-02', 'WS-FIN-009'],
  });

  // 7. No alerts at all, so this is the one rule that can be deleted.
  addRule({
    name: 'DNS tunnelling pattern',
    source: 'Network monitoring',
    severity: 'High',
    description: 'Unusually long or frequent DNS lookups to a single domain.',
  });

  return { rules, alerts };
}

module.exports = { buildSeedData };
