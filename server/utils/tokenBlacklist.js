const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const RevokedToken = require('../models/RevokedToken');

// In-memory cache for fast lookups (survives requests, backed by MongoDB for persistence across restarts)
const localCache = new Set();

const hashToken = (token) => {
  return crypto.createHash('sha256').update(String(token)).digest('hex');
};

/**
 * Durably revokes a JWT token by storing its jti and SHA-256 hash in MongoDB.
 */
const revokeToken = async (token, reason = 'logout') => {
  if (!token) return;

  const tokenHash = hashToken(token);
  let decoded = null;

  try {
    decoded = jwt.decode(token);
  } catch (err) {
    // Malformed token; proceed with hash revocation
  }

  const jti = decoded?.jti || tokenHash;
  const expiresAt = decoded?.exp
    ? new Date(decoded.exp * 1000)
    : new Date(Date.now() + 24 * 60 * 60 * 1000);
  const userId = decoded?.id || null;

  // Update in-memory cache immediately
  localCache.add(tokenHash);
  if (jti) localCache.add(jti);

  // Persist to MongoDB (upsert to handle idempotency)
  try {
    await RevokedToken.updateOne(
      { jti },
      {
        $set: {
          jti,
          tokenHash,
          userId,
          reason,
          expiresAt
        }
      },
      { upsert: true }
    );
  } catch (dbError) {
    console.error('Failed to persist revoked token to MongoDB:', dbError.message);
    throw dbError; // Propagate so caller knows revocation failed
  }
};

/**
 * Checks if a token has been revoked.
 * Fails safely by throwing an error if the persistent store cannot be queried.
 */
const isTokenRevoked = async (token) => {
  if (!token) return false;

  const tokenHash = hashToken(token);
  let decoded = null;

  try {
    decoded = jwt.decode(token);
  } catch (err) {
    // Malformed token
  }

  const jti = decoded?.jti;

  // Fast check: in-memory cache
  if (localCache.has(tokenHash) || (jti && localCache.has(jti))) {
    return true;
  }

  // Persistent check: MongoDB query
  try {
    const query = jti ? { $or: [{ jti }, { tokenHash }] } : { tokenHash };
    const revoked = await RevokedToken.findOne(query).lean();

    if (revoked) {
      localCache.add(tokenHash);
      if (jti) localCache.add(jti);
      return true;
    }

    return false;
  } catch (error) {
    // Fail-safe requirement: Do NOT silently permit tokens if revocation storage is down
    console.error('Revocation store lookup error:', error.message);
    throw new Error('Revocation storage query failed');
  }
};

const clearBlacklist = async () => {
  localCache.clear();
  try {
    await RevokedToken.deleteMany({});
  } catch (err) {
    // ignore in testing teardown
  }
};

module.exports = {
  hashToken,
  revokeToken,
  isTokenRevoked,
  clearBlacklist
};
