const express = require('express');
const storeController = require('../controllers/storeController');
const { authenticate, authorizeRoles } = require('../middleware/authMiddleware');
const validateRequest = require('../middleware/validateMiddleware');
const { ratingRule, sortQueryRules } = require('../utils/validators');

const router = express.Router();

router.use(authenticate, authorizeRoles('USER'));

router.get('/', sortQueryRules, validateRequest, storeController.listStores);

router.post(
  '/:storeId/rating',
  [ratingRule('rating')],
  validateRequest,
  storeController.upsertRating
);

router.put(
  '/:storeId/rating',
  [ratingRule('rating')],
  validateRequest,
  storeController.upsertRating
);

module.exports = router;
