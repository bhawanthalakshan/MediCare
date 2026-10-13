import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Calendar, Clock, Plus, Trash2, AlertCircle, CheckCircle } from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import LoadingSpinner from '../../components/LoadingSpinner';
import DashboardLayout from '../../components/DashboardLayout';

const Availability = () => {
  const { t } = useTranslation();
  const { user } = useAuth();

  const [doctorId, setDoctorId] = useState(null);
  const [slots, setSlots] = useState([]);
  const [loading, setLoading] = useState(true);

  const [date, setDate] = useState('');
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('09:30');

  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const fetchDoctorAndSlots = async () => {
    try {
      const meRes = await api.get('/auth/me');
      if (meRes.data.success && meRes.data.data.profile) {
        const docObj = meRes.data.data.profile;
        setDoctorId(docObj._id);

        const slotRes = await api.get(`/availability/${docObj._id}`);
        if (slotRes.data.success) {
          setSlots(slotRes.data.data);
        }
      }
    } catch (err) {
      console.error('Failed to load doctor slots:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDoctorAndSlots();
  }, []);

  const handleCreateSlot = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (startTime >= endTime) {
      setError('Start time must be earlier than end time.');
      return;
    }

    setSubmitting(true);

    try {
      const res = await api.post('/availability', {
        date,
        startTime,
        endTime
      });

      if (res.data.success) {
        setSuccess('Availability slot created successfully');
        fetchDoctorAndSlots();
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create slot');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteSlot = async (slotId) => {
    if (window.confirm('Delete this availability slot?')) {
      try {
        await api.delete(`/availability/${slotId}`);
        fetchDoctorAndSlots();
      } catch (err) {
        alert(err.response?.data?.message || 'Failed to delete slot');
      }
    }
  };

  if (loading) return <DashboardLayout title={t('nav.availability')}><LoadingSpinner text="Loading availability schedule..." /></DashboardLayout>;

  const todayStr = new Date().toISOString().split('T')[0];

  return (
    <DashboardLayout title={t('nav.availability')}>
      <div className="page-header">
        <h1 className="page-title">{t('dashboard.manageSlots')}</h1>
        <p className="page-subtitle">Define available working dates and time slots for patient appointments.
        </p>
      </div>

      <div className="grid-2col-responsive" style={{ gap: '1.5rem', alignItems: 'start' }}>
        {/* Create Slot Form */}
        <div className="card">
          <h3 style={{ fontSize: '1.15rem', fontWeight: '600', color: 'var(--color-navy)', marginBottom: '1.25rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
            <Plus size={18} style={{ color: 'var(--color-primary)' }} /> Add Available Time Slot
          </h3>

          {success && (
            <div style={{ backgroundColor: 'var(--color-success-bg)', color: 'var(--color-success)', padding: '0.75rem', borderRadius: '6px', fontSize: '0.85rem', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <CheckCircle size={16} /> {success}
            </div>
          )}

          {error && (
            <div style={{ backgroundColor: 'var(--color-danger-bg)', color: 'var(--color-danger)', padding: '0.75rem', borderRadius: '6px', fontSize: '0.85rem', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <AlertCircle size={16} /> {error}
            </div>
          )}

          <form onSubmit={handleCreateSlot}>
            <div className="form-group">
              <label className="form-label">{t('booking.dateLabel')}</label>
              <input
                type="date"
                className="form-input"
                required
                min={todayStr}
                value={date}
                onChange={(e) => setDate(e.target.value)}
              />
            </div>

            <div className="grid-2col-responsive">
              <div className="form-group">
                <label className="form-label">Start Time</label>
                <input
                  type="time"
                  className="form-input"
                  required
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                />
              </div>

              <div className="form-group">
                <label className="form-label">End Time</label>
                <input
                  type="time"
                  className="form-input"
                  required
                  value={endTime}
                  onChange={(e) => setEndTime(e.target.value)}
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="btn btn-primary btn-lg"
              style={{ width: '100%', marginTop: '0.5rem' }}
            >
              <Plus size={18} /> {submitting ? t('common.loading') : 'Add Time Slot'}
            </button>
          </form>
        </div>

        {/* Existing Slots Grid */}
        <div className="card">
          <h3 style={{ fontSize: '1.15rem', fontWeight: '600', color: 'var(--color-navy)', marginBottom: '1.25rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
            <Calendar size={18} style={{ color: 'var(--color-primary)' }} /> Published Availability Slots
          </h3>

          {slots.length === 0 ? (
            <p style={{ fontSize: '0.9rem', color: 'var(--color-text-muted)' }}>No schedule slots added yet.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', maxHeight: '450px', overflowY: 'auto' }}>
              {slots.map((slot) => (
                <div
                  key={slot._id}
                  style={{
                    display: 'flex',
                    justify: 'space-between',
                    alignItems: 'center',
                    padding: '0.75rem 1rem',
                    border: '1px solid var(--color-border)',
                    borderRadius: '6px',
                    backgroundColor: '#F8FAFC'
                  }}
                >
                  <div>
                    <div style={{ fontWeight: '600', color: 'var(--color-navy)', fontSize: '0.9rem' }}>{slot.date}</div>
                    <div style={{ fontSize: '0.85rem', color: 'var(--color-text-muted)', display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                      <Clock size={14} /> {slot.startTime} - {slot.endTime}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteSlot(slot._id)}
                    style={{ background: 'none', border: 'none', color: 'var(--color-danger)', cursor: 'pointer', padding: '4px' }}
                    title="Delete Slot"
                  >
                    <Trash2 size={18} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
};

export default Availability;
