import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Calendar, Search, CheckCircle, Clock, ArrowRight, Plus } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';
import AppointmentCard from '../../components/AppointmentCard';
import DashboardLayout from '../../components/DashboardLayout';
import RescheduleModal from './RescheduleModal';

const PatientDashboard = () => {
  const { t } = useTranslation();
  const { user } = useAuth();

  const [appointments, setAppointments]         = useState([]);
  const [loading, setLoading]                   = useState(true);
  const [selectedReschedule, setSelectedReschedule] = useState(null);

  const fetchAppointments = async () => {
    try {
      const res = await api.get('/appointments/my');
      if (res.data.success) setAppointments(res.data.data);
    } catch (err) {
      console.error('Failed to load appointments:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchAppointments(); }, []);

  const handleStatusChange = async (id, newStatus) => {
    if (window.confirm(`Are you sure you want to ${newStatus} this appointment?`)) {
      try {
        await api.patch(`/appointments/${id}/status`, { status: newStatus });
        fetchAppointments();
      } catch (err) {
        alert(err.response?.data?.message || 'Failed to update appointment');
      }
    }
  };

  const upcoming   = appointments.filter(a => a.status === 'confirmed' || a.status === 'pending');
  const completed  = appointments.filter(a => a.status === 'completed');
  const cancelled  = appointments.filter(a => a.status === 'cancelled' || a.status === 'rejected');

  const firstName = user?.name?.split(' ')[0] || 'Patient';
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';

  return (
    <DashboardLayout title={t('nav.dashboard')}>
      {/* Welcome header */}
      <div style={{ marginBottom: '1.75rem' }}>
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <h1 className="page-title">{greeting}, {firstName} 👋</h1>
            <p className="page-subtitle">Here's an overview of your upcoming healthcare visits.</p>
          </div>
          <Link to="/doctors" className="btn btn-primary">
            <Plus size={16} /> {t('nav.findDoctor')}
          </Link>
        </div>
      </div>

      {/* Metric cards */}
      <div className="stats-row">
        <div className="metric-card">
          <div className="metric-icon" style={{ background: 'var(--color-primary-light)', color: 'var(--color-primary)' }}>
            <Calendar size={22} />
          </div>
          <div>
            <div className="metric-value">{upcoming.length}</div>
            <div className="metric-label">{t('dashboard.upcomingVisits')}</div>
          </div>
        </div>

        <div className="metric-card">
          <div className="metric-icon" style={{ background: 'var(--color-success-bg)', color: 'var(--color-success)' }}>
            <CheckCircle size={22} />
          </div>
          <div>
            <div className="metric-value">{completed.length}</div>
            <div className="metric-label">Completed Visits</div>
          </div>
        </div>

        <div className="metric-card">
          <div className="metric-icon" style={{ background: '#F1F5F9', color: 'var(--color-text-muted)' }}>
            <Clock size={22} />
          </div>
          <div>
            <div className="metric-value">{appointments.length}</div>
            <div className="metric-label">{t('dashboard.totalAppointments')}</div>
          </div>
        </div>
      </div>

      {/* Content grid */}
      <div className="dashboard-grid-2col">
        {/* Upcoming appointments */}
        <div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem' }}>
            <h2 style={{ fontSize: '1.05rem', fontWeight: 700, color: 'var(--color-navy)' }}>
              {t('dashboard.upcomingVisits')}
            </h2>
            <Link to="/patient/appointments" style={{ fontSize: '0.8rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
              View All <ArrowRight size={13} />
            </Link>
          </div>

          {loading ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.875rem' }}>
              {[1,2,3].map(i => (
                <div key={i} className="skeleton" style={{ height: 120, borderRadius: 10 }} />
              ))}
            </div>
          ) : upcoming.length === 0 ? (
            <div className="card" style={{ textAlign: 'center', padding: '2.5rem 1.5rem' }}>
              <div className="empty-state-icon" style={{ margin: '0 auto 1rem' }}><Calendar size={24} /></div>
              <div className="empty-state-title">{t('dashboard.noUpcoming')}</div>
              <div className="empty-state-desc">Find a specialist and book your first appointment.</div>
              <Link to="/doctors" className="btn btn-primary btn-sm" style={{ marginTop: '1rem' }}>
                <Search size={15} /> {t('nav.findDoctor')}
              </Link>
            </div>
          ) : (
            upcoming.map(app => (
              <AppointmentCard
                key={app._id}
                appointment={app}
                userRole="patient"
                onStatusChange={handleStatusChange}
                onReschedule={a => setSelectedReschedule(a)}
              />
            ))
          )}
        </div>

        {/* Sidebar panel */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {/* Quick actions */}
          <div className="card">
            <div className="card-header">
              <span className="card-title">{t('dashboard.quickActions')}</span>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              <Link to="/doctors" className="btn btn-secondary btn-sm" style={{ justifyContent: 'flex-start' }}>
                <Search size={15} /> {t('nav.findDoctor')}
              </Link>
              <Link to="/patient/appointments" className="btn btn-secondary btn-sm" style={{ justifyContent: 'flex-start' }}>
                <Calendar size={15} /> {t('nav.myAppointments')}
              </Link>
            </div>
          </div>

          {/* Status summary */}
          {appointments.length > 0 && (
            <div className="card">
              <div className="card-header">
                <span className="card-title">Appointment Summary</span>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem', fontSize: '0.85rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: 'var(--color-text-muted)' }}>Upcoming</span>
                  <strong style={{ color: 'var(--color-info)' }}>{upcoming.length}</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: 'var(--color-text-muted)' }}>Completed</span>
                  <strong style={{ color: 'var(--color-success)' }}>{completed.length}</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: 'var(--color-text-muted)' }}>Cancelled</span>
                  <strong style={{ color: 'var(--color-danger)' }}>{cancelled.length}</strong>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {selectedReschedule && (
        <RescheduleModal
          isOpen={!!selectedReschedule}
          onClose={() => setSelectedReschedule(null)}
          appointment={selectedReschedule}
          onRescheduled={fetchAppointments}
        />
      )}
    </DashboardLayout>
  );
};

export default PatientDashboard;
