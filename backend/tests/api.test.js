const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');

// Mock db before requiring app
const dbModule = require('../src/config/db');
const mockState = {
  queryHandler: async () => [],
  connectionHandler: async () => ({
    beginTransaction: async () => {},
    commit: async () => {},
    rollback: async () => {},
    release: () => {},
    execute: async () => [[]],
  }),
};

dbModule.query = (...args) => mockState.queryHandler(...args);
dbModule.pool.getConnection = (...args) => mockState.connectionHandler(...args);

const app = require('../src/app');
const { buildOrderByClause, isValidPassword } = require('../src/utils/validators');

let server;
let baseUrl;

test.before(async () => {
  process.env.JWT_SECRET = 'test_secret_key';
  await new Promise((resolve) => {
    server = http.createServer(app);
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      baseUrl = `http://127.0.0.1:${port}`;
      resolve();
    });
  });
});

test.after(async () => {
  await new Promise((resolve) => server.close(resolve));
});

async function apiRequest(path, { method = 'GET', token, body } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json();
  return { status: res.status, data };
}

test('Password validator enforces 8-16 chars, 1 uppercase, 1 special character', () => {
  assert.equal(isValidPassword('Valid@12'), true);
  assert.equal(isValidPassword('Short@1'), false);
  assert.equal(isValidPassword('lowercase@12'), false);
  assert.equal(isValidPassword('NoSpecial12'), false);
  assert.equal(isValidPassword('TooLongPassword@12345'), false);
});

test('buildOrderByClause blocks SQL injection and defaults safely', () => {
  const allowed = { name: 'u.name', email: 'u.email' };
  assert.equal(buildOrderByClause('name', 'desc', allowed, 'u.id ASC'), 'u.name DESC');
  assert.equal(
    buildOrderByClause('name; DROP TABLE users;--', 'ASC', allowed, 'u.id ASC'),
    'u.id ASC'
  );
});

test('POST /api/auth/signup validates Name (20-60), Address (<=400), Email, Password', async () => {
  const res = await apiRequest('/api/auth/signup', {
    method: 'POST',
    body: {
      name: 'Too Short Name',
      email: 'invalid-email',
      address: '',
      password: 'weak',
    },
  });

  assert.equal(res.status, 400);
  assert.ok(res.data.errors.name);
  assert.ok(res.data.errors.email);
  assert.ok(res.data.errors.address);
  assert.ok(res.data.errors.password);
});

test('POST /api/auth/signup creates USER when valid', async () => {
  mockState.queryHandler = async (sql) => {
    if (sql.includes('SELECT id FROM users')) return [];
    if (sql.includes('INSERT INTO users')) return { insertId: 10 };
    return [];
  };

  const res = await apiRequest('/api/auth/signup', {
    method: 'POST',
    body: {
      name: 'Valid Normal User Name',
      email: 'normal.user@example.com',
      address: '123 Main Street, City',
      password: 'UserPass@1',
    },
  });

  assert.equal(res.status, 201);
  assert.equal(res.data.user.role, 'USER');
  assert.ok(res.data.token);
});

test('RBAC blocks Normal User from Admin routes with 403', async () => {
  mockState.queryHandler = async (sql) => {
    if (sql.includes('WHERE id = ?')) {
      return [
        {
          id: 2,
          name: 'Valid Normal User Name',
          email: 'user@example.com',
          address: '123 Main St',
          role: 'USER',
        },
      ];
    }
    return [];
  };

  const token = jwt.sign({ userId: 2, role: 'USER' }, process.env.JWT_SECRET);
  const res = await apiRequest('/api/admin/dashboard', { token });
  assert.equal(res.status, 403);
});

test('Admin can add Store + Store Owner inline with strict 20-60 name validation', async () => {
  mockState.queryHandler = async (sql) => {
    if (sql.includes('WHERE id = ?')) {
      return [
        {
          id: 1,
          name: 'System Administrator One',
          email: 'admin@ratingapp.com',
          address: 'Admin HQ',
          role: 'ADMIN',
        },
      ];
    }
    return [];
  };

  const adminToken = jwt.sign({ userId: 1, role: 'ADMIN' }, process.env.JWT_SECRET);

  // Store name < 20 chars should fail validation
  const invalidRes = await apiRequest('/api/admin/stores', {
    method: 'POST',
    token: adminToken,
    body: {
      name: 'Short Store',
      email: 'store@example.com',
      address: '100 Market St',
      ownerName: 'Valid Store Owner Name',
      ownerEmail: 'owner@example.com',
      ownerPassword: 'Owner@1234',
    },
  });
  assert.equal(invalidRes.status, 400);
  assert.ok(invalidRes.data.errors.name);

  // Valid store + inline owner
  mockState.connectionHandler = async () => ({
    beginTransaction: async () => {},
    commit: async () => {},
    rollback: async () => {},
    release: () => {},
    execute: async (sql) => {
      if (sql.includes('SELECT id FROM')) return [[]];
      if (sql.includes('INSERT INTO users')) return [{ insertId: 55 }];
      if (sql.includes('INSERT INTO stores')) return [{ insertId: 99 }];
      return [[]];
    },
  });

  const validRes = await apiRequest('/api/admin/stores', {
    method: 'POST',
    token: adminToken,
    body: {
      name: 'Green Valley Fresh Store',
      email: 'store@example.com',
      address: '100 Market St',
      ownerName: 'Valid Store Owner Name',
      ownerEmail: 'owner@example.com',
      ownerPassword: 'Owner@1234',
    },
  });
  assert.equal(validRes.status, 201);
  assert.equal(validRes.data.store.id, 99);
  assert.equal(validRes.data.store.ownerId, 55);
});

test('Normal User rating submission rejects out-of-range ratings and accepts 1-5', async () => {
  mockState.queryHandler = async (sql) => {
    if (sql.includes('FROM users WHERE id = ?')) {
      return [
        {
          id: 2,
          name: 'Valid Normal User Name',
          email: 'user@example.com',
          address: '123 Main St',
          role: 'USER',
        },
      ];
    }
    if (sql.includes('SELECT id FROM stores')) return [{ id: 7 }];
    if (sql.includes('SELECT id FROM ratings')) return [];
    if (sql.includes('INSERT INTO ratings')) return { affectedRows: 1 };
    if (sql.includes('AVG(rating)')) return [{ overallRating: 4, totalRatings: 1 }];
    return [];
  };

  const userToken = jwt.sign({ userId: 2, role: 'USER' }, process.env.JWT_SECRET);

  const badRating = await apiRequest('/api/stores/7/rating', {
    method: 'POST',
    token: userToken,
    body: { rating: 6 },
  });
  assert.equal(badRating.status, 400);

  const goodRating = await apiRequest('/api/stores/7/rating', {
    method: 'POST',
    token: userToken,
    body: { rating: 4 },
  });
  assert.equal(goodRating.status, 201);
  assert.equal(goodRating.data.userRating, 4);
  assert.equal(goodRating.data.overallRating, 4);
});

test('Authenticated password update verifies current password and hashes new one', async () => {
  const currentHash = await bcrypt.hash('OldPass@1', 10);
  let updated = false;

  mockState.queryHandler = async (sql) => {
    if (sql.includes('SELECT id, name, email, address, role FROM users')) {
      return [
        {
          id: 2,
          name: 'Valid Normal User Name',
          email: 'user@example.com',
          address: '123 Main St',
          role: 'USER',
        },
      ];
    }
    if (sql.includes('SELECT password_hash FROM users')) {
      return [{ password_hash: currentHash }];
    }
    if (sql.includes('UPDATE users SET password_hash')) {
      updated = true;
      return { affectedRows: 1 };
    }
    return [];
  };

  const userToken = jwt.sign({ userId: 2, role: 'USER' }, process.env.JWT_SECRET);

  const wrongRes = await apiRequest('/api/auth/password', {
    method: 'PUT',
    token: userToken,
    body: { currentPassword: 'Wrong@123', newPassword: 'NewPass@1' },
  });
  assert.equal(wrongRes.status, 400);

  const okRes = await apiRequest('/api/auth/password', {
    method: 'PUT',
    token: userToken,
    body: { currentPassword: 'OldPass@1', newPassword: 'NewPass@1' },
  });
  assert.equal(okRes.status, 200);
  assert.equal(updated, true);
});
