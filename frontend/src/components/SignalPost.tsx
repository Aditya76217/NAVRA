import React from 'react';
import { Signal, AlertCircle, Clock } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

interface SignalPostProps {
  aspect?: string; // 'GREEN' | 'DOUBLE_YELLOW' | 'YELLOW' | 'RED'
  description?: string;
  waitingMinutes?: number;
  speedFactor?: number;
}

export default function SignalPost({
  aspect = 'GREEN',
  description = 'Proceed at line speed',
  waitingMinutes = 0,
  speedFactor = 1.0,
}: SignalPostProps) {
  const { t, tStatus } = useLanguage();
  const isGreen = aspect === 'GREEN';
  const isDoubleYellow = aspect === 'DOUBLE_YELLOW';
  const isYellow = aspect === 'YELLOW';
  const isRed = aspect === 'RED';

  const getTranslatedDescription = (desc: string) => {
    const dLower = desc.toLowerCase();
    if (dLower.includes('proceed')) return t('signal_proceed', desc);
    if (dLower.includes('caution') && dLower.includes('stop')) return t('signal_caution', desc);
    if (dLower.includes('attention') || dLower.includes('caution')) return t('signal_attention', desc);
    if (dLower.includes('danger') || dLower.includes('stop')) return t('signal_danger', desc);
    return desc;
  };

  return (
    <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex flex-col justify-between relative overflow-hidden text-slate-900">
      <div className="flex items-center justify-between text-xs text-slate-600 font-bold mb-2">
        <span className="flex items-center gap-1.5 text-blue-700">
          <Signal className="w-4 h-4" /> {t('block_signalling_title', 'Block Signalling Aspect')}
        </span>
        <span className="data-badge simulated">{t('realtime_feed', 'Real-time Feed')}</span>
      </div>

      <div className="flex items-center gap-5 my-2">
        {/* Signal Post Housing */}
        <div className="signal-housing shrink-0">
          {/* Top Yellow (Active on Double Yellow) */}
          <div className={`signal-lens ${isDoubleYellow ? 'active-yellow' : ''}`}></div>
          {/* Red */}
          <div className={`signal-lens ${isRed ? 'active-red' : ''}`}></div>
          {/* Yellow */}
          <div className={`signal-lens ${isYellow || isDoubleYellow ? 'active-yellow' : ''}`}></div>
          {/* Green */}
          <div className={`signal-lens ${isGreen ? 'active-green' : ''}`}></div>
        </div>

        {/* Status Breakdown */}
        <div className="flex-1 space-y-2">
          <div>
            <div className="text-[10px] text-slate-500 uppercase tracking-wider font-bold">{t('current_aspect', 'Current Aspect')}</div>
            <div className={`font-display font-extrabold text-lg ${
              isGreen ? 'text-emerald-700' : isRed ? 'text-rose-700' : 'text-amber-700'
            }`}>
              {tStatus(aspect.replace(/_/g, ' '))}
            </div>
            <p className="text-xs text-slate-600 mt-0.5 leading-relaxed font-medium">{getTranslatedDescription(description)}</p>
          </div>

          <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs">
            <span className="text-slate-500">{t('speed_authority', 'Speed Authority:')}</span>
            <span className="font-mono font-bold text-blue-800">{(speedFactor * 100).toFixed(0)}%</span>
          </div>

          {waitingMinutes > 0 && (
            <div className="flex items-center gap-1.5 text-amber-800 text-xs font-bold bg-amber-50 px-2.5 py-1 rounded-md border border-amber-200">
              <Clock className="w-3.5 h-3.5" />
              <span>{t('holding_wait', 'Holding Wait:')} +{waitingMinutes.toFixed(1)} min</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
