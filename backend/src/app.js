const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const cookieParser = require('cookie-parser');
const env = require('./config/env');
const { apiRateLimiter } = require('./middleware/rateLimiter');
const { sanitizeRequest } = require('./middleware/sanitize');
const { notFoundHandler, errorHandler } = require('./middleware/errorHandler');
const apiRoutes = require('./routes');

const app = express();

// Trust proxy for secure cookies behind reverse proxies
app.set('trust proxy', 1);

// Security headers
app.use(helmet());

// CORS configuration supporting comma-separated origins
const allowedOrigins = env.CORS_ORIGIN.split(',').map((o) => o.trim()).filter(Boolean);
app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error(`Origin ${origin} not allowed by CORS`));
    },
    credentials: true,
  })
);

// Rate limiting
app.use('/api', apiRateLimiter);

// Body & cookie parsers
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));
app.use(cookieParser());

// Input sanitization (Express 5 safe)
app.use(sanitizeRequest);

// API Routes
// Root route
app.get('/', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'GTG Business Management API is running',
  });
});

// Health check
app.get('/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Server is healthy',
  });
});
app.use('/api', apiRoutes);

// 404 & centralized error handling
app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
