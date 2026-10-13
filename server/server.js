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

// Health check endpoint (always accessible, excluded from rate limiting)
app.get('/api/health', (req, res) => {
  res.json({
    status: 'OK',
    app: 'MediCare API',
    env: process.env.NODE_ENV || 'development',
    time: new Date().toISOString()
  });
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
// Apply general API rate limiter (skips /api/health and /api/auth routes)
app.use('/api', apiLimiter);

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

const verifyIndexes = require('./config/indexVerification');

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  const isMemory = await connectDB();

  // Verify critical concurrency and security indexes
  await verifyIndexes();

  // Auto-seed demo data ONLY in dev mode when using in-memory database
  if (isMemory && process.env.NODE_ENV !== 'production') {
    console.log('Dev mode: auto-seeding demo data...');
    const seedData = require('./seed');
    await seedData();
  }


  const server = app.listen(PORT, () => {
    console.log(`\n🏥 MediCare Server is running on port ${PORT}`);
    console.log(`   Health: http://localhost:${PORT}/api/health`);
    if (isMemory && process.env.NODE_ENV !== 'production') {
      console.log('   ⚠️  Using in-memory DB — data resets on each restart');
    }
  });

  return server;
};

// Only listen directly when not imported in tests
if (require.main === module) {
  startServer();
}

module.exports = app;
module.exports.startServer = startServer;
