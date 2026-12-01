const express = require('express');
const { body } = require('express-validator');
const authController = require('../controllers/authController');
const { authenticate } = require('../middleware/authMiddleware');
const validateRequest = require('../middleware/validateMiddleware');
const { nameRule, emailRule, addressRule, passwordRule } = require('../utils/validators');

const router = express.Router();

router.post(
  '/signup',
  [nameRule('name'), emailRule('email'), addressRule('address'), passwordRule('password')],
  validateRequest,
  authController.signup
);

router.post(
  '/login',
  [
    emailRule('email'),
    body('password').isString().notEmpty().withMessage('Password is required'),
  ],
  validateRequest,
  authController.login
);

router.get('/me', authenticate, authController.getMe);

router.put(
  '/password',
  authenticate,
  [
    body('currentPassword').isString().notEmpty().withMessage('Current password is required'),
    passwordRule('newPassword', 'New password'),
  ],
  validateRequest,
  authController.updatePassword
);

module.exports = router;
