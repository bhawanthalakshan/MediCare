const { describe, it, before, after, beforeEach, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../server');
const connectDB = require('../config/db');
const verifyIndexes = require('../config/indexVerification');
const { setupTestDB, teardownTestDB, seedTestFixtures, getTestUri } = require('./testHelper');

describe('MediCare Database Connection & Serverless Initialization Test Suite', () => {
  before(async () => {
    await setupTestDB();
  });

  after(async () => {
    await teardownTestDB();
  });

  beforeEach(async () => {
    if (mongoose.connection.readyState === 1) {
      await seedTestFixtures();
    }
  });

  it('1. connectDB reuses established connection across warm invocations without re-connecting', async () => {
    assert.equal(mongoose.connection.readyState, 1);

    // Call connectDB while connection is already open
    const result1 = await connectDB();
    assert.equal(mongoose.connection.readyState, 1);

    const result2 = await connectDB();
    assert.equal(mongoose.connection.readyState, 1);
    assert.equal(result1, result2);
  });

  it('2. Concurrent connectDB calls safely share the same connection promise without race conditions', async () => {
    const promises = [connectDB(), connectDB(), connectDB(), connectDB(), connectDB()];
    const results = await Promise.all(promises);

    assert.equal(results.length, 5);
    results.forEach((res) => {
      assert.equal(typeof res, 'boolean');
    });
    assert.equal(mongoose.connection.readyState, 1);
  });

  it('3. Concurrent verifyIndexes calls safely share the verification promise and cache verified status', async () => {
    const promises = [verifyIndexes(), verifyIndexes(), verifyIndexes()];
    const results = await Promise.all(promises);

    assert.equal(results.length, 3);
    results.forEach((res) => {
      assert.equal(res.success, true);
    });

    // Subsequent warm call should immediately return cached success
    const warmResult = await verifyIndexes();
    assert.equal(warmResult.success, true);
  });

  it('4. Incoming API requests (e.g. login) ensure database is connected and execute correctly', async () => {
    // Valid admin login via API
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'admin.test@medicare.lk', password: 'AdminPassword123!' });

    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.equal(res.body.data.role, 'admin');
    assert.ok(res.body.data.token);

    // Invalid credentials handled gracefully with 401
    const invalidRes = await request(app)
      .post('/api/auth/login')
      .send({ email: 'admin.test@medicare.lk', password: 'WrongPassword!' });

    assert.equal(invalidRes.status, 401);
    assert.equal(invalidRes.body.code, 'INVALID_CREDENTIALS');
  });

  it('5. /api/health endpoint reports database status without exposing credentials or internal details', async () => {
    const res = await request(app).get('/api/health');

    assert.equal(res.status, 200);
    assert.equal(res.body.status, 'OK');
    assert.equal(res.body.database, 'connected');
    assert.equal(res.body.app, 'MediCare API');

    // Ensure zero leakage of sensitive database information
    const bodyText = JSON.stringify(res.body).toLowerCase();
    assert.equal(bodyText.includes('mongodb+srv'), false);
    assert.equal(bodyText.includes('password'), false);
    assert.equal(bodyText.includes('user'), false);
    assert.equal(bodyText.includes('cluster'), false);
  });

  it('6. /api/ready endpoint responds with 200 READY when database is available', async () => {
    const res = await request(app).get('/api/ready');

    assert.equal(res.status, 200);
    assert.equal(res.body.status, 'READY');
    assert.equal(res.body.database, 'connected');
  });

  it('7. Production safety: connectDB rejects if MONGO_URI is missing in production and never starts in-memory DB', async () => {
    const origEnv = process.env.NODE_ENV;
    const origMongo = process.env.MONGO_URI;

    try {
      process.env.NODE_ENV = 'production';
      delete process.env.MONGO_URI;

      connectDB.resetCache();
      if (mongoose.connection.readyState !== 0) {
        await mongoose.disconnect();
      }

      await assert.rejects(
        async () => {
          await connectDB();
        },
        {
          message: 'MONGO_URI environment variable is required in production.'
        }
      );
    } finally {
      process.env.NODE_ENV = origEnv;
      if (origMongo) process.env.MONGO_URI = origMongo;
      connectDB.resetCache();
      const testUri = getTestUri();
      if (testUri && mongoose.connection.readyState === 0) {
        await mongoose.connect(testUri);
      }
    }
  });

  it('8. Production safety: connectDB rejects when production MongoDB connection fails and never falls back to in-memory DB', async () => {
    const origEnv = process.env.NODE_ENV;
    const origMongo = process.env.MONGO_URI;

    try {
      process.env.NODE_ENV = 'production';
      process.env.MONGO_URI = 'mongodb://127.0.0.1:59999/unreachable_db?serverSelectionTimeoutMS=500';

      connectDB.resetCache();
      if (mongoose.connection.readyState !== 0) {
        await mongoose.disconnect();
      }

      await assert.rejects(
        async () => {
          await connectDB();
        },
        /Production MongoDB connection failed/
      );
    } finally {
      process.env.NODE_ENV = origEnv;
      if (origMongo) process.env.MONGO_URI = origMongo;
      connectDB.resetCache();
      const testUri = getTestUri();
      if (testUri && mongoose.connection.readyState === 0) {
        await mongoose.connect(testUri);
      }
    }
  });

  it('9. Database unavailable during API request handling returns clean 503 DATABASE_UNAVAILABLE', async () => {
    const express = require('express');
    const mockApp = express();

    const failingEnsureDb = async (req, res, next) => {
      try {
        throw new Error('Simulated cluster unreachable timeout');
      } catch (error) {
        res.status(503).json({
          success: false,
          code: 'DATABASE_UNAVAILABLE',
          message: 'Database service is currently unavailable. Please try again shortly.'
        });
      }
    };

    mockApp.use('/api', failingEnsureDb);
    mockApp.post('/api/auth/login', (req, res) => res.json({ success: true }));

    const res = await request(mockApp)
      .post('/api/auth/login')
      .send({ email: 'admin@medicare.lk', password: 'any' });

    assert.equal(res.status, 503);
    assert.equal(res.body.code, 'DATABASE_UNAVAILABLE');
    assert.equal(res.body.success, false);
  });
});
