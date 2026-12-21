const request = require('supertest');
const app = require('../src/app');
const { Alert } = require('../src/models/Alert');
const { createRule, createAlert } = require('./helpers');

const MISSING_ID = '507f1f77bcf86cd799439011';
const TRIAGED = ['True Positive', 'False Positive'];

const assetsIn = (res) => res.body.map((alert) => alert.asset);

let rule;

beforeEach(async () => {
  rule = await createRule({ name: 'Failed logins', severity: 'High' });
});

// A valid request body for a pending alert.
function alertBody(overrides = {}) {
  return {
    rule: rule.id,
    asset: 'WS-HR-003',
    triggeredAt: '2026-01-15T10:00:00.000Z',
    ...overrides,
  };
}

describe('creating, reading, updating and deleting alerts', () => {
  test('creates an alert and returns its rule details', async () => {
    const res = await request(app)
      .post('/api/alerts')
      .send(alertBody({ notes: 'Check this' }));

    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({
      asset: 'WS-HR-003',
      notes: 'Check this',
      rule: { _id: rule.id, name: 'Failed logins', severity: 'High' },
    });
    expect(await Alert.countDocuments()).toBe(1);
  });

  test('lists alerts with their rule details', async () => {
    await createAlert(rule);

    const res = await request(app).get('/api/alerts');

    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(1);
    expect(res.body[0].rule).toMatchObject({
      _id: rule.id,
      name: 'Failed logins',
    });
  });

  test('gets one alert with its rule details', async () => {
    const alert = await createAlert(rule);

    const res = await request(app).get(`/api/alerts/${alert.id}`);

    expect(res.status).toBe(200);
    expect(res.body._id).toBe(alert.id);
    expect(res.body.rule.name).toBe('Failed logins');
  });

  test('updates an alert, including its rule', async () => {
    const alert = await createAlert(rule);
    const otherRule = await createRule({ name: 'Other rule' });

    const res = await request(app)
      .put(`/api/alerts/${alert.id}`)
      .send({ asset: 'WS-NEW-001', rule: otherRule.id });

    expect(res.status).toBe(200);
    expect(res.body.asset).toBe('WS-NEW-001');
    expect(res.body.rule.name).toBe('Other rule');
  });

  test('updating one field keeps the others', async () => {
    const alert = await createAlert(rule, {
      verdict: 'False Positive',
      minutesSpent: 12,
    });

    await request(app)
      .put(`/api/alerts/${alert.id}`)
      .send({ notes: 'Checked again' })
      .expect(200);

    const stored = await Alert.findById(alert.id);
    expect(stored.notes).toBe('Checked again');
    expect(String(stored.rule)).toBe(rule.id);
    expect(stored.asset).toBe(alert.asset);
    expect(stored.triggeredAt).toEqual(alert.triggeredAt);
    expect(stored.verdict).toBe('False Positive');
    expect(stored.minutesSpent).toBe(12);
  });

  test('deletes an alert', async () => {
    const alert = await createAlert(rule);

    const res = await request(app).delete(`/api/alerts/${alert.id}`);

    expect(res.status).toBe(204);
    expect(await Alert.findById(alert.id)).toBeNull();
  });

  test.each(['get', 'put', 'delete'])(
    '%s returns 404 for an alert that does not exist',
    async (method) => {
      const res = await request(app)
        [method](`/api/alerts/${MISSING_ID}`)
        .send({});

      expect(res.status).toBe(404);
      expect(res.body.error.message).toBe('Alert not found');
    }
  );
});

describe('alert validation', () => {
  test.each(['rule', 'asset', 'triggeredAt'])(
    'rejects a new alert without %s',
    async (field) => {
      const body = alertBody();
      delete body[field];

      const res = await request(app).post('/api/alerts').send(body);

      expect(res.status).toBe(400);
      expect(Object.keys(res.body.error.fields)).toEqual([field]);
    }
  );

  describe.each([
    ['rule', 'not-an-id', 'Must be a valid id'],
    ['asset', { $ne: '' }, 'Must be a valid text value'],
    ['triggeredAt', 'yesterday', 'Must be a valid date'],
    ['minutesSpent', 'lots', 'Must be a valid number'],
  ])('the wrong type of value for %s', (field, value, message) => {
    test('is rejected in a new alert', async () => {
      const res = await request(app)
        .post('/api/alerts')
        .send(alertBody({ [field]: value }));

      expect(res.status).toBe(400);
      expect(res.body.error.fields).toEqual({ [field]: message });
      expect(await Alert.countDocuments()).toBe(0);
    });

    test('is rejected in an update', async () => {
      const alert = await createAlert(rule, { minutesSpent: 5 });

      const res = await request(app)
        .put(`/api/alerts/${alert.id}`)
        .send({ [field]: value });

      expect(res.status).toBe(400);
      expect(res.body.error.fields).toEqual({ [field]: message });
      const stored = await Alert.findById(alert.id);
      expect(stored[field]).toEqual(alert[field]);
    });
  });

  test('rejects a new alert whose rule does not exist', async () => {
    const res = await request(app)
      .post('/api/alerts')
      .send(alertBody({ rule: MISSING_ID }));

    expect(res.status).toBe(400);
    expect(res.body.error.fields).toHaveProperty('rule');
    expect(await Alert.countDocuments()).toBe(0);
  });

  test('rejects changing to a rule that does not exist', async () => {
    const alert = await createAlert(rule);

    const res = await request(app)
      .put(`/api/alerts/${alert.id}`)
      .send({ rule: MISSING_ID });

    expect(res.status).toBe(400);
    expect(res.body.error.fields).toHaveProperty('rule');
    expect(String((await Alert.findById(alert.id)).rule)).toBe(rule.id);
  });

  test('rejects an unknown verdict', async () => {
    const res = await request(app)
      .post('/api/alerts')
      .send(alertBody({ verdict: 'Maybe', minutesSpent: 5 }));

    expect(res.status).toBe(400);
    expect(res.body.error.fields).toHaveProperty('verdict');
  });

  test('rejects a time in the future', async () => {
    const res = await request(app)
      .post('/api/alerts')
      .send(alertBody({ triggeredAt: '2999-01-01T00:00:00.000Z' }));

    expect(res.status).toBe(400);
    expect(res.body.error.fields).toHaveProperty('triggeredAt');
  });
});

describe.each([
  ['asset', 120, 'Asset must be 120 characters or fewer'],
  ['notes', 2000, 'Notes must be 2000 characters or fewer'],
])('the length of %s', (field, limit, message) => {
  test(`accepts ${limit} characters`, async () => {
    const text = 'a'.repeat(limit);

    const res = await request(app)
      .post('/api/alerts')
      .send(alertBody({ [field]: text }));

    expect(res.status).toBe(201);
    expect(res.body[field]).toBe(text);
  });

  test(`rejects ${limit + 1} characters in a new alert`, async () => {
    const res = await request(app)
      .post('/api/alerts')
      .send(alertBody({ [field]: 'a'.repeat(limit + 1) }));

    expect(res.status).toBe(400);
    expect(res.body.error.fields).toEqual({ [field]: message });
    expect(await Alert.countDocuments()).toBe(0);
  });

  test(`rejects ${limit + 1} characters in an update`, async () => {
    const alert = await createAlert(rule);

    const res = await request(app)
      .put(`/api/alerts/${alert.id}`)
      .send({ [field]: 'a'.repeat(limit + 1) });

    expect(res.status).toBe(400);
    expect(res.body.error.fields).toEqual({ [field]: message });
    expect((await Alert.findById(alert.id))[field]).toBe(alert[field]);
  });
});

describe('minutes spent', () => {
  test('a pending alert does not need minutes', async () => {
    const res = await request(app).post('/api/alerts').send(alertBody());

    expect(res.status).toBe(201);
    expect(res.body.verdict).toBe('Pending');
    expect(res.body).not.toHaveProperty('minutesSpent');
  });

  test.each(TRIAGED)('a new %s alert needs minutes', async (verdict) => {
    const res = await request(app)
      .post('/api/alerts')
      .send(alertBody({ verdict }));

    expect(res.status).toBe(400);
    expect(res.body.error.fields).toHaveProperty('minutesSpent');
  });

  test.each(TRIAGED)('a new %s alert accepts 0 minutes', async (verdict) => {
    const res = await request(app)
      .post('/api/alerts')
      .send(alertBody({ verdict, minutesSpent: 0 }));

    expect(res.status).toBe(201);
    expect(res.body.minutesSpent).toBe(0);
  });

  test.each(TRIAGED)(
    'changing only the verdict to %s needs minutes',
    async (verdict) => {
      const alert = await createAlert(rule);

      const res = await request(app)
        .put(`/api/alerts/${alert.id}`)
        .send({ verdict });

      expect(res.status).toBe(400);
      expect(res.body.error.fields).toHaveProperty('minutesSpent');
      expect((await Alert.findById(alert.id)).verdict).toBe('Pending');
    }
  );

  test('minutes saved as null do not count when the verdict changes', async () => {
    const alert = await createAlert(rule, { minutesSpent: null });

    const res = await request(app)
      .put(`/api/alerts/${alert.id}`)
      .send({ verdict: 'True Positive' });

    expect(res.status).toBe(400);
    expect(res.body.error.fields).toHaveProperty('minutesSpent');
  });

  test('a verdict and minutes can be saved together', async () => {
    const alert = await createAlert(rule);

    const res = await request(app)
      .put(`/api/alerts/${alert.id}`)
      .send({ verdict: 'False Positive', minutesSpent: 12 });

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      verdict: 'False Positive',
      minutesSpent: 12,
    });
  });

  test.each(TRIAGED)(
    'minutes cannot be cleared on a %s alert',
    async (verdict) => {
      const alert = await createAlert(rule, { verdict, minutesSpent: 10 });

      const res = await request(app)
        .put(`/api/alerts/${alert.id}`)
        .send({ minutesSpent: null });

      expect(res.status).toBe(400);
      expect(res.body.error.fields).toHaveProperty('minutesSpent');

      const stored = await Alert.findById(alert.id);
      expect(stored.minutesSpent).toBe(10);
      expect(stored.verdict).toBe(verdict);
    }
  );

  // 0 is tested above.
  test('accepts 1440 minutes, a whole day', async () => {
    const res = await request(app)
      .post('/api/alerts')
      .send(alertBody({ verdict: 'True Positive', minutesSpent: 1440 }));

    expect(res.status).toBe(201);
    expect(res.body.minutesSpent).toBe(1440);
  });

  describe.each([-1, 1441, 0.5, 1439.5])('%s minutes', (minutesSpent) => {
    const fields = {
      minutesSpent: 'Minutes spent must be a whole number from 0 to 1440',
    };

    test.each(['Pending', ...TRIAGED])(
      'is rejected on a new %s alert',
      async (verdict) => {
        const res = await request(app)
          .post('/api/alerts')
          .send(alertBody({ verdict, minutesSpent }));

        expect(res.status).toBe(400);
        expect(res.body.error.fields).toEqual(fields);
        expect(await Alert.countDocuments()).toBe(0);
      }
    );

    test('is rejected in an update', async () => {
      const alert = await createAlert(rule, {
        verdict: 'False Positive',
        minutesSpent: 10,
      });

      const res = await request(app)
        .put(`/api/alerts/${alert.id}`)
        .send({ minutesSpent });

      expect(res.status).toBe(400);
      expect(res.body.error.fields).toEqual(fields);
      expect((await Alert.findById(alert.id)).minutesSpent).toBe(10);
    });
  });
});

describe('searching and filtering alerts', () => {
  test('searches asset and notes, ignoring case', async () => {
    await createAlert(rule, { asset: 'PRINTER-01' });
    await createAlert(rule, {
      asset: 'WS-01',
      notes: 'Caused by the printer',
      triggeredAt: '2026-01-14T10:00:00.000Z',
    });
    await createAlert(rule, { asset: 'WS-02' });

    const res = await request(app)
      .get('/api/alerts')
      .query({ search: 'Printer' });

    expect(assetsIn(res)).toEqual(['PRINTER-01', 'WS-01']);
  });

  test('filters by rule', async () => {
    const otherRule = await createRule({ name: 'Other rule' });
    await createAlert(rule, { asset: 'WS-01' });
    await createAlert(otherRule, { asset: 'WS-02' });

    const res = await request(app)
      .get('/api/alerts')
      .query({ rule: otherRule.id });

    expect(assetsIn(res)).toEqual(['WS-02']);
  });

  test('filters by verdict', async () => {
    await createAlert(rule, { asset: 'WS-01' });
    await createAlert(rule, {
      asset: 'WS-02',
      verdict: 'False Positive',
      minutesSpent: 5,
    });

    const res = await request(app)
      .get('/api/alerts')
      .query({ verdict: 'False Positive' });

    expect(assetsIn(res)).toEqual(['WS-02']);
  });

  test('lists the newest alerts first', async () => {
    await createAlert(rule, { asset: 'middle', triggeredAt: '2026-01-02' });
    await createAlert(rule, { asset: 'newest', triggeredAt: '2026-01-03' });
    await createAlert(rule, { asset: 'oldest', triggeredAt: '2026-01-01' });

    const res = await request(app).get('/api/alerts');

    expect(assetsIn(res)).toEqual(['newest', 'middle', 'oldest']);
  });

  describe('by date', () => {
    beforeEach(async () => {
      const times = {
        'day before': '2026-01-30T23:59:59.999Z',
        'start of day': '2026-01-31T00:00:00.000Z',
        'end of day': '2026-01-31T23:59:59.999Z',
        'day after': '2026-02-01T00:00:00.000Z',
      };

      for (const [asset, triggeredAt] of Object.entries(times)) {
        await createAlert(rule, { asset, triggeredAt });
      }
    });

    test('from includes the start of that day', async () => {
      const res = await request(app)
        .get('/api/alerts')
        .query({ from: '2026-01-31' });

      expect(assetsIn(res)).toEqual(['day after', 'end of day', 'start of day']);
    });

    test('to includes the whole of that day', async () => {
      const res = await request(app)
        .get('/api/alerts')
        .query({ to: '2026-01-31' });

      expect(assetsIn(res)).toEqual(['end of day', 'start of day', 'day before']);
    });

    test('from and to can be the same day', async () => {
      const res = await request(app)
        .get('/api/alerts')
        .query({ from: '2026-01-31', to: '2026-01-31' });

      expect(assetsIn(res)).toEqual(['end of day', 'start of day']);
    });

    test('to with a time stops at that time', async () => {
      const res = await request(app)
        .get('/api/alerts')
        .query({ to: '2026-01-31T12:00:00.000Z' });

      expect(assetsIn(res)).toEqual(['start of day', 'day before']);
    });
  });
});
