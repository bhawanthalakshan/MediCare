
/**
 * Cloudinary SDK configuration.
 *
 * BACKEND ONLY.
 * Never expose Cloudinary credentials in VITE_ frontend
 * environment variables or in any client-side bundle.
 *
 * Required environment variables:
 * Set these in Vercel → Project → Settings → Environment Variables
 *
 * CLOUDINARY_CLOUD_NAME
 * CLOUDINARY_API_KEY
 * CLOUDINARY_API_SECRET
 */

const cloudinary = require('cloudinary').v2;

let _configured = false;

/**
 * Lazily configure the Cloudinary SDK from environment variables.
 * Throws a descriptive error if credentials are missing.
 */
const getCloudinary = () => {
  if (_configured) return cloudinary;

  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;

  const missingVariables = [];

  if (!cloudName) missingVariables.push('CLOUDINARY_CLOUD_NAME');
  if (!apiKey) missingVariables.push('CLOUDINARY_API_KEY');
  if (!apiSecret) missingVariables.push('CLOUDINARY_API_SECRET');

  if (missingVariables.length > 0) {
    throw new Error(
      'Cloudinary configuration is missing. ' +
      `Missing environment variables: ${missingVariables.join(', ')}. ` +
      'Please add them in Vercel → Project Settings → Environment Variables.'
    );
  }

  cloudinary.config({
    cloud_name: cloudName,
    api_key: apiKey,
    api_secret: apiSecret,
    secure: true
  });

  _configured = true;

  return cloudinary;
};

/**
 * Delete a Cloudinary asset using its public_id.
 *
 * Cleanup errors will not block the main operation.
 *
 * @param {string} publicId Cloudinary public_id
 * @returns {Promise<boolean>}
 */
const deleteCloudinaryAsset = async (publicId) => {
  if (!publicId || typeof publicId !== 'string') {
    return false;
  }

  try {
    const cld = getCloudinary();

    const result = await cld.uploader.destroy(publicId, {
      resource_type: 'image'
    });

    return (
      result.result === 'ok' ||
      result.result === 'not found'
    );

  } catch (err) {
    console.warn(
      `Cloudinary asset cleanup warning (public_id: ${publicId}):`,
      err.message
    );

    return false;
  }
};

module.exports = {
  getCloudinary,
  deleteCloudinaryAsset
};
