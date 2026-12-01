const express = require('express');
const ownerController = require('../controllers/ownerController');
const { authenticate, authorizeRoles } = require('../middleware/authMiddleware');
const validateRequest = require('../middleware/validateMiddleware');
const { sortQueryRules } = require('../utils/validators');

const router = express.Router();

router.use(authenticate, authorizeRoles('STORE_OWNER'));

router.get('/dashboard', sortQueryRules, validateRequest, ownerController.getOwnerDashboard);

module.exports = router;
