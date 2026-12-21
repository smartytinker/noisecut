const request = require('supertest');
const app = require('../src/app');
const { Rule } = require('../src/models/Rule');

afterEach(() => {
  jest.restoreAllMocks();
});

test('health check says the database is connected', async () => {
  const res = await request(app).get('/api/health');

  expect(res.status).toBe(200);
  expect(res.body).toEqual({ status: 'ok', database: 'connected' });
});

test('refuses requests addressed to another website', async () => {
  const res = await request(app)
    .get('/api/rules')
    .set('Host', 'attacker.example:5000');

  expect(res.status).toBe(403);
});

test.each(['localhost:5000', '127.0.0.1:5000'])(
  'accepts requests addressed to %s',
  async (host) => {
    const res = await request(app).get('/api/rules').set('Host', host);

    expect(res.status).toBe(200);
  }
);

test('malformed JSON returns 400', async () => {
  const res = await request(app)
    .post('/api/rules')
    .set('Content-Type', 'application/json')
    .send('{"name": ');

  expect(res.status).toBe(400);
  expect(res.body.error).toEqual({
    message: 'The request body is not valid JSON',
    fields: {},
  });
});

test.each([
  ['get', '/api/rules/not-an-id'],
  ['put', '/api/rules/not-an-id'],
  ['delete', '/api/rules/not-an-id'],
  ['post', '/api/rules/not-an-id/tunings'],
  ['get', '/api/alerts/not-an-id'],
  ['put', '/api/alerts/not-an-id'],
  ['delete', '/api/alerts/not-an-id'],
])(
  'invalid id in %s %s returns 400',
  async (method, url) => {
    const res = await request(app)[method](url);

    expect(res.status).toBe(400);
    expect(res.body.error.message).toBe('The id in the address is not valid');
  }
);

test('unknown route returns 404', async () => {
  const res = await request(app).get('/api/nothing-here');

  expect(res.status).toBe(404);
  expect(res.body.error.message).toBe('Nothing found at GET /api/nothing-here');
});

test.each([
  ['unknown filter', '/api/rules?colour=red', 'colour'],
  ['repeated filter', '/api/rules?severity=Low&severity=High', 'severity'],
  ['invalid severity', '/api/rules?severity=Urgent', 'severity'],
  ['invalid verdict', '/api/alerts?verdict=Maybe', 'verdict'],
  ['invalid rule id', '/api/alerts?rule=not-an-id', 'rule'],
  ['invalid from date', '/api/alerts?from=yesterday', 'from'],
  ['invalid to date', '/api/alerts?to=tomorrow', 'to'],
  ['a day that does not exist', '/api/alerts?to=2026-02-31', 'to'],
])('%s returns 400', async (description, url, field) => {
  const res = await request(app).get(url);

  expect(res.status).toBe(400);
  expect(Object.keys(res.body.error.fields)).toEqual([field]);
});

test('an unexpected error returns a general 500 without its details', async () => {
  const error = new Error('secret database details');
  jest.spyOn(Rule, 'findById').mockRejectedValue(error);
  const consoleError = jest.spyOn(console, 'error').mockImplementation(() => {});

  const res = await request(app).get('/api/rules/507f1f77bcf86cd799439011');

  expect(res.status).toBe(500);
  expect(res.body).toEqual({
    error: { message: 'Something went wrong on the server', fields: {} },
  });
  expect(res.text).not.toContain('secret');
  expect(consoleError).toHaveBeenCalledWith(error);
});
