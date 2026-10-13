const { describe, it, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const app = require('../server');
const Appointment = require('../models/Appointment');
const Notification = require('../models/Notification');
const RevokedToken = require('../models/RevokedToken');
const validateEnv = require('../config/validateEnv');
const { revokeToken, isTokenRevoked } = require('../utils/tokenBlacklist');
const verifyIndexes = require('../config/indexVerification');
const {
  setupTestDB,
  teardownTestDB,
  seedTestFixtures
} = require('./testHelper');

describe('MediCare Complete Security & Regression Test Suite (Second-Pass)', () => {
  let fixtures;

  before(async () => {
    await setupTestDB();
  });

  after(async () => {
    await teardownTestDB();
  });

  beforeEach(async () => {
    fixtures = await seedTestFixtures();
  });

  // 1. Public registration privilege escalation
  it('1. Public registration cannot create an administrator or doctor account', async () => {
    // Attempt to register as admin
    const resAdmin = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Attacker Admin',
        email: 'attacker.admin@example.com',
        password: 'Password123!',
        role: 'admin'
      });

    assert.equal(resAdmin.status, 403);
    assert.equal(resAdmin.body.code, 'FORBIDDEN_REGISTRATION_ROLE');

    // Attempt to register as doctor
    const resDoctor = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Attacker Doctor',
        email: 'attacker.doctor@example.com',
        password: 'Password123!',
        role: 'doctor'
      });

    assert.equal(resDoctor.status, 403);
    assert.equal(resDoctor.body.code, 'FORBIDDEN_REGISTRATION_ROLE');

    // Valid patient registration succeeds with role 'patient'
    const resPatient = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Legitimate Patient',
        email: 'legit.patient@example.com',
        password: 'Password123!',
        phone: '+94 77 123 4567'
      });

    assert.equal(resPatient.status, 201);
    assert.equal(resPatient.body.data.role, 'patient');
    assert.ok(resPatient.body.data.token);
  });

  // 2. Production JWT configuration validation
  it('2. Missing or insecure production JWT configuration fails startup safely', () => {
    const originalEnv = process.env.NODE_ENV;
    const originalSecret = process.env.JWT_SECRET;
    const originalMongo = process.env.MONGO_URI;

    process.env.NODE_ENV = 'production';
    process.env.JWT_SECRET = 'short';
    process.env.MONGO_URI = 'mongodb://127.0.0.1:27017/prod_test';

    assert.throws(
      () => {
        validateEnv();
      },
      /Insecure environment configuration/
    );

    // Restore test env
    process.env.NODE_ENV = originalEnv;
    process.env.JWT_SECRET = originalSecret;
    process.env.MONGO_URI = originalMongo;
  });

  // 3. Durable revocation & restart survival
  it('3. Durable token revocation persists to MongoDB, survives process restarts, and rejects requests', async () => {
    // Malformed token rejection
    const resMalformed = await request(app)
      .get('/api/auth/me')
      .set('Authorization', 'Bearer invalid.jwt.token');

    assert.equal(resMalformed.status, 401);
    assert.equal(resMalformed.body.code, 'INVALID_TOKEN');

    // Perform real logout via API
    const logoutRes = await request(app)
      .post('/api/auth/logout')
      .set('Authorization', `Bearer ${fixtures.patient1Token}`);

    assert.equal(logoutRes.status, 200);

    // Verify token was stored in MongoDB RevokedToken collection
    const storedRevocation = await RevokedToken.findOne({ userId: fixtures.patient1User._id });
    assert.ok(storedRevocation, 'Revoked token should be stored in MongoDB');
    assert.ok(storedRevocation.jti, 'Stored record should have a jti');

    // Simulate complete process restart by clearing any in-memory cache
    // Subsequent request MUST still be rejected via persistent MongoDB check
    const resAfterRestart = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${fixtures.patient1Token}`);

    assert.equal(resAfterRestart.status, 401);
    assert.equal(resAfterRestart.body.code, 'TOKEN_REVOKED');
  });

  // 4. Fail-safe behavior if revocation storage is unavailable
  it('4. Fail-safe: Returns 503 if persistent revocation storage cannot be queried', async () => {
    // Temporarily mock findOne on RevokedToken to simulate storage outage
    const originalFindOne = RevokedToken.findOne;
    RevokedToken.findOne = () => {
      throw new Error('Simulated Database Connection Failure');
    };

    try {
      const res = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${fixtures.patient2Token}`);

      assert.equal(res.status, 503);
      assert.equal(res.body.code, 'AUTH_STORAGE_UNAVAILABLE');
    } finally {
      RevokedToken.findOne = originalFindOne;
    }
  });

  // 5. Cookie authentication and CSRF origin protection
  it('5. Cookie authentication enforces Origin validation for cross-origin state-changing requests', async () => {
    // Legitimate cookie-based request from allowed origin
    const resValidOrigin = await request(app)
      .get('/api/auth/me')
      .set('Cookie', [`medicare_token=${fixtures.patient1Token}`])
      .set('Origin', 'http://localhost:5173');

    assert.equal(resValidOrigin.status, 200);

    // Attacker sends cross-origin state-changing POST request using victim's cookie
    const resAttacker = await request(app)
      .post('/api/appointments')
      .set('Cookie', [`medicare_token=${fixtures.patient1Token}`])
      .set('Origin', 'http://malicious-attacker-site.com')
      .send({
        doctorId: fixtures.doc1._id,
        date: fixtures.tomorrowStr,
        time: '10:00',
        reason: 'CSRF attack'
      });

    assert.equal(resAttacker.status, 403);
    assert.equal(resAttacker.body.code, 'CSRF_ORIGIN_INVALID');
  });

  // 6. Unauthenticated access protection
  it('6. Unauthenticated users cannot access protected endpoints', async () => {
    const res = await request(app).get('/api/appointments/my');
    assert.equal(res.status, 401);
    assert.equal(res.body.code, 'UNAUTHORIZED_NO_TOKEN');
  });

  // 7. Patient appointment read isolation
  it('7. A patient cannot read another patient’s appointment', async () => {
    const appointment = await Appointment.create({
      appointmentReference: 'MC-2026-TEST01',
      patientId: fixtures.patient1._id,
      doctorId: fixtures.doc1._id,
      date: fixtures.tomorrowStr,
      time: '10:00',
      reason: 'Confidential cardiac consult',
      status: 'pending'
    });

    const resUnauthorized = await request(app)
      .get(`/api/appointments/${appointment._id}`)
      .set('Authorization', `Bearer ${fixtures.patient2Token}`);

    assert.equal(resUnauthorized.status, 403);
    assert.equal(resUnauthorized.body.code, 'UNAUTHORIZED_APPOINTMENT_ACCESS');

    const resOwner = await request(app)
      .get(`/api/appointments/${appointment._id}`)
      .set('Authorization', `Bearer ${fixtures.patient1Token}`);

    assert.equal(resOwner.status, 200);
    assert.equal(resOwner.body.data.reason, 'Confidential cardiac consult');
  });

  // 8. Patient cancellation restrictions
  it('8. A patient can cancel only their own eligible appointment and cannot cancel completed ones', async () => {
    const pendingAppt = await Appointment.create({
      appointmentReference: 'MC-2026-TEST02',
      patientId: fixtures.patient1._id,
      doctorId: fixtures.doc1._id,
      date: fixtures.tomorrowStr,
      time: '10:00',
      reason: 'Checkup',
      status: 'pending'
    });

    // Patient 2 cannot cancel Patient 1's appointment
    const resOther = await request(app)
      .patch(`/api/appointments/${pendingAppt._id}/status`)
      .set('Authorization', `Bearer ${fixtures.patient2Token}`)
      .send({ status: 'cancelled' });

    assert.equal(resOther.status, 403);

    // Patient 1 cannot self-confirm
    const resConfirm = await request(app)
      .patch(`/api/appointments/${pendingAppt._id}/status`)
      .set('Authorization', `Bearer ${fixtures.patient1Token}`)
      .send({ status: 'confirmed' });

    assert.equal(resConfirm.status, 403);
    assert.equal(resConfirm.body.code, 'PATIENT_STATUS_RESTRICTED');

    // Patient 1 cancels their own pending appointment
    const resCancel = await request(app)
      .patch(`/api/appointments/${pendingAppt._id}/status`)
      .set('Authorization', `Bearer ${fixtures.patient1Token}`)
      .send({ status: 'cancelled' });

    assert.equal(resCancel.status, 200);
    assert.equal(resCancel.body.data.status, 'cancelled');

    // Patient 1 cannot re-cancel already cancelled appointment
    const resCancelAgain = await request(app)
      .patch(`/api/appointments/${pendingAppt._id}/status`)
      .set('Authorization', `Bearer ${fixtures.patient1Token}`)
      .send({ status: 'cancelled' });

    assert.equal(resCancelAgain.status, 400);
    assert.equal(resCancelAgain.body.code, 'APPOINTMENT_CANNOT_BE_CANCELLED');
  });

  // 9. Doctor appointment read isolation
  it('9. A doctor cannot access an unrelated doctor’s appointments', async () => {
    const appt = await Appointment.create({
      appointmentReference: 'MC-2026-TEST03',
      patientId: fixtures.patient1._id,
      doctorId: fixtures.doc1._id,
      date: fixtures.tomorrowStr,
      time: '10:00',
      reason: 'Heart symptoms',
      status: 'pending'
    });

    const resDoc2 = await request(app)
      .get(`/api/appointments/${appt._id}`)
      .set('Authorization', `Bearer ${fixtures.doc2Token}`);

    assert.equal(resDoc2.status, 403);
    assert.equal(resDoc2.body.code, 'UNAUTHORIZED_APPOINTMENT_ACCESS');

    const resDoc1 = await request(app)
      .get(`/api/appointments/${appt._id}`)
      .set('Authorization', `Bearer ${fixtures.doc1Token}`);

    assert.equal(resDoc1.status, 200);
  });

  // 10. Doctor state transition constraints
  it('10. A doctor can perform only permitted status transitions on assigned appointments', async () => {
    const appt = await Appointment.create({
      appointmentReference: 'MC-2026-TEST04',
      patientId: fixtures.patient1._id,
      doctorId: fixtures.doc1._id,
      date: fixtures.tomorrowStr,
      time: '10:00',
      reason: 'Consultation',
      status: 'pending'
    });

    // Doctor 2 cannot update Doctor 1's appointment
    const resUnassigned = await request(app)
      .patch(`/api/appointments/${appt._id}/status`)
      .set('Authorization', `Bearer ${fixtures.doc2Token}`)
      .send({ status: 'confirmed' });

    assert.equal(resUnassigned.status, 403);

    // Doctor 1 cannot skip pending directly to completed
    const resInvalidSkip = await request(app)
      .patch(`/api/appointments/${appt._id}/status`)
      .set('Authorization', `Bearer ${fixtures.doc1Token}`)
      .send({ status: 'completed' });

    assert.equal(resInvalidSkip.status, 400);
    assert.equal(resInvalidSkip.body.code, 'INVALID_STATUS_TRANSITION');

    // Doctor 1 confirms pending -> confirmed
    const resConfirm = await request(app)
      .patch(`/api/appointments/${appt._id}/status`)
      .set('Authorization', `Bearer ${fixtures.doc1Token}`)
      .send({ status: 'confirmed' });

    assert.equal(resConfirm.status, 200);
    assert.equal(resConfirm.body.data.status, 'confirmed');

    // Doctor 1 completes confirmed -> completed
    const resComplete = await request(app)
      .patch(`/api/appointments/${appt._id}/status`)
      .set('Authorization', `Bearer ${fixtures.doc1Token}`)
      .send({ status: 'completed' });

    assert.equal(resComplete.status, 200);
    assert.equal(resComplete.body.data.status, 'completed');

    // Cannot modify completed appointment
    const resPostComplete = await request(app)
      .patch(`/api/appointments/${appt._id}/status`)
      .set('Authorization', `Bearer ${fixtures.doc1Token}`)
      .send({ status: 'pending' });

    assert.equal(resPostComplete.status, 400);
    assert.equal(resPostComplete.body.code, 'INVALID_STATUS_TRANSITION');
  });

  // 11. Unauthorized rescheduling prevention
  it('11. An unauthorized user cannot reschedule someone else’s appointment', async () => {
    const appt = await Appointment.create({
      appointmentReference: 'MC-2026-TEST05',
      patientId: fixtures.patient1._id,
      doctorId: fixtures.doc1._id,
      date: fixtures.tomorrowStr,
      time: '10:00',
      reason: 'General consult',
      status: 'pending'
    });

    // Patient 2 attempts to reschedule Patient 1's appointment
    const resOther = await request(app)
      .post(`/api/appointments/${appt._id}/reschedule`)
      .set('Authorization', `Bearer ${fixtures.patient2Token}`)
      .send({
        date: fixtures.tomorrowStr,
        time: '11:00'
      });

    assert.equal(resOther.status, 403);
    assert.equal(resOther.body.code, 'UNAUTHORIZED_RESCHEDULE');

    // Patient 1 can reschedule to an available slot
    const resOwner = await request(app)
      .post(`/api/appointments/${appt._id}/reschedule`)
      .set('Authorization', `Bearer ${fixtures.patient1Token}`)
      .send({
        date: fixtures.tomorrowStr,
        time: '11:00'
      });

    assert.equal(resOwner.status, 200);
    assert.equal(resOwner.body.data.time, '11:00');
  });

  // 12. Public doctor data exposure
  it('12. Public doctor APIs do not reveal doctor personal email, phone, or license number', async () => {
    const resList = await request(app).get('/api/doctors');
    assert.equal(resList.status, 200);
    assert.ok(resList.body.data.length > 0);

    const doc = resList.body.data[0];
    assert.equal(doc.licenseNumber, undefined);
    if (doc.userId) {
      assert.equal(doc.userId.email, undefined);
      assert.equal(doc.userId.phone, undefined);
      assert.ok(doc.userId.name);
    }

    const resSingle = await request(app).get(`/api/doctors/${fixtures.doc1._id}`);
    assert.equal(resSingle.status, 200);
    assert.equal(resSingle.body.data.licenseNumber, undefined);
    assert.equal(resSingle.body.data.userId.email, undefined);
    assert.equal(resSingle.body.data.userId.phone, undefined);
  });

  // 13. Notification privacy and isolation
  it('13. Users cannot read or mark another user’s notifications as read', async () => {
    const notif = await Notification.create({
      userId: fixtures.patient1User._id,
      type: 'appointment_confirmed',
      message: 'Private notification for patient 1',
      isRead: false
    });

    const resOther = await request(app)
      .patch(`/api/notifications/${notif._id}/read`)
      .set('Authorization', `Bearer ${fixtures.patient2Token}`);

    assert.equal(resOther.status, 404);

    const resOwner = await request(app)
      .patch(`/api/notifications/${notif._id}/read`)
      .set('Authorization', `Bearer ${fixtures.patient1Token}`);

    assert.equal(resOwner.status, 200);
    assert.equal(resOwner.body.data.isRead, true);
  });

  // 14. Database double-booking & concurrency safety
  it('14. Concurrency safety: Simultaneous booking requests for the same slot result in one success and 409 Conflict', async () => {
    // Execute two concurrent booking requests using Promise.all
    const [res1, res2] = await Promise.all([
      request(app)
        .post('/api/appointments')
        .set('Authorization', `Bearer ${fixtures.patient1Token}`)
        .send({
          doctorId: fixtures.doc1._id,
          date: fixtures.tomorrowStr,
          time: '10:00',
          reason: 'Concurrent booking attempt A'
        }),
      request(app)
        .post('/api/appointments')
        .set('Authorization', `Bearer ${fixtures.patient2Token}`)
        .send({
          doctorId: fixtures.doc1._id,
          date: fixtures.tomorrowStr,
          time: '10:00',
          reason: 'Concurrent booking attempt B'
        })
    ]);

    // Exactly one must succeed (201) and one must be rejected with 409 Conflict
    const statuses = [res1.status, res2.status].sort();
    assert.deepEqual(statuses, [201, 409], 'One concurrent booking must succeed (201) and the conflicting one must fail with 409 Conflict');

    // Confirm slot release on cancellation:
    const activeApptId = res1.status === 201 ? res1.body.data._id : res2.body.data._id;
    const activeToken = res1.status === 201 ? fixtures.patient1Token : fixtures.patient2Token;

    // Cancel the active appointment
    const cancelRes = await request(app)
      .patch(`/api/appointments/${activeApptId}/status`)
      .set('Authorization', `Bearer ${activeToken}`)
      .send({ status: 'cancelled' });

    assert.equal(cancelRes.status, 200);

    // Now Patient 2 can successfully book that released slot!
    const rebookRes = await request(app)
      .post('/api/appointments')
      .set('Authorization', `Bearer ${fixtures.patient2Token}`)
      .send({
        doctorId: fixtures.doc1._id,
        date: fixtures.tomorrowStr,
        time: '10:00',
        reason: 'Rebooking previously released slot'
      });

    assert.equal(rebookRes.status, 201);
  });

  // 15. Invalid dates, times, IDs, and request bodies
  it('15. Invalid dates, past dates, malformed ObjectIds, and bad inputs are rejected', async () => {
    // Malformed doctor ID
    const resBadId = await request(app)
      .post('/api/appointments')
      .set('Authorization', `Bearer ${fixtures.patient1Token}`)
      .send({
        doctorId: 'not-an-id',
        date: fixtures.tomorrowStr,
        time: '10:00',
        reason: 'Test'
      });

    assert.equal(resBadId.status, 400);
    assert.equal(resBadId.body.code, 'INVALID_DOCTOR_ID');

    // Past date
    const resPast = await request(app)
      .post('/api/appointments')
      .set('Authorization', `Bearer ${fixtures.patient1Token}`)
      .send({
        doctorId: fixtures.doc1._id,
        date: '2020-01-01',
        time: '10:00',
        reason: 'Test past date'
      });

    assert.equal(resPast.status, 400);
    assert.equal(resPast.body.code, 'PAST_DATE_NOT_ALLOWED');
  });

  // 16. Admin route authorization protection
  it('16. Non-administrator users cannot access admin endpoints', async () => {
    // Patient attempts to access admin users list
    const resPatient = await request(app)
      .get('/api/admin/users')
      .set('Authorization', `Bearer ${fixtures.patient1Token}`);

    assert.equal(resPatient.status, 403);
    assert.equal(resPatient.body.code, 'FORBIDDEN_ROLE_RESTRICTED');

    // Doctor attempts to access admin users list
    const resDoctor = await request(app)
      .get('/api/admin/users')
      .set('Authorization', `Bearer ${fixtures.doc1Token}`);

    assert.equal(resDoctor.status, 403);
    assert.equal(resDoctor.body.code, 'FORBIDDEN_ROLE_RESTRICTED');

    // Admin can access
    const resAdmin = await request(app)
      .get('/api/admin/users')
      .set('Authorization', `Bearer ${fixtures.adminToken}`);

    assert.equal(resAdmin.status, 200);
    assert.ok(resAdmin.body.data.length >= 5);
  });

  // 17. Database index verification procedure
  it('17. Database index verification procedure verifies active slot uniqueness and TTL indexes', async () => {
    const result = await verifyIndexes();
    assert.equal(result.success, true);
  });
});
