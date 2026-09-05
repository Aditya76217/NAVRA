import React, { createContext, useContext, useState } from 'react';
import { useLocation } from 'react-router-dom';
import {
  Language,
  translations,
  translateTrainName,
  translateStationName,
  translateStatus,
  translateRunningDays,
  translateStationList,
} from '../utils/translations';

interface LanguageContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  toggleLanguage: () => void;
  t: (key: string, defaultText?: string) => string;
  tTrain: (name?: string | null) => string;
  tStation: (station?: string | null) => string;
  tStatus: (status?: string | null) => string;
  tDays: (days?: string | null) => string;
  tStationList: (list?: string | null) => string;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

const LANGUAGE_STORAGE_KEY = 'railpulse_language';

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const location = useLocation();
  // Railway operational consoles and telemetry are strictly in English by protocol
  const isOpsRoute = location.pathname.startsWith('/operations');

  const [language, setLanguageState] = useState<Language>(() => {
    try {
      const saved = localStorage.getItem(LANGUAGE_STORAGE_KEY);
      if (saved === 'hi' || saved === 'en') {
        return saved;
      }
    } catch {
      // Fallback
    }
    return 'en';
  });

  const setLanguage = (lang: Language) => {
    setLanguageState(lang);
    try {
      localStorage.setItem(LANGUAGE_STORAGE_KEY, lang);
      localStorage.setItem('railpulse_lang', lang);
    } catch (e) {
      console.warn('Failed to save language preference:', e);
    }
  };

  const toggleLanguage = () => {
    setLanguage(language === 'en' ? 'hi' : 'en');
  };

  // Operations portal is strictly in English for railway operating protocols
  const effectiveLang: Language = isOpsRoute ? 'en' : language;

  const t = (key: string, defaultText?: string): string => {
    const entry = translations[key];
    if (entry && entry[effectiveLang]) {
      return entry[effectiveLang];
    }
    return defaultText || key;
  };

  const tTrain = (name?: string | null): string => {
    return translateTrainName(name, effectiveLang);
  };

  const tStation = (station?: string | null): string => {
    return translateStationName(station, effectiveLang);
  };

  const tStatus = (status?: string | null): string => {
    return translateStatus(status, effectiveLang);
  };

  const tDays = (days?: string | null): string => {
    return translateRunningDays(days, effectiveLang);
  };

  const tStationList = (list?: string | null): string => {
    return translateStationList(list, effectiveLang);
  };

  return (
    <LanguageContext.Provider value={{
      language: effectiveLang,
      setLanguage,
      toggleLanguage,
      t,
      tTrain,
      tStation,
      tStatus,
      tDays,
      tStationList
    }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = (): LanguageContextType => {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
};
