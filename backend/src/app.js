
const express = require('express');
const cors = require('cors');

const authRoutes = require('./routes/authRoutes');
const adminRoutes = require('./routes/adminRoutes');
const storeRoutes = require('./routes/storeRoutes');
const ownerRoutes = require('./routes/ownerRoutes');

const {
  notFoundHandler,
  errorHandler,
} = require('./middleware/errorMiddleware');

const app = express();

// CORS configuration
const allowedOrigins = [
  'http://localhost:5173',
  'https://rate-rista.vercel.app',
];

if (process.env.CLIENT_URL) {
  allowedOrigins.push(
    process.env.CLIENT_URL.replace(/\/+$/, '')
  );
}

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow requests without an Origin header
      if (!origin) {
        return callback(null, true);
      }

      const normalizedOrigin = origin.replace(/\/+$/, '');

      const isProductionOrLocal =
        allowedOrigins.includes(normalizedOrigin);

      const isVercelPreview =
        /^https:\/\/rate-rista-[a-z0-9-]+-shubham-projects\.vercel\.app$/.test(
          normalizedOrigin
        );

      if (isProductionOrLocal || isVercelPreview) {
        return callback(null, true);
      }

      return callback(new Error('Not allowed by CORS'));
    },
    credentials: true,
  })
);

// Middleware
app.use(express.json());

// Health check
app.get('/api/health', (req, res) => {
  res.status(200).json({
    status: 'ok',
    timestamp: new Date().toISOString(),
  });
});

// API routes
app.use('/api/auth', authRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/stores', storeRoutes);
app.use('/api/owner', ownerRoutes);

// Error handling
app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
