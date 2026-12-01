const { validationResult } = require('express-validator');

function validateRequest(req, res, next) {
  const result = validationResult(req);
  if (result.isEmpty()) {
    return next();
  }

  const errors = {};
  for (const err of result.array({ onlyFirstError: true })) {
    if (err.path && !errors[err.path]) {
      errors[err.path] = err.msg;
    }
  }

  return res.status(400).json({
    message: Object.values(errors)[0] || 'Validation failed',
    errors,
  });
}

module.exports = validateRequest;
