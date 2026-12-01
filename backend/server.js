require('dotenv').config();
const app = require('./src/app');
const { pool } = require('./src/config/db');

const PORT = Number(process.env.PORT || 5000);

async function startServer() {
  try {
    await pool.query('SELECT 1');
    console.log('MySQL connection verified.');
  } catch (err) {
    console.warn('Warning: Could not connect to MySQL on startup:', err.message);
  }

  app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
