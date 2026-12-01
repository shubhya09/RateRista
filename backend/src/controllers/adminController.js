const bcrypt = require('bcryptjs');
const { pool, query } = require('../config/db');
const AppError = require('../utils/AppError');
const { buildOrderByClause } = require('../utils/validators');

const USER_SORT_COLUMNS = {
  name: 'u.name',
  email: 'u.email',
  address: 'u.address',
  role: 'u.role',
  rating: 'averageRating',
};

const STORE_SORT_COLUMNS = {
  name: 's.name',
  email: 's.email',
  address: 's.address',
  rating: 'rating',
};

async function getDashboardStats(req, res, next) {
  try {
    const [userRows, storeRows, ratingRows] = await Promise.all([
      query('SELECT COUNT(*) AS total FROM users'),
      query('SELECT COUNT(*) AS total FROM stores'),
      query('SELECT COUNT(*) AS total FROM ratings'),
    ]);

    return res.json({
      totalUsers: Number(userRows[0].total),
      totalStores: Number(storeRows[0].total),
      totalRatings: Number(ratingRows[0].total),
    });
  } catch (err) {
    return next(err);
  }
}

async function listUsers(req, res, next) {
  try {
    const { name, email, address, role, sortBy, sortOrder } = req.query;

    const conditions = [];
    const params = [];

    if (name && name.trim()) {
      conditions.push('u.name LIKE ?');
      params.push(`%${name.trim()}%`);
    }
    if (email && email.trim()) {
      conditions.push('u.email LIKE ?');
      params.push(`%${email.trim()}%`);
    }
    if (address && address.trim()) {
      conditions.push('u.address LIKE ?');
      params.push(`%${address.trim()}%`);
    }
    if (role && role.trim()) {
      conditions.push('u.role = ?');
      params.push(role.trim().toUpperCase());
    }

    const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const orderBy = buildOrderByClause(sortBy, sortOrder, USER_SORT_COLUMNS, 'u.created_at DESC');

    const rows = await query(
      `SELECT
        u.id,
        u.name,
        u.email,
        u.address,
        u.role,
        u.created_at AS createdAt,
        s.id AS storeId,
        s.name AS storeName,
        CAST(COALESCE(ROUND(AVG(r.rating), 2), 0) AS DOUBLE) AS averageRating
      FROM users u
      LEFT JOIN stores s ON s.owner_id = u.id
      LEFT JOIN ratings r ON r.store_id = s.id
      ${whereClause}
      GROUP BY u.id, u.name, u.email, u.address, u.role, u.created_at, s.id, s.name
      ORDER BY ${orderBy}`,
      params
    );

    const users = rows.map((row) => ({
      id: row.id,
      name: row.name,
      email: row.email,
      address: row.address,
      role: row.role,
      createdAt: row.createdAt,
      storeId: row.storeId || null,
      storeName: row.storeName || null,
      rating: row.role === 'STORE_OWNER' ? Number(row.averageRating) : null,
    }));

    return res.json({ users });
  } catch (err) {
    return next(err);
  }
}

async function getUserDetails(req, res, next) {
  try {
    const userId = Number(req.params.id);
    if (!Number.isInteger(userId) || userId <= 0) {
      return next(new AppError('Invalid user ID', 400));
    }

    const rows = await query(
      `SELECT
        u.id,
        u.name,
        u.email,
        u.address,
        u.role,
        u.created_at AS createdAt,
        s.id AS storeId,
        s.name AS storeName,
        s.email AS storeEmail,
        s.address AS storeAddress,
        CAST(COALESCE(ROUND(AVG(r.rating), 2), 0) AS DOUBLE) AS averageRating,
        COUNT(r.id) AS totalRatings
      FROM users u
      LEFT JOIN stores s ON s.owner_id = u.id
      LEFT JOIN ratings r ON r.store_id = s.id
      WHERE u.id = ?
      GROUP BY u.id, u.name, u.email, u.address, u.role, u.created_at, s.id, s.name, s.email, s.address
      LIMIT 1`,
      [userId]
    );

    if (!rows.length) {
      return next(new AppError('User not found', 404));
    }

    const row = rows[0];
    const user = {
      id: row.id,
      name: row.name,
      email: row.email,
      address: row.address,
      role: row.role,
      createdAt: row.createdAt,
      rating: row.role === 'STORE_OWNER' ? Number(row.averageRating) : null,
      store:
        row.role === 'STORE_OWNER' && row.storeId
          ? {
              id: row.storeId,
              name: row.storeName,
              email: row.storeEmail,
              address: row.storeAddress,
              averageRating: Number(row.averageRating),
              totalRatings: Number(row.totalRatings),
            }
          : null,
    };

    return res.json({ user });
  } catch (err) {
    return next(err);
  }
}

async function createUser(req, res, next) {
  try {
    const { name, email, password, address, role } = req.body;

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
      [name, email, passwordHash, address, role]
    );

    return res.status(201).json({
      message: 'User created successfully',
      user: {
        id: result.insertId,
        name,
        email,
        address,
        role,
      },
    });
  } catch (err) {
    return next(err);
  }
}

async function listStores(req, res, next) {
  try {
    const { name, email, address, sortBy, sortOrder } = req.query;

    const conditions = [];
    const params = [];

    if (name && name.trim()) {
      conditions.push('s.name LIKE ?');
      params.push(`%${name.trim()}%`);
    }
    if (email && email.trim()) {
      conditions.push('s.email LIKE ?');
      params.push(`%${email.trim()}%`);
    }
    if (address && address.trim()) {
      conditions.push('s.address LIKE ?');
      params.push(`%${address.trim()}%`);
    }

    const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const orderBy = buildOrderByClause(sortBy, sortOrder, STORE_SORT_COLUMNS, 's.created_at DESC');

    const rows = await query(
      `SELECT
        s.id,
        s.name,
        s.email,
        s.address,
        s.owner_id AS ownerId,
        u.name AS ownerName,
        u.email AS ownerEmail,
        CAST(COALESCE(ROUND(AVG(r.rating), 2), 0) AS DOUBLE) AS rating,
        COUNT(r.id) AS totalRatings,
        s.created_at AS createdAt
      FROM stores s
      INNER JOIN users u ON u.id = s.owner_id
      LEFT JOIN ratings r ON r.store_id = s.id
      ${whereClause}
      GROUP BY s.id, s.name, s.email, s.address, s.owner_id, u.name, u.email, s.created_at
      ORDER BY ${orderBy}`,
      params
    );

    const stores = rows.map((row) => ({
      ...row,
      rating: Number(row.rating),
      totalRatings: Number(row.totalRatings),
    }));

    return res.json({ stores });
  } catch (err) {
    return next(err);
  }
}

async function createStore(req, res, next) {
  const connection = await pool.getConnection();
  try {
    const {
      name,
      email,
      address,
      ownerName,
      ownerEmail,
      ownerPassword,
      ownerAddress,
    } = req.body;

    await connection.beginTransaction();

    const [existingStore] = await connection.execute(
      'SELECT id FROM stores WHERE email = ? LIMIT 1',
      [email]
    );
    if (existingStore.length > 0) {
      await connection.rollback();
      return next(
        new AppError('Store email is already registered', 409, {
          email: 'Store email is already registered',
        })
      );
    }

    const [existingOwner] = await connection.execute(
      'SELECT id FROM users WHERE email = ? LIMIT 1',
      [ownerEmail]
    );
    if (existingOwner.length > 0) {
      await connection.rollback();
      return next(
        new AppError('Store owner email is already registered', 409, {
          ownerEmail: 'Store owner email is already registered',
        })
      );
    }

    const ownerPasswordHash = await bcrypt.hash(ownerPassword, 10);
    const resolvedOwnerAddress = ownerAddress && ownerAddress.trim() ? ownerAddress.trim() : address;

    const [ownerResult] = await connection.execute(
      'INSERT INTO users (name, email, password_hash, address, role) VALUES (?, ?, ?, ?, ?)',
      [ownerName, ownerEmail, ownerPasswordHash, resolvedOwnerAddress, 'STORE_OWNER']
    );

    const ownerId = ownerResult.insertId;

    const [storeResult] = await connection.execute(
      'INSERT INTO stores (name, email, address, owner_id) VALUES (?, ?, ?, ?)',
      [name, email, address, ownerId]
    );

    await connection.commit();

    return res.status(201).json({
      message: 'Store and Store Owner account created successfully',
      store: {
        id: storeResult.insertId,
        name,
        email,
        address,
        ownerId,
        ownerName,
        ownerEmail,
        rating: 0,
        totalRatings: 0,
      },
    });
  } catch (err) {
    try {
      await connection.rollback();
    } catch (_) {
      // Ignore rollback errors
    }
    return next(err);
  } finally {
    connection.release();
  }
}

module.exports = {
  getDashboardStats,
  listUsers,
  getUserDetails,
  createUser,
  listStores,
  createStore,
};
