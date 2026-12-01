const express = require('express');
const adminController = require('../controllers/adminController');
const { authenticate, authorizeRoles } = require('../middleware/authMiddleware');
const validateRequest = require('../middleware/validateMiddleware');
const {
  nameRule,
  emailRule,
  addressRule,
  passwordRule,
  roleRule,
  sortQueryRules,
} = require('../utils/validators');

const router = express.Router();

router.use(authenticate, authorizeRoles('ADMIN'));

router.get('/dashboard', adminController.getDashboardStats);

router.get('/users', sortQueryRules, validateRequest, adminController.listUsers);

router.get('/users/:id', adminController.getUserDetails);

router.post(
  '/users',
  [
    nameRule('name'),
    emailRule('email'),
    passwordRule('password'),
    addressRule('address'),
    roleRule('role'),
  ],
  validateRequest,
  adminController.createUser
);

router.get('/stores', sortQueryRules, validateRequest, adminController.listStores);

router.post(
  '/stores',
  [
    nameRule('name', 'Store Name'),
    emailRule('email', 'Store Email'),
    addressRule('address', 'Store Address'),
    nameRule('ownerName', 'Store Owner Name'),
    emailRule('ownerEmail', 'Store Owner Email'),
    passwordRule('ownerPassword', 'Store Owner Password'),
    addressRule('ownerAddress', 'Store Owner Address').optional({ values: 'falsy' }),
  ],
  validateRequest,
  adminController.createStore
);

module.exports = router;
