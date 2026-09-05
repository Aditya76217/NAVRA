import React from 'react';
import {
  ResponsiveContainer,
  ComposedChart,
  Line,
  Area,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { Gauge, Zap } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

interface SpeedProfileProps {
  stations: {
    station_code: string;
    station_name: string;
    scheduled_arrival?: string;
    predicted_arrival?: string;
    expected_delay_minutes?: number;
    distance_km?: number;
  }[];
  currentSpeed: number;
}

export default function SpeedProfileChart({ stations, currentSpeed }: SpeedProfileProps) {
  const { t, tStation } = useLanguage();
  if (!stations || stations.length === 0) return null;

  const permissibleLabel = t('permissible_mps', 'Permissible Speed (MPS)');
  const histAvgLabel = t('hist_section_avg', 'Historical Section Avg');
  const predSpeedLabel = t('pred_section_speed', 'Predicted Section Speed');

  const data = stations.map((s, idx) => {
    // Simulated sectional speed profile based on track geometry and delays
    const baseMps = 130;
    const isTerminal = idx === 0 || idx === stations.length - 1;
    const mps = isTerminal ? 60 : 130;
    const histAvgSpeed = isTerminal ? 45 : 95 + (idx % 3) * 8;
    const actualSpeed = idx === 0 ? 0 : Math.max(25, Math.min(mps, currentSpeed + (idx % 2 === 0 ? 10 : -10)));

    return {
      station: s.station_code,
      name: tStation(s.station_name),
      [permissibleLabel]: mps,
      [histAvgLabel]: histAvgSpeed,
      [predSpeedLabel]: actualSpeed,
      'Delay (min)': Math.max(0, s.expected_delay_minutes || 0),
    };
  });

  return (
    <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm space-y-4 text-slate-900">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
        <div>
          <h3 className="font-display font-bold text-base text-slate-900 flex items-center gap-2">
            <Gauge className="w-5 h-5 text-blue-700" />
            {t('sec_speed_profile_title', 'Sectional Speed & Kinetic Velocity Profile')}
          </h3>
          <p className="text-xs text-slate-500">
            {t('sec_speed_profile_desc', 'Track speed compliance vs Maximum Permissible Speed (MPS 130 km/h) along route sections')}
          </p>
        </div>
        <span className="font-mono text-xs font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded">
          Max MPS: 130 km/h
        </span>
      </div>

      <div className="h-72 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={data}>
            <defs>
              <linearGradient id="speedFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#0284c7" stopOpacity={0.25} />
                <stop offset="95%" stopColor="#0284c7" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
            <XAxis dataKey="station" stroke="#64748b" tick={{ fill: '#334155', fontSize: 11 }} />
            <YAxis
              stroke="#64748b"
              tick={{ fill: '#334155', fontSize: 11 }}
              label={{ value: 'Speed (km/h)', angle: -90, position: 'insideLeft', fill: '#475569', fontSize: 11 }}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: '#ffffff',
                borderColor: '#cbd5e1',
                borderRadius: 8,
                color: '#0f172a',
                boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)'
              }}
            />
            <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '10px' }} />
            <Area
              type="monotone"
              dataKey={predSpeedLabel}
              fill="url(#speedFill)"
              stroke="#0284c7"
              strokeWidth={2.5}
            />
            <Line
              type="stepAfter"
              dataKey={permissibleLabel}
              stroke="#dc2626"
              strokeDasharray="4 4"
              strokeWidth={2}
              dot={false}
            />
            <Line
              type="monotone"
              dataKey={histAvgLabel}
              stroke="#059669"
              strokeWidth={2}
              dot={{ r: 3 }}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
