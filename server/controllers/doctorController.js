const Doctor = require('../models/Doctor');
const User = require('../models/User');
const Availability = require('../models/Availability');
const Specialization = require('../models/Specialization');
const { isValidObjectId, isValidDateFormat, isValidPhone, normalizeDate, escapeRegex } = require('../utils/validators');
const { getDoctorAvailabilitySlots } = require('../utils/slotAvailability');
const { deleteDoctorImage } = require('../middleware/uploadMiddleware');


// @desc    Get all doctors with search & specialization filtering (Public)
// @route   GET /api/doctors
// @access  Public
const getDoctors = async (req, res, next) => {
  try {
    const { search, specialization } = req.query;

    let query = {};

    if (specialization) {
      if (!isValidObjectId(specialization)) {
        return res.status(400).json({
          success: false,
          code: 'INVALID_SPECIALIZATION_ID',
          message: 'Invalid specialization ID'
        });
      }
      query.specializationId = specialization;
    }

    // Exclude deactivated or soft-deleted doctor accounts from public directory
    const activeDoctorUsers = await User.find({
      role: 'doctor',
      accountStatus: { $nin: ['deactivated', 'deleted'] }
    }).select('_id');
    query.userId = { $in: activeDoctorUsers.map((u) => u._id) };

    // Public doctor view: Exclude sensitive personal data (email, phone, SLMC license)
    let doctors = await Doctor.find(query)
      .select('-licenseNumber')
      .populate('userId', 'name')
      .populate('specializationId', 'name description');

    // Filter by doctor name or qualification using escaped regex
    if (search && typeof search === 'string' && search.trim() !== '') {
      const sanitizedSearch = escapeRegex(search.trim());
      const searchRegex = new RegExp(sanitizedSearch, 'i');

      doctors = doctors.filter((doc) => {
        const nameMatch = doc.userId && searchRegex.test(doc.userId.name);
        const specMatch = doc.specializationId && searchRegex.test(doc.specializationId.name);
        const qualMatch = doc.qualification && searchRegex.test(doc.qualification);
        return nameMatch || specMatch || qualMatch;
      });
    }

    res.json({
      success: true,
      count: doctors.length,
      data: doctors
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single doctor by Doctor ID (Public)
// @route   GET /api/doctors/:id
// @access  Public
const getDoctorById = async (req, res, next) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        code: 'INVALID_DOCTOR_ID',
        message: 'Invalid doctor ID format'
      });
    }

    const doctor = await Doctor.findById(req.params.id)
      .select('-licenseNumber')
      .populate('userId', 'name')
      .populate('specializationId', 'name description');

    if (!doctor) {
      return res.status(404).json({
        success: false,
        code: 'DOCTOR_NOT_FOUND',
        message: 'Doctor profile not found'
      });
    }

    res.json({
      success: true,
      data: doctor
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update doctor professional profile
// @route   PUT /api/doctors/profile
// @access  Private/Doctor
const updateDoctorProfile = async (req, res, next) => {
  try {
    const doctor = await Doctor.findOne({ userId: req.user._id });

    if (!doctor) {
      return res.status(404).json({
        success: false,
        code: 'DOCTOR_NOT_FOUND',
        message: 'Doctor record not found'
      });
    }

    const {
      qualification,
      experience,
      bio,
      profileImage,
      specializationId,
      name,
      phone
    } = req.body;

    // Mass-assignment protection: Only update permitted fields
    if (qualification !== undefined) doctor.qualification = String(qualification).trim();
    if (experience !== undefined) {
      const expNum = Number(experience);
      if (isNaN(expNum) || expNum < 0) {
        return res.status(400).json({
          success: false,
          code: 'INVALID_EXPERIENCE',
          message: 'Experience must be a positive number'
        });
      }
      doctor.experience = expNum;
    }
    const oldImage   = doctor.profileImage;
    const oldPublicId = doctor.profileImagePublicId;

    // Handle profile image upload, removal, or URL
    if (req.file && req.file.relativePath) {
      doctor.profileImage         = req.file.relativePath;
      doctor.profileImagePublicId = req.file.publicId || '';
    } else if (req.body.removeImage === 'true' || req.body.removeImage === true) {
      doctor.profileImage         = '';
      doctor.profileImagePublicId = '';
    } else if (profileImage !== undefined && typeof profileImage === 'string') {
      const trimmed = profileImage.trim();
      // Only accept valid external HTTP(S) URLs or empty string; reject arbitrary filesystem paths
      if (trimmed === '' || trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
        doctor.profileImage         = trimmed;
        doctor.profileImagePublicId = '';
      }
    }

    if (specializationId) {
      if (!isValidObjectId(specializationId)) {
        return res.status(400).json({
          success: false,
          code: 'INVALID_SPECIALIZATION_ID',
          message: 'Invalid specialization ID'
        });
      }
      const specExists = await Specialization.findById(specializationId);
      if (!specExists) {
        return res.status(404).json({
          success: false,
          code: 'SPECIALIZATION_NOT_FOUND',
          message: 'Specialization not found'
        });
      }
      doctor.specializationId = specializationId;
    }

    await doctor.save();

    // Clean up old managed uploaded image if it was replaced or removed.
    // Use publicId when available (Cloudinary production), fall back to URL/path.
    if (oldImage && oldImage !== doctor.profileImage) {
      const ref = oldPublicId || oldImage;
      await deleteDoctorImage(ref);
    }

    // Update user record name and phone if provided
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


    const updatedDoctor = await Doctor.findById(doctor._id)
      .populate('userId', 'name email phone role')
      .populate('specializationId', 'name description');

    res.json({
      success: true,
      message: 'Doctor profile updated successfully',
      data: updatedDoctor
    });
  } catch (error) {
    if (req.file && req.file.relativePath) {
      await deleteDoctorImage(req.file.relativePath);
    }
    next(error);
  }
};

// @desc    Upload doctor profile photo directly
// @route   POST /api/doctors/upload-image
// @access  Private/Doctor
const uploadDoctorProfileImage = async (req, res, next) => {
  try {
    const doctor = await Doctor.findOne({ userId: req.user._id });
    if (!doctor) {
      if (req.file && req.file.relativePath) await deleteDoctorImage(req.file.relativePath);
      return res.status(404).json({
        success: false,
        code: 'DOCTOR_NOT_FOUND',
        message: 'Doctor profile not found'
      });
    }

    if (!req.file || !req.file.relativePath) {
      return res.status(400).json({
        success: false,
        code: 'NO_IMAGE_PROVIDED',
        message: 'Please provide an image file (JPEG, PNG, or WebP up to 2 MB)'
      });
    }

    const oldImage   = doctor.profileImage;
    const oldPublicId = doctor.profileImagePublicId;
    doctor.profileImage         = req.file.relativePath;
    doctor.profileImagePublicId = req.file.publicId || '';
    await doctor.save();

    if (oldImage && oldImage !== doctor.profileImage) {
      const ref = oldPublicId || oldImage;
      await deleteDoctorImage(ref);
    }

    res.json({
      success: true,
      message: 'Profile photo updated successfully',
      data: {
        profileImage: doctor.profileImage
      }
    });
  } catch (error) {
    if (req.file && req.file.relativePath) {
      await deleteDoctorImage(req.file.relativePath);
    }
    next(error);
  }
};

// @desc    Get doctor availability slots (Public)
// @route   GET /api/doctors/:id/availability
// @access  Public
const getDoctorAvailability = async (req, res, next) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        code: 'INVALID_DOCTOR_ID',
        message: 'Invalid doctor ID format'
      });
    }

    const doctor = await Doctor.findById(req.params.id);
    if (!doctor) {
      return res.status(404).json({
        success: false,
        code: 'DOCTOR_NOT_FOUND',
        message: 'Doctor not found'
      });
    }

    const { date } = req.query;
    let normalizedDate;

    if (date) {
      normalizedDate = normalizeDate(date);
      if (!isValidDateFormat(normalizedDate)) {
        return res.status(400).json({
          success: false,
          code: 'INVALID_DATE_FORMAT',
          message: 'Date must be formatted as YYYY-MM-DD'
        });
      }
    }

    const availabilities = await getDoctorAvailabilitySlots(doctor._id, {
      date: normalizedDate,
      onlyAvailable: true
    });

    res.set('Cache-Control', 'no-store');
    res.json({
      success: true,
      count: availabilities.length,
      data: availabilities
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getDoctors,
  getDoctorById,
  updateDoctorProfile,
  uploadDoctorProfileImage,
  getDoctorAvailability
};
