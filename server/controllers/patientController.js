const Patient = require('../models/Patient');
const User = require('../models/User');
const { isValidPhone } = require('../utils/validators');


// @desc    Get patient profile
// @route   GET /api/patients/profile
// @access  Private/Patient
const getPatientProfile = async (req, res, next) => {
  try {
    let patient = await Patient.findOne({ userId: req.user._id }).populate('userId', 'name email phone role');

    if (!patient) {
      // Auto-create profile if missing
      patient = await Patient.create({ userId: req.user._id });
      patient = await Patient.findById(patient._id).populate('userId', 'name email phone role');
    }

    res.json({
      success: true,
      data: patient
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update patient profile
// @route   PUT /api/patients/profile
// @access  Private/Patient
const updatePatientProfile = async (req, res, next) => {
  try {
    let patient = await Patient.findOne({ userId: req.user._id });

    if (!patient) {
      patient = await Patient.create({ userId: req.user._id });
    }

    const { dateOfBirth, gender, address, name, phone } = req.body;

    // Mass-assignment validation
    if (dateOfBirth !== undefined) {
      if (dateOfBirth) {
        const d = new Date(dateOfBirth);
        if (isNaN(d.getTime())) {
          return res.status(400).json({
            success: false,
            code: 'INVALID_DOB',
            message: 'Invalid date of birth'
          });
        }
        patient.dateOfBirth = d;
      } else {
        patient.dateOfBirth = null;
      }
    }

    if (gender !== undefined) {
      const allowedGenders = ['Male', 'Female', 'Other', 'Unspecified'];
      if (!allowedGenders.includes(gender)) {
        return res.status(400).json({
          success: false,
          code: 'INVALID_GENDER',
          message: `Gender must be one of: ${allowedGenders.join(', ')}`
        });
      }
      patient.gender = gender;
    }

    if (address !== undefined) {
      patient.address = String(address).trim();
    }

    await patient.save();

    if (name || phone !== undefined) {
      const user = await User.findById(req.user._id);
      if (user) {
        if (name && typeof name === 'string' && name.trim().length >= 2) {
          user.name = name.trim();
        }
        if (phone !== undefined) {
          if (phone && !isValidPhone(phone)) {
            return res.status(400).json({
              success: false,
              code: 'INVALID_PHONE',
              message: 'Invalid phone number format'
            });
          }
          user.phone = phone ? String(phone).trim() : '';
        }
        await user.save();
      }
    }


    const updatedPatient = await Patient.findById(patient._id).populate('userId', 'name email phone role');

    res.json({
      success: true,
      message: 'Profile updated successfully',
      data: updatedPatient
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getPatientProfile,
  updatePatientProfile
};
