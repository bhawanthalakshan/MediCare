import React from 'react';
import { useTranslation } from 'react-i18next';
import { Activity, PhoneCall, ShieldCheck } from 'lucide-react';

const Footer = () => {
  const { t } = useTranslation();

  return (
    <footer style={{ backgroundColor: 'var(--color-navy)', color: '#94A3B8', padding: '3rem 0 1.5rem', marginTop: '3rem' }}>
      <div className="container">
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '2rem', marginBottom: '2.5rem' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#FFFFFF', fontWeight: '700', fontSize: '1.2rem', marginBottom: '0.75rem' }}>
              <Activity style={{ color: 'var(--color-primary-hover)' }} /> MediCare
            </div>
            <p style={{ fontSize: '0.9rem', lineHeight: '1.6', color: '#CBD5E1' }}>
              {t('app.tagline')}
            </p>
            <div style={{ marginTop: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.85rem', color: '#A7F3D0' }}>
              <ShieldCheck size={16} /> Verified University Healthcare Project
            </div>
          </div>

          <div>
            <h4 style={{ color: '#FFFFFF', fontSize: '0.95rem', fontWeight: '600', marginBottom: '0.75rem' }}>Quick Navigation</h4>
            <ul style={{ listStyle: 'none', fontSize: '0.9rem', lineHeight: '2' }}>
              <li><a href="/" style={{ color: '#CBD5E1' }}>{t('nav.home')}</a></li>
              <li><a href="/doctors" style={{ color: '#CBD5E1' }}>{t('nav.doctors')}</a></li>
              <li><a href="/about" style={{ color: '#CBD5E1' }}>{t('nav.about')}</a></li>
              <li><a href="/login" style={{ color: '#CBD5E1' }}>{t('nav.login')}</a></li>
            </ul>
          </div>

          <div>
            <h4 style={{ color: '#FFFFFF', fontSize: '0.95rem', fontWeight: '600', marginBottom: '0.75rem' }}>Sri Lanka Healthcare Support</h4>
            <p style={{ fontSize: '0.85rem', color: '#CBD5E1', marginBottom: '0.5rem' }}>
              Multilingual accessibility available in English, Sinhala (සිංහල), and Tamil (தமிழ்).
            </p>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.85rem', color: '#FDE68A' }}>
              <PhoneCall size={16} /> Emergency Contact: 1990 (Suwa Seriya)
            </div>
          </div>
        </div>

        <div style={{ borderTop: '1px solid #1E293B', paddingTop: '1.5rem', textAlign: 'center', fontSize: '0.85rem' }}>
          {t('common.copyright')}
        </div>
      </div>
    </footer>
  );
};

export default Footer;
