import React, { useState, useEffect } from 'react';
import {
  ShieldAlert, CloudRain, Clock, AlertTriangle, CheckCircle2,
  Train, MapPin, RefreshCw, Info, Sparkles
} from 'lucide-react';
import { getIncidents } from '../services/api';
import { useLanguage } from '../context/LanguageContext';
import { useIncidentsRealtime } from '../hooks/useSupabaseRealtime';

export default function PassengerAlerts() {
  const { t, tStatus } = useLanguage();
  const [alerts, setAlerts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchAlerts = async () => {
    try {
      setLoading(true);
      const res = await getIncidents();
      const list = res?.incidents || [];
      setAlerts(list);
    } catch (e) {
      console.error('Failed to load passenger alerts:', e);
    } finally {
      setLoading(false);
    }
  };

  useIncidentsRealtime((payload) => {
    if (payload.eventType === 'INSERT' && payload.new) {
      setAlerts((prev) => [payload.new, ...prev.filter((i) => i.id !== payload.new.id)]);
    } else if (payload.eventType === 'UPDATE' && payload.new) {
      setAlerts((prev) => prev.map((i) => (i.id === payload.new.id ? { ...i, ...payload.new } : i)));
    } else if (payload.eventType === 'DELETE' && payload.old) {
      setAlerts((prev) => prev.filter((i) => i.id !== payload.old.id));
    }
  });

  useEffect(() => {
    fetchAlerts();
  }, []);

  const getAlertBadge = (type: string, severity: string) => {
    if (severity === 'CRITICAL' || severity === 'HIGH') {
      return 'bg-rose-50 text-rose-700 border-rose-200';
    }
    if (severity === 'MEDIUM') {
      return 'bg-amber-50 text-amber-700 border-amber-200';
    }
    return 'bg-blue-50 text-blue-700 border-blue-200';
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white rounded-2xl p-6 border border-blue-100 shadow-xs">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <div className="w-8 h-8 rounded-xl bg-blue-50 text-[#1677FF] flex items-center justify-center font-bold">
              <ShieldAlert className="w-4 h-4" />
            </div>
            <h1 className="text-xl sm:text-2xl font-display font-black text-slate-900">
              {t('passenger_alerts_title', 'Passenger Travel Advisories & Alerts')}
            </h1>
          </div>
          <p className="text-xs sm:text-sm text-slate-500">
            {t('passenger_alerts_desc', 'Real-time weather notices, track cautions, and journey advisories affecting coaching trains.')}
          </p>
        </div>

        <button
          onClick={fetchAlerts}
          className="self-start sm:self-auto px-3.5 py-2 rounded-xl bg-blue-50 hover:bg-blue-100 text-[#1677FF] font-bold text-xs flex items-center gap-2 transition-colors border border-blue-200/60"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>{t('refresh', 'Refresh Alerts')}</span>
        </button>
      </div>

      {/* Alert List */}
      {loading && alerts.length === 0 ? (
        <div className="bg-white rounded-2xl p-12 text-center border border-blue-100">
          <RefreshCw className="w-6 h-6 text-blue-500 animate-spin mx-auto mb-3" />
          <p className="text-xs text-slate-500">Checking latest travel alerts across network...</p>
        </div>
      ) : alerts.length === 0 ? (
        <div className="bg-white rounded-2xl p-12 text-center border border-blue-100">
          <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto mb-3" />
          <h3 className="font-display font-bold text-base text-slate-800">All Lines Operating Normally</h3>
          <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
            No active speed restrictions or adverse weather delays reported on major coaching corridors.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {alerts.map((alert) => (
            <div
              key={alert.id}
              className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs hover:border-blue-300 transition-all flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-md border ${getAlertBadge(alert.type, alert.severity)}`}>
                    {alert.severity} • {alert.type.replace(/_/g, ' ')}
                  </span>
                  <span className="text-[11px] text-slate-400 font-mono">
                    {alert.station_code ? `Station: ${alert.station_code}` : alert.corridor_id}
                  </span>
                </div>

                <h3 className="font-display font-bold text-sm text-slate-900 mb-1.5">
                  {alert.title}
                </h3>

                <p className="text-xs text-slate-600 leading-relaxed mb-4">
                  {alert.description}
                </p>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
                <div className="flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-amber-500" />
                  <span>Impact: ~{alert.impact_eta_min || 5} min delay</span>
                </div>
                {alert.affected_trains && alert.affected_trains.length > 0 && (
                  <div className="flex items-center gap-1 text-[#1677FF] font-semibold">
                    <Train className="w-3 h-3" />
                    <span>Trains: {alert.affected_trains.join(', ')}</span>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
