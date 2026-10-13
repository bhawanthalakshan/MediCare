import React, { useState, useRef, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Upload, X, Image as ImageIcon, AlertCircle } from 'lucide-react';
import { getDoctorImageUrl, handleImageError } from '../utils/imageHelper';

const MAX_FILE_SIZE = 2 * 1024 * 1024; // 2 MB
const ACCEPTED_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];

/**
 * Professional healthcare doctor image upload and preview component.
 *
 * Props:
 * - currentImageUrl: String (existing database image URL/path)
 * - onFileSelect: Function(file) (called when a valid file is picked)
 * - onRemove: Function() (called when user removes current or selected image)
 * - disabled: Boolean
 * - label: String
 */
const ImageUpload = ({
  currentImageUrl = '',
  onFileSelect,
  onRemove,
  disabled = false,
  label = 'Doctor Profile Photo'
}) => {
  const { t } = useTranslation();
  const fileInputRef = useRef(null);

  const [previewUrl, setPreviewUrl] = useState(null);
  const [selectedFile, setSelectedFile] = useState(null);
  const [validationError, setValidationError] = useState('');

  // Update preview when currentImageUrl changes from external prop
  useEffect(() => {
    if (!selectedFile) {
      setPreviewUrl(currentImageUrl ? getDoctorImageUrl(currentImageUrl) : null);
    }
  }, [currentImageUrl, selectedFile]);

  // Clean up object URLs to prevent browser memory leaks
  useEffect(() => {
    return () => {
      if (previewUrl && previewUrl.startsWith('blob:')) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  const handleFileChange = (e) => {
    setValidationError('');
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate type
    if (!ACCEPTED_TYPES.includes(file.type.toLowerCase())) {
      setValidationError('Please select a valid image file (JPEG, PNG, or WebP).');
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    // Validate size (2 MB)
    if (file.size > MAX_FILE_SIZE) {
      const sizeMB = (file.size / (1024 * 1024)).toFixed(1);
      setValidationError(`Image is too large (${sizeMB} MB). Maximum allowed size is 2 MB.`);
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    // Revoke previous blob if any
    if (previewUrl && previewUrl.startsWith('blob:')) {
      URL.revokeObjectURL(previewUrl);
    }

    const objectUrl = URL.createObjectURL(file);
    setSelectedFile(file);
    setPreviewUrl(objectUrl);

    if (onFileSelect) {
      onFileSelect(file);
    }
  };

  const handleRemove = () => {
    if (previewUrl && previewUrl.startsWith('blob:')) {
      URL.revokeObjectURL(previewUrl);
    }
    setSelectedFile(null);
    setPreviewUrl(null);
    setValidationError('');
    if (fileInputRef.current) fileInputRef.current.value = '';

    if (onRemove) {
      onRemove();
    }
  };

  const displayImage = previewUrl || (currentImageUrl ? getDoctorImageUrl(currentImageUrl) : null);

  return (
    <div className="form-group" style={{ marginBottom: '1.5rem' }}>
      <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', marginBottom: '0.5rem' }}>
        <ImageIcon size={15} style={{ color: 'var(--color-primary)' }} />
        <span>{label}</span>
      </label>

      {validationError && (
        <div
          role="alert"
          style={{
            backgroundColor: 'var(--color-danger-bg)',
            color: 'var(--color-danger)',
            padding: '0.5rem 0.75rem',
            borderRadius: 'var(--radius-sm)',
            fontSize: '0.85rem',
            marginBottom: '0.75rem',
            display: 'flex',
            alignItems: 'center',
            gap: '0.4rem'
          }}
        >
          <AlertCircle size={15} style={{ flexShrink: 0 }} />
          <span>{validationError}</span>
        </div>
      )}

      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '1.25rem',
          padding: '1rem',
          backgroundColor: 'var(--color-surface)',
          border: '1px dashed var(--color-border)',
          borderRadius: 'var(--radius-md)',
          flexWrap: 'wrap'
        }}
      >
        {/* Preview Avatar Box */}
        <div
          style={{
            position: 'relative',
            width: '90px',
            height: '90px',
            borderRadius: '50%',
            overflow: 'hidden',
            backgroundColor: '#F1F5F9',
            border: '2px solid var(--color-primary-light)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0
          }}
        >
          {displayImage ? (
            <img
              src={displayImage}
              alt="Doctor Preview"
              onError={handleImageError}
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'cover'
              }}
            />
          ) : (
            <div style={{ textAlign: 'center', color: 'var(--color-text-light)' }}>
              <ImageIcon size={32} />
            </div>
          )}
        </div>

        {/* Action Controls & Guidelines */}
        <div style={{ flex: 1, minWidth: '200px' }}>
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '0.4rem' }}>
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileChange}
              accept="image/jpeg,image/png,image/webp"
              disabled={disabled}
              style={{ display: 'none' }}
              id="doctor-photo-input"
            />

            <button
              type="button"
              disabled={disabled}
              onClick={() => fileInputRef.current?.click()}
              className="btn btn-secondary btn-sm"
              style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}
            >
              <Upload size={14} />
              <span>{displayImage ? 'Change Photo' : 'Upload Photo'}</span>
            </button>

            {displayImage && (
              <button
                type="button"
                disabled={disabled}
                onClick={handleRemove}
                className="btn btn-outline btn-sm"
                style={{
                  color: 'var(--color-danger)',
                  borderColor: 'rgba(220, 38, 38, 0.4)',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.35rem'
                }}
              >
                <X size={14} />
                <span>Remove</span>
              </button>
            )}
          </div>

          <p style={{ fontSize: '0.78rem', color: 'var(--color-text-muted)', margin: 0 }}>
            Supported formats: <strong>JPEG, PNG, WebP</strong> (Max 2 MB).
            {selectedFile && (
              <span style={{ display: 'block', color: 'var(--color-primary)', marginTop: '0.2rem' }}>
                Selected: {selectedFile.name} ({(selectedFile.size / 1024).toFixed(0)} KB)
              </span>
            )}
          </p>
        </div>
      </div>
    </div>
  );
};

export default ImageUpload;
