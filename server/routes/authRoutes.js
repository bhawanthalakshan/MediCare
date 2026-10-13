const express = require('express');
const { body } = require('express-validator');
const router = express.Router();
const {
  registerUser,
  loginUser,
  logoutUser,
  getMe
} = require('../controllers/authController');
const { protect } = require('../middleware/authMiddleware');
const { validate } = require('../middleware/validationMiddleware');
const { authLimiter } = require('../middleware/rateLimitMiddleware');

router.post(
  '/register',
  authLimiter,
  [
    body('name', 'Name is required').trim().notEmpty().isLength({ min: 2, max: 100 }),
    body('email', 'Please provide a valid email address').trim().isEmail().normalizeEmail(),
    body('password')
      .isLength({ min: 8 })
      .withMessage('Password must be at least 8 characters long')
      .matches(/[a-z]/)
      .withMessage('Password must contain at least one lowercase letter')
      .matches(/[A-Z]/)
      .withMessage('Password must contain at least one uppercase letter')
      .matches(/\d/)
      .withMessage('Password must contain at least one number'),
    body('phone')
      .optional({ checkFalsy: true })
      .trim()
      .matches(/^[\+]?[0-9\s\-().]{7,20}$/)
      .withMessage('Please provide a valid phone number'),

    validate
  ],
  registerUser
);

router.post(
  '/login',
  authLimiter,
  [
    body('email', 'Please provide a valid email address').trim().isEmail().normalizeEmail(),
    body('password', 'Password is required').notEmpty(),
    validate
  ],
  loginUser
);

router.post('/logout', protect, logoutUser);
router.get('/me', protect, getMe);

module.exports = router;

