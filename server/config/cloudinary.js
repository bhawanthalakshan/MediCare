/**
 * Cloudinary SDK configuration.
 *
 * This module is BACKEND-ONLY.  Credentials must NEVER be exposed in
 * VITE_ frontend environment variables or in any client bundle.
 *
 * Required environment variables (set in Render Web Service → Environment):
 *   CLOUDINARY_CLOUD_NAME
 *   CLOUDINARY_API_KEY
 *   CLOUDINARY_API_SECRET
 */
const cloudinary = require('cloudinary').v2;

let _configured = false;

/**
 * Lazily configure the Cloudinary SDK from environment variables.
 * Throws a descriptive error at call time when credentials are absent.
 */
const getCloudinary = () => {
  if (_configured) return cloudinary;

  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey    = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;

  if (!cloudName || !apiKey || !apiSecret) {
    throw new Error(
      'Cloudinary credentials are not fully configured. ' +
      'Ensure CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and ' +
      'CLOUDINARY_API_SECRET are set in the backend environment.'
    );
  }

  cloudinary.config({ cloud_name: cloudName, api_key: apiKey, api_secret: apiSecret });
  _configured = true;
  return cloudinary;
};

/**
 * Delete a Cloudinary asset by its public_id.
 * Swallows errors and returns false rather than throwing, so a
 * cleanup failure never blocks a primary operation.
 *
 * @param {string} publicId  Cloudinary public_id (e.g. "medicare/doctors/uuid")
 * @returns {Promise<boolean>}
 */
const deleteCloudinaryAsset = async (publicId) => {
  if (!publicId || typeof publicId !== 'string') return false;
  try {
    const cld = getCloudinary();
    const result = await cld.uploader.destroy(publicId, { resource_type: 'image' });
    return result.result === 'ok' || result.result === 'not found';
  } catch (err) {
    console.warn(`Cloudinary asset cleanup warning (public_id: ${publicId}):`, err.message);
    return false;
  }
};

module.exports = { getCloudinary, deleteCloudinaryAsset };
