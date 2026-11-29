import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { User, Mail, Lock, Phone, UserPlus, AlertCircle, Eye, EyeOff, Activity } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

const Field = ({ id, label, icon: Icon, type = 'text', value, onChange, placeholder, required, disabled, after }) => (
  <div className="form-group">
    <label htmlFor={id} className="form-label"><Icon size={14} /> {label}</label>
    <div style={{ position: 'relative' }}>
      <Icon size={15} style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--color-text-faint)', pointerEvents: 'none' }} />
      <input
        id={id}
        type={type}
        className="form-input"
        required={required}
        disabled={disabled}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        style={{ paddingLeft: '2.4rem', paddingRight: after ? '2.75rem' : undefined }}
      />
      {after}
    </div>
  </div>
);

const Register = () => {
  const { t } = useTranslation();
  const { register } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '', confirm: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError]     = useState('');
  const [submitting, setSubmitting] = useState(false);

  const set = (k) => (e) => setForm(prev => ({ ...prev, [k]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (form.password !== form.confirm) { setError('Passwords do not match'); return; }
    if (form.password.length < 8)       { setError(t('auth.passwordMinLength')); return; }
    if (!/[A-Z]/.test(form.password) || !/[a-z]/.test(form.password) || !/\d/.test(form.password)) {
      setError(t('auth.passwordComplexity')); return;
    }

    setSubmitting(true);
    try {
      await register(form.name, form.email, form.password, form.phone);
      navigate('/patient/dashboard');
    } catch (err) {
      setError(err.response?.data?.message || 'Registration failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-split-layout">
      {/* Left brand strip */}
      <div className="auth-brand-panel">
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', marginBottom: '2.5rem' }}>
          <div style={{ width: 42, height: 42, background: 'rgba(255,255,255,0.18)', borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff' }}>
            <Activity size={22} />
          </div>
          <div style={{ fontSize: '1.3rem', fontWeight: 800, color: '#fff', letterSpacing: '-0.03em' }}>MediCare</div>
        </div>
        <h2 style={{ fontSize: '1.75rem', fontWeight: 800, color: '#fff', lineHeight: 1.25, marginBottom: '1rem', letterSpacing: '-0.02em' }}>
          Join thousands of patients managing their healthcare online.
        </h2>
        <p style={{ color: 'rgba(255,255,255,0.7)', fontSize: '0.9rem', lineHeight: 1.65 }}>
          Create a free patient account and start booking appointments with verified Sri Lankan medical specialists today.
        </p>
      </div>

      {/* Form panel */}
      <div className="auth-form-panel">
        <div className="auth-form-card">
          <h2 style={{ fontSize: '1.65rem', fontWeight: 800, color: 'var(--color-navy)', letterSpacing: '-0.025em', marginBottom: '0.35rem' }}>
            {t('auth.registerTitle')}
          </h2>
          <p style={{ color: 'var(--color-text-muted)', fontSize: '0.9rem', marginBottom: '1.75rem' }}>
            {t('auth.registerSubtitle')}
          </p>

          {error && (
            <div className="alert alert-error" role="alert" style={{ marginBottom: '1.25rem' }}>
              <AlertCircle size={16} style={{ flexShrink: 0 }} />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit}>
            <Field id="reg-name"    label={t('auth.fullName')} icon={User}  value={form.name}    onChange={set('name')}    placeholder="Full name" required disabled={submitting} />
            <Field id="reg-email"   label={t('auth.email')}    icon={Mail}  value={form.email}   onChange={set('email')}   placeholder="name@example.com" required type="email" disabled={submitting} />
            <Field id="reg-phone"   label={t('auth.phone')}    icon={Phone} value={form.phone}   onChange={set('phone')}   placeholder="+94 77 123 4567" disabled={submitting} />

            {/* Password with toggle */}
            <div className="form-group">
              <label htmlFor="reg-password" className="form-label"><Lock size={14} /> {t('auth.password')}</label>
              <div style={{ position: 'relative' }}>
                <Lock size={15} style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--color-text-faint)', pointerEvents: 'none' }} />
                <input
                  id="reg-password"
                  type={showPassword ? 'text' : 'password'}
                  className="form-input"
                  required
                  disabled={submitting}
                  value={form.password}
                  onChange={set('password')}
                  placeholder="••••••••"
                  style={{ paddingLeft: '2.4rem', paddingRight: '2.75rem' }}
                />
                <button type="button" onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  style={{ position: 'absolute', right: '0.75rem', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', color: 'var(--color-text-faint)', cursor: 'pointer', display: 'flex', alignItems: 'center', padding: 0 }}>
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              <div style={{ fontSize: '0.75rem', color: 'var(--color-text-faint)', marginTop: '0.3rem' }}>
                Min. 8 characters, uppercase, lowercase, and a number.
              </div>
            </div>

            <Field id="reg-confirm" label={t('auth.confirmPassword')} icon={Lock} type={showPassword ? 'text' : 'password'} value={form.confirm} onChange={set('confirm')} placeholder="••••••••" required disabled={submitting} />

            <button type="submit" disabled={submitting} className="btn btn-primary btn-lg" style={{ width: '100%', marginTop: '0.5rem', fontWeight: 700 }}>
              {submitting ? (
                <>
                  <span style={{ width: 16, height: 16, border: '2px solid rgba(255,255,255,0.4)', borderTopColor: '#fff', borderRadius: '50%', animation: 'spin 0.7s linear infinite', flexShrink: 0 }} />
                  {t('common.loading')}
                </>
              ) : (
                <><UserPlus size={17} /> {t('auth.createAccBtn')}</>
              )}
            </button>
          </form>

          <div style={{ marginTop: '1.5rem', textAlign: 'center', fontSize: '0.9rem', color: 'var(--color-text-muted)' }}>
            {t('auth.alreadyAccount')}{' '}
            <Link to="/login" style={{ fontWeight: 700, color: 'var(--color-primary)' }}>{t('auth.signInBtn')}</Link>
          </div>
        </div>
      </div>

      <style>{`@media (max-width: 768px) { .login-brand-panel { display: none !important; } }`}</style>
    </div>
  );
};

export default Register;
