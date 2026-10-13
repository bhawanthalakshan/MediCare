import React from 'react';
import { useTranslation } from 'react-i18next';
import { ShieldCheck, BookOpen, Cpu, Globe, Users, CheckCircle } from 'lucide-react';

const About = () => {
  const { t } = useTranslation();

  return (
    <div className="container" style={{ padding: '3rem 0' }}>
      <div style={{ maxWidth: '850px', margin: '0 auto' }}>
        <div style={{ textAlign: 'center', marginBottom: '3rem' }}>
          <span className="badge badge-confirmed" style={{ fontSize: '0.85rem', marginBottom: '0.5rem' }}>
            Software Engineering Project
          </span>
          <h1 style={{ fontSize: '2.2rem', fontWeight: '800', color: 'var(--color-navy)', marginBottom: '0.75rem' }}>
            About MediCare Platform
          </h1>
          <p style={{ fontSize: '1.1rem', color: 'var(--color-text-muted)' }}>
            {t('app.tagline')}
          </p>
        </div>

        <div className="card" style={{ marginBottom: '2rem' }}>
          <h3 style={{ fontSize: '1.2rem', fontWeight: '600', color: 'var(--color-navy)', marginBottom: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <BookOpen size={20} style={{ color: 'var(--color-primary)' }} /> Project Introduction & Problem Statement
          </h3>
          <p style={{ fontSize: '0.95rem', color: 'var(--color-text-main)', lineHeight: '1.7', marginBottom: '1rem' }}>
            Traditional medical appointment processes in outpatient departments and clinics often face challenges including long waiting times, lack of real-time schedule visibility, double-booking errors, and language barriers.
          </p>
          <p style={{ fontSize: '0.95rem', color: 'var(--color-text-main)', lineHeight: '1.7' }}>
            <strong>MediCare</strong> addresses these issues by providing a centralized, secure MERN platform that connects patients directly with verified doctors, enables transparent availability scheduling, enforces atomic slot allocation, and supports localized communication in <strong>English</strong>, <strong>Sinhala</strong>, and <strong>Tamil</strong>.
          </p>
        </div>

        <div className="grid-2col-responsive" style={{ marginBottom: '2rem' }}>
          <div className="card">
            <h4 style={{ fontSize: '1.05rem', fontWeight: '600', color: 'var(--color-navy)', marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
              <Globe size={18} style={{ color: 'var(--color-primary)' }} /> Tri-lingual Localization
            </h4>
            <p style={{ fontSize: '0.85rem', color: 'var(--color-text-muted)', lineHeight: '1.6' }}>
              Designed specifically for Sri Lanka, MediCare provides complete internationalization across all UI labels, form validations, status badges, and notifications in English, Sinhala, and Tamil.
            </p>
          </div>

          <div className="card">
            <h4 style={{ fontSize: '1.05rem', fontWeight: '600', color: 'var(--color-navy)', marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
              <Cpu size={18} style={{ color: 'var(--color-primary)' }} /> MERN Stack Architecture
            </h4>
            <p style={{ fontSize: '0.85rem', color: 'var(--color-text-muted)', lineHeight: '1.6' }}>
              Engineered with MongoDB database constraints, Express REST endpoints, React Context state management, and Node.js security middlewares (JWT & bcrypt).
            </p>
          </div>
        </div>

        <div className="card">
          <h3 style={{ fontSize: '1.2rem', fontWeight: '600', color: 'var(--color-navy)', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <ShieldCheck size={20} style={{ color: 'var(--color-primary)' }} /> System Stakeholder Roles
          </h3>
          <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '0.75rem', fontSize: '0.9rem' }}>
            <li style={{ display: 'flex', gap: '0.5rem' }}>
              <CheckCircle size={18} style={{ color: 'var(--color-success)', flexShrink: 0, marginTop: '2px' }} />
              <div>
                <strong>Patients:</strong> Search doctors, check live schedule slots, book appointments with unique reference codes, manage active visits, and request rescheduling.
              </div>
            </li>
            <li style={{ display: 'flex', gap: '0.5rem' }}>
              <CheckCircle size={18} style={{ color: 'var(--color-success)', flexShrink: 0, marginTop: '2px' }} />
              <div>
                <strong>Doctors:</strong> Set available working slots, review incoming appointment requests, confirm or reject bookings, and update clinical visit statuses.
              </div>
            </li>
            <li style={{ display: 'flex', gap: '0.5rem' }}>
              <CheckCircle size={18} style={{ color: 'var(--color-success)', flexShrink: 0, marginTop: '2px' }} />
              <div>
                <strong>Administrators:</strong> Oversee user accounts, register doctors, manage medical specializations, audit platform appointments, and inspect analytics reports.
              </div>
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
};

export default About;
