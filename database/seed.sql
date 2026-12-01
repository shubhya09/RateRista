USE store_rating_app;

-- Note: For automated password hashing and idempotent seeding, prefer running:
--   npm --prefix backend run db:setup
-- Default passwords in this SQL file correspond to:
--   Admin@1234  (bcrypt hash below)
--   Owner@1234  (bcrypt hash below)
--   User@12345  (bcrypt hash below)

INSERT IGNORE INTO users (id, name, email, password_hash, address, role) VALUES
  (1, 'System Administrator One', 'admin@ratingapp.com', '$2a$10$wH8r1Q8xU0H6s1vJ6zY7UeY2r8Q2uH6x5G2dW8nF4yZ7pQ9cX3vKe', '100 Admin Plaza, Tech City, TC 10001', 'ADMIN');
