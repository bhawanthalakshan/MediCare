const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const cookieParser = require('cookie-parser');
const dotenv = require('dotenv');
const path = require('path');

dotenv.config();

const validateEnv = require('./config/validateEnv');
const connectDB = require('./config/db');
const { notFound, errorHandler } = require('./middleware/errorMiddleware');
const { apiLimiter } = require('./middleware/rateLimitMiddleware');

const mongoose = require('mongoose');

// Validate critical security environment variables
validateEnv();

const app = express();

// Security Headers
app.use(
  helmet({
    contentSecurityPolicy: false, // Allows flexible API usage / Vite proxy in development
    crossOriginResourcePolicy: { policy: 'cross-origin' }
  })
);

// Body parsing with size limits
app.use(express.json({ limit: '10kb' }));
app.use(express.urlencoded({ extended: true, limit: '10kb' }));

// Cookie Parser
app.use(cookieParser(process.env.COOKIE_SECRET || process.env.JWT_SECRET));

// CORS Configuration
const getOrigins = () => {
  const configured = process.env.CLIENT_URL;
  if (!configured) {
    return ['http://localhost:5173', 'http://127.0.0.1:5173', 'http://localhost:3000'];
  }
  return configured.split(',').map((url) => url.trim());
};

const allowedOrigins = getOrigins();

app.use(
  cors({
    origin: function (origin, callback) {
      // Allow requests with no origin (e.g. mobile apps, curl, server-to-server)
      if (!origin) return callback(null, true);

      if (process.env.NODE_ENV === 'production') {
        if (allowedOrigins.indexOf(origin) !== -1) {
          callback(null, true);
        } else {
          callback(new Error('Blocked by CORS policy: Origin not allowed.'));
        }
      } else {
        // In development/test, allow recognized local origins or fallback
        if (allowedOrigins.indexOf(origin) !== -1 || origin.startsWith('http://localhost') || origin.startsWith('http://127.0.0.1')) {
          callback(null, true);
        } else {
          callback(null, true);
        }
      }
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With']
  })
);

// Database status helper (never leaks credentials or hostnames)
const getDatabaseStatus = () => {
  const state = mongoose.connection.readyState;
  switch (state) {
    case 1:
      return 'connected';
    case 2:
      return 'connecting';
    case 3:
      return 'disconnecting';
    default:
      return 'disconnected';
  }
};

// Health check endpoint (always accessible, reports safe db status, excluded from rate limiting)
app.get('/api/health', (req, res) => {
  res.json({
    status: 'OK',
    app: 'MediCare API',
    env: process.env.NODE_ENV || 'development',
    database: getDatabaseStatus(),
    time: new Date().toISOString()
  });
});

// Explicit readiness endpoint (probes active database connectivity without exposing secrets)
app.get('/api/ready', async (req, res) => {
  try {
    await connectDB();
    const isConnected = mongoose.connection.readyState === 1;
    if (!isConnected) {
      return res.status(503).json({
        status: 'UNAVAILABLE',
        app: 'MediCare API',
        database: 'disconnected',
        time: new Date().toISOString()
      });
    }

    res.json({
      status: 'READY',
      app: 'MediCare API',
      database: 'connected',
      time: new Date().toISOString()
    });
  } catch (error) {
    console.error('Readiness probe failed:', error.message);
    res.status(503).json({
      status: 'UNAVAILABLE',
      app: 'MediCare API',
      database: 'disconnected',
      time: new Date().toISOString()
    });
  }
});

// Serve uploaded images safely with CORP headers and nosniff
app.use(
  '/uploads',
  express.static(path.join(__dirname, 'uploads'), {
    maxAge: '1d',
    setHeaders: (res) => {
      res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Cache-Control', 'public, max-age=86400, immutable');
    }
  })
);

// Apply general API rate limiter (skips /api/health, /api/ready, and /api/auth routes)
app.use('/api', apiLimiter);

const verifyIndexes = require('./config/indexVerification');

// Database initialization middleware ensuring connection before database operations
const ensureDatabase = async (req, res, next) => {
  try {
    await connectDB();
    await verifyIndexes();
    next();
  } catch (error) {
    console.error('❌ Database connection error during request handling:', error.message);
    res.status(503).json({
      success: false,
      code: 'DATABASE_UNAVAILABLE',
      message: 'Database service is currently unavailable. Please try again shortly.'
    });
  }
};

// Protect all functional API endpoints with database initialization
app.use('/api', ensureDatabase);

// API Routes
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/patients', require('./routes/patientRoutes'));
app.use('/api/doctors', require('./routes/doctorRoutes'));
app.use('/api/specializations', require('./routes/specializationRoutes'));
app.use('/api/availability', require('./routes/availabilityRoutes'));
app.use('/api/appointments', require('./routes/appointmentRoutes'));
app.use('/api/admin', require('./routes/adminRoutes'));
app.use('/api/notifications', require('./routes/notificationRoutes'));

// Error handling middleware
app.use(notFound);
app.use(errorHandler);

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  let isMemory = false;
  try {
    isMemory = await connectDB();
    // Verify critical concurrency and security indexes
    await verifyIndexes();
  } catch (err) {
    console.error('❌ FATAL: Server failed to connect to database on startup:', err.message);
    if (process.env.NODE_ENV === 'production') {
      process.exit(1);
    }
  }

  // Auto-seed demo data ONLY in dev mode when using in-memory database
  if (isMemory && process.env.NODE_ENV !== 'production') {
    console.log('Dev mode: auto-seeding demo data...');
    const seedData = require('./seed');
    await seedData();
  }

  const server = app.listen(PORT, () => {
    console.log(`\n🏥 MediCare Server is running on port ${PORT}`);
    console.log(`   Health:    http://localhost:${PORT}/api/health`);
    console.log(`   Readiness: http://localhost:${PORT}/api/ready`);
    if (isMemory && process.env.NODE_ENV !== 'production') {
      console.log('   ⚠️  Using in-memory DB — data resets on each restart');
    }
  });

  return server;
};

// Only listen directly when not imported in tests or serverless runtimes
if (require.main === module) {
  startServer();
}

module.exports = app;
module.exports.startServer = startServer;
module.exports.ensureDatabase = ensureDatabase;

