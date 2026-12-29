import React from 'react';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { Wrench, Briefcase, Sparkles } from 'lucide-react';

export const ModeSwitcher = () => {
  const { mode, toggleMode } = useAuth();
  const { t } = useLanguage();

  return (
    <div className="bg-slate-100 p-1 rounded-xl border border-slate-200 inline-flex items-center gap-1 shadow-inner">
      <button
        onClick={() => toggleMode('easy')}
        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold font-heading transition-all ${
          mode === 'easy'
            ? 'bg-amber-500 text-white shadow-sm ring-2 ring-amber-300'
            : 'text-slate-600 hover:text-slate-900'
        }`}
        title="Easy Worker Mode for low-digital literacy"
      >
        <Sparkles className="w-3.5 h-3.5 text-amber-200" />
        <span>{t('easy_worker_mode', 'Easy Worker')}</span>
      </button>

      <button
        onClick={() => toggleMode('informal')}
        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold font-heading transition-all ${
          mode === 'informal'
            ? 'bg-[#0EA5E9] text-white shadow-sm'
            : 'text-slate-600 hover:text-slate-900'
        }`}
      >
        <Wrench className="w-3.5 h-3.5" />
        <span>{t('informal_mode', 'Trade Skills')}</span>
      </button>

      <button
        onClick={() => toggleMode('professional')}
        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold font-heading transition-all ${
          mode === 'professional'
            ? 'bg-[#1E3A8A] text-white shadow-sm'
            : 'text-slate-600 hover:text-slate-900'
        }`}
      >
        <Briefcase className="w-3.5 h-3.5" />
        <span>{t('professional_mode', 'Professional')}</span>
      </button>
    </div>
  );
};
