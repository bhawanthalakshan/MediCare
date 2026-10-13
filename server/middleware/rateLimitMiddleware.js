const rateLimit = require('express-rate-limit');

const isProduction = process.env.NODE_ENV === 'production';
const isTest = process.env.NODE_ENV === 'test';

const getApiMax = () => {
  if (process.env.API_RATE_LIMIT_MAX) return Number(process.env.API_RATE_LIMIT_MAX);
  return isProduction ? 300 : 2500;
};

const getAuthMax = () => {
  if (process.env.AUTH_RATE_LIMIT_MAX) return Number(process.env.AUTH_RATE_LIMIT_MAX);
  return isProduction ? 10 : 100;
};

/**
 * General API Rate Limiter
 * - Production: 300 requests per 15 minutes
 * - Development/Test: 2,500 requests per 15 minutes (or configurable via API_RATE_LIMIT_MAX)
 * - Skips /api/health probes and /api/auth endpoints (auth routes have dedicated authLimiter)
 */
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: () => getApiMax(),
  standardHeaders: true,
  legacyHeaders: false,
  validate: { xForwardedForHeader: false },
  skip: (req) => {
    // Never throttle health or readiness check probes
    if (
      req.path === '/health' ||
      req.originalUrl?.includes('/api/health') ||
      req.path === '/ready' ||
      req.originalUrl?.includes('/api/ready')
    ) {
      return true;
    }
    // Auth routes have their own dedicated authLimiter; do not double-count against general API quota
    if (req.path.startsWith('/auth') || req.originalUrl?.includes('/api/auth')) return true;
    return false;
  },
  handler: (req, res, next, options) => {
    const retryAfterHeader = res.getHeader('Retry-After');
    const retryAfter = retryAfterHeader ? Number(retryAfterHeader) : Math.ceil(options.windowMs / 1000);
    const minutes = Math.ceil(retryAfter / 60);
    const timeText = minutes > 1 ? `${minutes} minutes` : `${retryAfter} seconds`;

    res.status(429).json({
      success: false,
      code: 'RATE_LIMIT_EXCEEDED',
      message: `Too many requests from this IP, please try again after ${timeText}.`,
      retryAfter
    });
  }
});

/**
 * Authentication Rate Limiter (Brute-force protection for login/register)
 * - Production: 10 failed attempts per 15 minutes (skipSuccessfulRequests: true)
 * - Development: 100 failed attempts per 15 minutes (or configurable via AUTH_RATE_LIMIT_MAX)
 * - Successful logins do NOT consume the rate limit quota
 */
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: () => getAuthMax(),
  skipSuccessfulRequests: true, // Only count failed attempts towards brute-force limit
  standardHeaders: true,
  legacyHeaders: false,
  validate: { xForwardedForHeader: false },
  handler: (req, res, next, options) => {
    const retryAfterHeader = res.getHeader('Retry-After');
    const retryAfter = retryAfterHeader ? Number(retryAfterHeader) : Math.ceil(options.windowMs / 1000);
    const minutes = Math.ceil(retryAfter / 60);
    const timeText = minutes > 1 ? `${minutes} minutes` : `${retryAfter} seconds`;

    res.status(429).json({
      success: false,
      code: 'AUTH_RATE_LIMIT_EXCEEDED',
      message: `Too many failed authentication attempts. Please try again after ${timeText}.`,
      retryAfter
    });
  }
});

/**
 * Helper to reset rate limits for a given IP (useful in tests and recovery)
 */
const resetAuthLimit = (ip = '127.0.0.1') => {
  const ips = [ip, '::1', '::ffff:127.0.0.1', 'localhost'];
  ips.forEach((target) => {
    if (authLimiter.resetKey) authLimiter.resetKey(target);
    if (apiLimiter.resetKey) apiLimiter.resetKey(target);
  });
};

module.exports = {
  apiLimiter,
  authLimiter,
  resetAuthLimit
};

