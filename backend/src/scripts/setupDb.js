const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');
require('dotenv').config();

async function setupDatabase() {
  const schemaPath = path.resolve(__dirname, '../../../database/schema.sql');
  const schemaSql = fs.readFileSync(schemaPath, 'utf8');

  const connection = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    multipleStatements: true,
  });

  try {
    console.log('Applying database schema...');
    await connection.query(schemaSql);

    const dbName = process.env.DB_NAME || 'store_rating_app';
    await connection.query(`USE \`${dbName}\``);

    const adminPass = await bcrypt.hash('Admin@1234', 10);
    const ownerPass = await bcrypt.hash('Owner@1234', 10);
    const userPass = await bcrypt.hash('User@12345', 10);

    const [existingUsers] = await connection.query('SELECT COUNT(*) AS count FROM users');
    if (existingUsers[0].count === 0) {
      console.log('Seeding initial demo users, stores, and ratings...');

      await connection.execute(
        'INSERT INTO users (name, email, password_hash, address, role) VALUES (?, ?, ?, ?, ?)',
        [
          'System Administrator One',
          'admin@ratingapp.com',
          adminPass,
          '100 Admin Plaza, Tech City, TC 10001',
          'ADMIN',
        ]
      );

      const [owner1] = await connection.execute(
        'INSERT INTO users (name, email, password_hash, address, role) VALUES (?, ?, ?, ?, ?)',
        [
          'Green Valley Store Owner',
          'owner.greenvalley@ratingapp.com',
          ownerPass,
          '210 Orchard Lane, Springfield, SP 20012',
          'STORE_OWNER',
        ]
      );

      const [owner2] = await connection.execute(
        'INSERT INTO users (name, email, password_hash, address, role) VALUES (?, ?, ?, ?, ?)',
        [
          'Sunrise Electronics Owner',
          'owner.sunrise@ratingapp.com',
          ownerPass,
          '450 Market Street, Downtown, DT 30045',
          'STORE_OWNER',
        ]
      );

      const [user1] = await connection.execute(
        'INSERT INTO users (name, email, password_hash, address, role) VALUES (?, ?, ?, ?, ?)',
        [
          'Alexander Regular Customer',
          'user@ratingapp.com',
          userPass,
          '78 Maple Avenue, Westside, WS 40078',
          'USER',
        ]
      );

      const [store1] = await connection.execute(
        'INSERT INTO stores (name, email, address, owner_id) VALUES (?, ?, ?, ?)',
        [
          'Green Valley Fresh Market',
          'contact@greenvalleymarket.com',
          '210 Orchard Lane, Springfield, SP 20012',
          owner1.insertId,
        ]
      );

      const [store2] = await connection.execute(
        'INSERT INTO stores (name, email, address, owner_id) VALUES (?, ?, ?, ?)',
        [
          'Sunrise Digital Electronics',
          'support@sunriseelectronics.com',
          '450 Market Street, Downtown, DT 30045',
          owner2.insertId,
        ]
      );

      await connection.execute(
        'INSERT INTO ratings (user_id, store_id, rating) VALUES (?, ?, ?), (?, ?, ?)',
        [user1.insertId, store1.insertId, 5, user1.insertId, store2.insertId, 4]
      );

      console.log('Seed complete! Demo accounts:');
      console.log('  Admin:       admin@ratingapp.com / Admin@1234');
      console.log('  Store Owner: owner.greenvalley@ratingapp.com / Owner@1234');
      console.log('  Normal User: user@ratingapp.com / User@12345');
    } else {
      console.log('Users table already populated; skipping seed.');
    }
  } finally {
    await connection.end();
  }
}

setupDatabase().catch((err) => {
  console.error('Database setup failed:', err.message);
  process.exit(1);
});
