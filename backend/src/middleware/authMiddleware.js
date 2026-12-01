const jwt = require('jsonwebtoken');
const { query } = require('../config/db');
const AppError = require('../utils/AppError');

async function authenticate(req, res, next) {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return next(new AppError('Authentication required', 401));
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      return next(new AppError('Authentication required', 401));
    }

    const secret = process.env.JWT_SECRET || 'dev_fallback_secret_change_me';
    const decoded = jwt.verify(token, secret);

    const rows = await query(
      'SELECT id, name, email, address, role FROM users WHERE id = ? LIMIT 1',
      [decoded.userId]
    );

    if (!rows.length) {
      return next(new AppError('User account no longer exists', 401));
    }

    req.user = rows[0];
    return next();
  } catch (err) {
    if (err.name === 'TokenExpiredError' || err.name === 'JsonWebTokenError') {
      return next(new AppError('Invalid or expired session token', 401));
    }
    return next(err);
  }
}

function authorizeRoles(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return next(new AppError('Authentication required', 401));
    }
    if (!allowedRoles.includes(req.user.role)) {
      return next(new AppError('You do not have permission to perform this action', 403));
    }
    return next();
  };
}

module.exports = {
  authenticate,
  authorizeRoles,
};
