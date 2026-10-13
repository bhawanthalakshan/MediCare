/**
 * Utility helper to resolve and normalize doctor profile picture URLs.
 * Handles local uploads, external URLs, and fallback avatars consistently.
 */

// Safe default professional avatar for doctors without profile pictures
export const DEFAULT_DOCTOR_AVATAR =
  'https://images.unsplash.com/photo-1622253692010-333f2da6031d?auto=format&fit=crop&w=600&q=80';

/**
 * Resolves doctor profile image URL:
 * - If full URL (http/https): returns as-is
 * - If relative local upload (/uploads/doctors/...): returns clean absolute path for proxy or direct access
 * - If null, empty, or undefined: returns DEFAULT_DOCTOR_AVATAR
 */
export const getDoctorImageUrl = (profileImage) => {
  if (!profileImage || typeof profileImage !== 'string' || profileImage.trim() === '') {
    return DEFAULT_DOCTOR_AVATAR;
  }

  const trimmed = profileImage.trim();

  // Full external URL (e.g. Unsplash demo pictures)
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
    return trimmed;
  }

  // Local upload relative path
  if (trimmed.startsWith('/uploads/')) {
    return trimmed;
  }

  if (trimmed.startsWith('uploads/')) {
    return `/${trimmed}`;
  }

  return DEFAULT_DOCTOR_AVATAR;
};

/**
 * Image error fallback handler attached to <img onError={handleImageError} />
 */
export const handleImageError = (e) => {
  e.currentTarget.onerror = null; // Prevent infinite loop if fallback fails
  e.currentTarget.src = DEFAULT_DOCTOR_AVATAR;
};
