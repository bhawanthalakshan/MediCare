const User = require('../models/User');
const Patient = require('../models/Patient');
const Doctor = require('../models/Doctor');
const Appointment = require('../models/Appointment');
const Specialization = require('../models/Specialization');
const { isValidObjectId, isValidPhone } = require('../utils/validators');
const { deleteDoctorImage } = require('../middleware/uploadMiddleware');

// Audit logger helper (Safe: No passwords or sensitive tokens)
const auditLog = (action, adminUser, details) => {
  const timestamp = new Date().toISOString();
  console.log(`[AUDIT ${timestamp}] Admin ${adminUser.email} (${adminUser._id}) performed '${action}':`, details);
};

// @desc    Get all users
// @route   GET /api/admin/users
// @access  Private/Admin
const getAllUsers = async (req, res, next) => {
  try {
    const users = await User.find().select('-password').sort({ createdAt: -1 });
    res.json({
      success: true,
      count: users.length,
      data: users
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all patient accounts
// @route   GET /api/admin/patients
// @access  Private/Admin
const getAllPatients = async (req, res, next) => {
  try {
    const patients = await Patient.find()
      .populate('userId', 'name email phone createdAt accountStatus deactivatedAt deletedAt')
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      count: patients.length,
      data: patients
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all doctor accounts (Admin view includes credentials & license)
// @route   GET /api/admin/doctors
// @access  Private/Admin
const getAllDoctors = async (req, res, next) => {
  try {
    const doctors = await Doctor.find()
      .populate('userId', 'name email phone createdAt accountStatus deactivatedAt deletedAt')
      .populate('specializationId', 'name')
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      count: doctors.length,
      data: doctors
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create doctor user & profile
// @route   POST /api/admin/doctors
// @access  Private/Admin
const createDoctor = async (req, res, next) => {
  try {
    const {
      name,
      email,
      password,
      phone,
      specializationId,
      qualification,
      experience,
      bio,
      licenseNumber,
      profileImage
    } = req.body;

    if (!name || !email || !password || !specializationId) {
      if (req.file && req.file.relativePath) await deleteDoctorImage(req.file.relativePath);
      return res.status(400).json({
        success: false,
        code: 'MISSING_FIELDS',
        message: 'Name, email, password, and specializationId are required'
      });
    }

    if (password.length < 8) {
      if (req.file && req.file.relativePath) await deleteDoctorImage(req.file.relativePath);
      return res.status(400).json({
        success: false,
        code: 'WEAK_PASSWORD',
        message: 'Password must be at least 8 characters long'
      });
    }

    if (!isValidObjectId(specializationId)) {
      if (req.file && req.file.relativePath) await deleteDoctorImage(req.file.relativePath);
      return res.status(400).json({
        success: false,
        code: 'INVALID_SPECIALIZATION_ID',
        message: 'Invalid specialization ID format'
      });
    }

    const specExists = await Specialization.findById(specializationId);
    if (!specExists) {
      if (req.file && req.file.relativePath) await deleteDoctorImage(req.file.relativePath);
      return res.status(404).json({
        success: false,
        code: 'SPECIALIZATION_NOT_FOUND',
        message: 'Specialization not found'
      });
    }

    const normalizedEmail = String(email).toLowerCase().trim();

    const userExists = await User.findOne({ email: normalizedEmail });
    if (userExists) {
      if (req.file && req.file.relativePath) await deleteDoctorImage(req.file.relativePath);
      return res.status(400).json({
        success: false,
        code: 'EMAIL_ALREADY_EXISTS',
        message: 'A user with this email address already exists'
      });
    }

    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password,
      phone: phone ? String(phone).trim() : '',
      role: 'doctor'
    });

    // Resolve image from uploaded file or valid URL
    let resolvedImage = '';
    if (req.file && req.file.relativePath) {
      resolvedImage = req.file.relativePath;
    } else if (profileImage && typeof profileImage === 'string') {
      const trimmed = profileImage.trim();
      if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
        resolvedImage = trimmed;
      }
    }

    const doctor = await Doctor.create({
      userId: user._id,
      specializationId,
      qualification: qualification ? String(qualification).trim() : 'MBBS',
      experience: Math.max(0, Number(experience) || 0),
      bio: bio ? String(bio).trim() : '',
      licenseNumber: licenseNumber ? String(licenseNumber).trim() : '',
      profileImage: resolvedImage
    });

    auditLog('CREATE_DOCTOR', req.user, { doctorEmail: normalizedEmail, doctorId: doctor._id });

    const populated = await Doctor.findById(doctor._id)
      .populate('userId', 'name email phone role')
      .populate('specializationId', 'name');

    res.status(201).json({
      success: true,
      message: 'Doctor created successfully',
      data: populated
    });
  } catch (error) {
    if (req.file && req.file.relativePath) {
      await deleteDoctorImage(req.file.relativePath);
    }
    next(error);
  }
};

// @desc    Update doctor profile by Administrator
// @route   PUT /api/admin/doctors/:id
// @access  Private/Admin
const updateDoctorByAdmin = async (req, res, next) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      if (req.file && req.file.relativePath) await deleteDoctorImage(req.file.relativePath);
      return res.status(400).json({
        success: false,
        code: 'INVALID_DOCTOR_ID',
        message: 'Invalid doctor ID format'
      });
    }

    const doctor = await Doctor.findById(req.params.id);
    if (!doctor) {
      if (req.file && req.file.relativePath) await deleteDoctorImage(req.file.relativePath);
      return res.status(404).json({
        success: false,
        code: 'DOCTOR_NOT_FOUND',
        message: 'Doctor not found'
      });
    }

    const {
      name,
      phone,
      qualification,
      experience,
      bio,
      licenseNumber,
      specializationId,
      profileImage
    } = req.body;

    const oldImage = doctor.profileImage;

    // Handle image upload / removal
    if (req.file && req.file.relativePath) {
      doctor.profileImage = req.file.relativePath;
    } else if (req.body.removeImage === 'true' || req.body.removeImage === true) {
      doctor.profileImage = '';
    } else if (profileImage !== undefined && typeof profileImage === 'string') {
      const trimmed = profileImage.trim();
      if (trimmed === '' || trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
        doctor.profileImage = trimmed;
      }
    }

    if (qualification !== undefined) doctor.qualification = String(qualification).trim();
    if (experience !== undefined) doctor.experience = Math.max(0, Number(experience) || 0);
    if (bio !== undefined) doctor.bio = String(bio).trim();
    if (licenseNumber !== undefined) doctor.licenseNumber = String(licenseNumber).trim();

    if (specializationId) {
      if (!isValidObjectId(specializationId)) {
        if (req.file && req.file.relativePath) await deleteDoctorImage(req.file.relativePath);
        return res.status(400).json({
          success: false,
          code: 'INVALID_SPECIALIZATION_ID',
          message: 'Invalid specialization ID'
        });
      }
      doctor.specializationId = specializationId;
    }

    await doctor.save();

    // Clean up old managed uploaded image if it was replaced or removed
    if (oldImage && oldImage !== doctor.profileImage && oldImage.startsWith('/uploads/doctors/')) {
      await deleteDoctorImage(oldImage);
    }

    // Update User name and phone if provided
    if (name || phone !== undefined) {
      const user = await User.findById(doctor.userId);
      if (user) {
        if (name && typeof name === 'string' && name.trim().length >= 2) {
          user.name = name.trim();
        }
        if (phone !== undefined) {
          user.phone = phone ? String(phone).trim() : '';
        }
        await user.save();
      }
    }

    auditLog('UPDATE_DOCTOR', req.user, { doctorId: doctor._id });

    const populated = await Doctor.findById(doctor._id)
      .populate('userId', 'name email phone role')
      .populate('specializationId', 'name');

    res.json({
      success: true,
      message: 'Doctor profile updated successfully',
      data: populated
    });
  } catch (error) {
    if (req.file && req.file.relativePath) {
      await deleteDoctorImage(req.file.relativePath);
    }
    next(error);
  }
};

// @desc    Upload doctor photo directly by Administrator
// @route   POST /api/admin/doctors/:id/upload-image
// @access  Private/Admin
const uploadDoctorImageByAdmin = async (req, res, next) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      if (req.file && req.file.relativePath) await deleteDoctorImage(req.file.relativePath);
      return res.status(400).json({
        success: false,
        code: 'INVALID_DOCTOR_ID',
        message: 'Invalid doctor ID format'
      });
    }

    const doctor = await Doctor.findById(req.params.id);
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

    const oldImage = doctor.profileImage;
    doctor.profileImage = req.file.relativePath;
    await doctor.save();

    if (oldImage && oldImage !== doctor.profileImage && oldImage.startsWith('/uploads/doctors/')) {
      await deleteDoctorImage(oldImage);
    }

    auditLog('UPLOAD_DOCTOR_PHOTO', req.user, { doctorId: doctor._id, newImage: doctor.profileImage });

    res.json({
      success: true,
      message: 'Doctor profile image updated successfully',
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

// @desc    Get all system appointments
// @route   GET /api/admin/appointments
// @access  Private/Admin
const getAllAppointments = async (req, res, next) => {
  try {
    const appointments = await Appointment.find()
      .populate({
        path: 'patientId',
        populate: { path: 'userId', select: 'name email phone' }
      })
      .populate({
        path: 'doctorId',
        populate: [
          { path: 'userId', select: 'name email phone' },
          { path: 'specializationId', select: 'name' }
        ]
      })
      .sort({ date: -1, time: -1 });

    res.json({
      success: true,
      count: appointments.length,
      data: appointments
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get dashboard metrics & summary stats
// @route   GET /api/admin/dashboard
// @access  Private/Admin
const getDashboardStats = async (req, res, next) => {
  try {
    const totalPatients = await Patient.countDocuments();
    const totalDoctors = await Doctor.countDocuments();
    const totalAppointments = await Appointment.countDocuments();
    const totalSpecializations = await Specialization.countDocuments();

    const pendingAppointments = await Appointment.countDocuments({ status: 'pending' });
    const confirmedAppointments = await Appointment.countDocuments({ status: 'confirmed' });
    const completedAppointments = await Appointment.countDocuments({ status: 'completed' });
    const cancelledAppointments = await Appointment.countDocuments({ status: 'cancelled' });
    const rejectedAppointments = await Appointment.countDocuments({ status: 'rejected' });

    const recentAppointments = await Appointment.find()
      .populate({
        path: 'patientId',
        populate: { path: 'userId', select: 'name' }
      })
      .populate({
        path: 'doctorId',
        populate: { path: 'userId', select: 'name' }
      })
      .sort({ createdAt: -1 })
      .limit(5);

    res.json({
      success: true,
      data: {
        totalPatients,
        totalDoctors,
        totalAppointments,
        totalSpecializations,
        statusCounts: {
          pending: pendingAppointments,
          confirmed: confirmedAppointments,
          completed: completedAppointments,
          cancelled: cancelledAppointments,
          rejected: rejectedAppointments
        },
        recentAppointments
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get analytics & reports summary
// @route   GET /api/admin/reports
// @access  Private/Admin
const getSystemReports = async (req, res, next) => {
  try {
    const specializations = await Specialization.find();

    const specStats = await Promise.all(
      specializations.map(async (spec) => {
        const doctorCount = await Doctor.countDocuments({ specializationId: spec._id });
        return {
          id: spec._id,
          name: spec.name,
          doctorCount
        };
      })
    );

    const appointmentBreakdown = await Appointment.aggregate([
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 }
        }
      }
    ]);

    res.json({
      success: true,
      data: {
        specializationDistribution: specStats,
        appointmentBreakdown
      }
    });
  } catch (error) {
    next(error);
  }
};

const ACCOUNT_TRANSITIONS = {
  deactivate: {
    allowedFrom: ['active'],
    nextStatus: 'deactivated',
    auditAction: 'DEACTIVATE_USER_ACCOUNT',
    successMessage: 'Account deactivated successfully',
    invalidFromErrors: {
      deactivated: { code: 'ACCOUNT_ALREADY_DEACTIVATED', message: 'Account is already deactivated' },
      deleted: { code: 'ACCOUNT_ALREADY_DELETED', message: 'Cannot deactivate a deleted account. Restore the account first.' }
    },
    applyTimestamps: (user) => {
      user.deactivatedAt = new Date();
    }
  },
  reactivate: {
    allowedFrom: ['deactivated'],
    nextStatus: 'active',
    auditAction: 'REACTIVATE_USER_ACCOUNT',
    successMessage: 'Account reactivated successfully',
    invalidFromErrors: {
      active: { code: 'ACCOUNT_ALREADY_ACTIVE', message: 'Account is already active' },
      deleted: { code: 'ACCOUNT_DELETED_USE_RESTORE', message: 'Deleted accounts cannot be reactivated directly. Use restore instead.' }
    },
    applyTimestamps: (user) => {
      user.deactivatedAt = null;
    }
  },
  delete: {
    allowedFrom: ['active', 'deactivated'],
    nextStatus: 'deleted',
    auditAction: 'SOFT_DELETE_USER_ACCOUNT',
    successMessage: 'Account deleted successfully',
    invalidFromErrors: {
      deleted: { code: 'ACCOUNT_ALREADY_DELETED', message: 'Account is already deleted' }
    },
    applyTimestamps: (user) => {
      user.deletedAt = new Date();
    }
  },
  restore: {
    allowedFrom: ['deleted'],
    nextStatus: 'active',
    auditAction: 'RESTORE_USER_ACCOUNT',
    successMessage: 'Account restored successfully',
    invalidFromErrors: {
      active: { code: 'ACCOUNT_NOT_DELETED', message: 'Only deleted accounts can be restored' },
      deactivated: { code: 'ACCOUNT_NOT_DELETED', message: 'Only deleted accounts can be restored' }
    },
    applyTimestamps: (user) => {
      user.deletedAt = null;
      user.deactivatedAt = null;
    }
  }
};

/**
 * Resolves and validates a target Doctor or Patient user for admin account management.
 * Blocks any self-modification or modifications to Administrator accounts.
 */
const resolveManagedUser = async (targetUserId, requestingAdmin) => {
  if (!isValidObjectId(targetUserId)) {
    return {
      error: {
        status: 400,
        code: 'INVALID_USER_ID',
        message: 'Invalid user ID format'
      }
    };
  }

  const user = await User.findById(targetUserId);
  if (!user) {
    return {
      error: {
        status: 404,
        code: 'USER_NOT_FOUND',
        message: 'User account not found'
      }
    };
  }

  if (user._id.equals(requestingAdmin._id)) {
    return {
      error: {
        status: 403,
        code: 'SELF_ACCOUNT_MODIFICATION_FORBIDDEN',
        message: 'Administrators cannot deactivate, modify, or delete their own account'
      }
    };
  }

  if (user.role === 'admin' || !['doctor', 'patient'].includes(user.role)) {
    return {
      error: {
        status: 403,
        code: 'ADMIN_ACCOUNT_PROTECTED',
        message: 'Administrator accounts cannot be deactivated or deleted'
      }
    };
  }

  return { user };
};

/**
 * Factory for admin account status transition controllers (deactivate, reactivate, soft delete, restore).
 */
const executeAccountTransition = (actionKey) => async (req, res, next) => {
  try {
    const config = ACCOUNT_TRANSITIONS[actionKey];
    const { user, error } = await resolveManagedUser(req.params.id, req.user);
    if (error) {
      return res.status(error.status).json({
        success: false,
        code: error.code,
        message: error.message
      });
    }

    const currentStatus = user.accountStatus || 'active';
    if (!config.allowedFrom.includes(currentStatus)) {
      const errInfo = config.invalidFromErrors[currentStatus] || {
        code: 'INVALID_ACCOUNT_STATUS_TRANSITION',
        message: `Cannot ${actionKey} an account with status '${currentStatus}'`
      };
      return res.status(400).json({
        success: false,
        code: errInfo.code,
        message: errInfo.message
      });
    }

    user.accountStatus = config.nextStatus;
    config.applyTimestamps(user);
    await user.save();

    auditLog(config.auditAction, req.user, {
      targetUserId: user._id,
      targetEmail: user.email,
      targetRole: user.role,
      previousStatus: currentStatus,
      newStatus: config.nextStatus
    });

    const sanitizedUser = user.toObject();
    delete sanitizedUser.password;

    return res.json({
      success: true,
      message: config.successMessage,
      data: sanitizedUser
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Deactivate a doctor or patient account
// @route   PATCH /api/admin/users/:id/deactivate
// @access  Private/Admin
const deactivateUserAccount = executeAccountTransition('deactivate');

// @desc    Reactivate a deactivated doctor or patient account
// @route   PATCH /api/admin/users/:id/reactivate
// @access  Private/Admin
const reactivateUserAccount = executeAccountTransition('reactivate');

// @desc    Soft-delete a doctor or patient account (preserves all related records)
// @route   DELETE /api/admin/users/:id
// @access  Private/Admin
const softDeleteUserAccount = executeAccountTransition('delete');

// @desc    Restore a soft-deleted doctor or patient account
// @route   PATCH /api/admin/users/:id/restore
// @access  Private/Admin
const restoreUserAccount = executeAccountTransition('restore');

module.exports = {
  getAllUsers,
  getAllPatients,
  getAllDoctors,
  createDoctor,
  updateDoctorByAdmin,
  uploadDoctorImageByAdmin,
  getAllAppointments,
  getDashboardStats,
  getSystemReports,
  deactivateUserAccount,
  reactivateUserAccount,
  softDeleteUserAccount,
  restoreUserAccount
};
