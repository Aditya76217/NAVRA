import React, { useMemo } from 'react';
import { Gauge, AlertTriangle, Zap, Activity, CheckCircle2, ShieldAlert } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

interface SpeedometerProps {
  speed: number;
  maxSpeed?: number;
  speedLimit?: number;
  trainType?: string;
  signalAspect?: string;
  isAtStation?: boolean;
}

export default function Speedometer({
  speed,
  maxSpeed = 160,
  speedLimit = 130,
  trainType,
  signalAspect,
  isAtStation,
}: SpeedometerProps) {
  const { t } = useLanguage();
  const clampedSpeed = Math.min(Math.max(0, speed), maxSpeed);
  const percentage = (clampedSpeed / maxSpeed) * 100;

  // Radial arc from -135deg to +135deg (270 degrees total)
  const needleAngle = -135 + (percentage / 100) * 270;
  const radius = 62;
  const circumference = 2 * Math.PI * radius * (270 / 360);
  const strokeDashoffset = circumference - (percentage / 100) * circumference;

  const isOverLimit = speed > speedLimit;

  // Determine operational regime according to train state
  const motionStatus = useMemo(() => {
    if (isAtStation || clampedSpeed === 0) {
      return {
        label: t('station_platform_halt', 'STATION PLATFORM / HALT'),
        desc: t('brakes_applied_halt', 'Brakes applied at platform dwell'),
        color: 'text-slate-600',
        bg: 'bg-slate-50',
        border: 'border-slate-200',
      };
    }
    if (isOverLimit) {
      return {
        label: t('restriction_exceeded', 'RESTRICTION EXCEEDED'),
        desc: `+${Math.round(speed - speedLimit)} km/h`,
        color: 'text-rose-700',
        bg: 'bg-rose-50',
        border: 'border-rose-200',
      };
    }
    if (clampedSpeed >= 110) {
      return {
        label: t('high_speed_run', 'HIGH-SPEED EXPRESS RUN'),
        desc: t('optimal_clearance', 'Optimal mainline track clearance'),
        color: 'text-amber-700',
        bg: 'bg-amber-50',
        border: 'border-amber-200',
      };
    }
    if (clampedSpeed >= 50) {
      return {
        label: t('line_speed_cruising', 'LINE SPEED CRUISING'),
        desc: t('permissible_limit', 'Under permissible sectional limit'),
        color: 'text-[#1677FF]',
        bg: 'bg-blue-50',
        border: 'border-blue-200',
      };
    }
    return {
      label: t('approach_caution', 'YARD / APPROACH CAUTION'),
      desc: t('yard_deceleration', 'Controlled yard deceleration speed'),
      color: 'text-teal-700',
      bg: 'bg-teal-50',
      border: 'border-teal-200',
    };
  }, [clampedSpeed, isOverLimit, isAtStation, speed, speedLimit, t]);

  // Major ticks placed OUTSIDE the arc to completely prevent collision
  const ticks = useMemo(() => {
    const steps = [0, 20, 40, 60, 80, 100, 120, 140, 160];
    const cx = 100;
    const cy = 88;
    return steps.map((val) => {
      const angleDeg = -135 + (val / maxSpeed) * 270;
      const angleRad = (angleDeg - 90) * (Math.PI / 180);
      const innerR = 64;
      const outerR = 70;
      const textR = 80;
      return {
        val,
        x1: cx + innerR * Math.cos(angleRad),
        y1: cy + innerR * Math.sin(angleRad),
        x2: cx + outerR * Math.cos(angleRad),
        y2: cy + outerR * Math.sin(angleRad),
        tx: cx + textR * Math.cos(angleRad),
        ty: cy + textR * Math.sin(angleRad),
        isLimit: val === speedLimit,
      };
    });
  }, [maxSpeed, speedLimit]);

  return (
    <div className="bg-white p-4 sm:p-5 rounded-2xl border border-blue-100 shadow-xl shadow-blue-950/5 flex flex-col items-center justify-between relative text-slate-900 select-none">
      {/* Header bar */}
      <div className="w-full flex items-center justify-between text-xs font-bold mb-1">
        <span className="flex items-center gap-1.5 text-[#1677FF]">
          <Gauge className="w-4 h-4" />
          <span>{t('velocity_telemetry', 'Velocity Telemetry')}</span>
        </span>
        <div className="flex items-center gap-1.5">
          {trainType && (
            <span className="px-2 py-0.5 rounded-full bg-slate-100 border border-slate-200 font-mono text-[10px] text-slate-700 font-bold">
              {trainType}
            </span>
          )}
          <span className="px-2 py-0.5 rounded-full bg-blue-50 border border-blue-200 font-mono text-[10px] text-[#1677FF] font-bold">
            {t('max_speed_kmh', `MAX ${speedLimit} KM/H`).replace('{max}', speedLimit.toString())}
          </span>
        </div>
      </div>

      {/* Main Gauge Dial */}
      <div className="relative w-full max-w-[240px] aspect-[4/3] flex items-center justify-center my-1 select-none pointer-events-none">
        <svg className="w-full h-full" viewBox="0 0 200 160">
          <defs>
            <linearGradient id="speedArcGradient" x1="0%" y1="100%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#1677FF" />
              <stop offset="50%" stopColor="#0958D9" />
              <stop offset="80%" stopColor="#f59e0b" />
              <stop offset="100%" stopColor="#ef4444" />
            </linearGradient>
            <filter id="needleGlow" x="-20%" y="-20%" width="140%" height="140%">
              <feDropShadow dx="0" dy="1" stdDeviation="1.5" floodColor="#0958D9" floodOpacity="0.3" />
            </filter>
          </defs>

          {/* Background Arc Track */}
          <circle
            cx="100"
            cy="88"
            r={radius}
            fill="none"
            stroke="#f1f5f9"
            strokeWidth="9"
            strokeDasharray={`${circumference} 1000`}
            strokeDashoffset="0"
            strokeLinecap="round"
            transform="rotate(135 100 88)"
          />

          {/* Active Speed Arc */}
          <circle
            cx="100"
            cy="88"
            r={radius}
            fill="none"
            stroke={isOverLimit ? '#ef4444' : 'url(#speedArcGradient)'}
            strokeWidth="9"
            strokeDasharray={`${circumference} 1000`}
            strokeDashoffset={strokeDashoffset}
            strokeLinecap="round"
            transform="rotate(135 100 88)"
            className="transition-all duration-700 ease-out"
          />

          {/* Tick marks & Labels placed OUTSIDE */}
          {ticks.map((t, idx) => (
            <g key={idx}>
              <line
                x1={t.x1}
                y1={t.y1}
                x2={t.x2}
                y2={t.y2}
                stroke={t.isLimit ? '#ea580c' : '#cbd5e1'}
                strokeWidth={t.isLimit ? '2' : '1.2'}
              />
              {idx % 2 === 0 && (
                <text
                  x={t.tx}
                  y={t.ty}
                  textAnchor="middle"
                  dominantBaseline="central"
                  fontSize="7.5"
                  fontWeight="bold"
                  fill={t.isLimit ? '#ea580c' : '#64748b'}
                  fontFamily="system-ui, -apple-system, sans-serif"
                >
                  {t.val}
                </text>
              )}
            </g>
          ))}

          {/* Sweeping Needle with Center Pivot */}
          <g
            transform={`rotate(${needleAngle} 100 88)`}
            className="transition-transform duration-700 ease-out"
            filter="url(#needleGlow)"
          >
            <polygon
              points="98.5,88 101.5,88 100.5,36 99.5,36"
              fill={isOverLimit ? '#dc2626' : '#1677FF'}
            />
            <circle cx="100" cy="88" r="5.5" fill="#0f172a" />
            <circle cx="100" cy="88" r="2.5" fill="#ffffff" />
          </g>

          {/* Digital Readout positioned neatly in the lower opening */}
          <g transform="translate(100, 122)">
            <text
              textAnchor="middle"
              dominantBaseline="central"
              fontSize="24"
              fontWeight="900"
              fill="#0f172a"
              fontFamily="monospace"
              letterSpacing="-0.5"
            >
              {Math.round(clampedSpeed)}
            </text>
            <text
              y="15"
              textAnchor="middle"
              dominantBaseline="central"
              fontSize="7.5"
              fontWeight="800"
              fill="#1677FF"
              fontFamily="system-ui, -apple-system, sans-serif"
              letterSpacing="0.8"
            >
              KM/H • GPS
            </text>
          </g>
        </svg>
      </div>

      {/* Operational State Pill */}
      <div className={`w-full py-2 px-3 rounded-xl border text-[11px] font-bold flex items-center justify-between ${motionStatus.bg} ${motionStatus.border} ${motionStatus.color} mb-3`}>
        <div className="flex items-center gap-1.5 truncate">
          <Activity className="w-3.5 h-3.5 shrink-0 animate-pulse" />
          <div className="truncate">
            <span className="block leading-tight">{motionStatus.label}</span>
          </div>
        </div>
        <span className="font-mono text-[10px] shrink-0 ml-2">
          {isOverLimit
            ? `+${Math.round(speed - speedLimit)} km/h over`
            : `${Math.round(speedLimit - speed)} km/h under`}
        </span>
      </div>

      {/* Section Speed Limit & Compliance Status */}
      <div className="w-full pt-2.5 border-t border-blue-50 flex items-center justify-between text-xs">
        <span className="text-slate-500 font-medium">
          {t('section_max', 'Section Max')}: <strong className="text-slate-800 font-mono font-bold">{speedLimit} km/h</strong>
        </span>
        <span
          className={`px-2 py-0.5 rounded-full font-mono font-bold text-[10px] flex items-center gap-1 ${
            isOverLimit
              ? 'bg-rose-100 text-rose-800 border border-rose-200'
              : 'bg-emerald-100 text-emerald-800 border border-emerald-200'
          }`}
        >
          {isOverLimit ? <ShieldAlert className="w-3 h-3" /> : <CheckCircle2 className="w-3 h-3" />}
          {isOverLimit ? t('speed_exceeded', 'EXCEEDED') : t('speed_compliant', 'COMPLIANT')}
        </span>
      </div>
    </div>
  );
}


