const mongoose = require('mongoose');

const doctorSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true
    },
    specializationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Specialization',
      required: true
    },
    qualification: {
      type: String,
      required: [true, 'Qualification is required'],
      default: 'MBBS'
    },
    experience: {
      type: Number,
      default: 0
    },
    bio: {
      type: String,
      default: ''
    },
    licenseNumber: {
      type: String,
      default: ''
    },
    profileImage: {
      type: String,
      default: ''
    },
    // Cloudinary public_id for managed cleanup in production.
    // Empty string for records using local filesystem paths (dev) or external URLs.
    profileImagePublicId: {
      type: String,
      default: ''
    }
  },
  {
    timestamps: true
  }
);

const Doctor = mongoose.model('Doctor', doctorSchema);
module.exports = Doctor;
