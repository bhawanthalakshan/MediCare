const Availability = require('../models/Availability');
const Appointment = require('../models/Appointment');

const ACTIVE_BOOKING_STATUSES = ['pending', 'confirmed'];

const isSlotOccupied = (slot, activeAppointments) =>
  activeAppointments.some(
    (appt) =>
      appt.date === slot.date &&
      appt.time >= slot.startTime &&
      appt.time < slot.endTime
  );

/**
 * Retrieves availability slots for a doctor and checks active appointments
 * (`pending`, `confirmed`) so already-booked slots are never reported as available.
 */
const getDoctorAvailabilitySlots = async (
  doctorId,
  { date, onlyAvailable = false } = {}
) => {
  const slotQuery = { doctorId };
  if (onlyAvailable) {
    slotQuery.isAvailable = true;
  }
  if (date) {
    slotQuery.date = date;
  }

  const slots = await Availability.find(slotQuery)
    .sort({ date: 1, startTime: 1 })
    .lean();

  if (slots.length === 0) {
    return [];
  }

  const apptQuery = {
    doctorId,
    status: { $in: ACTIVE_BOOKING_STATUSES }
  };
  if (date) {
    apptQuery.date = date;
  }

  const activeAppointments = await Appointment.find(apptQuery)
    .select('date time')
    .lean();

  const annotatedSlots = slots.map((slot) => ({
    ...slot,
    isAvailable: Boolean(slot.isAvailable) && !isSlotOccupied(slot, activeAppointments)
  }));

  return onlyAvailable
    ? annotatedSlots.filter((slot) => slot.isAvailable)
    : annotatedSlots;
};

module.exports = {
  ACTIVE_BOOKING_STATUSES,
  isSlotOccupied,
  getDoctorAvailabilitySlots
};
