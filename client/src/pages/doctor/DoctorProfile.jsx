import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Stethoscope, Award, Clock, Save, CheckCircle, AlertCircle, Image } from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import LoadingSpinner from '../../components/LoadingSpinner';
import ImageUpload from '../../components/ImageUpload';
import DashboardLayout from '../../components/DashboardLayout';

const DoctorProfile = () => {
  const { t } = useTranslation();
  const { user, updateProfileState } = useAuth();

  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [specializationId, setSpecializationId] = useState('');
  const [specializations, setSpecializations] = useState([]);
  const [qualification, setQualification] = useState('');
  const [experience, setExperience] = useState(0);
  const [bio, setBio] = useState('');
  const [licenseNumber, setLicenseNumber] = useState('');
  const [profileImage, setProfileImage] = useState('');
  const [selectedFile, setSelectedFile] = useState(null);
  const [removeImage, setRemoveImage] = useState(false);

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchDoctorProfileData = async () => {
      try {
        const [meRes, specRes] = await Promise.all([
          api.get('/auth/me'),
          api.get('/specializations')
        ]);

        if (specRes.data.success) setSpecializations(specRes.data.data);

        if (meRes.data.success && meRes.data.data.profile) {
          const doc = meRes.data.data.profile;
          if (doc.specializationId) setSpecializationId(doc.specializationId._id || doc.specializationId);
          if (doc.qualification) setQualification(doc.qualification);
          if (doc.experience !== undefined) setExperience(doc.experience);
          if (doc.bio) setBio(doc.bio);
          if (doc.licenseNumber) setLicenseNumber(doc.licenseNumber);
          if (doc.profileImage) setProfileImage(doc.profileImage);
          if (meRes.data.data.name) setName(meRes.data.data.name);
          if (meRes.data.data.phone) setPhone(meRes.data.data.phone);
        }
      } catch (err) {
        console.error('Failed to load doctor profile:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchDoctorProfileData();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage('');
    setError('');
    setSubmitting(true);

    try {
      let res;
      if (selectedFile || removeImage) {
        const formData = new FormData();
        formData.append('name', name);
        formData.append('phone', phone);
        formData.append('specializationId', specializationId);
        formData.append('qualification', qualification);
        formData.append('experience', String(Number(experience) || 0));
        formData.append('bio', bio);
        formData.append('licenseNumber', licenseNumber);
        if (selectedFile) {
          formData.append('profileImage', selectedFile);
        }
        if (removeImage) {
          formData.append('removeImage', 'true');
        }

        res = await api.put('/doctors/profile', formData, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });
      } else {
        res = await api.put('/doctors/profile', {
          name,
          phone,
          specializationId,
          qualification,
          experience: Number(experience),
          bio,
          licenseNumber,
          profileImage
        });
      }

      if (res.data.success) {
        setMessage('Professional profile updated successfully');
        updateProfileState(res.data.data);
        if (res.data.data?.profileImage !== undefined) {
          setProfileImage(res.data.data.profileImage);
        }
        setSelectedFile(null);
        setRemoveImage(false);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update profile');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <DashboardLayout title="Profile"><LoadingSpinner text="Loading professional credentials..." /></DashboardLayout>;

  return (
    <DashboardLayout title="Profile">
      <div style={{ maxWidth: '680px' }}>
        <div className="card">
          <h2 style={{ fontSize: '1.5rem', fontWeight: '700', color: 'var(--color-navy)', marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Stethoscope size={22} style={{ color: 'var(--color-primary)' }} /> Doctor Professional Profile
          </h2>

          {message && (
            <div style={{ backgroundColor: 'var(--color-success-bg)', color: 'var(--color-success)', padding: '0.75rem', borderRadius: '6px', fontSize: '0.85rem', marginBottom: '1.25rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <CheckCircle size={16} /> {message}
            </div>
          )}

          {error && (
            <div style={{ backgroundColor: 'var(--color-danger-bg)', color: 'var(--color-danger)', padding: '0.75rem', borderRadius: '6px', fontSize: '0.85rem', marginBottom: '1.25rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <AlertCircle size={16} /> {error}
            </div>
          )}

          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label className="form-label">Doctor Name</label>
              <input
                type="text"
                className="form-input"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>

            <div className="grid-2col-responsive">
              <div className="form-group">
                <label className="form-label">{t('auth.phone')}</label>
                <input
                  type="text"
                  className="form-input"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                />
              </div>

              <div className="form-group">
                <label className="form-label">{t('doctors.filterBySpec')}</label>
                <select className="form-select" required value={specializationId} onChange={(e) => setSpecializationId(e.target.value)}>
                  <option value="">Select Specialization</option>
                  {specializations.map((spec) => (
                    <option key={spec._id} value={spec._id}>
                      {spec.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid-2col-responsive">
              <div className="form-group">
                <label className="form-label">{t('doctors.qualification')}</label>
                <input
                  type="text"
                  className="form-input"
                  required
                  value={qualification}
                  onChange={(e) => setQualification(e.target.value)}
                  placeholder="e.g. MBBS, MD (Cardiology)"
                />
              </div>

              <div className="form-group">
                <label className="form-label">Years of Experience</label>
                <input
                  type="number"
                  className="form-input"
                  min={0}
                  max={60}
                  value={experience}
                  onChange={(e) => setExperience(e.target.value)}
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">{t('doctors.license')}</label>
              <input
                type="text"
                className="form-input"
                value={licenseNumber}
                onChange={(e) => setLicenseNumber(e.target.value)}
                placeholder="SLMC Registration Number..."
              />
            </div>

            <ImageUpload
              currentImageUrl={profileImage}
              onFileSelect={(file) => {
                setSelectedFile(file);
                setRemoveImage(false);
              }}
              onRemove={() => {
                setSelectedFile(null);
                setRemoveImage(true);
                setProfileImage('');
              }}
              disabled={submitting}
              label="Doctor Profile Photo"
            />

            <div className="form-group">
              <label className="form-label">{t('doctors.bio')}</label>
              <textarea
                className="form-textarea"
                rows={4}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Write a brief professional summary of your clinical background..."
              ></textarea>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="btn btn-primary btn-lg"
              style={{ width: '100%', marginTop: '0.5rem' }}
            >
              <Save size={18} /> {submitting ? t('common.loading') : t('actions.save')}
            </button>
          </form>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default DoctorProfile;
