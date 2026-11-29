const { describe, it, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const app = require('../server');
const Appointment = require('../models/Appointment');
const {
  setupTestDB,
  teardownTestDB,
  seedTestFixtures
} = require('./testHelper');

describe('MediCare Doctor Slot Availability & Booking Synchronization Suite', () => {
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

  // 1, 2, 3, 4, 5: Available slot -> booked -> excluded for Patient B -> duplicate returns 409
  it('1-5. Booked slot disappears from availability for other users and duplicate booking returns 409 Conflict', async () => {
    // 1. Before booking: both 10:00 and 11:00 appear as Available
    const initialAvail = await request(app).get(`/api/doctors/${fixtures.doc1._id}/availability`);
    assert.equal(initialAvail.status, 200);
    assert.equal(initialAvail.body.data.length, 2);
    assert.ok(initialAvail.body.data.some((s) => s.startTime === '10:00' && s.isAvailable === true));
    assert.ok(initialAvail.body.data.some((s) => s.startTime === '11:00' && s.isAvailable === true));

    // 2. Patient A books 10:00 successfully
    const bookResA = await request(app)
      .post('/api/appointments')
      .set('Authorization', `Bearer ${fixtures.patient1Token}`)
      .send({
        doctorId: fixtures.doc1._id,
        date: fixtures.tomorrowStr,
        time: '10:00',
        reason: 'Consultation'
      });

    assert.equal(bookResA.status, 201);
    assert.equal(bookResA.body.data.status, 'pending');

    // 3. The booked 10:00 slot no longer appears as Available in GET /api/doctors/:id/availability
    const afterBookAvail = await request(app).get(`/api/doctors/${fixtures.doc1._id}/availability`);
    assert.equal(afterBookAvail.status, 200);
    assert.equal(afterBookAvail.body.data.length, 1);
    assert.equal(afterBookAvail.body.data.some((s) => s.startTime === '10:00'), false);
    assert.equal(afterBookAvail.body.data[0].startTime, '11:00');

    // Also verify /api/availability/:doctorId marks 10:00 as isAvailable: false
    const scheduleAvail = await request(app).get(`/api/availability/${fixtures.doc1._id}`);
    assert.equal(scheduleAvail.status, 200);
    const slot10 = scheduleAvail.body.data.find((s) => s.startTime === '10:00');
    const slot11 = scheduleAvail.body.data.find((s) => s.startTime === '11:00');
    assert.equal(slot10.isAvailable, false);
    assert.equal(slot11.isAvailable, true);

    // 4 & 5. Patient B cannot book 10:00 and receives 409 Conflict
    const bookResB = await request(app)
      .post('/api/appointments')
      .set('Authorization', `Bearer ${fixtures.patient2Token}`)
      .send({
        doctorId: fixtures.doc1._id,
        date: fixtures.tomorrowStr,
        time: '10:00',
        reason: 'Second booking attempt'
      });

    assert.equal(bookResB.status, 409);
    assert.equal(bookResB.body.code, 'APPOINTMENT_SLOT_UNAVAILABLE');
  });

  // 6. Simultaneous booking requests allow only one booking
  it('6. Simultaneous booking requests result in exactly one 201 and one 409 Conflict, and hide the slot', async () => {
    const [res1, res2] = await Promise.all([
      request(app)
        .post('/api/appointments')
        .set('Authorization', `Bearer ${fixtures.patient1Token}`)
        .send({
          doctorId: fixtures.doc1._id,
          date: fixtures.tomorrowStr,
          time: '10:00',
          reason: 'Concurrent A'
        }),
      request(app)
        .post('/api/appointments')
        .set('Authorization', `Bearer ${fixtures.patient2Token}`)
        .send({
          doctorId: fixtures.doc1._id,
          date: fixtures.tomorrowStr,
          time: '10:00',
          reason: 'Concurrent B'
        })
    ]);

    assert.deepEqual([res1.status, res2.status].sort(), [201, 409]);

    const availAfter = await request(app).get(`/api/doctors/${fixtures.doc1._id}/availability`);
    assert.equal(availAfter.status, 200);
    assert.equal(availAfter.body.data.some((s) => s.startTime === '10:00'), false);
  });

  // 7 & 9. Cancelling an eligible appointment makes the slot available again while keeping history intact
  it('7. Cancelling an eligible appointment releases the slot while preserving cancelled appointment history', async () => {
    const bookRes = await request(app)
      .post('/api/appointments')
      .set('Authorization', `Bearer ${fixtures.patient1Token}`)
      .send({
        doctorId: fixtures.doc1._id,
        date: fixtures.tomorrowStr,
        time: '10:00',
        reason: 'Initial booking'
      });
    assert.equal(bookRes.status, 201);
    const apptId = bookRes.body.data._id;

    // Confirm slot is hidden while pending
    const availWhileBooked = await request(app).get(`/api/doctors/${fixtures.doc1._id}/availability`);
    assert.equal(availWhileBooked.body.data.some((s) => s.startTime === '10:00'), false);

    // Doctor confirms -> still hidden
    const confirmRes = await request(app)
      .patch(`/api/appointments/${apptId}/status`)
      .set('Authorization', `Bearer ${fixtures.doc1Token}`)
      .send({ status: 'confirmed' });
    assert.equal(confirmRes.status, 200);

    const availWhileConfirmed = await request(app).get(`/api/doctors/${fixtures.doc1._id}/availability`);
    assert.equal(availWhileConfirmed.body.data.some((s) => s.startTime === '10:00'), false);

    // Patient cancels -> slot becomes available again
    const cancelRes = await request(app)
      .patch(`/api/appointments/${apptId}/status`)
      .set('Authorization', `Bearer ${fixtures.patient1Token}`)
      .send({ status: 'cancelled' });
    assert.equal(cancelRes.status, 200);
    assert.equal(cancelRes.body.data.status, 'cancelled');

    const availAfterCancel = await request(app).get(`/api/doctors/${fixtures.doc1._id}/availability`);
    assert.equal(availAfterCancel.status, 200);
    assert.equal(availAfterCancel.body.data.some((s) => s.startTime === '10:00'), true);

    // Cancelled appointment record remains preserved in MongoDB
    const preserved = await Appointment.findById(apptId);
    assert.ok(preserved);
    assert.equal(preserved.status, 'cancelled');

    // Patient 2 can now book the released slot
    const rebookRes = await request(app)
      .post('/api/appointments')
      .set('Authorization', `Bearer ${fixtures.patient2Token}`)
      .send({
        doctorId: fixtures.doc1._id,
        date: fixtures.tomorrowStr,
        time: '10:00',
        reason: 'Rebooking released slot'
      });
    assert.equal(rebookRes.status, 201);
  });

  // 8. Rescheduling releases the old slot and reserves the new slot, and prevents moving into a booked slot
  it('8-9. Rescheduling releases the old slot, reserves the new slot, and rejects moving into an occupied slot with 409', async () => {
    // Patient 1 books 10:00
    const book1 = await request(app)
      .post('/api/appointments')
      .set('Authorization', `Bearer ${fixtures.patient1Token}`)
      .send({
        doctorId: fixtures.doc1._id,
        date: fixtures.tomorrowStr,
        time: '10:00',
        reason: 'Checkup 1'
      });
    assert.equal(book1.status, 201);
    const appt1Id = book1.body.data._id;

    // Reschedule Patient 1 from 10:00 -> 11:00
    const rescheduleRes = await request(app)
      .post(`/api/appointments/${appt1Id}/reschedule`)
      .set('Authorization', `Bearer ${fixtures.patient1Token}`)
      .send({
        date: fixtures.tomorrowStr,
        time: '11:00'
      });
    assert.equal(rescheduleRes.status, 200);
    assert.equal(rescheduleRes.body.data.time, '11:00');

    // Now 10:00 is available and 11:00 is unavailable
    const availAfterReschedule = await request(app).get(`/api/doctors/${fixtures.doc1._id}/availability`);
    assert.equal(availAfterReschedule.status, 200);
    assert.equal(availAfterReschedule.body.data.some((s) => s.startTime === '10:00'), true);
    assert.equal(availAfterReschedule.body.data.some((s) => s.startTime === '11:00'), false);

    // Patient 2 books the released 10:00 slot
    const book2 = await request(app)
      .post('/api/appointments')
      .set('Authorization', `Bearer ${fixtures.patient2Token}`)
      .send({
        doctorId: fixtures.doc1._id,
        date: fixtures.tomorrowStr,
        time: '10:00',
        reason: 'Checkup 2'
      });
    assert.equal(book2.status, 201);
    const appt2Id = book2.body.data._id;

    // Patient 2 cannot reschedule into 11:00 (already booked by Patient 1) -> 409 Conflict
    const conflictReschedule = await request(app)
      .post(`/api/appointments/${appt2Id}/reschedule`)
      .set('Authorization', `Bearer ${fixtures.patient2Token}`)
      .send({
        date: fixtures.tomorrowStr,
        time: '11:00'
      });
    assert.equal(conflictReschedule.status, 409);
    assert.equal(conflictReschedule.body.code, 'APPOINTMENT_SLOT_UNAVAILABLE');
  });
});
