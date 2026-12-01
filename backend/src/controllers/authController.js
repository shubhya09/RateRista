const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { query } = require('../config/db');
const AppError = require('../utils/AppError');

function signToken(user) {
  const secret = process.env.JWT_SECRET || 'dev_fallback_secret_change_me';
  const expiresIn = process.env.JWT_EXPIRES_IN || '1d';
  return jwt.sign({ userId: user.id, role: user.role }, secret, { expiresIn });
}

async function signup(req, res, next) {
  try {
    const { name, email, address, password } = req.body;

    const existing = await query('SELECT id FROM users WHERE email = ? LIMIT 1', [email]);
    if (existing.length > 0) {
      return next(
        new AppError('Email is already registered', 409, {
          email: 'Email is already registered',
        })
      );
    }

    const passwordHash = await bcrypt.hash(password, 10);

    const result = await query(
      'INSERT INTO users (name, email, password_hash, address, role) VALUES (?, ?, ?, ?, ?)',
      [name, email, passwordHash, address, 'USER']
    );

    const user = {
      id: result.insertId,
      name,
      email,
      address,
      role: 'USER',
    };

    const token = signToken(user);

    return res.status(201).json({
      message: 'Registration successful',
      token,
      user,
    });
  } catch (err) {
    return next(err);
  }
}

async function login(req, res, next) {
  try {
    const { email, password } = req.body;

    const rows = await query(
      'SELECT id, name, email, address, role, password_hash FROM users WHERE email = ? LIMIT 1',
      [email]
    );

    if (!rows.length) {
      return next(new AppError('Invalid email or password', 401));
    }

    const record = rows[0];
    const isMatch = await bcrypt.compare(password, record.password_hash);
    if (!isMatch) {
      return next(new AppError('Invalid email or password', 401));
    }

    const user = {
      id: record.id,
      name: record.name,
      email: record.email,
      address: record.address,
      role: record.role,
    };

    const token = signToken(user);

    return res.json({
      message: 'Login successful',
      token,
      user,
    });
  } catch (err) {
    return next(err);
  }
}

async function getMe(req, res) {
  return res.json({ user: req.user });
}

async function updatePassword(req, res, next) {
  try {
    const { currentPassword, newPassword } = req.body;

    const rows = await query('SELECT password_hash FROM users WHERE id = ? LIMIT 1', [req.user.id]);
    if (!rows.length) {
      return next(new AppError('User not found', 404));
    }

    const isMatch = await bcrypt.compare(currentPassword, rows[0].password_hash);
    if (!isMatch) {
      return next(
        new AppError('Current password is incorrect', 400, {
          currentPassword: 'Current password is incorrect',
        })
      );
    }

    if (currentPassword === newPassword) {
      return next(
        new AppError('New password must be different from current password', 400, {
          newPassword: 'New password must be different from current password',
        })
      );
    }

    const newHash = await bcrypt.hash(newPassword, 10);
    await query('UPDATE users SET password_hash = ? WHERE id = ?', [newHash, req.user.id]);

    return res.json({ message: 'Password updated successfully' });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  signup,
  login,
  getMe,
  updatePassword,
};
