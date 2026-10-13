import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Calendar, Clock, RefreshCw, AlertCircle } from 'lucide-react';
import Modal from '../../components/Modal';
import api from '../../services/api';

const RescheduleModal = ({ isOpen, onClose, appointment, onRescheduled }) => {
  const { t } = useTranslation();
  const [date, setDate] = useState(appointment?.date || '');
  const [time, setTime] = useState(appointment?.time || '');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!date || !time) {
      setError('Please select both date and time');
      return;
    }

    setError('');
    setSubmitting(true);

    try {
      const res = await api.post(`/appointments/${appointment._id}/reschedule`, { date, time });
      if (res.data.success) {
        onRescheduled();
        onClose();
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to reschedule appointment');
    } finally {
      setSubmitting(false);
    }
  };

  if (!appointment) return null;

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={t('actions.reschedule')}>
      {error && (
        <div style={{ backgroundColor: 'var(--color-danger-bg)', color: 'var(--color-danger)', padding: '0.75rem', borderRadius: '6px', fontSize: '0.85rem', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <AlertCircle size={16} /> {error}
        </div>
      )}

      <form onSubmit={handleSubmit}>
        <div style={{ fontSize: '0.85rem', color: 'var(--color-text-muted)', marginBottom: '1rem' }}>
          Rescheduling Appointment Ref: <strong>{appointment.appointmentReference}</strong>
        </div>

        <div className="form-group">
          <label className="form-label">{t('booking.dateLabel')}</label>
          <input
            type="date"
            className="form-input"
            required
            value={date}
            min={new Date().toISOString().split('T')[0]}
            onChange={(e) => setDate(e.target.value)}
          />
        </div>

        <div className="form-group">
          <label className="form-label">{t('booking.timeLabel')}</label>
          <input
            type="time"
            className="form-input"
            required
            value={time}
            onChange={(e) => setTime(e.target.value)}
          />
        </div>

        <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end', marginTop: '1.25rem' }}>
          <button type="button" onClick={onClose} className="btn btn-secondary btn-sm">{t('actions.close')}</button>
          <button type="submit" disabled={submitting} className="btn btn-primary btn-sm">
            <RefreshCw size={16} /> {submitting ? t('common.loading') : t('actions.reschedule')}
          </button>
        </div>
      </form>
    </Modal>
  );
};

export default RescheduleModal;
