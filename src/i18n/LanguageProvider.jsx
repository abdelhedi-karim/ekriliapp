import React, { createContext, useContext, useState, useEffect } from 'react';
import fr from './fr.json';
import ar from './ar.json';
import en from './en.json';

const translations = { fr, en, ar };

const LanguageContext = createContext({
  lang: 'fr',
  setLang: () => {},
  t: (k) => k
});

export const LanguageProvider = ({ children }) => {
  // Default to Arabic ('ar') if no language is set in localStorage
  const [lang, setLang] = useState(localStorage.getItem('lang') || 'ar');

  useEffect(() => {
    try {
      localStorage.setItem('lang', lang);
    } catch (e) {}
    // set document direction for Arabic
    if (typeof document !== 'undefined') {
      document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
      document.documentElement.lang = lang;
    }
  }, [lang]);

  const t = (key) => {
    if (!key) return '';
    const parts = key.split('.');
    let cur = translations[lang] || {};
    for (const p of parts) {
      if (cur && Object.prototype.hasOwnProperty.call(cur, p)) {
        cur = cur[p];
      } else {
        return key; // fallback to key
      }
    }
    return typeof cur === 'string' ? cur : key;
  };

  return (
    <LanguageContext.Provider value={{ lang, setLang, t }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useTranslation = () => {
  return useContext(LanguageContext);
};

export default LanguageProvider;
