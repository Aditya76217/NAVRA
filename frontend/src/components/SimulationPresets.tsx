import React from 'react';
import { Zap, CloudLightning, EyeOff, AlertOctagon, TrendingUp } from 'lucide-react';
import type { SimulationUpdate } from '../types';
import { useLanguage } from '../context/LanguageContext';

interface SimulationPresetsProps {
  onApplyPreset: (preset: SimulationUpdate) => void;
  disabled?: boolean;
}

export default function SimulationPresets({ onApplyPreset, disabled }: SimulationPresetsProps) {
  const { t } = useLanguage();

  const presets = [
    {
      title: t('preset_monsoon_title', 'Monsoon PSR'),
      desc: t('preset_monsoon_desc', 'Heavy rainfall with 30 km/h speed restriction'),
      icon: CloudLightning,
      color: 'border-blue-300 text-blue-900 bg-blue-50/80 hover:bg-blue-100',
      iconColor: 'text-blue-700 bg-white border border-blue-200',
      payload: { speed: 30, delay: 25, signal_aspect: 'YELLOW', congestion_level: 'MODERATE', speed_restriction: true, speed_restriction_kmph: 30 },
    },
    {
      title: t('preset_fog_title', 'HDN Winter Fog'),
      desc: t('preset_fog_desc', 'Dense fog, visibility < 200m & caution signals'),
      icon: EyeOff,
      color: 'border-amber-300 text-amber-950 bg-amber-50/80 hover:bg-amber-100',
      iconColor: 'text-amber-700 bg-white border border-amber-200',
      payload: { speed: 45, delay: 40, signal_aspect: 'DOUBLE_YELLOW', congestion_level: 'HIGH' },
    },
    {
      title: t('preset_signal_fail_title', 'Signal Block Failure'),
      desc: t('preset_signal_fail_desc', 'Red signal hold with 4 trains ahead'),
      icon: AlertOctagon,
      color: 'border-rose-300 text-rose-950 bg-rose-50/80 hover:bg-rose-100',
      iconColor: 'text-rose-700 bg-white border border-rose-200',
      payload: { speed: 0, delay: 55, signal_aspect: 'RED', signal_waiting: 20, congestion_level: 'SEVERE', trains_ahead: 4 },
    },
    {
      title: t('preset_recovery_title', 'Corridor Recovery'),
      desc: t('preset_recovery_desc', 'Clear Green block, 130 km/h line speed'),
      icon: TrendingUp,
      color: 'border-emerald-300 text-emerald-950 bg-emerald-50/80 hover:bg-emerald-100',
      iconColor: 'text-emerald-700 bg-white border border-emerald-200',
      payload: { speed: 130, delay: 0, signal_aspect: 'GREEN', signal_waiting: 0, congestion_level: 'LOW', trains_ahead: 0 },
    },
  ];

  return (
    <div className="space-y-2.5">
      <div className="text-xs text-slate-700 font-bold uppercase tracking-wider flex items-center gap-1.5">
        <Zap className="w-3.5 h-3.5 text-amber-600" /> {t('scenarios_trigger_title', 'Operational Scenarios (1-Click Trigger)')}
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
        {presets.map((p, idx) => {
          const Icon = p.icon;
          return (
            <button
              key={idx}
              type="button"
              disabled={disabled}
              onClick={() => onApplyPreset(p.payload)}
              className={`p-3 rounded-xl border text-left transition-all flex items-start gap-3 shadow-xs ${p.color} disabled:opacity-50`}
            >
              <div className={`p-2 rounded-lg mt-0.5 shadow-xs ${p.iconColor}`}>
                <Icon className="w-4 h-4" />
              </div>
              <div>
                <div className="font-bold text-sm text-slate-900">{p.title}</div>
                <div className="text-[11px] text-slate-600 font-medium leading-snug mt-0.5">{p.desc}</div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
