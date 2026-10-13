import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Calendar, Clock, CheckCircle, ArrowRight, User } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';
import AppointmentCard from '../../components/AppointmentCard';
import DashboardLayout from '../../components/DashboardLayout';
import { getDoctorImageUrl, handleImageError } from '../../utils/imageHelper';

const DoctorDashboard = () => {
  const { t } = useTranslation();
  const { user } = useAuth();

  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading]           = useState(true);

  const fetchAppointments = async () => {
    try {
      const res = await api.get('/appointments/my');
      if (res.data.success) setAppointments(res.data.data);
    } catch (err) {
      console.error('Failed to load doctor appointments:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchAppointments(); }, []);

  const handleStatusChange = async (id, newStatus) => {
    try {
      await api.patch(`/appointments/${id}/status`, { status: newStatus });
      fetchAppointments();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to update status');
    }
  };

  const pending   = appointments.filter(a => a.status === 'pending');
  const confirmed = appointments.filter(a => a.status === 'confirmed');
  const completed = appointments.filter(a => a.status === 'completed');

  const firstName = user?.name?.split(' ')[0] || 'Doctor';

  return (
    <DashboardLayout title={t('nav.dashboard')}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem', marginBottom: '1.75rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <img
            src={getDoctorImageUrl(user?.profile?.profileImage)}
            alt={user?.name || 'Doctor'}
            onError={handleImageError}
            style={{ width: 52, height: 52, borderRadius: '50%', objectFit: 'cover', border: '2px solid var(--color-primary-light)', flexShrink: 0 }}
          />
          <div>
            <h1 className="page-title" style={{ marginBottom: 0 }}>Dr. {firstName}'s Dashboard</h1>
            <p className="page-subtitle">Review appointments and manage your schedule.</p>
          </div>
        </div>
        <Link to="/doctor/availability" className="btn btn-primary">
          <Calendar size={15} /> {t('dashboard.manageSlots')}
        </Link>
      </div>

      {/* Metric cards */}
      <div className="stats-row">
        <div className="metric-card">
          <div className="metric-icon" style={{ background: 'var(--color-warning-bg)', color: 'var(--color-warning)' }}>
            <Clock size={22} />
          </div>
          <div>
            <div className="metric-value">{pending.length}</div>
            <div className="metric-label">Pending Approvals</div>
          </div>
        </div>

        <div className="metric-card">
          <div className="metric-icon" style={{ background: 'var(--color-info-bg)', color: 'var(--color-info)' }}>
            <Calendar size={22} />
          </div>
          <div>
            <div className="metric-value">{confirmed.length}</div>
            <div className="metric-label">Confirmed Visits</div>
          </div>
        </div>

        <div className="metric-card">
          <div className="metric-icon" style={{ background: 'var(--color-success-bg)', color: 'var(--color-success)' }}>
            <CheckCircle size={22} />
          </div>
          <div>
            <div className="metric-value">{completed.length}</div>
            <div className="metric-label">Completed</div>
          </div>
        </div>
      </div>

      {/* Two-column appointment grid */}
      <div className="grid-2col-responsive">
        {/* Pending requests */}
        <div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem' }}>
            <h2 style={{ fontSize: '1.05rem', fontWeight: 700, color: 'var(--color-navy)' }}>
              {t('dashboard.pendingRequests')}
              {pending.length > 0 && (
                <span style={{ marginLeft: '0.5rem', background: 'var(--color-warning-bg)', color: 'var(--color-warning)', fontSize: '0.72rem', fontWeight: 700, padding: '0.1rem 0.5rem', borderRadius: '9999px' }}>
                  {pending.length}
                </span>
              )}
            </h2>
            <Link to="/doctor/appointments" style={{ fontSize: '0.8rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
              All <ArrowRight size={13} />
            </Link>
          </div>

          {loading ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.875rem' }}>
              {[1,2].map(i => <div key={i} className="skeleton" style={{ height: 110, borderRadius: 10 }} />)}
            </div>
          ) : pending.length === 0 ? (
            <div className="card" style={{ textAlign: 'center', padding: '2rem 1.5rem' }}>
              <div className="empty-state-icon" style={{ margin: '0 auto 0.75rem' }}><User size={22} /></div>
              <div className="empty-state-title">No pending requests</div>
              <div className="empty-state-desc">All appointment requests have been reviewed.</div>
            </div>
          ) : (
            pending.map(app => (
              <AppointmentCard key={app._id} appointment={app} userRole="doctor" onStatusChange={handleStatusChange} />
            ))
          )}
        </div>

        {/* Confirmed visits */}
        <div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem' }}>
            <h2 style={{ fontSize: '1.05rem', fontWeight: 700, color: 'var(--color-navy)' }}>
              Confirmed Schedule
              {confirmed.length > 0 && (
                <span style={{ marginLeft: '0.5rem', background: 'var(--color-info-bg)', color: 'var(--color-info)', fontSize: '0.72rem', fontWeight: 700, padding: '0.1rem 0.5rem', borderRadius: '9999px' }}>
                  {confirmed.length}
                </span>
              )}
            </h2>
          </div>

          {loading ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.875rem' }}>
              {[1,2].map(i => <div key={i} className="skeleton" style={{ height: 110, borderRadius: 10 }} />)}
            </div>
          ) : confirmed.length === 0 ? (
            <div className="card" style={{ textAlign: 'center', padding: '2rem 1.5rem' }}>
              <div className="empty-state-icon" style={{ margin: '0 auto 0.75rem' }}><Calendar size={22} /></div>
              <div className="empty-state-title">No confirmed visits</div>
              <div className="empty-state-desc">Confirm pending requests to build your upcoming schedule.</div>
            </div>
          ) : (
            confirmed.map(app => (
              <AppointmentCard key={app._id} appointment={app} userRole="doctor" onStatusChange={handleStatusChange} />
            ))
          )}
        </div>
      </div>
    </DashboardLayout>
  );
};

export default DoctorDashboard;
