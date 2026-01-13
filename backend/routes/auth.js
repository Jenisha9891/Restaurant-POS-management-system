const express = require('express');
const router = express.Router();
const { body, validationResult } = require('express-validator');
const authController = require('../controllers/authController');


router.post(
  '/send-otp',
  [
    body('name').trim().notEmpty().withMessage('Name is required'),
    body('email').isEmail().withMessage('Please enter a valid email'),
    body('password')
      .isLength({ min: 6 })
      .withMessage('Password must be at least 6 characters long')
  ],
  authController.sendOTP
);


router.post(
  '/verify-otp',
  [
    body('email').isEmail().withMessage('Please enter a valid email'),
    body('otp').notEmpty().withMessage('OTP is required')
  ],
  authController.verifyOTP
);

// @route   POST /api/auth/resend-otp
// @desc    Resend OTP to email
// @access  Public
router.post(
  '/resend-otp',
  [
    body('email').isEmail().withMessage('Please enter a valid email')
  ],
  authController.resendOTP
);

// @route   POST /api/auth/login
// @desc    Login user
// @access  Public
router.post(
  '/login',
  [
    body('email').isEmail().withMessage('Please enter a valid email'),
    body('password').notEmpty().withMessage('Password is required')
  ],
  authController.login
);

module.exports = router;