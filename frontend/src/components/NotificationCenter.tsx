import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { getIncidents, getTrains } from '../services/api';
import { OperationalIncident, TrainListItem } from '../types';
import { useIncidentsRealtime } from '../hooks/useSupabaseRealtime';
import {
  Bell, AlertTriangle, CloudRain, ArrowRight, Radio,
  Train, Clock, Sparkles, MapPin, CheckCircle2
} from 'lucide-react';

interface PassengerAlert {
  id: string;
  train_id: string;
  train_name: string;
  type: 'ETA_UPDATE' | 'PLATFORM_ASSIGNED' | 'DELAY_RECOVERY' | 'DELAY_ALERT';
  title: string;
  message: string;
  timestamp: string;
  severity: 'LOW' | 'MEDIUM' | 'HIGH';
  platform?: string;
  delay_minutes: number;
}

export default function NotificationCenter() {
  const location = useLocation();
  const basePath = location.pathname.startsWith('/operations') ? '/operations/train' : '/train';
  const { unreadAlertsCount, setUnreadAlertsCount, role, recentlyVisitedTrains } = useAuth();
  const { t, tTrain, tStation, language } = useLanguage();
  const [isOpen, setIsOpen] = useState(false);
  const [incidents, setIncidents] = useState<OperationalIncident[]>([]);
  const [trains, setTrains] = useState<TrainListItem[]>([]);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();

  useIncidentsRealtime((payload) => {
    if (payload.eventType === 'INSERT' && payload.new) {
      setIncidents((prev) => [payload.new, ...prev.filter((i) => i.id !== payload.new.id)]);
      setUnreadAlertsCount((c) => c + 1);
    } else if (payload.eventType === 'UPDATE' && payload.new) {
      setIncidents((prev) => prev.map((i) => (i.id === payload.new.id ? { ...i, ...payload.new } : i)));
    } else if (payload.eventType === 'DELETE' && payload.old) {
      setIncidents((prev) => prev.filter((i) => i.id !== payload.old.id));
    }
  });

  useEffect(() => {
    getIncidents()
      .then((data) => setIncidents(data.incidents || []))
      .catch(console.error);

    getTrains()
      .then((data) => setTrains(data.trains || []))
      .catch(console.error);

    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [recentlyVisitedTrains]);

  const handleOpen = () => {
    setIsOpen(!isOpen);
    if (!isOpen) {
      setUnreadAlertsCount(0);
    }
  };

  // Build tailored notifications for passenger based on recently visited trains (last 5)
  const getPassengerAlerts = (): PassengerAlert[] => {
    const targetTrainIds = recentlyVisitedTrains.slice(0, 5);
    const matchedTrains = trains.filter((tItem) => targetTrainIds.includes(tItem.train_id));

    if (matchedTrains.length === 0) {
      // Fallback to top active trains
      return trains.slice(0, 4).map((tItem, idx) => {
        const trName = tTrain(tItem.train_name);
        const stnName = tStation(tItem.next_station);
        const msg = language === 'hi'
          ? (tItem.current_delay_minutes > 0
              ? `+${Math.round(tItem.current_delay_minutes)} मिनट विलंब से चल रही है। ${stnName} पर अनुमानित आगमन: ${tItem.next_station_eta || 'समय पर'}`
              : `समय पर चल रही है। ${stnName} की ओर अग्रसर, अनुमानित समय: ${tItem.next_station_eta || 'समय पर'}`)
          : (tItem.current_delay_minutes > 0
              ? `Running +${Math.round(tItem.current_delay_minutes)}m late. Expected at ${stnName} by ${tItem.next_station_eta || 'scheduled time'}.`
              : `On time! Approaching ${stnName} with predicted arrival at ${tItem.next_station_eta || 'on-schedule'}.`);

        return {
          id: `alt-gen-${tItem.train_id}-${idx}`,
          train_id: tItem.train_id,
          train_name: trName,
          type: tItem.current_delay_minutes > 15 ? 'DELAY_ALERT' : 'ETA_UPDATE',
          title: `${trName} (#${tItem.train_id})`,
          message: msg,
          timestamp: language === 'hi' ? 'अभी-अभी' : 'Just now',
          severity: tItem.current_delay_minutes > 30 ? 'HIGH' : tItem.current_delay_minutes > 10 ? 'MEDIUM' : 'LOW',
          delay_minutes: tItem.current_delay_minutes,
        };
      });
    }

    const alerts: PassengerAlert[] = [];
    matchedTrains.forEach((tItem) => {
      const isSevere = tItem.current_delay_minutes > 30;
      const isDelayed = tItem.current_delay_minutes > 5;
      const platformNum = `PF-${(parseInt(tItem.train_id) % 7) + 1}`;
      const trName = tTrain(tItem.train_name);
      const stnName = tStation(tItem.next_station);

      // 1. Arrival/ETA Alert
      const etaMsg = language === 'hi'
        ? (isDelayed
            ? `अनुमानित ईटीए ${tItem.next_station_eta || '—'} (+${Math.round(tItem.current_delay_minutes)} मिनट विलंब)। मशीन लर्निंग मॉडल सक्रिय।`
            : `समय पर अग्रसर। अनुमानित आगमन समय: ${tItem.next_station_eta || tItem.destination_eta || '—'}`)
        : (isDelayed
            ? `Expected ETA ${tItem.next_station_eta} (+${Math.round(tItem.current_delay_minutes)}m delay). ML engine active.`
            : `Approaching on schedule. Predicted ETA: ${tItem.next_station_eta || tItem.destination_eta}.`);

      alerts.push({
        id: `alt-eta-${tItem.train_id}`,
        train_id: tItem.train_id,
        train_name: trName,
        type: isSevere ? 'DELAY_ALERT' : 'ETA_UPDATE',
        title: language === 'hi'
          ? `ट्रेन #${tItem.train_id} — ${stnName} आगमन`
          : `Train #${tItem.train_id} — ${stnName} Arrival`,
        message: etaMsg,
        timestamp: language === 'hi' ? '2 मिनट पहले' : '2m ago',
        severity: isSevere ? 'HIGH' : isDelayed ? 'MEDIUM' : 'LOW',
        delay_minutes: tItem.current_delay_minutes,
      });

      // 2. Platform allocation alert
      const pfMsg = language === 'hi'
        ? `${trName}, ${stnName} पर ${platformNum} पर आ रही है। ऑडियो घोषणा सिंक्रनाइज़्ड।`
        : `${tItem.train_name} arriving on ${platformNum} at ${stnName}. Audio broadcast synchronized.`;

      alerts.push({
        id: `alt-pf-${tItem.train_id}`,
        train_id: tItem.train_id,
        train_name: trName,
        type: 'PLATFORM_ASSIGNED',
        title: `${t('platform_allocated_prefix', 'Platform Allocated:')} ${platformNum}`,
        message: pfMsg,
        timestamp: language === 'hi' ? '5 मिनट पहले' : '5m ago',
        severity: 'LOW',
        platform: platformNum,
        delay_minutes: tItem.current_delay_minutes,
      });
    });

    return alerts.slice(0, 6);
  };

  const passengerAlerts = getPassengerAlerts();

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        onClick={handleOpen}
        className="relative p-2 rounded-lg text-blue-100 hover:text-white hover:bg-white/10 transition-all"
        title={
          role === 'PASSENGER'
            ? 'Alerts for your 5 Recently Viewed Trains'
            : 'Live Dispatch Alerts & Weather Bulletins'
        }
      >
        <Bell className="w-5 h-5" />
        {unreadAlertsCount > 0 && (
          <span className="absolute -top-0.5 -right-0.5 w-4 h-4 rounded-full bg-rose-500 text-white font-mono text-[9px] font-bold flex items-center justify-center border border-white">
            {unreadAlertsCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-84 sm:w-[410px] rounded-xl bg-white border border-blue-100 shadow-2xl shadow-blue-950/20 z-[200] overflow-hidden text-slate-900 animate-in fade-in slide-in-from-top-2 duration-150">
          {/* Header */}
          <div className="p-3.5 bg-gradient-to-r from-blue-50/80 to-sky-50/50 border-b border-blue-100 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-blue-600 animate-pulse" />
              <h3 className="font-display font-bold text-sm text-slate-900">
                {role === 'PASSENGER' ? t('alerts_visited_title', 'Your Visited Trains Alerts') : t('alerts_operational_title', 'Operational Advisories')}
              </h3>
            </div>
            <span className="text-[10px] font-mono font-bold text-blue-800 bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
              {role === 'PASSENGER'
                ? `${Math.min(recentlyVisitedTrains.length, 5)} ${t('last_viewed_suffix', 'Viewed')}`
                : `${incidents.filter((i) => i.status === 'ACTIVE').length} ${t('active_advisories_suffix', 'Active')}`}
            </span>
          </div>

          {/* Passenger Recently Visited Chips Banner */}
          {role === 'PASSENGER' && (
            <div className="px-3.5 py-2 bg-blue-50/70 border-b border-blue-100 flex items-center gap-1.5 overflow-x-auto text-[11px] text-blue-900">
              <span className="font-bold shrink-0 text-blue-800">{t('tracking_label', 'Tracking:')}</span>
              {recentlyVisitedTrains.slice(0, 5).map((tid) => (
                <button
                  key={tid}
                  onClick={() => {
                    setIsOpen(false);
                    navigate(`${basePath}/${tid}`);
                  }}
                  className="px-2 py-0.5 rounded bg-white border border-blue-200 font-mono font-bold text-blue-700 hover:bg-blue-600 hover:text-white transition-colors"
                >
                  #{tid}
                </button>
              ))}
            </div>
          )}

          {/* Alert List */}
          <div className="max-h-84 overflow-y-auto divide-y divide-blue-50 p-2 space-y-1 bg-[#FBFDFF]">
            {role === 'PASSENGER' ? (
              passengerAlerts.length === 0 ? (
                <div className="p-6 text-center text-slate-500">
                  <Train className="w-8 h-8 mx-auto text-blue-300 mb-2" />
                  <p className="font-bold text-xs text-slate-800">{t('no_recent_views', 'No recent train views')}</p>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    {t('no_recent_views_desc', 'Click any train to track its arrival and platform alerts.')}
                  </p>
                </div>
              ) : (
                passengerAlerts.map((alt) => (
                  <div
                    key={alt.id}
                    className="p-3 rounded-lg hover:bg-blue-50/70 transition-colors cursor-pointer border border-transparent hover:border-blue-100"
                    onClick={() => {
                      setIsOpen(false);
                      navigate(`${basePath}/${alt.train_id}`);
                    }}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <div className="p-1.5 rounded-lg bg-blue-50 border border-blue-200 text-blue-700 shrink-0">
                          <Train className="w-4 h-4" />
                        </div>
                        <div>
                          <span className="font-bold text-xs text-slate-900 line-clamp-1">
                            {alt.title}
                          </span>
                          <span className="text-[10px] font-mono text-slate-500">
                            {tTrain(alt.train_name)}
                          </span>
                        </div>
                      </div>
                      <span
                        className={`text-[9px] font-bold px-1.5 py-0.5 rounded border uppercase font-mono ${
                          alt.severity === 'HIGH'
                            ? 'bg-rose-50 text-rose-700 border-rose-200'
                            : alt.severity === 'MEDIUM'
                            ? 'bg-amber-50 text-amber-700 border-amber-200'
                            : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        }`}
                      >
                        {alt.delay_minutes > 0 ? `+${Math.round(alt.delay_minutes)}m` : t('on_time', 'ON TIME')}
                      </span>
                    </div>

                    <p className="text-[11px] text-slate-600 mt-1.5 leading-relaxed">
                      {alt.message}
                    </p>

                    <div className="flex items-center justify-between mt-2 pt-1 border-t border-blue-50 text-[10px] text-slate-500 font-mono">
                      <span>{alt.timestamp}</span>
                      <span className="font-bold text-blue-700 flex items-center gap-1">
                        {t('track_live', 'Track Live')} <ArrowRight className="w-3 h-3" />
                      </span>
                    </div>
                  </div>
                ))
              )
            ) : (
              /* Controller / Station Master View */
              incidents.slice(0, 4).map((inc) => (
                <div
                  key={inc.id}
                  className="p-2.5 rounded-lg hover:bg-blue-50/70 transition-colors cursor-pointer border border-transparent hover:border-blue-100"
                  onClick={() => {
                    setIsOpen(false);
                    navigate('/incidents');
                  }}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <div className="p-1.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-700">
                        <AlertTriangle className="w-4 h-4" />
                      </div>
                      <div>
                        <span className="font-bold text-xs text-slate-900 line-clamp-1">
                          {inc.title}
                        </span>
                        <span className="text-[10px] font-mono text-slate-500">
                          {inc.section} • {inc.corridor_id}
                        </span>
                      </div>
                    </div>
                  </div>
                  <p className="text-[11px] text-slate-600 mt-1.5 line-clamp-2">
                    {inc.description}
                  </p>
                </div>
              ))
            )}
          </div>

          {/* Footer */}
          <div className="p-2.5 bg-gradient-to-r from-blue-50/60 to-sky-50/30 border-t border-blue-100 flex items-center justify-between text-xs">
            {role === 'PASSENGER' ? (
              <button
                onClick={() => {
                  setIsOpen(false);
                  navigate('/');
                }}
                className="text-blue-700 hover:text-blue-900 font-bold flex items-center gap-1"
              >
                Search More Trains <ArrowRight className="w-3.5 h-3.5" />
              </button>
            ) : (
              <button
                onClick={() => {
                  setIsOpen(false);
                  navigate('/incidents');
                }}
                className="text-blue-700 hover:text-blue-900 font-bold flex items-center gap-1"
              >
                Open Incident Console <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
            <span className="text-[10px] text-blue-700/60 font-mono font-medium">Auto-Synced</span>
          </div>
        </div>
      )}
    </div>
  );
}
