import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Calendar, Clock, FileText, CheckCircle, AlertCircle } from 'lucide-react';
import Modal from '../../components/Modal';
import api from '../../services/api';
import { getDoctorImageUrl, handleImageError } from '../../utils/imageHelper';

const BookAppointmentModal = ({ isOpen, onClose, doctor, availabilities = [], onBookingSuccess }) => {
  const { t } = useTranslation();

  const [step, setStep] = useState(1);
  const [selectedDate, setSelectedDate] = useState('');
  const [selectedTime, setSelectedTime] = useState('');
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [confirmedAppointment, setConfirmedAppointment] = useState(null);

  // Group unique dates from availabilities
  const availableDates = [...new Set(availabilities.filter((a) => a.isAvailable).map((a) => a.date))];

  // Filter slots for selected date
  const timeSlots = availabilities.filter((a) => a.date === selectedDate && a.isAvailable);

  const doctorName = doctor?.userId ? doctor.userId.name : 'Dr. Specialist';
  const specName = doctor?.specializationId ? doctor.specializationId.name : '';

  const handleDateSelect = (date) => {
    setSelectedDate(date);
    setSelectedTime('');
    setStep(2);
  };

  const handleTimeSelect = (time) => {
    setSelectedTime(time);
    setStep(3);
  };

  const handleReasonSubmit = (e) => {
    e.preventDefault();
    if (!reason.trim()) {
      setError('Please specify an appointment reason');
      return;
    }
    setError('');
    setStep(4);
  };

  const handleConfirmBooking = async () => {
    setSubmitting(true);
    setError('');
    try {
      const res = await api.post('/appointments', {
        doctorId: doctor._id,
        date: selectedDate,
        time: selectedTime,
        reason
      });

      if (res.data.success) {
        setConfirmedAppointment(res.data.data);
        setStep(5); // Success confirmation step
        if (onBookingSuccess) {
          onBookingSuccess();
        }
      }
    } catch (err) {
      const status = err.response?.status;
      const code = err.response?.data?.code;
      if (status === 409 || code === 'SLOT_NOT_AVAILABLE' || code === 'APPOINTMENT_SLOT_UNAVAILABLE') {
        setError(err.response?.data?.message || t('auth.slotUnavailable'));
        if (onBookingSuccess) {
          onBookingSuccess();
        }
      } else {
        setError(err.response?.data?.message || 'Failed to book appointment. Please select another slot.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={t('booking.title')}>
      {/* Doctor Summary Header with Picture */}
      {doctor && (
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', padding: '0.75rem', backgroundColor: '#F8FAFC', borderRadius: '8px', marginBottom: '1.25rem', border: '1px solid var(--color-border)' }}>
          <img
            src={getDoctorImageUrl(doctor?.profileImage)}
            alt={doctorName}
            onError={handleImageError}
            style={{ width: '44px', height: '44px', borderRadius: '50%', objectFit: 'cover', border: '1px solid var(--color-border)' }}
          />
          <div>
            <div style={{ fontWeight: '600', color: 'var(--color-navy)', fontSize: '0.95rem' }}>{doctorName}</div>
            <div style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)' }}>{specName} {doctor?.qualification ? `• ${doctor.qualification}` : ''}</div>
          </div>
        </div>
      )}
      {error && (
        <div style={{ backgroundColor: 'var(--color-danger-bg)', color: 'var(--color-danger)', padding: '0.75rem', borderRadius: '6px', fontSize: '0.85rem', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <AlertCircle size={16} /> {error}
        </div>
      )}

      {/* Step 1: Select Date */}
      {step === 1 && (
        <div>
          <h4 style={{ fontSize: '0.95rem', fontWeight: '600', color: 'var(--color-navy)', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
            <Calendar size={18} style={{ color: 'var(--color-primary)' }} /> {t('booking.step2')}
          </h4>
          <p style={{ fontSize: '0.85rem', color: 'var(--color-text-muted)', marginBottom: '1rem' }}>
            {t('booking.selectDatePrompt')} for <strong>{doctorName}</strong>:
          </p>

          {availableDates.length === 0 ? (
            <p style={{ fontSize: '0.85rem', color: 'var(--color-warning)' }}>{t('booking.noSlotsOnDate')}</p>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(130px, 1fr))', gap: '0.75rem' }}>
              {availableDates.map((date) => (
                <button
                  key={date}
                  type="button"
                  onClick={() => handleDateSelect(date)}
                  className="btn btn-outline btn-sm"
                  style={{ width: '100%', justifyContent: 'center' }}
                >
                  {date}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Step 2: Select Time Slot */}
      {step === 2 && (
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
            <h4 style={{ fontSize: '0.95rem', fontWeight: '600', color: 'var(--color-navy)' }}>
              {t('booking.step3')} ({selectedDate})
            </h4>
            <button type="button" onClick={() => setStep(1)} className="btn btn-secondary btn-sm">Change Date</button>
          </div>

          {timeSlots.length === 0 ? (
            <p style={{ fontSize: '0.85rem', color: 'var(--color-warning)' }}>{t('booking.noSlotsOnDate')}</p>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(110px, 1fr))', gap: '0.75rem' }}>
              {timeSlots.map((slot) => (
                <button
                  key={slot._id}
                  type="button"
                  onClick={() => handleTimeSelect(slot.startTime)}
                  className="btn btn-primary btn-sm"
                  style={{ width: '100%', justifyContent: 'center' }}
                >
                  {slot.startTime}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Step 3: Enter Reason */}
      {step === 3 && (
        <form onSubmit={handleReasonSubmit}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
            <h4 style={{ fontSize: '0.95rem', fontWeight: '600', color: 'var(--color-navy)' }}>
              {t('booking.step4')}
            </h4>
            <span style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)' }}>{selectedDate} at {selectedTime}</span>
          </div>

          <div className="form-group">
            <label className="form-label">{t('booking.reasonLabel')}</label>
            <textarea
              className="form-textarea"
              rows={3}
              required
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder={t('booking.reasonPlaceholder')}
            ></textarea>
          </div>

          <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end' }}>
            <button type="button" onClick={() => setStep(2)} className="btn btn-secondary btn-sm">Back</button>
            <button type="submit" className="btn btn-primary btn-sm">Next: Review</button>
          </div>
        </form>
      )}

      {/* Step 4: Review & Confirm */}
      {step === 4 && (
        <div>
          <h4 style={{ fontSize: '0.95rem', fontWeight: '600', color: 'var(--color-navy)', marginBottom: '1rem' }}>
            {t('booking.confirmTitle')}
          </h4>

          <div style={{ backgroundColor: '#F8FAFC', padding: '1rem', borderRadius: '6px', fontSize: '0.9rem', marginBottom: '1.25rem' }}>
            <div style={{ marginBottom: '0.4rem' }}><strong>{t('booking.doctorLabel')}:</strong> {doctorName}</div>
            <div style={{ marginBottom: '0.4rem' }}><strong>{t('booking.specLabel')}:</strong> {specName}</div>
            <div style={{ marginBottom: '0.4rem' }}><strong>{t('booking.dateLabel')}:</strong> {selectedDate}</div>
            <div style={{ marginBottom: '0.4rem' }}><strong>{t('booking.timeLabel')}:</strong> {selectedTime}</div>
            <div><strong>{t('booking.reasonLabel')}:</strong> {reason}</div>
          </div>

          <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end' }}>
            <button type="button" onClick={() => setStep(3)} className="btn btn-secondary btn-sm">Back</button>
            <button
              type="button"
              disabled={submitting}
              onClick={handleConfirmBooking}
              className="btn btn-primary btn-sm"
            >
              <CheckCircle size={16} /> {submitting ? t('common.loading') : t('booking.confirmBtn')}
            </button>
          </div>
        </div>
      )}

      {/* Step 5: Success Confirmation */}
      {step === 5 && confirmedAppointment && (
        <div style={{ textAlign: 'center', padding: '1rem 0' }}>
          <div style={{ backgroundColor: 'var(--color-success-bg)', color: 'var(--color-success)', width: '50px', height: '50px', borderRadius: '50%', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', marginBottom: '1rem' }}>
            <CheckCircle size={28} />
          </div>
          <h3 style={{ fontSize: '1.25rem', fontWeight: '700', color: 'var(--color-navy)', marginBottom: '0.35rem' }}>
            {t('booking.successTitle')}
          </h3>
          <p style={{ fontSize: '0.9rem', color: 'var(--color-text-muted)', marginBottom: '1.25rem' }}>
            {t('booking.successMsg')}
          </p>

          <div style={{ backgroundColor: '#F0FDFA', border: '1px solid var(--color-primary-light)', padding: '0.85rem', borderRadius: '6px', marginBottom: '1.5rem', textAlign: 'left', fontSize: '0.85rem' }}>
            <div><strong>Reference:</strong> <span style={{ color: 'var(--color-primary)', fontWeight: '700' }}>{confirmedAppointment.appointmentReference}</span></div>
            <div><strong>Doctor:</strong> {doctorName}</div>
            <div><strong>Date & Time:</strong> {selectedDate} at {selectedTime}</div>
          </div>

          <button type="button" onClick={onClose} className="btn btn-primary btn-sm">
            Close & View My Appointments
          </button>
        </div>
      )}
    </Modal>
  );
};

export default BookAppointmentModal;
