const { describe, it, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const app = require('../server');
const { resetAuthLimit } = require('../middleware/rateLimitMiddleware');
const {
  setupTestDB,
  teardownTestDB,
  seedTestFixtures
} = require('./testHelper');

describe('MediCare Authentication & Rate Limiting Test Suite', () => {
  let fixtures;

  before(async () => {
    await setupTestDB();
  });

  after(async () => {
    delete process.env.AUTH_RATE_LIMIT_MAX;
    delete process.env.API_RATE_LIMIT_MAX;
    resetAuthLimit();
    await teardownTestDB();
  });

  beforeEach(async () => {
    fixtures = await seedTestFixtures();
    resetAuthLimit();
  });

  it('1. Successful login does not consume brute-force quota (skipSuccessfulRequests)', async () => {
    // Set a low threshold of 3 attempts
    process.env.AUTH_RATE_LIMIT_MAX = '3';

    // Perform 4 successful logins in a row
    for (let i = 0; i < 4; i++) {
      const res = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'admin.test@medicare.lk',
          password: 'AdminPassword123!'
        });

      assert.equal(res.status, 200, `Login attempt #${i + 1} should succeed`);
      assert.equal(res.body.success, true);
      assert.ok(res.body.data.token);
    }
  });

  it('2. Repeated failed login attempts trigger the authentication rate limiter with 429 and retry info', async () => {
    // Configure threshold to 3 failed attempts
    process.env.AUTH_RATE_LIMIT_MAX = '3';
    resetAuthLimit();

    // 3 failed attempts
    for (let i = 0; i < 3; i++) {
      const res = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'amal@gmail.com',
          password: 'wrong-password-attempt'
        });

      assert.equal(res.status, 401, `Failed attempt #${i + 1} should return 401`);
      assert.equal(res.body.code, 'INVALID_CREDENTIALS');
    }

    // 4th attempt should be blocked with 429 Too Many Requests
    const blockedRes = await request(app)
      .post('/api/auth/login')
      .send({
        email: 'amal@gmail.com',
        password: 'wrong-password-attempt'
      });

    assert.equal(blockedRes.status, 429, 'Excessive failed attempts should return 429');
    assert.equal(blockedRes.body.code, 'AUTH_RATE_LIMIT_EXCEEDED');
    assert.ok(blockedRes.body.retryAfter > 0, 'Response should include numeric retryAfter in seconds');
    assert.match(blockedRes.body.message, /Too many failed authentication attempts/);
    assert.ok(blockedRes.headers['retry-after'], 'HTTP Retry-After header should be present');
  });

  it('3. Rate limit recovery allows login again after limit reset or expiry', async () => {
    // Trigger rate limit
    process.env.AUTH_RATE_LIMIT_MAX = '2';
    resetAuthLimit();

    await request(app).post('/api/auth/login').send({ email: 'admin.test@medicare.lk', password: 'bad' });
    await request(app).post('/api/auth/login').send({ email: 'admin.test@medicare.lk', password: 'bad' });

    const blocked = await request(app).post('/api/auth/login').send({ email: 'admin.test@medicare.lk', password: 'bad' });
    assert.equal(blocked.status, 429);

    // Simulate rate limit window reset / recovery
    resetAuthLimit();

    // Valid login should succeed immediately
    const recovered = await request(app)
      .post('/api/auth/login')
      .send({ email: 'admin.test@medicare.lk', password: 'AdminPassword123!' });

    assert.equal(recovered.status, 200);
    assert.equal(recovered.body.success, true);
  });

  it('4. General API rate limiter does not block /api/auth/login or /api/health', async () => {
    // Set low general API quota
    process.env.API_RATE_LIMIT_MAX = '2';
    process.env.AUTH_RATE_LIMIT_MAX = '10';
    resetAuthLimit();

    // Exhaust general API quota using specializations endpoint
    await request(app).get('/api/specializations');
    await request(app).get('/api/specializations');

    const generalBlocked = await request(app).get('/api/specializations');
    assert.equal(generalBlocked.status, 429);
    assert.equal(generalBlocked.body.code, 'RATE_LIMIT_EXCEEDED');

    // /api/health must still respond with 200
    const healthRes = await request(app).get('/api/health');
    assert.equal(healthRes.status, 200);

    // /api/auth/login must still succeed and not be blocked by general quota
    const loginRes = await request(app)
      .post('/api/auth/login')
      .send({ email: 'admin.test@medicare.lk', password: 'AdminPassword123!' });

    assert.equal(loginRes.status, 200);
    assert.equal(loginRes.body.success, true);
  });
});
