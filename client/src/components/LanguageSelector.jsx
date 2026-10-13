import React from 'react';
import { useTranslation } from 'react-i18next';
import { Globe } from 'lucide-react';

const LanguageSelector = ({ compact = false }) => {
  const { i18n } = useTranslation();

  const currentLang = i18n.language || 'en';

  const changeLanguage = (lng) => {
    i18n.changeLanguage(lng);
    localStorage.setItem('i18nextLng', lng);
  };

  return (
    <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
      <Globe size={16} style={{ color: 'var(--color-text-muted)' }} />
      <div style={{ display: 'flex', gap: '0.25rem', backgroundColor: '#F1F5F9', padding: '2px', borderRadius: '6px' }}>
        <button
          type="button"
          onClick={() => changeLanguage('en')}
          style={{
            border: 'none',
            background: currentLang.startsWith('en') ? '#FFFFFF' : 'transparent',
            color: currentLang.startsWith('en') ? 'var(--color-primary)' : 'var(--color-text-muted)',
            fontWeight: currentLang.startsWith('en') ? '600' : '500',
            padding: '2px 8px',
            borderRadius: '4px',
            fontSize: '0.8rem',
            cursor: 'pointer',
            boxShadow: currentLang.startsWith('en') ? '0 1px 2px rgba(0,0,0,0.05)' : 'none'
          }}
        >
          EN
        </button>
        <button
          type="button"
          onClick={() => changeLanguage('si')}
          style={{
            border: 'none',
            background: currentLang.startsWith('si') ? '#FFFFFF' : 'transparent',
            color: currentLang.startsWith('si') ? 'var(--color-primary)' : 'var(--color-text-muted)',
            fontWeight: currentLang.startsWith('si') ? '600' : '500',
            padding: '2px 8px',
            borderRadius: '4px',
            fontSize: '0.8rem',
            cursor: 'pointer',
            boxShadow: currentLang.startsWith('si') ? '0 1px 2px rgba(0,0,0,0.05)' : 'none'
          }}
        >
          සිං
        </button>
        <button
          type="button"
          onClick={() => changeLanguage('ta')}
          style={{
            border: 'none',
            background: currentLang.startsWith('ta') ? '#FFFFFF' : 'transparent',
            color: currentLang.startsWith('ta') ? 'var(--color-primary)' : 'var(--color-text-muted)',
            fontWeight: currentLang.startsWith('ta') ? '600' : '500',
            padding: '2px 8px',
            borderRadius: '4px',
            fontSize: '0.8rem',
            cursor: 'pointer',
            boxShadow: currentLang.startsWith('ta') ? '0 1px 2px rgba(0,0,0,0.05)' : 'none'
          }}
        >
          தமிழ்
        </button>
      </div>
    </div>
  );
};

export default LanguageSelector;
