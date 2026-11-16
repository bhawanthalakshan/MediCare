
/**
 * Doctor Image Upload Middleware
 *
 * Storage strategy (selected at startup):
 *   Production  — Cloudinary (CLOUDINARY_* env vars required)
 *   Development — Local filesystem (server/uploads/doctors/)
 *
 * Both paths share the same Sharp decode → dimension check → metadata strip
 * → re-encode pipeline, preserving all existing security guarantees.
 *
 * Exports:
 *   handleDoctorImageUpload(fieldName)   Express middleware factory
 *   deleteDoctorImage(imageRef)          Removes old image
 *   UPLOAD_DIR                           Local disk upload directory
 *   MAX_DIMENSION / MAX_PIXELS           Exposed for tests
 *   decodeAndReencode                    Exposed for unit tests
 */

const multer = require('multer');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const sharp = require('sharp');

// ── Storage mode ──────────────────────────────────────────────────────────────
// Cloudinary is used when all three credentials are present AND either
// NODE_ENV=production or FORCE_CLOUDINARY=true.

const USE_CLOUDINARY =
  !!(
    process.env.CLOUDINARY_CLOUD_NAME &&
    process.env.CLOUDINARY_API_KEY &&
    process.env.CLOUDINARY_API_SECRET
  ) &&
  (
    process.env.NODE_ENV === 'production' ||
    process.env.FORCE_CLOUDINARY === 'true'
  );

if (USE_CLOUDINARY) {
  console.log('📦 Image storage: Cloudinary');
} else {
  console.log('📂 Image storage: local filesystem');
}

// ── Local disk setup (development only) ───────────────────────────────────────

const UPLOAD_DIR = path.resolve(__dirname, '../uploads/doctors');

if (!USE_CLOUDINARY && !fs.existsSync(UPLOAD_DIR)) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

// ── Constants ─────────────────────────────────────────────────────────────────

const MAX_FILE_SIZE = 2 * 1024 * 1024; // 2 MB
const MAX_DIMENSION = 4096;
const MAX_PIXELS = 4096 * 4096;

const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp'
]);

const FORMAT_CONFIG = {
  jpeg: {
    ext: '.jpg',
    mime: 'image/jpeg',
    sharpFn: (p) => p.jpeg({ quality: 85, mozjpeg: true })
  },
  png: {
    ext: '.png',
    mime: 'image/png',
    sharpFn: (p) => p.png({ compressionLevel: 8 })
  },
  webp: {
    ext: '.webp',
    mime: 'image/webp',
    sharpFn: (p) => p.webp({ quality: 85 })
  }
};

// ── Multer memory storage ─────────────────────────────────────────────────────

const memoryUpload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_FILE_SIZE,
    files: 1
  },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
      const err = new Error(
        'Invalid file type. Only JPEG, PNG, and WebP images are allowed.'
      );

      err.code = 'INVALID_FILE_TYPE';
      return cb(err, false);
    }

    cb(null, true);
  }
});

// ── Core image validation & re-encode ─────────────────────────────────────────

/**
 * Fully decodes, validates, metadata-strips, and re-encodes
 * the uploaded image using Sharp.
 *
 * Security guarantees:
 * 1. Fully decodes the uploaded image.
 * 2. Checks dimensions and pixel count.
 * 3. Removes EXIF and other metadata through re-encoding.
 * 4. Uses a UUID instead of the original filename.
 * 5. Only the processed buffer is stored.
 */

const decodeAndReencode = async (inputBuffer) => {
  let meta;

  try {
    meta = await sharp(inputBuffer).metadata();
  } catch {
    const e = new Error(
      'Uploaded file could not be decoded as a valid image. The file may be corrupted or unsupported.'
    );

    e.code = 'INVALID_IMAGE_CONTENT';
    throw e;
  }

  if (!meta || !meta.format) {
    const e = new Error(
      'Uploaded file could not be decoded as a valid image. The file may be corrupted or unsupported.'
    );

    e.code = 'INVALID_IMAGE_CONTENT';
    throw e;
  }

  const config = FORMAT_CONFIG[meta.format];

  if (!config) {
    const e = new Error(
      `Unsupported image format '${meta.format}'. Only JPEG, PNG, and WebP are accepted.`
    );

    e.code = 'INVALID_FILE_TYPE';
    throw e;
  }

  const w = meta.width || 0;
  const h = meta.height || 0;

  if (w > MAX_DIMENSION || h > MAX_DIMENSION) {
    const e = new Error(
      `Image dimensions (${w}×${h}) exceed the maximum allowed size of ${MAX_DIMENSION}×${MAX_DIMENSION} pixels.`
    );

    e.code = 'IMAGE_TOO_LARGE';
    throw e;
  }

  if (w * h > MAX_PIXELS) {
    const e = new Error(
      `Image pixel count (${w * h}) exceeds the maximum allowed limit of ${MAX_PIXELS} pixels.`
    );

    e.code = 'IMAGE_TOO_LARGE';
    throw e;
  }

  // Decode and remove metadata by re-encoding
  let pipeline = sharp(inputBuffer, { failOn: 'error' });

  pipeline = config.sharpFn(pipeline);

  const outputBuffer = await pipeline.toBuffer();

  return {
    buffer: outputBuffer,
    ext: config.ext,
    mime: config.mime
  };
};

// ── Storage backends ──────────────────────────────────────────────────────────

/**
 * Save re-encoded image buffer to Cloudinary.
 *
 * FIXED:
 * Cloudinary configuration is loaded from:
 * server/config/cloudinary.js
 */

const saveToCloudinary = async (buffer, ext) => {
  // FIX: Correct Cloudinary module path
  const { getCloudinary } = require('../config/cloudinary');

  const cld = getCloudinary();

  const uuid = crypto.randomUUID();
  const publicId = `medicare/doctors/${uuid}`;

  return new Promise((resolve, reject) => {
    const uploadStream = cld.uploader.upload_stream(
      {
        public_id: publicId,
        resource_type: 'image',
        overwrite: false,

        transformation: [
          {
            quality: 'auto',
            fetch_format: 'auto'
          }
        ]
      },
      (error, result) => {
        if (error) {
          return reject(
            new Error(`Cloudinary upload failed: ${error.message}`)
          );
        }

        resolve({
          imageRef: result.secure_url,
          publicId: result.public_id
        });
      }
    );

    uploadStream.end(buffer);
  });
};

/**
 * Save re-encoded image to local disk.
 * Used during local development.
 */

const saveToDisk = async (buffer, ext) => {
  const filename = `${crypto.randomUUID()}${ext}`;

  const safeFilePath = path.join(UPLOAD_DIR, filename);

  await fs.promises.writeFile(safeFilePath, buffer);

  const imageRef = `/uploads/doctors/${filename}`;

  return {
    imageRef,
    publicId: imageRef
  };
};

// ── Express middleware factory ────────────────────────────────────────────────

/**
 * Handles doctor profile image uploads.
 *
 * 1. Accepts multipart/form-data.
 * 2. Validates image type and size.
 * 3. Processes the image using Sharp.
 * 4. Uploads to Cloudinary in production.
 * 5. Saves locally during development.
 *
 * Default field name: profileImage
 */

const handleDoctorImageUpload = (fieldName = 'profileImage') => {
  const uploadSingle = memoryUpload.single(fieldName);

  return (req, res, next) => {
    uploadSingle(req, res, async (err) => {

      if (err) {
        if (err.code === 'LIMIT_FILE_SIZE') {
          return res.status(400).json({
            success: false,
            code: 'FILE_TOO_LARGE',
            message: 'Image size exceeds the 2 MB limit. Please select a smaller photo.'
          });
        }

        if (err.code === 'INVALID_FILE_TYPE') {
          return res.status(400).json({
            success: false,
            code: 'INVALID_FILE_TYPE',
            message: err.message
          });
        }

        return res.status(400).json({
          success: false,
          code: 'UPLOAD_ERROR',
          message: err.message || 'Error uploading file'
        });
      }

      // No file: continue with JSON-only updates
      if (!req.file) {
        return next();
      }

      // Decode → validate → re-encode
      let reencoded;

      try {
        reencoded = await decodeAndReencode(req.file.buffer);
      } catch (decodeErr) {
        return res.status(400).json({
          success: false,
          code: decodeErr.code || 'INVALID_IMAGE_CONTENT',
          message: decodeErr.message
        });
      }

      // Store processed image
      try {
        const { imageRef, publicId } = USE_CLOUDINARY
          ? await saveToCloudinary(
              reencoded.buffer,
              reencoded.ext
            )
          : await saveToDisk(
              reencoded.buffer,
              reencoded.ext
            );

        req.file.relativePath = imageRef;
        req.file.publicId = publicId;
        req.file.contentType = reencoded.mime;

        return next();

      } catch (storeErr) {
        console.error(
          'Image storage error:',
          storeErr.message
        );

        return res.status(500).json({
          success: false,
          code: 'STORAGE_WRITE_ERROR',
          message: 'Failed to save uploaded photo to storage.'
        });
      }
    });
  };
};

// ── Cleanup helper ────────────────────────────────────────────────────────────

/**
 * Removes a previously stored doctor profile image.
 *
 * Supports:
 * - Local filesystem paths
 * - Cloudinary public IDs
 * - Cloudinary HTTPS URLs
 *
 * Never throws cleanup errors.
 */

const deleteDoctorImage = async (imageRef) => {
  if (!imageRef || typeof imageRef !== 'string') {
    return false;
  }

  // ── Local path ──────────────────────────────────────────────────────────────

  if (imageRef.startsWith('/uploads/doctors/')) {
    const filename = path.basename(imageRef);

    if (!/^[a-zA-Z0-9_-]+\.(jpg|jpeg|png|webp)$/i.test(filename)) {
      return false;
    }

    const targetPath = path.join(UPLOAD_DIR, filename);

    // Directory traversal protection
    if (
      !targetPath.startsWith(UPLOAD_DIR + path.sep) &&
      targetPath !== UPLOAD_DIR
    ) {
      return false;
    }

    try {
      if (fs.existsSync(targetPath)) {
        await fs.promises.unlink(targetPath);
        return true;
      }

      return false;

    } catch (err) {
      console.warn(
        `Could not remove old doctor profile image (${filename}):`,
        err.message
      );

      return false;
    }
  }

  // ── Cloudinary public_id ────────────────────────────────────────────────────

  if (imageRef.startsWith('medicare/doctors/')) {

    // FIX: Correct Cloudinary module path
    const { deleteCloudinaryAsset } = require('../config/cloudinary');

    return deleteCloudinaryAsset(imageRef);
  }

  // ── Cloudinary HTTPS URL ────────────────────────────────────────────────────

  if (imageRef.startsWith('https://res.cloudinary.com/')) {
    try {
      const url = new URL(imageRef);

      const segments = url.pathname.split('/');
      const uploadIdx = segments.indexOf('upload');

      if (uploadIdx === -1) {
        return false;
      }

      // Skip Cloudinary version segment if present
      let startIdx = uploadIdx + 1;

      if (/^v\d+$/.test(segments[startIdx] || '')) {
        startIdx++;
      }

      const publicIdWithExt = segments
        .slice(startIdx)
        .join('/');

      const publicId = publicIdWithExt.replace(/\.[^.]+$/, '');

      if (!publicId) {
        return false;
      }

      // FIX: Correct Cloudinary module path
      const { deleteCloudinaryAsset } = require('../config/cloudinary');

      return deleteCloudinaryAsset(publicId);

    } catch {
      return false;
    }
  }

  return false;
};

// ── Exports ───────────────────────────────────────────────────────────────────

module.exports = {
  handleDoctorImageUpload,
  deleteDoctorImage,
  UPLOAD_DIR,
  MAX_DIMENSION,
  MAX_PIXELS,
  decodeAndReencode
};
