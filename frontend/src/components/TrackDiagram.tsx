import React from 'react';
import { Circle, CheckCircle2, ChevronRight, Zap } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

interface StationStop {
  station_code: string;
  station_name: string;
  scheduled_arrival?: string;
  predicted_arrival?: string;
  expected_delay_minutes?: number;
  is_completed?: boolean;
  is_current?: boolean;
  distance_from_source?: number;
}

interface TrackDiagramProps {
  stations: StationStop[];
  currentSpeed: number;
}

export default function TrackDiagram({ stations, currentSpeed }: TrackDiagramProps) {
  const { t, tStation } = useLanguage();
  if (!stations || stations.length === 0) return null;

  const currentIdx = stations.findIndex((s) => s.is_current) !== -1
    ? stations.findIndex((s) => s.is_current)
    : 0;

  return (
    <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm overflow-hidden text-slate-900">
      <div className="flex items-center justify-between mb-3">
        <div>
          <h3 className="font-display font-bold text-base text-slate-900 flex items-center gap-2">
            <Zap className="w-4 h-4 text-blue-700" />
            {t('track_diagram_title', 'Schematic Block Signaling & Section Progression')}
          </h3>
          <p className="text-xs text-slate-500">{t('track_diagram_desc', 'Linear track blocks with interlocking status')}</p>
        </div>
        <div className="flex items-center gap-4 text-xs font-semibold">
          <span className="flex items-center gap-1.5 text-emerald-700">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-600"></span> {t('clear_block', 'Clear Block')}
          </span>
          <span className="flex items-center gap-1.5 text-blue-700">
            <span className="w-2.5 h-2.5 rounded-full bg-blue-600 animate-ping"></span> {t('train_active', 'Train Active')}
          </span>
          <span className="flex items-center gap-1.5 text-slate-500">
            <span className="w-2.5 h-2.5 rounded-full bg-slate-300"></span> {t('upcoming', 'Upcoming')}
          </span>
        </div>
      </div>

      {/* Horizontal Scrollable Schematic Track */}
      <div className="overflow-x-auto pb-4 pt-6 bg-slate-50 rounded-xl border border-slate-200 p-4">
        <div className="min-w-[720px] flex items-center relative px-8">
          {/* Main Continuous Track Rail */}
          <div className="absolute left-8 right-8 top-1/2 -translate-y-1/2 h-2 bg-slate-200 rounded-full z-0">
            {/* Completed Track Segment */}
            <div
              className="h-full bg-blue-600 rounded-full transition-all duration-700"
              style={{
                width: `${(currentIdx / Math.max(1, stations.length - 1)) * 100}%`,
              }}
            />
          </div>

          {/* Station Nodes */}
          {stations.map((s, idx) => {
            const isCompleted = idx < currentIdx;
            const isCurrent = idx === currentIdx;
            const isUpcoming = idx > currentIdx;

            return (
              <div key={idx} className="flex-1 flex flex-col items-center relative z-10">
                {/* Station Tag Pill (Top) */}
                <div className="mb-3 text-center">
                  <span className="font-mono font-bold text-xs text-blue-800 bg-white px-2 py-0.5 rounded border border-blue-200 shadow-xs block whitespace-nowrap">
                    {s.station_code}
                  </span>
                  <span className="text-xs text-slate-800 font-bold truncate max-w-[95px] block mt-0.5">
                    {tStation(s.station_name)}
                  </span>
                </div>

                {/* Node Interlocking Circle */}
                <div className="relative my-1">
                  {isCurrent && (
                    <div className="absolute -inset-2 rounded-full bg-blue-200 animate-ping pointer-events-none" />
                  )}
                  {isCompleted ? (
                    <div className="w-7 h-7 rounded-full bg-emerald-100 border-2 border-emerald-600 flex items-center justify-center shadow-xs">
                      <CheckCircle2 className="w-4 h-4 text-emerald-700" />
                    </div>
                  ) : isCurrent ? (
                    <div className="w-8 h-8 rounded-full bg-blue-600 border-2 border-white flex items-center justify-center shadow-md font-bold text-xs text-white">
                      🚆
                    </div>
                  ) : (
                    <div className="w-6 h-6 rounded-full bg-white border-2 border-slate-300 flex items-center justify-center shadow-xs">
                      <div className="w-2 h-2 rounded-full bg-slate-400" />
                    </div>
                  )}
                </div>

                {/* Timing / ETA Readout (Bottom) */}
                <div className="mt-3 text-center">
                  <div className="font-mono text-xs font-bold text-slate-900 whitespace-nowrap">
                    {s.predicted_arrival || s.scheduled_arrival || '—'}
                  </div>
                  {isUpcoming && s.expected_delay_minutes !== undefined && s.expected_delay_minutes > 0 && (
                    <span className="text-[10px] font-mono text-amber-700 font-bold block">
                      +{Math.round(s.expected_delay_minutes)}m
                    </span>
                  )}
                  {isCurrent && (
                    <span className="text-[10px] font-mono text-blue-700 font-bold block">
                      {Math.round(currentSpeed)} km/h
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
