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
 *   deleteDoctorImage(imageRef)          Removes old image (local path or Cloudinary public_id)
 *   UPLOAD_DIR                           Local disk upload directory path
 *   MAX_DIMENSION / MAX_PIXELS           Exposed for tests
 *   decodeAndReencode                    Exposed for unit tests only
 */

const multer = require('multer');
const path   = require('path');
const fs     = require('fs');
const crypto = require('crypto');
const sharp  = require('sharp');

// ── Storage mode ──────────────────────────────────────────────────────────────
// Cloudinary is used when all three credentials are present AND either
// NODE_ENV=production or FORCE_CLOUDINARY=true (handy for staging tests).
const USE_CLOUDINARY =
  !!(process.env.CLOUDINARY_CLOUD_NAME &&
     process.env.CLOUDINARY_API_KEY    &&
     process.env.CLOUDINARY_API_SECRET) &&
  (process.env.NODE_ENV === 'production' || process.env.FORCE_CLOUDINARY === 'true');

if (USE_CLOUDINARY) {
  console.log('📦 Image storage: Cloudinary');
} else {
  console.log('📂 Image storage: local filesystem');
}

// ── Local disk setup (dev only) ───────────────────────────────────────────────
const UPLOAD_DIR = path.resolve(__dirname, '../uploads/doctors');
if (!USE_CLOUDINARY && !fs.existsSync(UPLOAD_DIR)) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

// ── Constants ─────────────────────────────────────────────────────────────────
const MAX_FILE_SIZE  = 2 * 1024 * 1024; // 2 MB raw upload limit
const MAX_DIMENSION  = 4096;            // pixels per side
const MAX_PIXELS     = 4096 * 4096;     // total pixel budget

const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

const FORMAT_CONFIG = {
  jpeg: { ext: '.jpg',  mime: 'image/jpeg', sharpFn: (p) => p.jpeg({ quality: 85, mozjpeg: true }) },
  png:  { ext: '.png',  mime: 'image/png',  sharpFn: (p) => p.png({ compressionLevel: 8 }) },
  webp: { ext: '.webp', mime: 'image/webp', sharpFn: (p) => p.webp({ quality: 85 }) }
};

// Multer memory storage — raw bytes for decode-before-storage
const memoryUpload = multer({
  storage: multer.memoryStorage(),
  limits:  { fileSize: MAX_FILE_SIZE, files: 1 },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
      const err = new Error('Invalid file type. Only JPEG, PNG, and WebP images are allowed.');
      err.code = 'INVALID_FILE_TYPE';
      return cb(err, false);
    }
    cb(null, true);
  }
});

// ── Core image validation & re-encode ─────────────────────────────────────────
/**
 * Fully decodes, validates, metadata-strips, and re-encodes the uploaded image using Sharp.
 *
 * Security guarantees:
 *  1. Sharp calls libvips to fully decode the compressed stream — malformed or crafted data
 *     that passes magic-byte checks but is not a real image will throw here.
 *  2. Width, height, and total pixel counts are inspected before decoding pixels to
 *     prevent decompression bombs consuming server memory.
 *  3. Re-encoding via Sharp strips all EXIF, ICC, XMP, GPS, and other metadata.
 *  4. A cryptographic UUID filename replaces the user-supplied name.
 *  5. The returned buffer is the sole thing stored — the original upload is discarded.
 *
 * @param {Buffer} inputBuffer  Raw upload buffer from Multer memory storage.
 * @returns {{ buffer: Buffer, ext: string, mime: string }}
 * @throws  Error with a .code property on validation failure.
 */
const decodeAndReencode = async (inputBuffer) => {
  let meta;
  try {
    meta = await sharp(inputBuffer).metadata();
  } catch {
    const e = new Error('Uploaded file could not be decoded as a valid image. The file may be corrupted or unsupported.');
    e.code = 'INVALID_IMAGE_CONTENT';
    throw e;
  }

  if (!meta || !meta.format) {
    const e = new Error('Uploaded file could not be decoded as a valid image. The file may be corrupted or unsupported.');
    e.code = 'INVALID_IMAGE_CONTENT';
    throw e;
  }

  const config = FORMAT_CONFIG[meta.format];
  if (!config) {
    const e = new Error(`Unsupported image format '${meta.format}'. Only JPEG, PNG, and WebP are accepted.`);
    e.code = 'INVALID_FILE_TYPE';
    throw e;
  }

  const w = meta.width  || 0;
  const h = meta.height || 0;

  if (w > MAX_DIMENSION || h > MAX_DIMENSION) {
    const e = new Error(`Image dimensions (${w}×${h}) exceed the maximum allowed size of ${MAX_DIMENSION}×${MAX_DIMENSION} pixels.`);
    e.code = 'IMAGE_TOO_LARGE';
    throw e;
  }
  if (w * h > MAX_PIXELS) {
    const e = new Error(`Image pixel count (${w * h}) exceeds the maximum allowed limit of ${MAX_PIXELS} pixels.`);
    e.code = 'IMAGE_TOO_LARGE';
    throw e;
  }

  // Full decode + strip all metadata (Sharp omits metadata unless .withMetadata() is called)
  let pipeline = sharp(inputBuffer, { failOn: 'error' });
  pipeline = config.sharpFn(pipeline);
  const outputBuffer = await pipeline.toBuffer();

  return { buffer: outputBuffer, ext: config.ext, mime: config.mime };
};

// ── Storage backends ─────────────────────────────────────────────────────────

/**
 * Save re-encoded buffer to Cloudinary.
 * Returns { imageRef, publicId } where imageRef is the secure HTTPS URL stored in MongoDB.
 *
 * @param {Buffer} buffer
 * @param {string} ext  e.g. '.jpg'
 * @returns {Promise<{ imageRef: string, publicId: string }>}
 */
const saveToCloudinary = async (buffer, ext) => {
  const { getCloudinary } = require('./cloudinary');
  const cld = getCloudinary();

  const uuid        = crypto.randomUUID();
  const publicId    = `medicare/doctors/${uuid}`;
  const resourceType = 'image';

  return new Promise((resolve, reject) => {
    const uploadStream = cld.uploader.upload_stream(
      {
        public_id:       publicId,
        resource_type:   resourceType,
        overwrite:       false,
        // Strip any remaining metadata Cloudinary would preserve by default
        transformation:  [{ quality: 'auto', fetch_format: 'auto' }]
      },
      (error, result) => {
        if (error) return reject(new Error(`Cloudinary upload failed: ${error.message}`));
        resolve({ imageRef: result.secure_url, publicId: result.public_id });
      }
    );
    uploadStream.end(buffer);
  });
};

/**
 * Save re-encoded buffer to local disk (development mode).
 * Returns { imageRef, publicId } where imageRef is a relative URL path stored in MongoDB.
 *
 * @param {Buffer} buffer
 * @param {string} ext
 * @returns {Promise<{ imageRef: string, publicId: string }>}
 */
const saveToDisk = async (buffer, ext) => {
  const filename    = `${crypto.randomUUID()}${ext}`;
  const safeFilePath = path.join(UPLOAD_DIR, filename);
  await fs.promises.writeFile(safeFilePath, buffer);
  const imageRef = `/uploads/doctors/${filename}`;
  return { imageRef, publicId: imageRef }; // publicId == relative path for local
};

// ── Express middleware factory ────────────────────────────────────────────────
/**
 * Returns an Express middleware that:
 *   1. Accepts multipart/form-data via Multer (memory storage, 2 MB limit)
 *   2. Decodes, validates, strips metadata, and re-encodes with Sharp
 *   3. Saves to Cloudinary (production) or local disk (development)
 *   4. Attaches to req.file:
 *        relativePath  — URL/path stored in MongoDB
 *        publicId      — Cloudinary public_id (production) or relative path (dev)
 *        contentType   — confirmed MIME type
 *
 * @param {string} fieldName  multipart field name (default: 'profileImage')
 */
const handleDoctorImageUpload = (fieldName = 'profileImage') => {
  const uploadSingle = memoryUpload.single(fieldName);

  return (req, res, next) => {
    uploadSingle(req, res, async (err) => {
      if (err) {
        if (err.code === 'LIMIT_FILE_SIZE') {
          return res.status(400).json({ success: false, code: 'FILE_TOO_LARGE',    message: 'Image size exceeds the 2 MB limit. Please select a smaller photo.' });
        }
        if (err.code === 'INVALID_FILE_TYPE') {
          return res.status(400).json({ success: false, code: 'INVALID_FILE_TYPE', message: err.message });
        }
        return res.status(400).json({ success: false, code: 'UPLOAD_ERROR',       message: err.message || 'Error uploading file' });
      }

      // No file — proceed cleanly (allows JSON-only updates)
      if (!req.file) return next();

      // Decode → validate → re-encode
      let reencoded;
      try {
        reencoded = await decodeAndReencode(req.file.buffer);
      } catch (decodeErr) {
        return res.status(400).json({ success: false, code: decodeErr.code || 'INVALID_IMAGE_CONTENT', message: decodeErr.message });
      }

      // Store
      try {
        const { imageRef, publicId } = USE_CLOUDINARY
          ? await saveToCloudinary(reencoded.buffer, reencoded.ext)
          : await saveToDisk(reencoded.buffer, reencoded.ext);

        req.file.relativePath = imageRef;
        req.file.publicId     = publicId;
        req.file.contentType  = reencoded.mime;

        next();
      } catch (storeErr) {
        console.error('Image storage error:', storeErr.message);
        return res.status(500).json({ success: false, code: 'STORAGE_WRITE_ERROR', message: 'Failed to save uploaded photo to storage.' });
      }
    });
  };
};

// ── Cleanup helper ─────────────────────────────────────────────────────────────
/**
 * Removes a previously stored doctor profile image.
 *
 * Accepts either:
 *   - A local relative path  (/uploads/doctors/uuid.jpg)  — dev mode
 *   - A Cloudinary public_id (medicare/doctors/uuid)       — production
 *   - A Cloudinary HTTPS URL (https://res.cloudinary.com/…)
 *
 * Returns true if successfully deleted, false otherwise.
 * Never throws — cleanup failures must not block the primary operation.
 *
 * @param {string} imageRef
 * @returns {Promise<boolean>}
 */
const deleteDoctorImage = async (imageRef) => {
  if (!imageRef || typeof imageRef !== 'string') return false;

  // ── Local path (dev mode) ──────────────────────────────────────────────────
  if (imageRef.startsWith('/uploads/doctors/')) {
    const filename = path.basename(imageRef);
    if (!/^[a-zA-Z0-9_-]+\.(jpg|jpeg|png|webp)$/i.test(filename)) return false;

    const targetPath = path.join(UPLOAD_DIR, filename);
    // Directory-traversal guard
    if (!targetPath.startsWith(UPLOAD_DIR + path.sep) && targetPath !== UPLOAD_DIR) return false;

    try {
      if (fs.existsSync(targetPath)) {
        await fs.promises.unlink(targetPath);
        return true;
      }
      return false;
    } catch (err) {
      console.warn(`Could not remove old doctor profile image (${filename}):`, err.message);
      return false;
    }
  }

  // ── Cloudinary public_id ───────────────────────────────────────────────────
  if (imageRef.startsWith('medicare/doctors/')) {
    const { deleteCloudinaryAsset } = require('./cloudinary');
    return deleteCloudinaryAsset(imageRef);
  }

  // ── Cloudinary HTTPS URL → derive public_id ───────────────────────────────
  if (imageRef.startsWith('https://res.cloudinary.com/')) {
    try {
      // URL pattern: …/image/upload/(optional v12345/)PUBLIC_ID.EXT
      const url      = new URL(imageRef);
      const segments = url.pathname.split('/');
      const uploadIdx = segments.indexOf('upload');
      if (uploadIdx === -1) return false;

      // Skip the version segment if present (starts with 'v' followed by digits)
      let startIdx = uploadIdx + 1;
      if (/^v\d+$/.test(segments[startIdx] || '')) startIdx++;

      // public_id is everything after that point, without the file extension
      const publicIdWithExt = segments.slice(startIdx).join('/');
      const publicId = publicIdWithExt.replace(/\.[^.]+$/, ''); // strip .jpg etc.

      if (!publicId) return false;
      const { deleteCloudinaryAsset } = require('./cloudinary');
      return deleteCloudinaryAsset(publicId);
    } catch {
      return false;
    }
  }

  return false;
};

module.exports = {
  handleDoctorImageUpload,
  deleteDoctorImage,
  UPLOAD_DIR,
  MAX_DIMENSION,
  MAX_PIXELS,
  decodeAndReencode   // Exposed for unit tests only
};
