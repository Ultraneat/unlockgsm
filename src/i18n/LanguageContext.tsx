import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { LanguageCode, LanguageInfo, SUPPORTED_LANGUAGES } from './types';
import { detectInitialLanguage, detectCountryLanguageAsync, saveLanguagePreference } from './detectLanguage';
import { activateGhostTranslation } from './ghostEngine';
import { fr } from './locales/fr';
import { en } from './locales/en';
import { es } from './locales/es';
import { pt } from './locales/pt';
import { ar } from './locales/ar';

const DICTIONARIES: Record<LanguageCode, any> = {
  fr,
  en,
  es,
  pt,
  ar,
};

interface LanguageContextType {
  language: LanguageCode;
  setLanguage: (lang: LanguageCode) => void;
  t: (path: string, fallback?: string) => string;
  isRTL: boolean;
  languages: LanguageInfo[];
  currentLanguageInfo: LanguageInfo;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export const LanguageProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [language, setLanguageState] = useState<LanguageCode>(detectInitialLanguage);

  // Activate Ghost Neural Translation Engine on mount and on language change
  useEffect(() => {
    activateGhostTranslation(language);
  }, [language]);

  // Background check for country detection on first visit
  useEffect(() => {
    detectCountryLanguageAsync().then((detectedLang) => {
      if (detectedLang && detectedLang !== language) {
        setLanguageState(detectedLang);
        saveLanguagePreference(detectedLang);
        activateGhostTranslation(detectedLang);
      }
    });
  }, []);

  const setLanguage = (newLang: LanguageCode) => {
    setLanguageState(newLang);
    saveLanguagePreference(newLang);
    activateGhostTranslation(newLang);
  };

  /**
   * Powerful key lookup with nested dot notation:
   * e.g. t('header.home') -> "Accueil" / "Home" / "Inicio"
   */
  const t = (path: string, fallback?: string): string => {
    const keys = path.split('.');
    let current = DICTIONARIES[language];

    for (const key of keys) {
      if (current && typeof current === 'object' && key in current) {
        current = current[key];
      } else {
        // Fallback to French dictionary if key is missing in target language
        let frFallback = DICTIONARIES['fr'];
        for (const k of keys) {
          if (frFallback && typeof frFallback === 'object' && k in frFallback) {
            frFallback = frFallback[k];
          } else {
            frFallback = undefined;
            break;
          }
        }
        return (typeof frFallback === 'string' ? frFallback : fallback) || path;
      }
    }

    return typeof current === 'string' ? current : (fallback || path);
  };

  const isRTL = language === 'ar';
  const currentLanguageInfo = SUPPORTED_LANGUAGES.find((l) => l.code === language) || SUPPORTED_LANGUAGES[0];

  return (
    <LanguageContext.Provider
      value={{
        language,
        setLanguage,
        t,
        isRTL,
        languages: SUPPORTED_LANGUAGES,
        currentLanguageInfo,
      }}
    >
      {children}
    </LanguageContext.Provider>
  );
};

export const useTranslation = () => {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useTranslation must be used within a LanguageProvider');
  }
  return context;
};
