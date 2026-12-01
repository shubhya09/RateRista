
const express = require('express');
const { body } = require('express-validator');

const authController = require('../controllers/authController');
const { authenticate } = require('../middleware/authMiddleware');
const validateRequest = require('../middleware/validateMiddleware');

const {
  nameRule,
  emailRule,
  addressRule,
  passwordRule,
} = require('../utils/validators');

const router = express.Router();

// User signup
router.post(
  '/signup',
  [
    nameRule('name'),
    emailRule('email'),
    addressRule('address'),
    passwordRule('password'),
  ],
  validateRequest,
  authController.signup
);

// User login
router.post(
  '/login',
  [
    emailRule('email'),
    body('password')
      .isString()
      .notEmpty()
      .withMessage('Password is required'),
  ],
  validateRequest,
  authController.login
);

// Get logged-in user
router.get(
  '/me',
  authenticate,
  authController.getMe
);

// Update password
router.put(
  '/password',
  authenticate,
  [
    body('currentPassword')
      .isString()
      .notEmpty()
      .withMessage('Current password is required'),

    passwordRule('newPassword', 'New password'),
  ],
  validateRequest,
  authController.updatePassword
);

module.exports = router;
