const jwt = require('jsonwebtoken');
const crypto = require('crypto');

const generateToken = (id, role) => {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error('JWT_SECRET is not configured.');
  }

  const expiresIn = process.env.JWT_EXPIRES_IN || '24h';
  const jti = crypto.randomUUID();

  return jwt.sign(
    {
      id,
      role,
      jti
    },
    secret,
    {
      expiresIn
    }
  );
};

module.exports = generateToken;
