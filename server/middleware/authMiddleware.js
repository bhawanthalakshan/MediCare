const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { isTokenRevoked } = require('../utils/tokenBlacklist');

const getAllowedOrigins = () => {
  const configured = process.env.CLIENT_URL;
  if (!configured) {
    return ['http://localhost:5173', 'http://127.0.0.1:5173', 'http://localhost:3000'];
  }
  return configured.split(',').map((url) => url.trim());
};

const protect = async (req, res, next) => {
  let token;
  let isCookieAuth = false;

  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith('Bearer ')
  ) {
    token = req.headers.authorization.split(' ')[1];
  } else if (req.cookies && (req.cookies.medicare_token || req.cookies.token)) {
    token = req.cookies.medicare_token || req.cookies.token;
    isCookieAuth = true;
  }

  if (!token) {
    return res.status(401).json({
      success: false,
      code: 'UNAUTHORIZED_NO_TOKEN',
      message: 'Authentication required. No token provided.'
    });
  }

  // CSRF Protection: When authentication relies on cookies, enforce Origin/Referer check on state-changing requests
  if (isCookieAuth && ['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method)) {
    let requestOrigin = req.headers.origin;
    if (!requestOrigin && req.headers.referer) {
      try {
        requestOrigin = new URL(req.headers.referer).origin;
      } catch (e) {
        requestOrigin = null;
      }
    }

    const allowed = getAllowedOrigins();

    // If request has an untrusted origin, or has no origin header on a cross-site attempt
    if (requestOrigin && !allowed.includes(requestOrigin)) {
      return res.status(403).json({
        success: false,
        code: 'CSRF_ORIGIN_INVALID',
        message: 'State-changing request rejected by CSRF protection.'
      });
    }
  }

  // Check persistent token revocation with strict fail-safe semantics
  try {
    const revoked = await isTokenRevoked(token);
    if (revoked) {
      return res.status(401).json({
        success: false,
        code: 'TOKEN_REVOKED',
        message: 'Session has been invalidated. Please log in again.'
      });
    }
  } catch (revocationError) {
    // Fail safely: Never permit access if the revocation store cannot be queried
    console.error('Revocation store verification failed:', revocationError.message);
    return res.status(503).json({
      success: false,
      code: 'AUTH_STORAGE_UNAVAILABLE',
      message: 'Authentication verification service temporarily unavailable.'
    });
  }

  const secret = process.env.JWT_SECRET;
  if (!secret) {
    return res.status(500).json({
      success: false,
      code: 'SERVER_CONFIG_ERROR',
      message: 'Authentication configuration error.'
    });
  }

  try {
    const decoded = jwt.verify(token, secret);
    const user = await User.findById(decoded.id).select('-password');

    if (!user) {
      return res.status(401).json({
        success: false,
        code: 'USER_NOT_FOUND',
        message: 'Account no longer exists.'
      });
    }

    const accountStatus = user.accountStatus || 'active';
    if (accountStatus === 'deactivated') {
      return res.status(403).json({
        success: false,
        code: 'ACCOUNT_DEACTIVATED',
        message: 'Your account has been deactivated. Access denied.'
      });
    }
    if (accountStatus === 'deleted') {
      return res.status(403).json({
        success: false,
        code: 'ACCOUNT_DELETED',
        message: 'This account has been deleted. Access denied.'
      });
    }

    req.user = user;
    req.token = token;
    req.jti = decoded.jti;
    next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      code: 'INVALID_TOKEN',
      message: 'Invalid or expired token.'
    });
  }
};

module.exports = { protect };
