
const { describe, it, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const app = require('../server');
const User = require('../models/User');
const Doctor = require('../models/Doctor');
const Patient = require('../models/Patient');
const Appointment = require('../models/Appointment');
const Availability = require('../models/Availability');
const Notification = require('../models/Notification');
const {
  setupTestDB,
  teardownTestDB,
  seedTestFixtures
} = require('./testHelper');

describe('MediCare Admin Account Management Feature Suite', () => {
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

  // 1 & 2. Admin can deactivate and reactivate a Doctor account
  it('1-2. Admin can deactivate and reactivate a Doctor account; deactivated doctor cannot log in or access protected routes', async () => {
    const deactivateRes = await request(app)
      .patch(`/api/admin/users/${fixtures.doc1User._id}/deactivate`)
      .set('Authorization', `Bearer ${fixtures.adminToken}`);

    assert.equal(deactivateRes.status, 200);
    assert.equal(deactivateRes.body.success, true);
    assert.equal(deactivateRes.body.data.accountStatus, 'deactivated');
    assert.ok(deactivateRes.body.data.deactivatedAt);
    assert.equal(deactivateRes.body.data.password, undefined);

    // Deactivated doctor cannot log in
    const loginRes = await request(app)
      .post('/api/auth/login')
      .send({
        email: fixtures.doc1User.email,
        password: 'DoctorPassword123!'
      });

    assert.equal(loginRes.status, 403);
    assert.equal(loginRes.body.code, 'ACCOUNT_DEACTIVATED');

    // Existing valid token for deactivated doctor is rejected
    const meRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${fixtures.doc1Token}`);

    assert.equal(meRes.status, 403);
    assert.equal(meRes.body.code, 'ACCOUNT_DEACTIVATED');

    // Deactivated doctor is excluded from public doctor listing
    const publicDocsRes = await request(app).get('/api/doctors');
    assert.equal(publicDocsRes.status, 200);
    assert.equal(
      publicDocsRes.body.data.some(
        (d) => String(d._id) === String(fixtures.doc1._id)
      ),
      false
    );

    // Cannot book an appointment with deactivated doctor
    const bookDeactivatedDoc = await request(app)
      .post('/api/appointments')
      .set('Authorization', `Bearer ${fixtures.patient1Token}`)
      .send({
        doctorId: fixtures.doc1._id,
        date: fixtures.tomorrowStr,
        time: '10:00',
        reason: 'Booking with deactivated doctor'
      });

    assert.equal(bookDeactivatedDoc.status, 400);
    assert.equal(bookDeactivatedDoc.body.code, 'DOCTOR_UNAVAILABLE');

    // Reactivate Doctor 1
    const reactivateRes = await request(app)
      .patch(`/api/admin/users/${fixtures.doc1User._id}/reactivate`)
      .set('Authorization', `Bearer ${fixtures.adminToken}`);

    assert.equal(reactivateRes.status, 200);
    assert.equal(reactivateRes.body.data.accountStatus, 'active');
    assert.equal(reactivateRes.body.data.deactivatedAt, null);

    // Reactivated doctor can log in again
    const loginAfterReactivate = await request(app)
      .post('/api/auth/login')
      .send({
        email: fixtures.doc1User.email,
        password: 'DoctorPassword123!'
      });

    assert.equal(loginAfterReactivate.status, 200);
    assert.equal(loginAfterReactivate.body.data.accountStatus, 'active');
    assert.ok(loginAfterReactivate.body.data.token);
  });

  // 3 & 8. Admin can soft-delete and restore a Doctor account
  it('3. Admin can soft-delete and restore a Doctor account without deleting Doctor profile or appointments', async () => {
    const appt = await Appointment.create({
      appointmentReference: 'MC-2026-DOCDEL1',
      patientId: fixtures.patient1._id,
      doctorId: fixtures.doc1._id,
      date: fixtures.tomorrowStr,
      time: '10:00',
      reason: 'Cardiac follow-up',
      status: 'confirmed'
    });

    const deleteRes = await request(app)
      .delete(`/api/admin/users/${fixtures.doc1User._id}`)
      .set('Authorization', `Bearer ${fixtures.adminToken}`);

    assert.equal(deleteRes.status, 200);
    assert.equal(deleteRes.body.data.accountStatus, 'deleted');
    assert.ok(deleteRes.body.data.deletedAt);

    // Deleted doctor cannot log in
    const loginRes = await request(app)
      .post('/api/auth/login')
      .send({
        email: fixtures.doc1User.email,
        password: 'DoctorPassword123!'
      });

    assert.equal(loginRes.status, 403);
    assert.equal(loginRes.body.code, 'ACCOUNT_DELETED');

    // Existing session is also rejected
    const protectedRes = await request(app)
      .get('/api/appointments/my')
      .set('Authorization', `Bearer ${fixtures.doc1Token}`);

    assert.equal(protectedRes.status, 403);
    assert.equal(protectedRes.body.code, 'ACCOUNT_DELETED');

    // Historical records remain intact
    const preservedUser = await User.findById(fixtures.doc1User._id);
    const preservedDoctor = await Doctor.findById(fixtures.doc1._id);
    const preservedAppt = await Appointment.findById(appt._id);
    const preservedSlot = await Availability.findById(fixtures.doc1Slot._id);

    assert.ok(preservedUser);
    assert.equal(preservedUser.accountStatus, 'deleted');
    assert.ok(preservedDoctor);
    assert.ok(preservedAppt);
    assert.equal(preservedAppt.appointmentReference, 'MC-2026-DOCDEL1');
    assert.ok(preservedSlot);

    // Admin can still see deleted doctor
    const adminDoctorsRes = await request(app)
      .get('/api/admin/doctors')
      .set('Authorization', `Bearer ${fixtures.adminToken}`);

    assert.equal(adminDoctorsRes.status, 200);

    const foundDoc = adminDoctorsRes.body.data.find(
      (d) => String(d._id) === String(fixtures.doc1._id)
    );

    assert.ok(foundDoc);
    assert.equal(foundDoc.userId.accountStatus, 'deleted');

    // Cannot reactivate deleted account directly
    const reactivateDeletedRes = await request(app)
      .patch(`/api/admin/users/${fixtures.doc1User._id}/reactivate`)
      .set('Authorization', `Bearer ${fixtures.adminToken}`);

    assert.equal(reactivateDeletedRes.status, 400);
    assert.equal(
      reactivateDeletedRes.body.code,
      'ACCOUNT_DELETED_USE_RESTORE'
    );

    // Restore deleted Doctor account
    const restoreRes = await request(app)
      .patch(`/api/admin/users/${fixtures.doc1User._id}/restore`)
      .set('Authorization', `Bearer ${fixtures.adminToken}`);

    assert.equal(restoreRes.status, 200);
    assert.equal(restoreRes.body.data.accountStatus, 'active');
    assert.equal(restoreRes.body.data.deletedAt, null);

    // Restored doctor can log in again
    const loginRestored = await request(app)
      .post('/api/auth/login')
      .send({
        email: fixtures.doc1User.email,
        password: 'DoctorPassword123!'
      });

    assert.equal(loginRestored.status, 200);
  });

  // 4, 5, 6 & 8. Admin can manage Patient accounts safely
  it('4-6. Admin can deactivate, reactivate, and soft-delete a Patient account while preserving appointments & notifications', async () => {
    const appt = await Appointment.create({
      appointmentReference: 'MC-2026-PATDEL1',
      patientId: fixtures.patient1._id,
      doctorId: fixtures.doc1._id,
      date: fixtures.tomorrowStr,
      time: '11:00',
      reason: 'Annual physical',
      status: 'pending'
    });

    const notif = await Notification.create({
      userId: fixtures.patient1User._id,
      type: 'appointment_booked',
      message: 'Appointment submitted'
    });

    // Deactivate Patient 1
    const deactivateRes = await request(app)
      .patch(`/api/admin/users/${fixtures.patient1User._id}/deactivate`)
      .set('Authorization', `Bearer ${fixtures.adminToken}`);

    assert.equal(deactivateRes.status, 200);
    assert.equal(deactivateRes.body.data.accountStatus, 'deactivated');

    // Deactivated patient cannot log in
    const loginDeactivated = await request(app)
      .post('/api/auth/login')
      .send({
        email: fixtures.patient1User.email,
        password: 'PatientPassword123!'
      });

    assert.equal(loginDeactivated.status, 403);
    assert.equal(loginDeactivated.body.code, 'ACCOUNT_DEACTIVATED');

    // Deactivated patient cannot book appointments
    const bookRes = await request(app)
      .post('/api/appointments')
      .set('Authorization', `Bearer ${fixtures.patient1Token}`)
      .send({
        doctorId: fixtures.doc1._id,
        date: fixtures.tomorrowStr,
        time: '10:00',
        reason: 'Blocked session booking'
      });

    assert.equal(bookRes.status, 403);
    assert.equal(bookRes.body.code, 'ACCOUNT_DEACTIVATED');

    // Reactivate Patient 1
    const reactivateRes = await request(app)
      .patch(`/api/admin/users/${fixtures.patient1User._id}/reactivate`)
      .set('Authorization', `Bearer ${fixtures.adminToken}`);

    assert.equal(reactivateRes.status, 200);
    assert.equal(reactivateRes.body.data.accountStatus, 'active');

    const loginReactivated = await request(app)
      .post('/api/auth/login')
      .send({
        email: fixtures.patient1User.email,
        password: 'PatientPassword123!'
      });

    assert.equal(loginReactivated.status, 200);

    // Soft-delete Patient 1
    const deleteRes = await request(app)
      .delete(`/api/admin/users/${fixtures.patient1User._id}`)
      .set('Authorization', `Bearer ${fixtures.adminToken}`);

    assert.equal(deleteRes.status, 200);
    assert.equal(deleteRes.body.data.accountStatus, 'deleted');

    // Deleted patient cannot log in
    const loginDeleted = await request(app)
      .post('/api/auth/login')
      .send({
        email: fixtures.patient1User.email,
        password: 'PatientPassword123!'
      });

    assert.equal(loginDeleted.status, 403);
    assert.equal(loginDeleted.body.code, 'ACCOUNT_DELETED');

    // Existing session is also rejected
    const profileRes = await request(app)
      .get('/api/patients/profile')
      .set('Authorization', `Bearer ${fixtures.patient1Token}`);

    assert.equal(profileRes.status, 403);
    assert.equal(profileRes.body.code, 'ACCOUNT_DELETED');

    // Historical patient, appointment, and notification data remains intact
    const preservedPatient = await Patient.findById(fixtures.patient1._id);
    const preservedAppt = await Appointment.findById(appt._id);
    const preservedNotif = await Notification.findById(notif._id);

    assert.ok(preservedPatient);
    assert.ok(preservedAppt);
    assert.ok(preservedNotif);

    // Admin can still see deleted patient
    const adminPatientsRes = await request(app)
      .get('/api/admin/patients')
      .set('Authorization', `Bearer ${fixtures.adminToken}`);

    assert.equal(adminPatientsRes.status, 200);

    const foundPatient = adminPatientsRes.body.data.find(
      (p) => String(p._id) === String(fixtures.patient1._id)
    );

    assert.ok(foundPatient);
    assert.equal(foundPatient.userId.accountStatus, 'deleted');

    // Restore Patient 1
    const restoreRes = await request(app)
      .patch(`/api/admin/users/${fixtures.patient1User._id}/restore`)
      .set('Authorization', `Bearer ${fixtures.adminToken}`);

    assert.equal(restoreRes.status, 200);
    assert.equal(restoreRes.body.data.accountStatus, 'active');
  });

  // 9. Non-admin users are rejected; Admin and self accounts are protected
  it('9. Non-admin users are rejected and Admin/self accounts are protected from modification or deletion', async () => {
    // Patient tries to deactivate Doctor 1
    const patientAttempt = await request(app)
      .patch(`/api/admin/users/${fixtures.doc1User._id}/deactivate`)
      .set('Authorization', `Bearer ${fixtures.patient1Token}`);

    assert.equal(patientAttempt.status, 403);
    assert.equal(patientAttempt.body.code, 'FORBIDDEN_ROLE_RESTRICTED');

    // Doctor tries to delete Patient 1
    const doctorAttempt = await request(app)
      .delete(`/api/admin/users/${fixtures.patient1User._id}`)
      .set('Authorization', `Bearer ${fixtures.doc1Token}`);

    assert.equal(doctorAttempt.status, 403);
    assert.equal(doctorAttempt.body.code, 'FORBIDDEN_ROLE_RESTRICTED');

    // Unauthenticated attempt
    const unauthAttempt = await request(app)
      .patch(`/api/admin/users/${fixtures.patient1User._id}/deactivate`);

    assert.equal(unauthAttempt.status, 401);

    // Admin cannot deactivate own account
    const selfDeactivate = await request(app)
      .patch(`/api/admin/users/${fixtures.adminUser._id}/deactivate`)
      .set('Authorization', `Bearer ${fixtures.adminToken}`);

    assert.equal(selfDeactivate.status, 403);
    assert.equal(
      selfDeactivate.body.code,
      'SELF_ACCOUNT_MODIFICATION_FORBIDDEN'
    );

    // Admin cannot delete own account
    const selfDelete = await request(app)
      .delete(`/api/admin/users/${fixtures.adminUser._id}`)
      .set('Authorization', `Bearer ${fixtures.adminToken}`);

    assert.equal(selfDelete.status, 403);
    assert.equal(
      selfDelete.body.code,
      'SELF_ACCOUNT_MODIFICATION_FORBIDDEN'
    );

    // Admin cannot deactivate or delete another Admin account
    const secondAdmin = await User.create({
      name: 'Second Admin',
      email: 'admin2.test@medicare.lk',
      password: 'AdminPassword123!',
      role: 'admin'
    });

    const otherAdminDeactivate = await request(app)
      .patch(`/api/admin/users/${secondAdmin._id}/deactivate`)
      .set('Authorization', `Bearer ${fixtures.adminToken}`);

    assert.equal(otherAdminDeactivate.status, 403);
    assert.equal(otherAdminDeactivate.body.code, 'ADMIN_ACCOUNT_PROTECTED');

    const otherAdminDelete = await request(app)
      .delete(`/api/admin/users/${secondAdmin._id}`)
      .set('Authorization', `Bearer ${fixtures.adminToken}`);

    assert.equal(otherAdminDelete.status, 403);
    assert.equal(otherAdminDelete.body.code, 'ADMIN_ACCOUNT_PROTECTED');

    // Invalid user ID returns 400
    const badIdRes = await request(app)
      .patch('/api/admin/users/invalid-id/deactivate')
      .set('Authorization', `Bearer ${fixtures.adminToken}`);

    assert.equal(badIdRes.status, 400);
    assert.equal(badIdRes.body.code, 'INVALID_USER_ID');
  });
});
