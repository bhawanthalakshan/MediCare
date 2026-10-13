import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import LanguageDetector from 'i18next-browser-languagedetector';

import en from './locales/en.json';
import si from './locales/si.json';
import ta from './locales/ta.json';

i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources: {
      en: { translation: en },
      si: { translation: si },
      ta: { translation: ta }
    },
    fallbackLng: 'en',
    supportedLngs: ['en', 'si', 'ta'],
    detection: {
      order: ['localStorage', 'navigator'],
      caches: ['localStorage']
    },
    interpolation: {
      escapeValue: false
    }
  });

// Dynamic html lang tag update
i18n.on('languageChanged', (lng) => {
  document.documentElement.lang = lng;
});

// Set initial html lang attribute
document.documentElement.lang = i18n.language || 'en';

export default i18n;
