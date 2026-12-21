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

  test('rejects negative minutes', async () => {
    const res = await request(app)
      .post('/api/alerts')
      .send(alertBody({ verdict: 'True Positive', minutesSpent: -1 }));

    expect(res.status).toBe(400);
    expect(res.body.error.fields).toHaveProperty('minutesSpent');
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
