const Specialization = require('../models/Specialization');
const { isValidObjectId, escapeRegex } = require('../utils/validators');

// @desc    Get all medical specializations
// @route   GET /api/specializations
// @access  Public
const getSpecializations = async (req, res, next) => {
  try {
    const specializations = await Specialization.find().sort({ name: 1 });
    res.json({
      success: true,
      count: specializations.length,
      data: specializations
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single specialization by ID
// @route   GET /api/specializations/:id
// @access  Public
const getSpecializationById = async (req, res, next) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        code: 'INVALID_SPECIALIZATION_ID',
        message: 'Invalid specialization ID'
      });
    }

    const specialization = await Specialization.findById(req.params.id);
    if (!specialization) {
      return res.status(404).json({
        success: false,
        code: 'SPECIALIZATION_NOT_FOUND',
        message: 'Specialization not found'
      });
    }
    res.json({
      success: true,
      data: specialization
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create specialization
// @route   POST /api/specializations
// @access  Private/Admin
const createSpecialization = async (req, res, next) => {
  try {
    const { name, description } = req.body;

    if (!name || typeof name !== 'string' || name.trim() === '') {
      return res.status(400).json({
        success: false,
        code: 'MISSING_NAME',
        message: 'Specialization name is required'
      });
    }

    const trimmedName = name.trim();
    const safeRegex = new RegExp(`^${escapeRegex(trimmedName)}$`, 'i');
    const exists = await Specialization.findOne({ name: safeRegex });

    if (exists) {
      return res.status(400).json({
        success: false,
        code: 'SPECIALIZATION_EXISTS',
        message: 'Specialization with this name already exists'
      });
    }

    const specialization = await Specialization.create({
      name: trimmedName,
      description: description ? String(description).trim() : ''
    });

    res.status(201).json({
      success: true,
      message: 'Specialization created successfully',
      data: specialization
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update specialization
// @route   PUT /api/specializations/:id
// @access  Private/Admin
const updateSpecialization = async (req, res, next) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        code: 'INVALID_SPECIALIZATION_ID',
        message: 'Invalid specialization ID'
      });
    }

    const { name, description } = req.body;
    const specialization = await Specialization.findById(req.params.id);

    if (!specialization) {
      return res.status(404).json({
        success: false,
        code: 'SPECIALIZATION_NOT_FOUND',
        message: 'Specialization not found'
      });
    }

    if (name && typeof name === 'string' && name.trim() !== '') {
      const trimmedName = name.trim();
      const safeRegex = new RegExp(`^${escapeRegex(trimmedName)}$`, 'i');
      const duplicate = await Specialization.findOne({
        _id: { $ne: specialization._id },
        name: safeRegex
      });
      if (duplicate) {
        return res.status(400).json({
          success: false,
          code: 'SPECIALIZATION_EXISTS',
          message: 'Another specialization with this name already exists'
        });
      }
      specialization.name = trimmedName;
    }

    if (description !== undefined) {
      specialization.description = String(description).trim();
    }

    await specialization.save();
    res.json({
      success: true,
      message: 'Specialization updated successfully',
      data: specialization
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete specialization
// @route   DELETE /api/specializations/:id
// @access  Private/Admin
const deleteSpecialization = async (req, res, next) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        code: 'INVALID_SPECIALIZATION_ID',
        message: 'Invalid specialization ID'
      });
    }

    const specialization = await Specialization.findById(req.params.id);

    if (!specialization) {
      return res.status(404).json({
        success: false,
        code: 'SPECIALIZATION_NOT_FOUND',
        message: 'Specialization not found'
      });
    }

    await specialization.deleteOne();
    res.json({
      success: true,
      message: 'Specialization deleted successfully'
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getSpecializations,
  getSpecializationById,
  createSpecialization,
  updateSpecialization,
  deleteSpecialization
};
