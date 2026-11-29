const User = require('../models/User');
const Patient = require('../models/Patient');
const Doctor = require('../models/Doctor');
const generateToken = require('../utils/generateToken');
const { revokeToken } = require('../utils/tokenBlacklist');

const getCookieOptions = () => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
  path: '/',
  maxAge: 24 * 60 * 60 * 1000 // 24 hours
});


// @desc    Register a new patient
// @route   POST /api/auth/register
// @access  Public (Patient only)
const registerUser = async (req, res, next) => {
  try {
    const { name, email, password, phone, role } = req.body;

    // Public registration CANNOT create administrator or doctor accounts
    if (role && role !== 'patient') {
      return res.status(403).json({
        success: false,
        code: 'FORBIDDEN_REGISTRATION_ROLE',
        message: 'Public registration is restricted to patient accounts only. Doctor and administrator accounts must be created by an administrator.'
      });
    }

    const normalizedEmail = (email || '').toLowerCase().trim();

    const userExists = await User.findOne({ email: normalizedEmail });
    if (userExists) {
      return res.status(400).json({
        success: false,
        code: 'EMAIL_ALREADY_EXISTS',
        message: 'User with this email address already exists'
      });
    }

    // Role is strictly forced to 'patient'
    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password,
      phone: phone ? phone.trim() : '',
      role: 'patient'
    });

    // Create associated Patient profile
    await Patient.create({
      userId: user._id
    });

    const token = generateToken(user._id, user.role);

    res.cookie('medicare_token', token, getCookieOptions());

    res.status(201).json({
      success: true,
      message: 'Account created successfully',
      data: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        phone: user.phone,
        token
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Authenticate user & get token
// @route   POST /api/auth/login
// @access  Public
const loginUser = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        code: 'MISSING_CREDENTIALS',
        message: 'Please provide both email and password'
      });
    }

    const normalizedEmail = String(email).toLowerCase().trim();
    const user = await User.findOne({ email: normalizedEmail });

    // Constant-time-like check: Avoid disclosing whether the email exists
   if (!user || !(await user.matchPassword(password))) {
      return res.status(401).json({
        success: false,
        code: 'INVALID_CREDENTIALS',
        message: 'Invalid email or password'
      });
    }

    const accountStatus = user.accountStatus || 'active';
    if (accountStatus === 'deactivated') {
      return res.status(403).json({
        success: false,
        code: 'ACCOUNT_DEACTIVATED',
        message: 'Your account has been deactivated. Please contact an administrator.'
      });
    }
    if (accountStatus === 'deleted') {
      return res.status(403).json({
        success: false,
        code: 'ACCOUNT_DELETED',
        message: 'This account has been deleted and can no longer be accessed.'
      });
    }

    const token = generateToken(user._id, user.role);

    let profileData = null;
    if (user.role === 'patient') {
      profileData = await Patient.findOne({ userId: user._id });
    } else if (user.role === 'doctor') {
      profileData = await Doctor.findOne({ userId: user._id }).populate('specializationId');
    }

    res.cookie('medicare_token', token, getCookieOptions());

    return res.json({
      success: true,
      message: 'Login successful',
      data: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        phone: user.phone,
        accountStatus,
        profile: profileData,
        token
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Logout user / clear token and session
// @route   POST /api/auth/logout
// @access  Private
const logoutUser = async (req, res, next) => {
  try {
    if (req.token) {
      await revokeToken(req.token, 'logout');
    }

    const { maxAge, ...clearCookieOptions } = getCookieOptions();
    res.clearCookie('medicare_token', clearCookieOptions);


    res.json({
      success: true,
      message: 'Logged out successfully'
    });
  } catch (error) {
    next(error);
  }
};


// @desc    Get current logged-in user profile
// @route   GET /api/auth/me
// @access  Private
const getMe = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id).select('-password');
    if (!user) {
      return res.status(404).json({
        success: false,
        code: 'USER_NOT_FOUND',
        message: 'User profile not found'
      });
    }

    let profileData = null;
    if (user.role === 'patient') {
      profileData = await Patient.findOne({ userId: user._id });
    } else if (user.role === 'doctor') {
      profileData = await Doctor.findOne({ userId: user._id }).populate('specializationId');
    }

    res.json({
      success: true,
      data: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        phone: user.phone,
        accountStatus: user.accountStatus || 'active',
        profile: profileData
      }
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  registerUser,
  loginUser,
  logoutUser,
  getMe
};

