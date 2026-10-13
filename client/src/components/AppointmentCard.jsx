import React from 'react';
import { useTranslation } from 'react-i18next';
import { Calendar, Clock, FileText, CheckCircle, XCircle, RefreshCw, User } from 'lucide-react';
import { getDoctorImageUrl, handleImageError } from '../utils/imageHelper';

const StatusBadge = ({ status }) => {
  const { t } = useTranslation();
  const map = {
    pending:   { cls: 'badge-pending',   label: t('status.pending') },
    confirmed: { cls: 'badge-confirmed', label: t('status.confirmed') },
    completed: { cls: 'badge-completed', label: t('status.completed') },
    cancelled: { cls: 'badge-cancelled', label: t('status.cancelled') },
    rejected:  { cls: 'badge-rejected',  label: t('status.rejected') },
  };
  const { cls, label } = map[status] || { cls: '', label: status };
  return <span className={`badge ${cls}`}>{label}</span>;
};

const AppointmentCard = ({ appointment, onStatusChange, onReschedule, userRole }) => {
  const { t } = useTranslation();

  const doctorName  = appointment.doctorId?.userId?.name || 'Doctor';
  const patientName = appointment.patientId?.userId?.name || 'Patient';
  const specName    = appointment.doctorId?.specializationId?.name || '';

  const isPending   = appointment.status === 'pending';
  const isConfirmed = appointment.status === 'confirmed';
  const isActive    = isPending || isConfirmed;

  return (
    <div className="appt-card">
      {/* Header row */}
      <div className="appt-card-header">
        <div className="appt-doctor-row">
          {userRole === 'patient' && appointment.doctorId && (
            <img
              src={getDoctorImageUrl(appointment.doctorId?.profileImage)}
              alt={doctorName}
              onError={handleImageError}
              className="appt-doctor-avatar"
            />
          )}
          {userRole === 'doctor' && (
            <div style={{
              width: 38, height: 38, borderRadius: '50%',
              background: 'var(--color-primary-light)', color: 'var(--color-primary)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              flexShrink: 0, fontSize: '0.85rem', fontWeight: 700
            }}>
              {patientName.charAt(0)}
            </div>
          )}
          <div>
            <div className="appt-ref">REF: {appointment.appointmentReference}</div>
            <div className="appt-doctor-name">
              {userRole === 'patient' ? `Dr. ${doctorName}` : patientName}
            </div>
            {specName && <div className="appt-spec">{specName}</div>}
          </div>
        </div>
        <StatusBadge status={appointment.status} />
      </div>

      {/* Meta row */}
      <div className="appt-meta-row">
        <span className="appt-meta-item">
          <Calendar size={14} style={{ color: 'var(--color-primary)' }} />
          {appointment.date}
        </span>
        <span className="appt-meta-item">
          <Clock size={14} style={{ color: 'var(--color-primary)' }} />
          {appointment.time}
        </span>
        {appointment.reason && (
          <span className="appt-meta-item" style={{ flex: '1 1 100%' }}>
            <FileText size={14} style={{ color: 'var(--color-text-faint)' }} />
            <span style={{ color: 'var(--color-text-muted)' }}>{appointment.reason}</span>
          </span>
        )}
      </div>

      {/* Action buttons */}
      <div className="appt-actions">
        {/* Doctor actions */}
        {userRole === 'doctor' && isPending && (
          <>
            <button type="button" className="btn btn-primary btn-sm"
              onClick={() => onStatusChange(appointment._id, 'confirmed')}>
              <CheckCircle size={14} /> {t('actions.confirm')}
            </button>
            <button type="button" className="btn btn-secondary btn-sm"
              onClick={() => onStatusChange(appointment._id, 'rejected')}>
              <XCircle size={14} /> {t('actions.reject')}
            </button>
          </>
        )}
        {userRole === 'doctor' && isConfirmed && (
          <button type="button" className="btn btn-primary btn-sm"
            onClick={() => onStatusChange(appointment._id, 'completed')}>
            <CheckCircle size={14} /> {t('actions.markCompleted')}
          </button>
        )}

        {/* Reschedule (patient) */}
        {isActive && onReschedule && (
          <button type="button" className="btn btn-outline btn-sm"
            onClick={() => onReschedule(appointment)}>
            <RefreshCw size={14} /> {t('actions.reschedule')}
          </button>
        )}

        {/* Cancel */}
        {isActive && (
          <button type="button" className="btn btn-danger btn-sm"
            onClick={() => onStatusChange(appointment._id, 'cancelled')}>
            <XCircle size={14} /> {t('actions.cancel')}
          </button>
        )}
      </div>
    </div>
  );
};

export default AppointmentCard;
