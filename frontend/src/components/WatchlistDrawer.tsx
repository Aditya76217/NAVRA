import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { getTrains } from '../services/api';
import { TrainListItem } from '../types';
import { formatDelayCompact } from '../utils/formatters';
import { X, Star, Train, Clock, ArrowRight, Sparkles } from 'lucide-react';

export default function WatchlistDrawer() {
  const { isWatchlistDrawerOpen, setIsWatchlistDrawerOpen, watchlist, toggleWatchlist, role } = useAuth();
  const { t, tTrain, tStation } = useLanguage();
  const [allTrains, setAllTrains] = useState<TrainListItem[]>([]);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    if (isWatchlistDrawerOpen && role === 'PASSENGER') {
      setLoading(true);
      getTrains()
        .then((data) => setAllTrains(data.trains || []))
        .catch(console.error)
        .finally(() => setLoading(false));
    }
  }, [isWatchlistDrawerOpen, role]);

  if (!isWatchlistDrawerOpen || role !== 'PASSENGER') return null;

  const pinnedTrains = allTrains.filter((t) => watchlist.includes(t.train_id));

  return (
    <div className="fixed inset-0 z-[9999] flex justify-end">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs transition-opacity"
        onClick={() => setIsWatchlistDrawerOpen(false)}
      />

      {/* Slide-out Drawer */}
      <div className="relative w-full max-w-md bg-white border-l border-blue-100 shadow-2xl shadow-blue-950/20 z-10 flex flex-col h-full animate-in slide-in-from-right duration-200">
        {/* Header */}
        <div className="p-4 border-b border-blue-100 flex items-center justify-between bg-gradient-to-r from-blue-50/80 to-blue-100/50">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-amber-100 border border-amber-200 flex items-center justify-center text-amber-700 shadow-xs">
              <Star className="w-5 h-5 fill-amber-500 text-amber-500" />
            </div>
            <div>
              <h2 className="font-display font-bold text-base text-slate-900 flex items-center gap-2">
                {t('my_saved_journeys')}
                <span className="text-xs font-mono bg-amber-100 text-amber-800 px-2 py-0.5 rounded-full border border-amber-200 font-bold">
                  {watchlist.length} {t('pinned_count')}
                </span>
              </h2>
              <p className="text-xs text-blue-800/70 font-medium">{t('live_arrival_alerts')}</p>
            </div>
          </div>
          <button
            onClick={() => setIsWatchlistDrawerOpen(false)}
            className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-blue-100/50 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* List Content */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-[#F8FAFD]">
          {loading ? (
            <div className="flex flex-col items-center justify-center h-48 space-y-3">
              <div className="w-8 h-8 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
              <p className="text-xs text-slate-500">{t('updating_telemetry')}</p>
            </div>
          ) : pinnedTrains.length === 0 ? (
            <div className="text-center py-12 px-4 space-y-3 bg-white rounded-xl border border-blue-100 p-6 shadow-xs">
              <div className="w-14 h-14 mx-auto rounded-full bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-500">
                <Star className="w-7 h-7 fill-amber-400 text-amber-400" />
              </div>
              <h3 className="text-sm font-bold text-slate-900">{t('wishlist_empty')}</h3>
              <p className="text-xs text-slate-500 max-w-xs mx-auto">
                {t('wishlist_empty_desc')}
              </p>
            </div>
          ) : (
            pinnedTrains.map((train) => {
              const isDelayed = train.current_delay_minutes > 5;
              const isSevere = train.current_delay_minutes > 30;

              return (
                <div
                  key={train.train_id}
                  className="bg-white p-4 rounded-xl border border-blue-100/80 shadow-xs hover:border-blue-300 hover:shadow-md transition-all"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-blue-800 text-xs bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                          {train.train_id}
                        </span>
                        <span className="text-xs font-bold text-slate-900 truncate max-w-[180px]">
                          {tTrain(train.train_name)}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 mt-1">
                        {tStation(train.source_station)} → {tStation(train.destination_station)}
                      </p>
                    </div>

                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleWatchlist(train.train_id);
                      }}
                      className="text-amber-500 hover:text-slate-400 p-1 transition-colors"
                      title={t('remove_from_wishlist')}
                    >
                      <Star className="w-4 h-4 fill-amber-400" />
                    </button>
                  </div>

                  {/* Telemetry info */}
                  <div className="mt-3 pt-3 border-t border-blue-50 grid grid-cols-2 gap-2 text-xs">
                    <div>
                      <span className="text-[10px] text-slate-500 uppercase font-bold block">{t('next_stop')}</span>
                      <span className="font-medium text-slate-800 truncate block">
                        {tStation(train.next_station)}
                      </span>
                      <span className="font-mono text-blue-700 text-xs font-bold flex items-center gap-1 mt-0.5">
                        <Clock className="w-3 h-3" />
                        {train.next_station_eta || '—'}
                      </span>
                    </div>

                    <div>
                      <span className="text-[10px] text-slate-500 uppercase font-bold block">{t('status')}</span>
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-bold font-mono mt-0.5 ${
                          isSevere
                            ? 'bg-rose-50 text-rose-700 border border-rose-200'
                            : isDelayed
                            ? 'bg-amber-50 text-amber-700 border border-amber-200'
                            : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        }`}
                      >
                        {isSevere
                          ? `${formatDelayCompact(train.current_delay_minutes)} Late`
                          : isDelayed
                          ? formatDelayCompact(train.current_delay_minutes)
                          : t('on_time')}
                      </span>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="mt-3 pt-2 border-t border-blue-50 flex items-center justify-between">
                    <span className="text-[11px] font-mono text-slate-500">
                      {t('speed_kmh').replace('{speed}', Math.round(train.current_speed || 0).toString())}
                    </span>
                    <button
                      onClick={() => {
                        setIsWatchlistDrawerOpen(false);
                        navigate(location.pathname.startsWith('/operations') ? `/operations/train/${train.train_id}` : `/train/${train.train_id}`);
                      }}
                      className="text-xs font-bold text-blue-700 hover:text-blue-900 flex items-center gap-1 transition-transform"
                    >
                      {t('track_train')} <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer */}
        <div className="p-3 border-t border-blue-100 bg-white text-xs text-slate-600 flex items-center justify-between">
          <span className="flex items-center gap-1.5 text-blue-900/70 font-medium">
            <Sparkles className="w-3.5 h-3.5 text-blue-600" />
            {t('passenger_alert_sync')}
          </span>
          <button
            onClick={() => {
              setIsWatchlistDrawerOpen(false);
              navigate('/');
            }}
            className="text-xs font-bold text-[#1677FF] hover:underline"
          >
            {t('btn_search_train')}
          </button>
        </div>
      </div>
    </div>
  );
}
