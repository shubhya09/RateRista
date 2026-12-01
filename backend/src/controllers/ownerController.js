const { query } = require('../config/db');
const AppError = require('../utils/AppError');
const { buildOrderByClause } = require('../utils/validators');

const RATER_SORT_COLUMNS = {
  name: 'u.name',
  email: 'u.email',
  address: 'u.address',
  rating: 'r.rating',
  updatedAt: 'r.updated_at',
};

async function getOwnerDashboard(req, res, next) {
  try {
    const ownerId = req.user.id;
    const { sortBy, sortOrder, search } = req.query;

    const storeRows = await query(
      `SELECT
        s.id,
        s.name,
        s.email,
        s.address,
        CAST(COALESCE(ROUND(AVG(r.rating), 2), 0) AS DOUBLE) AS averageRating,
        COUNT(r.id) AS totalRatings
      FROM stores s
      LEFT JOIN ratings r ON r.store_id = s.id
      WHERE s.owner_id = ?
      GROUP BY s.id, s.name, s.email, s.address
      LIMIT 1`,
      [ownerId]
    );

    if (!storeRows.length) {
      return next(new AppError('No store is currently assigned to your account', 404));
    }

    const store = {
      id: storeRows[0].id,
      name: storeRows[0].name,
      email: storeRows[0].email,
      address: storeRows[0].address,
      averageRating: Number(storeRows[0].averageRating),
      totalRatings: Number(storeRows[0].totalRatings),
    };

    const conditions = ['r.store_id = ?'];
    const params = [store.id];

    if (search && search.trim()) {
      const term = `%${search.trim()}%`;
      conditions.push('(u.name LIKE ? OR u.email LIKE ? OR u.address LIKE ?)');
      params.push(term, term, term);
    }

    const orderBy = buildOrderByClause(sortBy, sortOrder, RATER_SORT_COLUMNS, 'r.updated_at DESC');

    const raterRows = await query(
      `SELECT
        r.id,
        u.id AS userId,
        u.name,
        u.email,
        u.address,
        r.rating,
        r.created_at AS createdAt,
        r.updated_at AS updatedAt
      FROM ratings r
      INNER JOIN users u ON u.id = r.user_id
      WHERE ${conditions.join(' AND ')}
      ORDER BY ${orderBy}`,
      params
    );

    const ratings = raterRows.map((row) => ({
      ...row,
      rating: Number(row.rating),
    }));

    return res.json({
      store,
      ratings,
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getOwnerDashboard,
};
