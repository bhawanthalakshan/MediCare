import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Activity, Menu, X, LogOut, User, Bell, ArrowRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import LanguageSelector from './LanguageSelector';
import NotificationPanel from './NotificationPanel';

const Navbar = () => {
  const { t } = useTranslation();
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  // Close mobile drawer on route change
  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  // Support closing mobile menu on Escape key
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && mobileOpen) {
        setMobileOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [mobileOpen]);

  const handleLogout = async () => {
    await logout();
    setMobileOpen(false);
    navigate('/login');
  };

  const isActive = (path) =>
    location.pathname === path ||
    (path !== '/' && location.pathname.startsWith(path + '/'));

  const publicLinks = [
    { to: '/',        label: t('nav.home') },
    { to: '/doctors', label: t('nav.doctors') },
    { to: '/about',   label: t('nav.about') },
  ];

  const dashboardPath =
    user?.role === 'patient' ? '/patient/dashboard' :
    user?.role === 'doctor'  ? '/doctor/dashboard'  : '/admin/dashboard';

  return (
    <header className="public-navbar">
      <div className="public-navbar-inner">
        {/* Brand */}
        <Link to="/" className="nav-brand" onClick={() => setMobileOpen(false)}>
          <div className="nav-brand-icon">
            <Activity size={20} />
          </div>
          <div>
            <span style={{ fontSize: '1.2rem', fontWeight: 800, color: 'var(--color-navy)', letterSpacing: '-0.03em', lineHeight: 1 }}>MediCare</span>
            <span style={{ display: 'block', fontSize: '0.58rem', color: 'var(--color-text-faint)', fontWeight: 500, letterSpacing: '0.06em', textTransform: 'uppercase' }}>Healthcare Systems</span>
          </div>
        </Link>

        {/* Desktop nav links */}
        <nav className="nav-links" style={{ flex: 1, justifyContent: 'center', maxWidth: 400, margin: '0 auto' }}>
          {publicLinks.map((l) => (
            <Link
              key={l.to}
              to={l.to}
              className={`nav-link${isActive(l.to) ? ' active' : ''}`}
            >
              {l.label}
            </Link>
          ))}
        </nav>

        {/* Right side */}
        <div className="nav-right">
          <LanguageSelector compact />

          {/* Desktop-only Auth Buttons */}
          <div className="nav-desktop-auth" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            {user ? (
              <>
                <NotificationPanel />
                <Link
                  to={dashboardPath}
                  className="btn btn-primary btn-sm"
                >
                  <User size={14} />
                  {t('nav.dashboard')}
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="btn btn-secondary btn-sm"
                  title={t('nav.logout')}
                  aria-label={t('nav.logout')}
                >
                  <LogOut size={14} />
                </button>
              </>
            ) : (
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <Link to="/login" className="btn btn-secondary btn-sm">{t('nav.login')}</Link>
                <Link to="/register" className="btn btn-primary btn-sm">{t('nav.register')}</Link>
              </div>
            )}
          </div>

          {/* Mobile hamburger toggle */}
          <button
            className="mobile-menu-btn"
            onClick={() => setMobileOpen(!mobileOpen)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            type="button"
          >
            {mobileOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer Navigation */}
      <div className={`nav-mobile-drawer${mobileOpen ? ' open' : ''}`} role="dialog" aria-modal={mobileOpen}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
          {publicLinks.map((l) => (
            <Link
              key={l.to}
              to={l.to}
              className={`sidebar-link${isActive(l.to) ? ' active' : ''}`}
              style={{
                color: isActive(l.to) ? 'var(--color-primary)' : 'var(--color-navy)',
                background: isActive(l.to) ? 'var(--color-primary-light)' : 'transparent',
                borderRadius: 'var(--radius-sm)',
                padding: '0.75rem 1rem',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                fontWeight: isActive(l.to) ? 700 : 500,
                textDecoration: 'none'
              }}
              onClick={() => setMobileOpen(false)}
            >
              <span>{l.label}</span>
              <ArrowRight size={15} style={{ opacity: 0.6 }} />
            </Link>
          ))}
        </div>

        <div style={{ borderTop: '1px solid var(--color-border)', paddingTop: '0.85rem', marginTop: '0.5rem' }}>
          {user ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              <Link
                to={dashboardPath}
                className="btn btn-primary"
                style={{ width: '100%', justifyContent: 'center' }}
                onClick={() => setMobileOpen(false)}
              >
                <User size={16} /> {t('nav.dashboard')}
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="btn btn-secondary"
                style={{ width: '100%', justifyContent: 'center' }}
              >
                <LogOut size={16} /> {t('nav.logout')}
              </button>
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
              <Link
                to="/login"
                className="btn btn-secondary"
                style={{ width: '100%', justifyContent: 'center' }}
                onClick={() => setMobileOpen(false)}
              >
                {t('nav.login')}
              </Link>
              <Link
                to="/register"
                className="btn btn-primary"
                style={{ width: '100%', justifyContent: 'center' }}
                onClick={() => setMobileOpen(false)}
              >
                {t('nav.register')}
              </Link>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};

export default Navbar;
