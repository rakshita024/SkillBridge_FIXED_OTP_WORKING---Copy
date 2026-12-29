import React, { createContext, useContext, useState, useEffect } from 'react';
import i18n from '../i18n/i18n';

const LanguageContext = createContext();

export const LanguageProvider = ({ children }) => {
  const initialLang = localStorage.getItem('skillbridge_lang') || i18n.language || 'en';
  const [lang, setLang] = useState(initialLang);

  useEffect(() => {
    i18n.changeLanguage(initialLang);
  }, []);

  const changeLanguage = (newLang) => {
    i18n.changeLanguage(newLang);
    localStorage.setItem('skillbridge_lang', newLang);
    setLang(newLang);
  };

  const t = (key, fallback = '') => {
    const translated = i18n.t(key);
    if (translated && translated !== key) {
      return translated;
    }
    return fallback || key;
  };

  return (
    <LanguageContext.Provider value={{ lang, changeLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => useContext(LanguageContext);
