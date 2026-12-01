const { query } = require('../config/db');
const AppError = require('../utils/AppError');
const { buildOrderByClause } = require('../utils/validators');

const STORE_SORT_COLUMNS = {
  name: 's.name',
  address: 's.address',
  overallRating: 'overallRating',
  userRating: 'userRating',
};

async function listStores(req, res, next) {
  try {
    const userId = req.user.id;
    const { name, address, search, sortBy, sortOrder } = req.query;

    const conditions = [];
    const params = [userId];

    if (search && search.trim()) {
      const term = `%${search.trim()}%`;
      conditions.push('(s.name LIKE ? OR s.address LIKE ?)');
      params.push(term, term);
    }
    if (name && name.trim()) {
      conditions.push('s.name LIKE ?');
      params.push(`%${name.trim()}%`);
    }
    if (address && address.trim()) {
      conditions.push('s.address LIKE ?');
      params.push(`%${address.trim()}%`);
    }

    const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const orderBy = buildOrderByClause(sortBy, sortOrder, STORE_SORT_COLUMNS, 's.name ASC');

    const rows = await query(
      `SELECT
        s.id,
        s.name,
        s.address,
        CAST(COALESCE(ROUND(AVG(all_r.rating), 2), 0) AS DOUBLE) AS overallRating,
        COUNT(all_r.id) AS totalRatings,
        MAX(CASE WHEN all_r.user_id = ? THEN all_r.rating ELSE NULL END) AS userRating
      FROM stores s
      LEFT JOIN ratings all_r ON all_r.store_id = s.id
      ${whereClause}
      GROUP BY s.id, s.name, s.address
      ORDER BY ${orderBy}`,
      params
    );

    const stores = rows.map((row) => ({
      id: row.id,
      name: row.name,
      address: row.address,
      overallRating: Number(row.overallRating),
      totalRatings: Number(row.totalRatings),
      userRating: row.userRating !== null ? Number(row.userRating) : null,
    }));

    return res.json({ stores });
  } catch (err) {
    return next(err);
  }
}

async function upsertRating(req, res, next) {
  try {
    const userId = req.user.id;
    const storeId = Number(req.params.storeId);
    const { rating } = req.body;

    if (!Number.isInteger(storeId) || storeId <= 0) {
      return next(new AppError('Invalid store ID', 400));
    }

    const stores = await query('SELECT id FROM stores WHERE id = ? LIMIT 1', [storeId]);
    if (!stores.length) {
      return next(new AppError('Store not found', 404));
    }

    const existing = await query(
      'SELECT id FROM ratings WHERE user_id = ? AND store_id = ? LIMIT 1',
      [userId, storeId]
    );

    await query(
      `INSERT INTO ratings (user_id, store_id, rating)
       VALUES (?, ?, ?)
       ON DUPLICATE KEY UPDATE rating = VALUES(rating)`,
      [userId, storeId, rating]
    );

    const statsRows = await query(
      `SELECT
        CAST(COALESCE(ROUND(AVG(rating), 2), 0) AS DOUBLE) AS overallRating,
        COUNT(id) AS totalRatings
       FROM ratings
       WHERE store_id = ?`,
      [storeId]
    );

    return res.status(existing.length ? 200 : 201).json({
      message: existing.length ? 'Rating updated successfully' : 'Rating submitted successfully',
      storeId,
      userRating: Number(rating),
      overallRating: Number(statsRows[0].overallRating),
      totalRatings: Number(statsRows[0].totalRatings),
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  listStores,
  upsertRating,
};
