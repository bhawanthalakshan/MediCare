import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  Lock, Mail, LogIn, AlertCircle, ShieldCheck, Eye, EyeOff,
  Activity, HeartPulse, Users, CalendarCheck
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

/* ── Brand panel features list ─────────────────────────────── */
const FEATURES = [
  { icon: CalendarCheck, text: 'Book appointments with verified specialists' },
  { icon: Users,         text: 'Access your complete appointment history' },
  { icon: HeartPulse,    text: 'Manage your healthcare from any device' },
];

const Login = () => {
  const { t } = useTranslation();
  const { login } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail]           = useState('');
  const [password, setPassword]     = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError]           = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setError('');
    setSubmitting(true);

    try {
      const user = await login(email, password);
      if (user.role === 'patient') navigate('/patient/dashboard');
      else if (user.role === 'doctor') navigate('/doctor/dashboard');
      else if (user.role === 'admin')  navigate('/admin/dashboard');
      else navigate('/');
    } catch (err) {
      if (err.response?.status === 429) {
        const retryMsg = err.response.data?.message;
        const retrySec = err.response.data?.retryAfter;
        if (retryMsg) {
          setError(retryMsg);
        } else if (retrySec > 0) {
          const mins = Math.ceil(retrySec / 60);
          setError(`Too many requests. Please try again after ${mins} minute${mins > 1 ? 's' : ''}.`);
        } else {
          setError('Too many requests from this IP. Please try again later.');
        }
      } else {
        setError(err.response?.data?.message || t('auth.invalidCredentials'));
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-split-layout">
      {/* ── Left brand panel (desktop only) ──────────────────── */}
      <div className="auth-brand-panel">
        {/* Logo */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', marginBottom: '3rem' }}>
          <div style={{
            width: 42, height: 42, background: 'rgba(255,255,255,0.18)',
            borderRadius: 10, display: 'flex', alignItems: 'center',
            justifyContent: 'center', color: '#fff'
          }}>
            <Activity size={22} />
          </div>
          <div>
            <div style={{ fontSize: '1.3rem', fontWeight: 800, color: '#fff', letterSpacing: '-0.03em' }}>MediCare</div>
            <div style={{ fontSize: '0.6rem', color: 'rgba(255,255,255,0.6)', fontWeight: 500, letterSpacing: '0.08em', textTransform: 'uppercase' }}>Healthcare Systems</div>
          </div>
        </div>

        <h1 style={{
          fontSize: '2rem',
          fontWeight: 800,
          color: '#fff',
          lineHeight: 1.25,
          marginBottom: '1rem',
          letterSpacing: '-0.02em',
        }}>
          {t('app.tagline')}
        </h1>
        <p style={{ color: 'rgba(255,255,255,0.75)', fontSize: '0.95rem', lineHeight: 1.65, marginBottom: '2.5rem' }}>
          Sri Lanka's trusted platform for booking medical appointments with verified specialists.
        </p>

        {/* Feature list */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {FEATURES.map(({ icon: Icon, text }) => (
            <div key={text} style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <div style={{
                width: 32, height: 32, borderRadius: 8,
                background: 'rgba(255,255,255,0.15)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                color: 'rgba(255,255,255,0.9)', flexShrink: 0
              }}>
                <Icon size={16} />
              </div>
              <span style={{ color: 'rgba(255,255,255,0.85)', fontSize: '0.875rem' }}>{text}</span>
            </div>
          ))}
        </div>

        {/* Decorative element */}
        <div style={{
          marginTop: '3rem',
          padding: '1rem 1.25rem',
          background: 'rgba(255,255,255,0.1)',
          borderRadius: 12,
          border: '1px solid rgba(255,255,255,0.15)',
          display: 'flex', alignItems: 'center', gap: '0.75rem'
        }}>
          <ShieldCheck size={20} style={{ color: 'rgba(255,255,255,0.8)', flexShrink: 0 }} />
          <span style={{ fontSize: '0.8rem', color: 'rgba(255,255,255,0.75)', lineHeight: 1.5 }}>
            {t('auth.privacyNotice', 'Your privacy matters. Your account is protected by access controls.')}
          </span>
        </div>
      </div>

      {/* ── Right form panel ──────────────────────────────────── */}
      <div className="auth-form-panel">
        <div className="auth-form-card">
          {/* Mobile brand */}
          <div style={{ textAlign: 'center', marginBottom: '1.75rem', display: 'none' }} className="mobile-brand">
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', background: 'var(--color-primary-light)', color: 'var(--color-primary)', padding: '0.35rem 0.9rem', borderRadius: '9999px', fontSize: '0.8rem', fontWeight: 600 }}>
              <Activity size={15} /> MediCare Portal
            </div>
          </div>

          <h2 style={{
            fontSize: '1.65rem',
            fontWeight: 800,
            color: 'var(--color-navy)',
            letterSpacing: '-0.025em',
            marginBottom: '0.35rem',
          }}>
            {t('auth.loginTitle')}
          </h2>
          <p style={{ color: 'var(--color-text-muted)', fontSize: '0.9rem', marginBottom: '1.75rem' }}>
            {t('auth.loginSubtitle')}
          </p>

          {/* Error alert */}
          {error && (
            <div className="alert alert-error" role="alert" style={{ marginBottom: '1.25rem' }}>
              <AlertCircle size={16} style={{ flexShrink: 0 }} />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate={false}>
            {/* Email */}
            <div className="form-group">
              <label htmlFor="login-email" className="form-label">
                <Mail size={14} /> {t('auth.email')}
              </label>
              <div className="input-with-icon">
                <Mail size={15} className="input-icon" />
                <input
                  id="login-email"
                  type="email"
                  name="email"
                  autoComplete="email"
                  className="form-input"
                  required
                  disabled={submitting}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  style={{ paddingLeft: '2.4rem' }}
                />
              </div>
            </div>

            {/* Password */}
            <div className="form-group">
              <label htmlFor="login-password" className="form-label">
                <Lock size={14} /> {t('auth.password')}
              </label>
              <div style={{ position: 'relative' }}>
                <Lock size={15} style={{
                  position: 'absolute', left: '0.75rem', top: '50%',
                  transform: 'translateY(-50%)', color: 'var(--color-text-faint)', pointerEvents: 'none'
                }} />
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  name="password"
                  autoComplete="current-password"
                  className="form-input"
                  required
                  disabled={submitting}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  style={{ paddingLeft: '2.4rem', paddingRight: '2.75rem' }}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  style={{
                    position: 'absolute', right: '0.75rem', top: '50%',
                    transform: 'translateY(-50%)', background: 'none', border: 'none',
                    color: 'var(--color-text-faint)', cursor: 'pointer',
                    display: 'flex', alignItems: 'center', padding: 0
                  }}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="btn btn-primary btn-lg"
              id="login-submit-btn"
              style={{ width: '100%', marginTop: '0.5rem', fontWeight: 700 }}
            >
              {submitting ? (
                <>
                  <span style={{ width: 16, height: 16, border: '2px solid rgba(255,255,255,0.4)', borderTopColor: '#fff', borderRadius: '50%', animation: 'spin 0.7s linear infinite', flexShrink: 0 }} />
                  {t('common.loading')}
                </>
              ) : (
                <>
                  <LogIn size={17} />
                  {t('auth.signInBtn')}
                </>
              )}
            </button>
          </form>

          <div style={{ marginTop: '1.5rem', textAlign: 'center', fontSize: '0.9rem', color: 'var(--color-text-muted)' }}>
            {t('auth.noAccount')}{' '}
            <Link to="/register" style={{ fontWeight: 700, color: 'var(--color-primary)' }}>
              {t('auth.createAccBtn')}
            </Link>
          </div>
        </div>
      </div>

      {/* Responsive: hide brand panel on mobile */}
      <style>{`
        @media (max-width: 768px) {
          .login-brand-panel { display: none !important; }
          .mobile-brand { display: block !important; }
        }
      `}</style>
    </div>
  );
};

export default Login;
