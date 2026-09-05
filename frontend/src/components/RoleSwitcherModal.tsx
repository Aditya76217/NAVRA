import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { UserRole } from '../types';
import {
  X, Shield, User, Building2, Monitor, CheckCircle2,
  Landmark, Radio, Sparkles
} from 'lucide-react';

interface RoleSwitcherModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function RoleSwitcherModal({ isOpen, onClose }: RoleSwitcherModalProps) {
  const { user, loginAs, demoUsers } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();

  if (!isOpen) return null;

  const roleIcons: Record<string, React.ReactNode> = {
    PASSENGER: <User className="w-5 h-5 text-sky-700" />,
    DIVISION_CONTROLLER: <Landmark className="w-5 h-5 text-indigo-700" />,
    ZONE_CONTROLLER: <Monitor className="w-5 h-5 text-blue-700" />,
    STATION_MASTER: <Building2 className="w-5 h-5 text-emerald-700" />,
    DIVISION_STATION_MASTER: <Landmark className="w-5 h-5 text-teal-700" />,
    SECTION_CONTROLLER: <Monitor className="w-5 h-5 text-indigo-700" />,
    ROUTE_SECTION_OPERATOR: <Radio className="w-5 h-5 text-cyan-700" />,
    ADMIN: <Shield className="w-5 h-5 text-amber-700" />,
  };

  const getRoleBadgeStyle = (r: string) => {
    switch (r) {
      case 'PASSENGER':
        return 'bg-sky-50 text-sky-800 border-sky-200';
      case 'ZONE_CONTROLLER':
        return 'bg-blue-50 text-blue-800 border-blue-200';
      case 'DIVISION_CONTROLLER':
        return 'bg-indigo-50 text-indigo-800 border-indigo-200';
      case 'ADMIN':
        return 'bg-amber-50 text-amber-800 border-amber-200';
      default:
        return 'bg-slate-50 text-slate-800 border-slate-200';
    }
  };

  const handleSelectAccount = async (account: any) => {
    await loginAs(account.username || account.email);
    onClose();
    if (account.role === 'DIVISION_CONTROLLER') {
      navigate(`/operations/division/${account.division_id || 'pryj'}`);
    } else if (account.role === 'ZONE_CONTROLLER') {
      navigate(`/operations/zone/${account.zone_id || 'ncr'}`);
    } else if (account.role === 'ADMIN') {
      navigate('/operations/dashboard');
    } else if (account.role === 'PASSENGER') {
      navigate('/');
    } else {
      navigate('/operations/dashboard');
    }
  };

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-[#1677FF]/40 backdrop-blur-xs transition-opacity"
        onClick={onClose}
      />

      {/* Modal Container */}
      <div className="relative w-full max-w-2xl max-h-[90vh] bg-white border border-blue-100 rounded-2xl shadow-2xl shadow-blue-950/20 z-10 overflow-hidden text-slate-900 animate-in zoom-in-95 duration-150 flex flex-col">
        {/* Header */}
        <div className="p-5 bg-gradient-to-r from-blue-50/80 to-blue-100/60 border-b border-blue-100 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#1677FF] flex items-center justify-center text-white shadow-md shadow-blue-500/20">
              <Shield className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display font-bold text-lg text-slate-900 leading-tight">{t('switch_persona_title', 'Switch Operating Persona')}</h2>
              <p className="text-xs text-slate-500">{t('switch_persona_desc', 'Select any role to preview tailored railway operational authority')}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-white/80 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Roles List */}
        <div className="p-5 overflow-y-auto max-h-[65vh] space-y-2.5">
          {demoUsers
            .filter((u) => u.role !== 'STATION_MASTER' && u.role !== 'DIVISION_STATION_MASTER')
            .map((u) => {
            const isSelected = !!user && (
              (user.id && u.id && user.id === u.id) ||
              (user.username && u.username && user.username.toLowerCase() === u.username.toLowerCase()) ||
              (user.email && u.email && user.email.toLowerCase() === u.email.toLowerCase())
            );
            return (
              <button
                key={u.username || u.email}
                onClick={() => handleSelectAccount(u)}
                className={`w-full text-left p-3.5 rounded-xl border transition-all flex items-start gap-3.5 ${
                  isSelected
                    ? 'border-[#1677FF] bg-blue-50/60 shadow-xs ring-1 ring-[#1677FF]'
                    : 'border-blue-100 bg-white hover:border-[#1677FF]/40 hover:bg-blue-50/20'
                }`}
              >
                {u.avatar && u.avatar.startsWith('http') ? (
                  <img
                    src={u.avatar}
                    alt={u.name}
                    className="w-11 h-11 rounded-xl object-cover shrink-0 border border-blue-200 shadow-xs mt-0.5"
                  />
                ) : (
                  <div className="w-11 h-11 rounded-xl bg-blue-100 text-blue-800 flex items-center justify-center text-xl shrink-0 font-bold mt-0.5">
                    {u.avatar || '👤'}
                  </div>
                )}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-sm text-slate-900 truncate">{u.name}</span>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold font-mono border ${getRoleBadgeStyle(u.role)}`}>
                      {u.role.replace(/_/g, ' ')}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mt-1 line-clamp-2 leading-relaxed">{u.description}</p>
                  <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                    {u.zone_name && (
                      <span className="text-[10px] font-mono text-blue-800 bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                        🏛️ {t('zone_label', 'Zone')}: {u.zone_id?.toUpperCase()}
                      </span>
                    )}
                    {u.division_name && (
                      <span className="text-[10px] font-mono text-indigo-800 bg-indigo-50 px-2 py-0.5 rounded border border-indigo-200">
                        📍 {t('div_label', 'Division')}: {u.division_id?.toUpperCase()}
                      </span>
                    )}
                    <span className="text-[10px] font-mono text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded">
                      User: {u.username || u.email}
                    </span>
                  </div>
                </div>
                {isSelected && (
                  <CheckCircle2 className="w-5 h-5 text-[#1677FF] shrink-0 mt-1" />
                )}
              </button>
            );
          })}
        </div>

        {/* Footer */}
        <div className="p-3.5 bg-gradient-to-r from-blue-50/50 to-blue-100/30 border-t border-blue-100 flex justify-between items-center text-xs text-slate-500">
          <span className="text-blue-900/70 font-medium">{t('demo_mode_footer', 'Evaluation Demo Mode • Instant Role Transition')}</span>
          <button
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg bg-[#1677FF] hover:bg-blue-800 text-white font-bold text-xs shadow-xs transition-colors"
          >
            {t('done_btn', 'Done')}
          </button>
        </div>
      </div>
    </div>
  );
}
