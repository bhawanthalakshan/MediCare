/**
 * Validates critical environment variables before starting the server.
 * Ensures security requirements are met in production.
 */
const validateEnv = () => {
  const isProduction = process.env.NODE_ENV === 'production';
  const errors = [];

  // ── JWT_SECRET ─────────────────────────────────────────────────────────────
  const jwtSecret = process.env.JWT_SECRET;
  if (!jwtSecret) {
    errors.push('JWT_SECRET environment variable is missing.');
  } else if (isProduction) {
    if (jwtSecret.length < 32) {
      errors.push('JWT_SECRET must be at least 32 characters in production.');
    }
    const weakSecrets = [
      'medicare_jwt_secret_key',
      'secret',
      'jwt_secret',
      'changeme',
      '12345678',
      'medicare_secret_key_2026_super_secure_jwt_token_key!'
    ];
    if (weakSecrets.includes(jwtSecret.toLowerCase())) {
      errors.push('JWT_SECRET is set to an insecure or well-known default secret.');
    }
  }

  // ── MONGO_URI ─────────────────────────────────────────────────────────────
  if (isProduction && !process.env.MONGO_URI) {
    errors.push('MONGO_URI is required in production.');
  }

  // ── Cloudinary (required in production for persistent image storage) ───────
  if (isProduction) {
    if (!process.env.CLOUDINARY_CLOUD_NAME) errors.push('CLOUDINARY_CLOUD_NAME is required in production.');
    if (!process.env.CLOUDINARY_API_KEY)    errors.push('CLOUDINARY_API_KEY is required in production.');
    if (!process.env.CLOUDINARY_API_SECRET) errors.push('CLOUDINARY_API_SECRET is required in production.');
  }

  if (errors.length > 0) {
    console.error('❌ Environment Configuration Validation Failed:');
    errors.forEach((err) => console.error(`   - ${err}`));
    throw new Error(`Insecure environment configuration: ${errors.join('; ')}`);
  }
};

module.exports = validateEnv;
