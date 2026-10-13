const mongoose = require('mongoose');

const availabilitySchema = new mongoose.Schema(
  {
    doctorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Doctor',
      required: true
    },
    date: {
      type: String, // Stored as YYYY-MM-DD for precise day matching
      required: true
    },
    startTime: {
      type: String, // HH:mm format, e.g. "09:00"
      required: true
    },
    endTime: {
      type: String, // HH:mm format, e.g. "09:30"
      required: true
    },
    isAvailable: {
      type: Boolean,
      default: true
    }
  },
  {
    timestamps: true
  }
);

// Prevent exact duplicate slots for the same doctor on the same date & start time
availabilitySchema.index({ doctorId: 1, date: 1, startTime: 1 }, { unique: true });

const Availability = mongoose.model('Availability', availabilitySchema);
module.exports = Availability;
