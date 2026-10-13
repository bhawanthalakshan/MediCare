import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Users, Stethoscope, Calendar, Layers, BarChart2, ArrowRight, Clock, CheckCircle, XCircle, AlertCircle } from 'lucide-react';
import api from '../../services/api';
import DashboardLayout from '../../components/DashboardLayout';

const AdminDashboard = () => {
  const { t } = useTranslation();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    (async () => {
      try {
        const res = await api.get('/admin/dashboard');
        if (res.data.success) setStats(res.data.data);
        else setError('Failed to load dashboard data.');
      } catch (err) {
        console.error('Failed to load admin stats:', err);
        setError('Failed to load administration dashboard data.');
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const METRICS = stats ? [
    { label: 'Registered Patients', value: stats.totalPatients, icon: Users, color: 'var(--color-primary)', bg: 'var(--color-primary-light)', link: '/admin/patients' },
    { label: 'Medical Specialists', value: stats.totalDoctors, icon: Stethoscope, color: 'var(--color-info)', bg: 'var(--color-info-bg)', link: '/admin/doctors' },
    { label: 'Total Appointments', value: stats.totalAppointments, icon: Calendar, color: 'var(--color-text-sub)', bg: '#F1F5F9', link: '/admin/appointments' },
    { label: 'Departments',        value: stats.totalSpecializations, icon: Layers, color: 'var(--color-success)', bg: 'var(--color-success-bg)', link: '/admin/specializations' },
  ] : [];

  const STATUS_ROWS = stats ? [
    { label: 'Pending Requests',    count: stats.statusCounts.pending,   color: 'var(--color-warning)', bg: 'var(--color-warning-bg)', icon: Clock },
    { label: 'Confirmed Visits',    count: stats.statusCounts.confirmed, color: 'var(--color-info)', bg: 'var(--color-info-bg)', icon: Calendar },
    { label: 'Completed Visits',    count: stats.statusCounts.completed, color: 'var(--color-success)', bg: 'var(--color-success-bg)', icon: CheckCircle },
    { label: 'Cancelled / Rejected', count: (stats.statusCounts.cancelled + stats.statusCounts.rejected), color: 'var(--color-danger)', bg: 'var(--color-danger-bg)', icon: XCircle },
  ] : [];

  return (
    <DashboardLayout title={t('nav.dashboard')}>
      {/* Header */}
      <div className="page-header">
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <h1 className="page-title">Administration Centre</h1>
            <p className="page-subtitle">Platform overview, user management, and system analytics.</p>
          </div>
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
            <Link to="/admin/doctors" className="btn btn-primary btn-sm">
              <Stethoscope size={15} /> Manage Doctors
            </Link>
            <Link to="/admin/reports" className="btn btn-secondary btn-sm">
              <BarChart2 size={15} /> {t('nav.reports')}
            </Link>
          </div>
        </div>
      </div>

      {loading ? (
        <div>
          <div className="stats-row">
            {[1,2,3,4].map(i => <div key={i} className="skeleton" style={{ height: 90, borderRadius: 10 }} />)}
          </div>
          <div className="grid-2col-responsive">
            {[1,2].map(i => <div key={i} className="skeleton" style={{ height: 260, borderRadius: 10 }} />)}
          </div>
        </div>
      ) : error ? (
        <div className="alert alert-error"><AlertCircle size={16} /> {error}</div>
      ) : (
        <>
          {/* Metric cards */}
          <div className="stats-row">
            {METRICS.map(({ label, value, icon: Icon, color, bg, link }) => (
              <Link key={label} to={link} className="metric-card" style={{ textDecoration: 'none', cursor: 'pointer' }}>
                <div className="metric-icon" style={{ background: bg, color }}>
                  <Icon size={22} />
                </div>
                <div>
                  <div className="metric-value">{value}</div>
                  <div className="metric-label">{label}</div>
                </div>
              </Link>
            ))}
          </div>

          {/* Lower grid */}
          <div className="grid-2col-responsive">
            {/* Status breakdown */}
            <div className="card">
              <div className="card-header">
                <span className="card-title">Appointment Status Breakdown</span>
                <Link to="/admin/appointments" style={{ fontSize: '0.8rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                  View All <ArrowRight size={13} />
                </Link>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                {STATUS_ROWS.map(({ label, count, color, bg, icon: Icon }) => (
                  <div key={label} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0.65rem 0.875rem', background: bg, borderRadius: 8 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', color }}>
                      <Icon size={15} />
                      <span style={{ fontWeight: 600, fontSize: '0.875rem' }}>{label}</span>
                    </div>
                    <strong style={{ fontSize: '1.05rem', color: 'var(--color-navy)' }}>{count}</strong>
                  </div>
                ))}
              </div>
            </div>

            {/* Recent activity */}
            <div className="card">
              <div className="card-header">
                <span className="card-title">Recent Platform Activity</span>
                <Link to="/admin/appointments" style={{ fontSize: '0.8rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                  View All <ArrowRight size={13} />
                </Link>
              </div>

              {stats.recentAppointments.length === 0 ? (
                <div className="empty-state">
                  <div className="empty-state-icon" style={{ margin: '0 auto 0.75rem' }}><Calendar size={20} /></div>
                  <div className="empty-state-title">No recent activity</div>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column' }}>
                  {stats.recentAppointments.map((app, i) => (
                    <div key={app._id} style={{
                      display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                      padding: '0.65rem 0',
                      borderBottom: i < stats.recentAppointments.length - 1 ? '1px solid var(--color-border)' : 'none',
                    }}>
                      <div>
                        <div style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--color-primary)' }}>
                          {app.appointmentReference}
                        </div>
                        <div style={{ fontSize: '0.78rem', color: 'var(--color-text-muted)', marginTop: '0.1rem' }}>
                          {app.patientId?.userId?.name} → Dr. {app.doctorId?.userId?.name}
                        </div>
                      </div>
                      <span className={`badge badge-${app.status}`}>{app.status}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Quick-access management grid */}
          <div style={{ marginTop: '1.5rem' }}>
            <h2 style={{ fontSize: '1.05rem', fontWeight: 700, color: 'var(--color-navy)', marginBottom: '1rem' }}>Management Areas</h2>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gap: '0.875rem' }}>
              {[
                { to: '/admin/doctors',         icon: Stethoscope, label: 'Manage Doctors', sub: 'Add, edit, remove doctors' },
                { to: '/admin/patients',         icon: Users,       label: 'Manage Patients', sub: 'View patient accounts' },
                { to: '/admin/specializations',  icon: Layers,      label: 'Specializations', sub: 'Medical department setup' },
                { to: '/admin/appointments',     icon: Calendar,    label: 'Appointments', sub: 'All platform appointments' },
                { to: '/admin/reports',          icon: BarChart2,   label: 'Reports', sub: 'Platform analytics' },
              ].map(({ to, icon: Icon, label, sub }) => (
                <Link key={to} to={to} style={{ textDecoration: 'none' }}>
                  <div className="card" style={{ cursor: 'pointer', transition: 'box-shadow 0.15s ease, border-color 0.15s ease' }}
                    onMouseEnter={e => { e.currentTarget.style.boxShadow = 'var(--shadow-md)'; e.currentTarget.style.borderColor = 'var(--color-primary)'; }}
                    onMouseLeave={e => { e.currentTarget.style.boxShadow = ''; e.currentTarget.style.borderColor = ''; }}
                  >
                    <div style={{ background: 'var(--color-primary-xlight)', color: 'var(--color-primary)', width: 36, height: 36, borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '0.75rem' }}>
                      <Icon size={18} />
                    </div>
                    <div style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--color-navy)', marginBottom: '0.2rem' }}>{label}</div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--color-text-muted)' }}>{sub}</div>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </>
      )}
    </DashboardLayout>
  );
};

export default AdminDashboard;
