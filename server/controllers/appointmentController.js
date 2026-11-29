const Appointment = require('../models/Appointment');
const Patient = require('../models/Patient');
const Doctor = require('../models/Doctor');
const Availability = require('../models/Availability');
const { generateAppointmentReference } = require('../utils/referenceGenerator');
const { createNotification } = require('../services/notificationService');
const {
  isValidObjectId,
  isValidDateFormat,
  isValidTimeFormat,
  normalizeDate,
  normalizeTime,
  isPastDate
} = require('../utils/validators');

// @desc    Book a new appointment
// @route   POST /api/appointments
// @access  Private/Patient
const createAppointment = async (req, res, next) => {
  try {
    const patient = await Patient.findOne({ userId: req.user._id });
    if (!patient) {
      return res.status(404).json({
        success: false,
        code: 'PATIENT_NOT_FOUND',
        message: 'Patient profile not found'
      });
    }

    const { doctorId, date, time, reason } = req.body;

    if (!doctorId || !date || !time || !reason) {
      return res.status(400).json({
        success: false,
        code: 'MISSING_FIELDS',
        message: 'Please provide doctorId, date, time, and appointment reason'
      });
    }

    if (!isValidObjectId(doctorId)) {
      return res.status(400).json({
        success: false,
        code: 'INVALID_DOCTOR_ID',
        message: 'Invalid doctor ID format'
      });
    }

    const normalizedDate = normalizeDate(date);
    const normalizedTime = normalizeTime(time);

    if (!isValidDateFormat(normalizedDate)) {
      return res.status(400).json({
        success: false,
        code: 'INVALID_DATE_FORMAT',
        message: 'Date must be formatted as YYYY-MM-DD'
      });
    }

    if (!isValidTimeFormat(normalizedTime)) {
      return res.status(400).json({
        success: false,
        code: 'INVALID_TIME_FORMAT',
        message: 'Time must be formatted as HH:mm (24-hour)'
      });
    }

    if (isPastDate(normalizedDate)) {
      return res.status(400).json({
        success: false,
        code: 'PAST_DATE_NOT_ALLOWED',
        message: 'Cannot book appointments for past dates'
      });
    }

    // Verify doctor exists and account is active
    const doctor = await Doctor.findById(doctorId).populate('userId', 'name accountStatus');
    if (!doctor) {
      return res.status(404).json({
        success: false,
        code: 'DOCTOR_NOT_FOUND',
        message: 'Selected doctor does not exist'
      });
    }

    if ((doctor.userId?.accountStatus || 'active') !== 'active') {
      return res.status(400).json({
        success: false,
        code: 'DOCTOR_UNAVAILABLE',
        message: 'This doctor account is currently unavailable for appointments'
      });
    }

    // Validate doctor availability slot
    const slot = await Availability.findOne({
      doctorId,
      date: normalizedDate,
      $or: [
        { startTime: normalizedTime },
        { startTime: { $lte: normalizedTime }, endTime: { $gt: normalizedTime } }
      ],
      isAvailable: true
    });

    if (!slot) {
      return res.status(400).json({
        success: false,
        code: 'SLOT_NOT_AVAILABLE',
        message: 'The selected doctor has no available working slot for this date and time'
      });
    }

    // Preliminary check for active appointment in this slot
    const existingAppointment = await Appointment.findOne({
      doctorId,
      date: normalizedDate,
      time: { $gte: slot.startTime, $lt: slot.endTime },
      status: { $in: ['pending', 'confirmed'] }
    });

    if (existingAppointment) {
      return res.status(409).json({
        success: false,
        code: 'APPOINTMENT_SLOT_UNAVAILABLE',
        message: 'This doctor is already booked for the selected date and time slot'
      });
    }


    // Generate unique reference (e.g. MC-2026-000123)
    let reference = generateAppointmentReference();
    let isRefUnique = false;
    let attempts = 0;
    while (!isRefUnique && attempts < 5) {
      const refCheck = await Appointment.findOne({ appointmentReference: reference });
      if (!refCheck) {
        isRefUnique = true;
      } else {
        reference = generateAppointmentReference();
        attempts++;
      }
    }

    const appointment = await Appointment.create({
      appointmentReference: reference,
      patientId: patient._id,
      doctorId: doctor._id,
      date: normalizedDate,
      time: normalizedTime,
      reason: String(reason).trim(),
      status: 'pending'
    });


    // Notify doctor
    if (doctor.userId) {
      await createNotification(
        doctor.userId._id,
        'appointment_booked',
        `New appointment request received from ${req.user.name} for ${date} at ${time}. Ref: ${reference}`
      );
    }

    const populatedAppointment = await Appointment.findById(appointment._id)
      .populate({
        path: 'patientId',
        populate: { path: 'userId', select: 'name email phone' }
      })
      .populate({
        path: 'doctorId',
        populate: [
          { path: 'userId', select: 'name' },
          { path: 'specializationId', select: 'name' }
        ]
      });

    res.status(201).json({
      success: true,
      message: 'Appointment booked successfully',
      data: populatedAppointment
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        code: 'APPOINTMENT_SLOT_UNAVAILABLE',
        message: 'This doctor is already booked for the selected date and time slot'
      });
    }
    next(error);
  }
};

// @desc    Get user's appointments (Patient, Doctor, or Admin)
// @route   GET /api/appointments/my
// @access  Private
const getMyAppointments = async (req, res, next) => {
  try {
    let query = {};

    if (req.user.role === 'patient') {
      const patient = await Patient.findOne({ userId: req.user._id });
      if (!patient) {
        return res.json({ success: true, count: 0, data: [] });
      }
      query.patientId = patient._id;
    } else if (req.user.role === 'doctor') {
      const doctor = await Doctor.findOne({ userId: req.user._id });
      if (!doctor) {
        return res.json({ success: true, count: 0, data: [] });
      }
      query.doctorId = doctor._id;
    }
    // Admin role receives all appointments without filter constraint

    const { status } = req.query;
    if (status) {
      const allowedStatuses = ['pending', 'confirmed', 'rejected', 'cancelled', 'completed'];
      if (allowedStatuses.includes(status)) {
        query.status = status;
      }
    }

    const appointments = await Appointment.find(query)
      .populate({
        path: 'patientId',
        populate: { path: 'userId', select: 'name email phone' }
      })
      .populate({
        path: 'doctorId',
        populate: [
          { path: 'userId', select: 'name' },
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

// @desc    Get single appointment by ID
// @route   GET /api/appointments/:id
// @access  Private (Owner Patient, Assigned Doctor, or Admin)
const getAppointmentById = async (req, res, next) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        code: 'INVALID_APPOINTMENT_ID',
        message: 'Invalid appointment ID format'
      });
    }

    const appointment = await Appointment.findById(req.params.id)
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
      });

    if (!appointment) {
      return res.status(404).json({
        success: false,
        code: 'APPOINTMENT_NOT_FOUND',
        message: 'Appointment not found'
      });
    }

    // Ownership Authorization
    let isAuthorized = false;

    if (req.user.role === 'admin') {
      isAuthorized = true;
    } else if (req.user.role === 'patient') {
      const patient = await Patient.findOne({ userId: req.user._id });
      if (patient && appointment.patientId && appointment.patientId._id.equals(patient._id)) {
        isAuthorized = true;
      }
    } else if (req.user.role === 'doctor') {
      const doctor = await Doctor.findOne({ userId: req.user._id });
      if (doctor && appointment.doctorId && appointment.doctorId._id.equals(doctor._id)) {
        isAuthorized = true;
      }
    }

    if (!isAuthorized) {
      return res.status(403).json({
        success: false,
        code: 'UNAUTHORIZED_APPOINTMENT_ACCESS',
        message: 'You are not authorized to access this appointment record'
      });
    }

    // Sanitize response: Do not leak doctor personal email/phone to patients
    const responseData = appointment.toObject();
    if (req.user.role === 'patient' && responseData.doctorId && responseData.doctorId.userId) {
      delete responseData.doctorId.userId.email;
      delete responseData.doctorId.userId.phone;
    }

    res.json({
      success: true,
      data: responseData
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update appointment status (confirm, reject, cancel, complete)
// @route   PATCH /api/appointments/:id/status
// @access  Private
const updateAppointmentStatus = async (req, res, next) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        code: 'INVALID_APPOINTMENT_ID',
        message: 'Invalid appointment ID format'
      });
    }

    const { status, adminOverride } = req.body;
    const allowedStatuses = ['pending', 'confirmed', 'rejected', 'cancelled', 'completed'];

    if (!status || !allowedStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        code: 'INVALID_STATUS',
        message: `Status must be one of: ${allowedStatuses.join(', ')}`
      });
    }

    const appointment = await Appointment.findById(req.params.id)
      .populate({
        path: 'patientId',
        populate: { path: 'userId', select: 'name' }
      })
      .populate({
        path: 'doctorId',
        populate: { path: 'userId', select: 'name' }
      });

    if (!appointment) {
      return res.status(404).json({
        success: false,
        code: 'APPOINTMENT_NOT_FOUND',
        message: 'Appointment not found'
      });
    }

    const currentStatus = appointment.status;

    // Role-specific ownership and transition validation:
    if (req.user.role === 'patient') {
      const patient = await Patient.findOne({ userId: req.user._id });
      if (!patient || !appointment.patientId._id.equals(patient._id)) {
        return res.status(403).json({
          success: false,
          code: 'UNAUTHORIZED_APPOINTMENT_ACTION',
          message: 'You can only manage your own appointments'
        });
      }

      if (status !== 'cancelled') {
        return res.status(403).json({
          success: false,
          code: 'PATIENT_STATUS_RESTRICTED',
          message: 'Patients are only permitted to cancel appointments'
        });
      }

      // Patients can only cancel pending or confirmed appointments
      if (['completed', 'cancelled', 'rejected'].includes(currentStatus)) {
        return res.status(400).json({
          success: false,
          code: 'APPOINTMENT_CANNOT_BE_CANCELLED',
          message: `Cannot cancel an appointment that is already ${currentStatus}`
        });
      }
    } else if (req.user.role === 'doctor') {
      const doctor = await Doctor.findOne({ userId: req.user._id });
      if (!doctor || !appointment.doctorId._id.equals(doctor._id)) {
        return res.status(403).json({
          success: false,
          code: 'UNAUTHORIZED_APPOINTMENT_ACTION',
          message: 'Doctors can only update appointments assigned to their own profile'
        });
      }

      // Doctor state machine transitions
      const allowedTransitions = {
        pending: ['confirmed', 'rejected', 'cancelled'],
        confirmed: ['completed', 'cancelled'],
        rejected: [],
        cancelled: [],
        completed: []
      };

      if (!allowedTransitions[currentStatus].includes(status)) {
        return res.status(400).json({
          success: false,
          code: 'INVALID_STATUS_TRANSITION',
          message: `Cannot transition appointment from '${currentStatus}' to '${status}'`
        });
      }
    } else if (req.user.role === 'admin') {
      // Admins cannot change terminal states unless explicit adminOverride flag is supplied
      if (['completed', 'cancelled', 'rejected'].includes(currentStatus) && !adminOverride) {
        return res.status(400).json({
          success: false,
          code: 'TERMINAL_STATUS_OVERRIDE_REQUIRED',
          message: `Appointment is already '${currentStatus}'. Administrative override confirmation required.`
        });
      }
    } else {
      return res.status(403).json({
        success: false,
        code: 'FORBIDDEN',
        message: 'Not authorized'
      });
    }

    appointment.status = status;
    await appointment.save();

    // Trigger Notifications after successful save
    const doctorName = appointment.doctorId?.userId?.name || 'Doctor';
    const patientName = appointment.patientId?.userId?.name || 'Patient';
    const ref = appointment.appointmentReference;

    if (status === 'confirmed' && appointment.patientId?.userId?._id) {
      await createNotification(
        appointment.patientId.userId._id,
        'appointment_confirmed',
        `Your appointment (Ref: ${ref}) with Dr. ${doctorName} on ${appointment.date} at ${appointment.time} has been confirmed.`
      );
    } else if (status === 'rejected' && appointment.patientId?.userId?._id) {
      await createNotification(
        appointment.patientId.userId._id,
        'appointment_rejected',
        `Your appointment request (Ref: ${ref}) with Dr. ${doctorName} was rejected.`
      );
    } else if (status === 'cancelled') {
      const recipient =
        req.user.role === 'patient'
          ? appointment.doctorId?.userId?._id
          : appointment.patientId?.userId?._id;

      const cancelledBy = req.user.role === 'patient' ? `Patient ${patientName}` : `Dr. ${doctorName}`;

      if (recipient) {
        await createNotification(
          recipient,
          'appointment_cancelled',
          `Appointment (Ref: ${ref}) scheduled for ${appointment.date} at ${appointment.time} was cancelled by ${cancelledBy}.`
        );
      }
    }

    const updated = await Appointment.findById(appointment._id)
      .populate({
        path: 'patientId',
        populate: { path: 'userId', select: 'name email phone' }
      })
      .populate({
        path: 'doctorId',
        populate: [
          { path: 'userId', select: 'name' },
          { path: 'specializationId', select: 'name' }
        ]
      });

    res.json({
      success: true,
      message: `Appointment status updated to ${status}`,
      data: updated
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        code: 'APPOINTMENT_SLOT_UNAVAILABLE',
        message: 'This doctor already has an active appointment in this slot'
      });
    }
    next(error);
  }
};

// @desc    Reschedule an appointment
// @route   POST /api/appointments/:id/reschedule
// @access  Private (Owner Patient, Assigned Doctor, or Admin)
const rescheduleAppointment = async (req, res, next) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        code: 'INVALID_APPOINTMENT_ID',
        message: 'Invalid appointment ID format'
      });
    }

    const { date, time } = req.body;

    if (!date || !time) {
      return res.status(400).json({
        success: false,
        code: 'MISSING_FIELDS',
        message: 'Please specify new date and time'
      });
    }

    const normalizedDate = normalizeDate(date);
    const normalizedTime = normalizeTime(time);

    if (!isValidDateFormat(normalizedDate)) {
      return res.status(400).json({
        success: false,
        code: 'INVALID_DATE_FORMAT',
        message: 'Date must be formatted as YYYY-MM-DD'
      });
    }

    if (!isValidTimeFormat(normalizedTime)) {
      return res.status(400).json({
        success: false,
        code: 'INVALID_TIME_FORMAT',
        message: 'Time must be formatted as HH:mm (24-hour)'
      });
    }

    if (isPastDate(normalizedDate)) {
      return res.status(400).json({
        success: false,
        code: 'PAST_DATE_NOT_ALLOWED',
        message: 'Cannot reschedule appointments into past dates'
      });
    }

    const appointment = await Appointment.findById(req.params.id)
      .populate({
        path: 'patientId',
        populate: { path: 'userId', select: 'name' }
      })
      .populate({
        path: 'doctorId',
        populate: { path: 'userId', select: 'name accountStatus' }
      });

    if (!appointment) {
      return res.status(404).json({
        success: false,
        code: 'APPOINTMENT_NOT_FOUND',
        message: 'Appointment not found'
      });
    }

    // Ownership check
    let isAuthorized = false;
    if (req.user.role === 'admin') {
      isAuthorized = true;
    } else if (req.user.role === 'patient') {
      const patient = await Patient.findOne({ userId: req.user._id });
      if (patient && appointment.patientId._id.equals(patient._id)) {
        isAuthorized = true;
      }
    } else if (req.user.role === 'doctor') {
      const doctor = await Doctor.findOne({ userId: req.user._id });
      if (doctor && appointment.doctorId._id.equals(doctor._id)) {
        isAuthorized = true;
      }
    }

    if (!isAuthorized) {
      return res.status(403).json({
        success: false,
        code: 'UNAUTHORIZED_RESCHEDULE',
        message: 'You are not authorized to reschedule this appointment'
      });
    }

    if ((appointment.doctorId?.userId?.accountStatus || 'active') !== 'active') {
      return res.status(400).json({
        success: false,
        code: 'DOCTOR_UNAVAILABLE',
        message: 'This doctor account is currently unavailable for rescheduling'
      });
    }

    // Only pending or confirmed appointments can be rescheduled
    if (!['pending', 'confirmed'].includes(appointment.status)) {
      return res.status(400).json({
        success: false,
        code: 'CANNOT_RESCHEDULE_TERMINAL_APPOINTMENT',
        message: `Cannot reschedule an appointment that is already ${appointment.status}`
      });
    }

    // Validate that the doctor actually has an available slot on the requested date and time
    const slot = await Availability.findOne({
      doctorId: appointment.doctorId._id,
      date: normalizedDate,
      $or: [
        { startTime: normalizedTime },
        { startTime: { $lte: normalizedTime }, endTime: { $gt: normalizedTime } }
      ],
      isAvailable: true
    });

    if (!slot) {
      return res.status(400).json({
        success: false,
        code: 'SLOT_NOT_AVAILABLE',
        message: 'The doctor does not have an available slot at the requested date and time'
      });
    }

    // Check if another active appointment already exists in that slot
    const existing = await Appointment.findOne({
      _id: { $ne: appointment._id },
      doctorId: appointment.doctorId._id,
      date: normalizedDate,
      time: { $gte: slot.startTime, $lt: slot.endTime },
      status: { $in: ['pending', 'confirmed'] }
    });

    if (existing) {
      return res.status(409).json({
        success: false,
        code: 'APPOINTMENT_SLOT_UNAVAILABLE',
        message: 'The requested slot is already booked for another appointment'
      });
    }

    const oldDate = appointment.date;
    const oldTime = appointment.time;

    appointment.date = normalizedDate;
    appointment.time = normalizedTime;
    appointment.status = 'pending'; // Reset to pending for doctor review
    await appointment.save();


    // Send notifications to recipient
    const recipient =
      req.user.role === 'patient'
        ? appointment.doctorId?.userId?._id
        : appointment.patientId?.userId?._id;

    if (recipient) {
      await createNotification(
        recipient,
        'appointment_rescheduled',
        `Appointment (Ref: ${appointment.appointmentReference}) has been rescheduled from ${oldDate} ${oldTime} to ${date} ${time}.`
      );
    }

    const updated = await Appointment.findById(appointment._id)
      .populate({
        path: 'patientId',
        populate: { path: 'userId', select: 'name email phone' }
      })
      .populate({
        path: 'doctorId',
        populate: [
          { path: 'userId', select: 'name' },
          { path: 'specializationId', select: 'name' }
        ]
      });

    res.json({
      success: true,
      message: 'Appointment rescheduled successfully',
      data: updated
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        code: 'APPOINTMENT_SLOT_UNAVAILABLE',
        message: 'This doctor is already booked for the selected date and time slot'
      });
    }
    next(error);
  }
};

module.exports = {
  createAppointment,
  getMyAppointments,
  getAppointmentById,
  updateAppointmentStatus,
  rescheduleAppointment
};
