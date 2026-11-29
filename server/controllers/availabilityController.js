const Availability = require('../models/Availability');
const Doctor = require('../models/Doctor');
const { getDoctorAvailabilitySlots } = require('../utils/slotAvailability');
const {
  isValidObjectId,
  isValidDateFormat,
  isValidTimeFormat,
  normalizeDate,
  normalizeTime,
  isPastDate
} = require('../utils/validators');

// Helper to check time overlap (times in HH:mm string format)
const isTimeOverlapping = (start1, end1, start2, end2) => {
  return start1 < end2 && start2 < end1;
};

// @desc    Create new availability slot
// @route   POST /api/availability
// @access  Private/Doctor
const createAvailability = async (req, res, next) => {
  try {
    const doctor = await Doctor.findOne({ userId: req.user._id });
    if (!doctor) {
      return res.status(404).json({
        success: false,
        code: 'DOCTOR_NOT_FOUND',
        message: 'Doctor profile not found'
      });
    }

    const { date, startTime, endTime } = req.body;

    if (!date || !startTime || !endTime) {
      return res.status(400).json({
        success: false,
        code: 'MISSING_FIELDS',
        message: 'Please provide date, startTime, and endTime'
      });
    }

    const normalizedDate = normalizeDate(date);
    const normalizedStart = normalizeTime(startTime);
    const normalizedEnd = normalizeTime(endTime);

    if (!isValidDateFormat(normalizedDate)) {
      return res.status(400).json({
        success: false,
        code: 'INVALID_DATE_FORMAT',
        message: 'Date must be formatted as YYYY-MM-DD'
      });
    }

    if (!isValidTimeFormat(normalizedStart) || !isValidTimeFormat(normalizedEnd)) {
      return res.status(400).json({
        success: false,
        code: 'INVALID_TIME_FORMAT',
        message: 'Start time and end time must be formatted as HH:mm (24-hour)'
      });
    }

    if (normalizedStart >= normalizedEnd) {
      return res.status(400).json({
        success: false,
        code: 'INVALID_TIME_RANGE',
        message: 'Start time must be earlier than end time'
      });
    }

    if (isPastDate(normalizedDate)) {
      return res.status(400).json({
        success: false,
        code: 'PAST_DATE_NOT_ALLOWED',
        message: 'Cannot create availability slots for past dates'
      });
    }

    // Check for overlapping slots for the same doctor on the same date
    const existingSlots = await Availability.find({
      doctorId: doctor._id,
      date: normalizedDate
    });

    const hasOverlap = existingSlots.some((slot) =>
      isTimeOverlapping(normalizedStart, normalizedEnd, slot.startTime, slot.endTime)
    );

    if (hasOverlap) {
      return res.status(400).json({
        success: false,
        code: 'OVERLAPPING_AVAILABILITY_SLOT',
        message: 'This time slot overlaps with an existing availability slot'
      });
    }

    const availability = await Availability.create({
      doctorId: doctor._id,
      date: normalizedDate,
      startTime: normalizedStart,
      endTime: normalizedEnd,
      isAvailable: true
    });


    res.status(201).json({
      success: true,
      message: 'Availability slot created successfully',
      data: availability
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({
        success: false,
        code: 'DUPLICATE_SLOT',
        message: 'A slot for this date and time already exists'
      });
    }
    next(error);
  }
};

// @desc    Get availability slots for a doctor
// @route   GET /api/availability/:doctorId
// @access  Public
const getAvailabilityByDoctor = async (req, res, next) => {
  try {
    if (!isValidObjectId(req.params.doctorId)) {
      return res.status(400).json({
        success: false,
        code: 'INVALID_DOCTOR_ID',
        message: 'Invalid doctor ID format'
      });
    }

    const { date, availableOnly } = req.query;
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

    const slots = await getDoctorAvailabilitySlots(req.params.doctorId, {
      date: normalizedDate,
      onlyAvailable: availableOnly === 'true'
    });

    res.set('Cache-Control', 'no-store');
    res.json({
      success: true,
      count: slots.length,
      data: slots
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update availability slot
// @route   PUT /api/availability/:id
// @access  Private/Doctor
const updateAvailability = async (req, res, next) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        code: 'INVALID_SLOT_ID',
        message: 'Invalid slot ID format'
      });
    }

    const doctor = await Doctor.findOne({ userId: req.user._id });
    if (!doctor) {
      return res.status(404).json({
        success: false,
        code: 'DOCTOR_NOT_FOUND',
        message: 'Doctor profile not found'
      });
    }

    const slot = await Availability.findById(req.params.id);

    if (!slot) {
      return res.status(404).json({
        success: false,
        code: 'SLOT_NOT_FOUND',
        message: 'Availability slot not found'
      });
    }

    if (slot.doctorId.toString() !== doctor._id.toString()) {
      return res.status(403).json({
        success: false,
        code: 'UNAUTHORIZED_SLOT_UPDATE',
        message: 'Not authorized to modify this slot'
      });
    }

    const { isAvailable, startTime, endTime } = req.body;

    const normalizedStartTime = startTime ? normalizeTime(startTime) : undefined;
    const normalizedEndTime = endTime ? normalizeTime(endTime) : undefined;

    const newStart = normalizedStartTime || slot.startTime;
    const newEnd = normalizedEndTime || slot.endTime;

    if (normalizedStartTime && !isValidTimeFormat(normalizedStartTime)) {
      return res.status(400).json({
        success: false,
        code: 'INVALID_TIME_FORMAT',
        message: 'Start time must be formatted as HH:mm'
      });
    }

    if (normalizedEndTime && !isValidTimeFormat(normalizedEndTime)) {
      return res.status(400).json({
        success: false,
        code: 'INVALID_TIME_FORMAT',
        message: 'End time must be formatted as HH:mm'
      });
    }

    if (newStart >= newEnd) {
      return res.status(400).json({
        success: false,
        code: 'INVALID_TIME_RANGE',
        message: 'Start time must be earlier than end time'
      });
    }

    // Check overlap with other slots if times were modified
    if (normalizedStartTime || normalizedEndTime) {
      const otherSlots = await Availability.find({
        _id: { $ne: slot._id },
        doctorId: doctor._id,
        date: slot.date
      });

      const hasOverlap = otherSlots.some((s) =>
        isTimeOverlapping(newStart, newEnd, s.startTime, s.endTime)
      );

      if (hasOverlap) {
        return res.status(400).json({
          success: false,
          code: 'OVERLAPPING_AVAILABILITY_SLOT',
          message: 'This updated time range overlaps with another existing slot'
        });
      }
    }

    if (isAvailable !== undefined) slot.isAvailable = Boolean(isAvailable);
    if (normalizedStartTime) slot.startTime = normalizedStartTime;
    if (normalizedEndTime) slot.endTime = normalizedEndTime;

    await slot.save();


    res.json({
      success: true,
      message: 'Availability slot updated successfully',
      data: slot
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({
        success: false,
        code: 'DUPLICATE_SLOT',
        message: 'A slot for this date and time already exists'
      });
    }
    next(error);
  }
};

// @desc    Delete availability slot
// @route   DELETE /api/availability/:id
// @access  Private/Doctor
const deleteAvailability = async (req, res, next) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        code: 'INVALID_SLOT_ID',
        message: 'Invalid slot ID format'
      });
    }

    const doctor = await Doctor.findOne({ userId: req.user._id });
    if (!doctor) {
      return res.status(404).json({
        success: false,
        code: 'DOCTOR_NOT_FOUND',
        message: 'Doctor profile not found'
      });
    }

    const slot = await Availability.findById(req.params.id);

    if (!slot) {
      return res.status(404).json({
        success: false,
        code: 'SLOT_NOT_FOUND',
        message: 'Availability slot not found'
      });
    }

    if (slot.doctorId.toString() !== doctor._id.toString()) {
      return res.status(403).json({
        success: false,
        code: 'UNAUTHORIZED_SLOT_DELETE',
        message: 'Not authorized to delete this slot'
      });
    }

    await slot.deleteOne();

    res.json({
      success: true,
      message: 'Availability slot deleted successfully'
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createAvailability,
  getAvailabilityByDoctor,
  updateAvailability,
  deleteAvailability
};
