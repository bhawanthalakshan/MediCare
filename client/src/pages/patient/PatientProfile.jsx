import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { User, Mail, Phone, Calendar, MapPin, Save, CheckCircle, AlertCircle } from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import LoadingSpinner from '../../components/LoadingSpinner';
import DashboardLayout from '../../components/DashboardLayout';

const PatientProfile = () => {
  const { t } = useTranslation();
  const { user, updateProfileState } = useAuth();

  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [gender, setGender] = useState('Unspecified');
  const [address, setAddress] = useState('');

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const res = await api.get('/patients/profile');
        if (res.data.success) {
          const profile = res.data.data;
          if (profile.dateOfBirth) {
            setDateOfBirth(new Date(profile.dateOfBirth).toISOString().split('T')[0]);
          }
          if (profile.gender) setGender(profile.gender);
          if (profile.address) setAddress(profile.address);
          if (profile.userId) {
            setName(profile.userId.name);
            setPhone(profile.userId.phone);
          }
        }
      } catch (err) {
        console.error('Failed to load profile:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage('');
    setError('');
    setSubmitting(true);

    try {
      const res = await api.put('/patients/profile', {
        name,
        phone,
        dateOfBirth: dateOfBirth || null,
        gender,
        address
      });

      if (res.data.success) {
        setMessage('Profile updated successfully');
        updateProfileState(res.data.data);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update profile');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <LoadingSpinner text="Loading profile..." />;

  return (
    <DashboardLayout title={t('nav.profile')}>
      <div style={{ maxWidth: '640px' }}>
        <div className="page-header" style={{ marginBottom: '1.5rem' }}>
          <div>
            <h1 className="page-title">{t('nav.profile')}</h1>
            <p className="page-subtitle">Manage your personal information and contact preferences</p>
          </div>
        </div>

        <div className="card">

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
              <label className="form-label">{t('auth.fullName')}</label>
              <input
                type="text"
                className="form-input"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>

            <div className="form-group">
              <label className="form-label">{t('auth.email')}</label>
              <input
                type="email"
                className="form-input"
                disabled
                value={user?.email || ''}
                style={{ backgroundColor: '#F1F5F9', cursor: 'not-allowed' }}
              />
            </div>

            <div className="form-group">
              <label className="form-label">{t('auth.phone')}</label>
              <input
                type="text"
                className="form-input"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
            </div>

            <div className="grid-2col-responsive">
              <div className="form-group">
                <label className="form-label">{t('auth.dob')}</label>
                <input
                  type="date"
                  className="form-input"
                  value={dateOfBirth}
                  onChange={(e) => setDateOfBirth(e.target.value)}
                />
              </div>

              <div className="form-group">
                <label className="form-label">{t('auth.gender')}</label>
                <select className="form-select" value={gender} onChange={(e) => setGender(e.target.value)}>
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other">Other</option>
                  <option value="Unspecified">Unspecified</option>
                </select>
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">{t('auth.address')}</label>
              <textarea
                className="form-textarea"
                rows={3}
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Enter your street address..."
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

export default PatientProfile;
