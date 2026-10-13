const mongoose = require('mongoose');

const appointmentSchema = new mongoose.Schema(
  {
    appointmentReference: {
      type: String,
      required: true,
      unique: true
    },
    patientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Patient',
      required: true
    },
    doctorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Doctor',
      required: true
    },
    date: {
      type: String, // YYYY-MM-DD
      required: true
    },
    time: {
      type: String, // HH:mm
      required: true
    },
    reason: {
      type: String,
      required: [true, 'Please provide an appointment reason'],
      trim: true
    },
    status: {
      type: String,
      enum: ['pending', 'confirmed', 'rejected', 'cancelled', 'completed'],
      default: 'pending'
    }
  },
  {
    timestamps: true
  }
);

// Concurrency-safe unique partial index:
// Guarantees at the database level that no doctor has more than one active (pending or confirmed) appointment
// in the same date and time slot. Cancelled and rejected appointments automatically release the slot.
appointmentSchema.index(
  { doctorId: 1, date: 1, time: 1 },
  {
    unique: true,
    partialFilterExpression: { status: { $in: ['pending', 'confirmed'] } }
  }
);
appointmentSchema.index({ patientId: 1, status: 1 });
appointmentSchema.index({ doctorId: 1, status: 1 });

const Appointment = mongoose.model('Appointment', appointmentSchema);
module.exports = Appointment;

