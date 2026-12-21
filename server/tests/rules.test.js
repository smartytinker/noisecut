const request = require('supertest');
const app = require('../src/app');
const { Rule } = require('../src/models/Rule');
const { Alert } = require('../src/models/Alert');
const { createRule, createAlert } = require('./helpers');

const MISSING_ID = '507f1f77bcf86cd799439011';

const validRule = {
  name: 'Impossible travel',
  source: 'Identity logs',
  severity: 'High',
  description: 'Two sign-ins from far apart places.',
};

const namesIn = (res) => res.body.map((rule) => rule.name);

describe('creating, reading, updating and deleting rules', () => {
  test('creates a rule', async () => {
    const res = await request(app).post('/api/rules').send(validRule);

    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({ ...validRule, tuningLog: [] });
    expect(await Rule.countDocuments()).toBe(1);
  });

  test('lists rules in name order, ignoring capital letters', async () => {
    await createRule({ name: 'Zebra' });
    await createRule({ name: 'apple' });
    await createRule({ name: 'Mango' });

    const res = await request(app).get('/api/rules');

    expect(res.status).toBe(200);
    expect(namesIn(res)).toEqual(['apple', 'Mango', 'Zebra']);
  });

  test('returns an empty list when there are no rules', async () => {
    const res = await request(app).get('/api/rules');

    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
  });

  test('gets one rule', async () => {
    const rule = await createRule();

    const res = await request(app).get(`/api/rules/${rule.id}`);

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ _id: rule.id, name: rule.name });
  });

  test('updates a rule', async () => {
    const rule = await createRule();

    const res = await request(app)
      .put(`/api/rules/${rule.id}`)
      .send({ ...validRule, name: 'New name' });

    expect(res.status).toBe(200);
    expect(res.body.name).toBe('New name');
    expect((await Rule.findById(rule.id)).name).toBe('New name');
  });

  test('updating one field keeps the others', async () => {
    const rule = await createRule({
      tuningLog: [{ note: 'Raised the limit', date: '2026-01-10' }],
    });

    await request(app)
      .put(`/api/rules/${rule.id}`)
      .send({ name: 'New name' })
      .expect(200);

    const stored = await Rule.findById(rule.id);
    expect(stored.name).toBe('New name');
    expect(stored.source).toBe(rule.source);
    expect(stored.severity).toBe(rule.severity);
    expect(stored.description).toBe(rule.description);
    expect(stored.tuningLog).toHaveLength(1);
  });

  test('deletes a rule that has no alerts', async () => {
    const rule = await createRule();

    const res = await request(app).delete(`/api/rules/${rule.id}`);

    expect(res.status).toBe(204);
    expect(await Rule.findById(rule.id)).toBeNull();
  });
});

describe('rule validation', () => {
  test.each(['name', 'source', 'severity'])(
    'rejects a new rule without %s',
    async (field) => {
      const body = { ...validRule };
      delete body[field];

      const res = await request(app).post('/api/rules').send(body);

      expect(res.status).toBe(400);
      expect(Object.keys(res.body.error.fields)).toEqual([field]);
      expect(await Rule.countDocuments()).toBe(0);
    }
  );

  test('rejects a name that is only spaces', async () => {
    const res = await request(app)
      .post('/api/rules')
      .send({ ...validRule, name: '   ' });

    expect(res.status).toBe(400);
    expect(res.body.error.fields).toHaveProperty('name');
  });

  test('rejects a name that is not text', async () => {
    const res = await request(app)
      .post('/api/rules')
      .send({ ...validRule, name: { $ne: '' } });

    expect(res.status).toBe(400);
    expect(res.body.error.fields).toEqual({ name: 'Must be a valid text value' });
    expect(await Rule.countDocuments()).toBe(0);
  });

  test('rejects an unknown severity', async () => {
    const res = await request(app)
      .post('/api/rules')
      .send({ ...validRule, severity: 'Urgent' });

    expect(res.status).toBe(400);
    expect(res.body.error.fields).toHaveProperty('severity');
  });

  describe.each([
    ['name', 120, 'Name must be 120 characters or fewer'],
    ['source', 120, 'Source must be 120 characters or fewer'],
    ['description', 2000, 'Description must be 2000 characters or fewer'],
  ])('the length of %s', (field, limit, message) => {
    test(`accepts ${limit} characters`, async () => {
      const text = 'a'.repeat(limit);

      const res = await request(app)
        .post('/api/rules')
        .send({ ...validRule, [field]: text });

      expect(res.status).toBe(201);
      expect(res.body[field]).toBe(text);
    });

    test(`rejects ${limit + 1} characters in a new rule`, async () => {
      const res = await request(app)
        .post('/api/rules')
        .send({ ...validRule, [field]: 'a'.repeat(limit + 1) });

      expect(res.status).toBe(400);
      expect(res.body.error.fields).toEqual({ [field]: message });
      expect(await Rule.countDocuments()).toBe(0);
    });

    test(`rejects ${limit + 1} characters in an update`, async () => {
      const rule = await createRule();

      const res = await request(app)
        .put(`/api/rules/${rule.id}`)
        .send({ [field]: 'a'.repeat(limit + 1) });

      expect(res.status).toBe(400);
      expect(res.body.error.fields).toEqual({ [field]: message });
      expect((await Rule.findById(rule.id))[field]).toBe(rule[field]);
    });
  });

  test('does not count spaces around the name', async () => {
    const res = await request(app)
      .post('/api/rules')
      .send({ ...validRule, name: `  ${'a'.repeat(120)}  ` });

    expect(res.status).toBe(201);
    expect(res.body.name).toHaveLength(120);
  });

  test('an invalid update does not change the stored rule', async () => {
    const rule = await createRule({ severity: 'Medium' });

    const res = await request(app)
      .put(`/api/rules/${rule.id}`)
      .send({ severity: 'Urgent' });

    expect(res.status).toBe(400);
    expect(res.body.error.fields).toHaveProperty('severity');
    expect((await Rule.findById(rule.id)).severity).toBe('Medium');
  });
});

describe('searching and filtering rules', () => {
  beforeEach(async () => {
    await createRule({
      name: 'Failed logins (VPN)',
      source: 'SIEM',
      severity: 'High',
      description: 'Remote access',
    });
    await createRule({
      name: 'Encoded command',
      source: 'Endpoint detection',
      severity: 'High',
      description: 'PowerShell was started',
    });
    await createRule({
      name: 'USB storage',
      source: 'Endpoint detection',
      severity: 'Low',
      description: 'Device connected',
    });
  });

  test('searches the name, ignoring case', async () => {
    const res = await request(app).get('/api/rules').query({ search: 'vpn' });

    expect(namesIn(res)).toEqual(['Failed logins (VPN)']);
  });

  test('searches the description, ignoring case', async () => {
    const res = await request(app)
      .get('/api/rules')
      .query({ search: 'POWERSHELL' });

    expect(namesIn(res)).toEqual(['Encoded command']);
  });

  test('treats a bracket in the search as plain text', async () => {
    const res = await request(app).get('/api/rules').query({ search: '(' });

    expect(res.status).toBe(200);
    expect(namesIn(res)).toEqual(['Failed logins (VPN)']);
  });

  test('treats .* in the search as plain text', async () => {
    const res = await request(app).get('/api/rules').query({ search: '.*' });

    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
  });

  test('filters by severity', async () => {
    const res = await request(app).get('/api/rules').query({ severity: 'Low' });

    expect(namesIn(res)).toEqual(['USB storage']);
  });

  test('filters by source', async () => {
    const res = await request(app).get('/api/rules').query({ source: 'SIEM' });

    expect(namesIn(res)).toEqual(['Failed logins (VPN)']);
  });

  test('uses severity and source together', async () => {
    const res = await request(app)
      .get('/api/rules')
      .query({ severity: 'High', source: 'Endpoint detection' });

    expect(namesIn(res)).toEqual(['Encoded command']);
  });

  test('ignores an empty filter', async () => {
    const res = await request(app).get('/api/rules').query({ severity: '' });

    expect(res.body).toHaveLength(3);
  });
});

describe('tuning log', () => {
  const tuning = { note: 'Raised the limit', date: '2026-01-10' };

  test('ignores tuningLog when creating a rule', async () => {
    const res = await request(app)
      .post('/api/rules')
      .send({ ...validRule, tuningLog: [tuning] });

    expect(res.status).toBe(201);
    expect(res.body.tuningLog).toEqual([]);
  });

  test('ignores tuningLog when updating a rule', async () => {
    const rule = await createRule({ tuningLog: [tuning] });

    const res = await request(app)
      .put(`/api/rules/${rule.id}`)
      .send({ name: 'New name', tuningLog: [] });

    expect(res.status).toBe(200);
    expect(res.body.tuningLog).toHaveLength(1);
    expect(res.body.tuningLog[0].note).toBe('Raised the limit');
  });

  test('adds each tuning to the log', async () => {
    const rule = await createRule();
    const url = `/api/rules/${rule.id}/tunings`;

    const first = await request(app).post(url).send(tuning);
    const second = await request(app)
      .post(url)
      .send({ note: 'Ignored the printer', date: '2026-01-20' });

    expect(first.status).toBe(201);
    expect(first.body.tuningLog).toHaveLength(1);
    expect(second.status).toBe(201);
    expect(second.body.tuningLog.map((entry) => entry.note)).toEqual([
      'Raised the limit',
      'Ignored the printer',
    ]);
  });

  test('accepts a note of 2000 characters', async () => {
    const rule = await createRule();

    const res = await request(app)
      .post(`/api/rules/${rule.id}/tunings`)
      .send({ ...tuning, note: 'a'.repeat(2000) });

    expect(res.status).toBe(201);
    expect(res.body.tuningLog[0].note).toHaveLength(2000);
  });

  test('rejects a note of 2001 characters', async () => {
    const rule = await createRule();

    const res = await request(app)
      .post(`/api/rules/${rule.id}/tunings`)
      .send({ ...tuning, note: 'a'.repeat(2001) });

    expect(res.status).toBe(400);
    expect(res.body.error.fields).toEqual({
      note: 'Tuning note must be 2000 characters or fewer',
    });
    expect((await Rule.findById(rule.id)).tuningLog).toHaveLength(0);
  });

  test.each([
    ['a missing note',{ date: '2026-01-10' }, 'note'],
    ['a missing date', { note: 'Raised the limit' }, 'date'],
    ['a future date', { note: 'Raised the limit', date: '2999-01-01' }, 'date'],
    ['a date that is not a date', { note: 'Raised the limit', date: 'soon' }, 'date'],
  ])('rejects %s', async (description, body, field) => {
    const rule = await createRule();

    const res = await request(app)
      .post(`/api/rules/${rule.id}/tunings`)
      .send(body);

    expect(res.status).toBe(400);
    expect(Object.keys(res.body.error.fields)).toEqual([field]);
    expect((await Rule.findById(rule.id)).tuningLog).toHaveLength(0);
  });
});

describe('deleting a rule that has alerts', () => {
  test('is blocked until its alerts are deleted', async () => {
    const rule = await createRule();
    const alert = await createAlert(rule);

    const blocked = await request(app).delete(`/api/rules/${rule.id}`);
    expect(blocked.status).toBe(409);
    expect(await Rule.findById(rule.id)).not.toBeNull();

    await request(app).delete(`/api/alerts/${alert.id}`).expect(204);

    const allowed = await request(app).delete(`/api/rules/${rule.id}`);
    expect(allowed.status).toBe(204);
    expect(await Rule.findById(rule.id)).toBeNull();
  });
});

describe('deleting a rule when another rule has alerts', () => {
  test('is allowed, and leaves the other alerts alone', async () => {
    const unused = await createRule({ name: 'Unused' });
    const busy = await createRule({ name: 'Busy' });
    const alert = await createAlert(busy);

    await request(app).delete(`/api/rules/${unused.id}`).expect(204);

    expect(await Rule.findById(unused.id)).toBeNull();
    expect(await Rule.findById(busy.id)).not.toBeNull();
    expect(await Alert.findById(alert.id)).not.toBeNull();
  });

  test('follows an alert that moves from one rule to the other', async () => {
    const oldRule = await createRule({ name: 'Old' });
    const newRule = await createRule({ name: 'New' });
    const alert = await createAlert(oldRule);

    await request(app)
      .put(`/api/alerts/${alert.id}`)
      .send({ rule: newRule.id })
      .expect(200);

    await request(app).delete(`/api/rules/${newRule.id}`).expect(409);
    await request(app).delete(`/api/rules/${oldRule.id}`).expect(204);
  });
});

describe('a rule that does not exist', () => {
  test.each([
    ['get', ''],
    ['put', ''],
    ['delete', ''],
    ['post', '/tunings'],
  ])('%s %s returns 404', async (method, path) => {
    const res = await request(app)
      [method](`/api/rules/${MISSING_ID}${path}`)
      .send({});

    expect(res.status).toBe(404);
    expect(res.body.error.message).toBe('Rule not found');
  });
});
