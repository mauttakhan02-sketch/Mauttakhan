'use client';

import { useState, createContext, useContext } from 'react';

const LanguageContext = createContext();

function getInitialLanguage() {
  if (typeof window === 'undefined') return 'en';
  try {
    return localStorage.getItem('wedding-language') || 'en';
  } catch {
    return 'en';
  }
}

export function LanguageProvider({ children }) {
  // Fixed: previously defaulted to 'en' and only switched to the saved
  // language inside a useEffect that ran *after* the first paint, which
  // could show a visible flash of LTR content/direction for a guest who had
  // chosen Urdu. Reading localStorage in the lazy initializer means the
  // very first render already has the right language. (This component is
  // only ever mounted client-side - see page.js's `mounted` gate - so
  // there's no server/client markup mismatch from doing this.)
  const [language, setLanguage] = useState(getInitialLanguage);
  const [isRTL, setIsRTL] = useState(() => getInitialLanguage() === 'ur');

  const toggleLanguage = () => {
    const newLang = language === 'en' ? 'ur' : 'en';
    setLanguage(newLang);
    setIsRTL(newLang === 'ur');
    try {
      localStorage.setItem('wedding-language', newLang);
    } catch {
      // localStorage may be unavailable (private browsing, etc.) - the
      // language still works for the current session via React state.
    }
    document.documentElement.dir = newLang === 'ur' ? 'rtl' : 'ltr';
    document.documentElement.lang = newLang;
  };

  return (
    <LanguageContext.Provider value={{ language, isRTL, toggleLanguage }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) throw new Error('useLanguage must be used within a LanguageProvider');
  return context;
}