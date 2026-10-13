import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  Activity, LayoutDashboard, Calendar, User, Clock, Search,
  Stethoscope, Users, Layers, BarChart2, Settings, LogOut,
  Menu, X, Bell, ChevronRight, Shield
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import LanguageSelector from './LanguageSelector';
import NotificationPanel from './NotificationPanel';

/* ── Role-specific navigation configs ─────────────────────── */
const NAV_PATIENT = [
  { to: '/patient/dashboard',    icon: LayoutDashboard, labelKey: 'nav.dashboard' },
  { to: '/patient/appointments', icon: Calendar,         labelKey: 'nav.myAppointments' },
  { to: '/doctors',              icon: Search,           labelKey: 'nav.findDoctor' },
  { to: '/patient/profile',      icon: User,             labelKey: 'nav.profile' },
];

const NAV_DOCTOR = [
  { to: '/doctor/dashboard',    icon: LayoutDashboard, labelKey: 'nav.dashboard' },
  { to: '/doctor/appointments', icon: Calendar,         label: 'Appointments' },
  { to: '/doctor/availability', icon: Clock,            labelKey: 'nav.availability' },
  { to: '/doctor/profile',      icon: User,             labelKey: 'nav.profile' },
];

const NAV_ADMIN = [
  { to: '/admin/dashboard',        icon: LayoutDashboard, labelKey: 'nav.dashboard' },
  { to: '/admin/doctors',          icon: Stethoscope,     label: 'Doctors' },
  { to: '/admin/patients',         icon: Users,           labelKey: 'nav.patients' },
  { to: '/admin/specializations',  icon: Layers,          labelKey: 'nav.specializations' },
  { to: '/admin/appointments',     icon: Calendar,        label: 'Appointments' },
  { to: '/admin/reports',          icon: BarChart2,       labelKey: 'nav.reports' },
  { to: '/admin/users',            icon: Settings,        labelKey: 'nav.users' },
];

const NAV_MAP = { patient: NAV_PATIENT, doctor: NAV_DOCTOR, admin: NAV_ADMIN };

const ROLE_LABEL = {
  patient: { badge: 'Patient Portal', color: 'var(--color-info)' },
  doctor:  { badge: 'Doctor Portal',  color: 'var(--color-success)' },
  admin:   { badge: 'Admin Portal',   color: 'var(--color-warning)' },
};

/* ── Sidebar component ─────────────────────────────────────── */
const Sidebar = ({ isOpen, onClose, user, navItems, t, onLogout }) => {
  const location = useLocation();

  const isActive = (path) =>
    location.pathname === path ||
    (path !== '/' && location.pathname.startsWith(path + '/'));

  return (
    <>
      {/* Mobile/Tablet backdrop */}
      {isOpen && (
        <div
          onClick={onClose}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15,23,42,0.6)',
            backdropFilter: 'blur(2px)',
            zIndex: 299,
          }}
          className="sidebar-backdrop"
          aria-hidden="true"
        />
      )}

      <aside
        className={`sidebar${isOpen ? ' open' : ''}`}
        aria-label="Dashboard navigation"
        aria-modal={isOpen ? 'true' : 'false'}
      >
        {/* Brand header with mobile close button */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingRight: '0.75rem', borderBottom: '1px solid rgba(255,255,255,0.07)' }}>
          <Link to="/" className="sidebar-brand" onClick={onClose} style={{ borderBottom: 'none', flex: 1 }}>
            <div className="sidebar-brand-icon">
              <Activity size={18} />
            </div>
            <div>
              <div className="sidebar-brand-name">MediCare</div>
              <div className="sidebar-brand-sub">Healthcare Systems</div>
            </div>
          </Link>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close navigation sidebar"
            className="mobile-sidebar-close"
            style={{
              background: 'transparent',
              border: 'none',
              color: '#94A3B8',
              padding: '0.5rem',
              cursor: 'pointer',
              borderRadius: 'var(--radius-sm)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              minWidth: '40px',
              minHeight: '40px'
            }}
          >
            <X size={20} />
          </button>
        </div>

        {/* Role badge */}
        <div style={{ padding: '0.75rem 1.25rem 0' }}>
          <div style={{
            fontSize: '0.72rem',
            fontWeight: 600,
            background: 'rgba(255,255,255,0.06)',
            border: '1px solid rgba(255,255,255,0.1)',
            borderRadius: 'var(--radius-sm)',
            padding: '0.4rem 0.75rem',
            color: '#94A3B8',
            display: 'flex',
            alignItems: 'center',
            gap: '0.45rem'
          }}>
            <Shield size={12} />
            {ROLE_LABEL[user?.role]?.badge || 'Portal'}
          </div>
        </div>

        {/* Navigation */}
        <div className="sidebar-section">
          <div className="sidebar-section-label">Navigation</div>
          <nav className="sidebar-nav">
            {navItems.map((item) => {
              const Icon = item.icon;
              const label = item.label || t(item.labelKey);
              const active = isActive(item.to);
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`sidebar-link${active ? ' active' : ''}`}
                  onClick={onClose}
                >
                  <Icon size={16} className="sidebar-link-icon" />
                  <span style={{ flex: 1 }}>{label}</span>
                  {active && <ChevronRight size={13} style={{ opacity: 0.5 }} />}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Footer: user + sign out */}
        <div className="sidebar-footer">
          {user && (
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.6rem',
              padding: '0.5rem',
              borderRadius: 'var(--radius-sm)',
              marginBottom: '0.25rem'
            }}>
              <div style={{
                width: '32px',
                height: '32px',
                borderRadius: '50%',
                background: 'var(--color-primary)',
                color: '#fff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '0.75rem',
                fontWeight: 700,
                flexShrink: 0
              }}>
                {user.name?.charAt(0)?.toUpperCase()}
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: '0.8rem', fontWeight: 600, color: '#CBD5E1', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {user.name?.split(' ')[0]}
                </div>
                <div style={{ fontSize: '0.68rem', color: '#64748B', textTransform: 'capitalize' }}>{user.role}</div>
              </div>
            </div>
          )}
          <button className="sidebar-link" onClick={onLogout} type="button" style={{ width: '100%' }}>
            <LogOut size={15} className="sidebar-link-icon" />
            <span>{t('nav.logout')}</span>
          </button>
        </div>
      </aside>
    </>
  );
};

/* ── Main DashboardLayout component ────────────────────────── */
const DashboardLayout = ({ children, title }) => {
  const { t } = useTranslation();
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Close sidebar on route changes
  useEffect(() => {
    setSidebarOpen(false);
  }, [location.pathname]);

  // Support closing sidebar on Escape key
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && sidebarOpen) {
        setSidebarOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [sidebarOpen]);

  const navItems = NAV_MAP[user?.role] || [];

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const profilePath =
    user?.role === 'patient' ? '/patient/profile' :
    user?.role === 'doctor'  ? '/doctor/profile'  : '/admin/users';

  return (
    <div className="dashboard-shell">
      {/* Sidebar */}
      <Sidebar
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        user={user}
        navItems={navItems}
        t={t}
        onLogout={handleLogout}
      />

      {/* Main area */}
      <div className="dashboard-main">
        {/* Topbar */}
        <header className="topbar">
          <div className="topbar-left">
            <button
              className="btn btn-ghost btn-icon mobile-menu-btn"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation sidebar"
              aria-expanded={sidebarOpen}
              type="button"
            >
              <Menu size={20} />
            </button>
            {title && <span className="topbar-title">{title}</span>}
          </div>
          <div className="topbar-right">
            <LanguageSelector compact />
            <NotificationPanel />
            <Link
              to={profilePath}
              className="topbar-avatar"
              title={`${user?.name} (${user?.role})`}
              aria-label="View user profile"
            >
              {user?.name?.charAt(0)?.toUpperCase() || <User size={15} />}
            </Link>
          </div>
        </header>

        {/* Page content */}
        <div className="dashboard-content">
          {children}
        </div>
      </div>
    </div>
  );
};

export default DashboardLayout;
