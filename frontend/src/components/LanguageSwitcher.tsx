import React from 'react';
import { Languages, Globe } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

export default function LanguageSwitcher() {
  const { language, setLanguage } = useLanguage();

  return (
    <div className="flex items-center bg-white/10 hover:bg-white/15 p-0.5 rounded-xl border border-white/20 transition-all text-xs font-bold text-white shadow-xs">
      <button
        type="button"
        onClick={() => setLanguage('en')}
        className={`px-2.5 py-1 rounded-lg transition-all flex items-center gap-1 ${
          language === 'en'
            ? 'bg-white text-blue-900 shadow-xs font-extrabold'
            : 'text-blue-100 hover:text-white'
        }`}
        title="English"
      >
        <span>EN</span>
      </button>

      <button
        type="button"
        onClick={() => setLanguage('hi')}
        className={`px-2.5 py-1 rounded-lg transition-all flex items-center gap-1 ${
          language === 'hi'
            ? 'bg-white text-blue-900 shadow-xs font-extrabold'
            : 'text-blue-100 hover:text-white'
        }`}
        title="हिन्दी (Hindi)"
      >
        <span>हिन्दी</span>
      </button>
    </div>
  );
}
