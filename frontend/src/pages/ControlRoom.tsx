import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Monitor, RefreshCw, Train, Clock, AlertTriangle, Loader2,
  Search, ShieldAlert, ArrowRight, Activity, Filter, Download
} from 'lucide-react';
import { getTrains, getTrainsOverview } from '../services/api';
import type { TrainListItem, OverviewStats } from '../types';
import { useLanguage } from '../context/LanguageContext';

export default function ControlRoom() {
  const { t, tTrain, tStation, tStatus } = useLanguage();
  const [trains, setTrains] = useState<TrainListItem[]>([]);
  const [stats, setStats] = useState<OverviewStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'ALL' | 'ON_TIME' | 'DELAYED' | 'SEVERELY_DELAYED'>('ALL');
  const [search, setSearch] = useState('');
  const [currentTime, setCurrentTime] = useState(new Date());

  const fetchData = async () => {
    try {
      const [trainRes, statsRes] = await Promise.all([
        getTrains(),
        getTrainsOverview(),
      ]);
      setTrains(trainRes.trains || []);
      setStats(statsRes);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 10000);
    const clockInterval = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => {
      clearInterval(interval);
      clearInterval(clockInterval);
    };
  }, []);

  const filteredTrains = trains.filter((t) => {
    if (filter !== 'ALL' && t.status !== filter) return false;
    if (search && !t.train_id.includes(search) && !t.train_name.toLowerCase().includes(search.toLowerCase())) {
      return false;
    }
    return true;
  });

  return (
    <div className="space-y-6 text-slate-900">
      {/* Control Room Master Header */}
      <div className="bg-white p-5 rounded-2xl border border-blue-100 shadow-xl shadow-blue-950/5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-xl bg-blue-50 border border-blue-100 flex items-center justify-center text-blue-700 shadow-xs">
            <Monitor className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="font-display font-bold text-xl md:text-2xl text-slate-900">Central Operations Dispatch Console</h1>
              <span className="badge-neon badge-on-time text-[10px]">LIVE FEED</span>
            </div>
            <p className="text-xs text-blue-900/70 font-medium">Indian Railways — Dynamic ETA Decision Support Platform</p>
          </div>
        </div>

        <div className="flex items-center gap-4 text-right">
          <div>
            <div className="font-mono font-extrabold text-2xl text-slate-900">
              {currentTime.toLocaleTimeString()}
            </div>
            <div className="text-[11px] text-blue-900/70 font-semibold">
              {currentTime.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })}
            </div>
          </div>
          <button
            type="button"
            onClick={fetchData}
            className="p-2.5 bg-blue-50 hover:bg-blue-100 text-blue-700 rounded-xl transition-all border border-blue-200"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Network Overview Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <button
          type="button"
          onClick={() => setFilter('ALL')}
          className={`bg-white p-4 rounded-2xl border text-left transition-all shadow-xs ${filter === 'ALL' ? 'border-blue-400 bg-blue-50/70 ring-2 ring-blue-600/20' : 'border-blue-100 hover:border-blue-300'}`}
        >
          <div className="text-xs text-slate-500 font-bold">Total Active Fleet</div>
          <div className="font-display font-extrabold text-3xl text-slate-900 mt-1">{stats?.total_active_trains ?? 0}</div>
        </button>

        <button
          type="button"
          onClick={() => setFilter('ON_TIME')}
          className={`bg-white p-4 rounded-2xl border text-left transition-all shadow-xs ${filter === 'ON_TIME' ? 'border-emerald-400 bg-emerald-50/70 ring-2 ring-emerald-600/20' : 'border-blue-100 hover:border-blue-300'}`}
        >
          <div className="text-xs text-emerald-700 font-bold">On-Time Trains</div>
          <div className="font-display font-extrabold text-3xl text-emerald-700 mt-1">{stats?.on_time_trains ?? 0}</div>
          <div className="text-[10px] text-slate-500 font-semibold mt-0.5">{stats?.on_time_percentage ?? 0}% Fleet Punctuality</div>
        </button>

        <button
          type="button"
          onClick={() => setFilter('DELAYED')}
          className={`bg-white p-4 rounded-2xl border text-left transition-all shadow-xs ${filter === 'DELAYED' ? 'border-amber-400 bg-amber-50/70 ring-2 ring-amber-600/20' : 'border-blue-100 hover:border-blue-300'}`}
        >
          <div className="text-xs text-amber-700 font-bold">Moderate Delay (6-30m)</div>
          <div className="font-display font-extrabold text-3xl text-amber-700 mt-1">{stats?.delayed_trains ?? 0}</div>
          <div className="text-[10px] text-slate-500 font-semibold mt-0.5">Section Recovery Buffer</div>
        </button>

        <button
          type="button"
          onClick={() => setFilter('SEVERELY_DELAYED')}
          className={`bg-white p-4 rounded-2xl border text-left transition-all shadow-xs ${filter === 'SEVERELY_DELAYED' ? 'border-rose-400 bg-rose-50/70 ring-2 ring-rose-600/20' : 'border-blue-100 hover:border-blue-300'}`}
        >
          <div className="text-xs text-rose-700 font-bold">Severe Delay (&gt;30m)</div>
          <div className="font-display font-extrabold text-3xl text-rose-700 mt-1">{stats?.severely_delayed_trains ?? 0}</div>
          <div className="text-[10px] text-slate-500 font-semibold mt-0.5">Section Controller Action</div>
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md w-full">
          <Search className="w-4 h-4 text-blue-600/60 absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="Search by train number or name..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-white border border-blue-200/80 rounded-xl pl-9 pr-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100 shadow-xs"
          />
        </div>

        <div className="flex items-center gap-1 bg-white border border-blue-100 p-1 rounded-xl shadow-xs">
          {(['ALL', 'ON_TIME', 'DELAYED', 'SEVERELY_DELAYED'] as const).map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setFilter(f)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                filter === f ? 'bg-[#1677FF] text-white shadow-xs' : 'text-slate-600 hover:text-blue-900 hover:bg-blue-50/50'
              }`}
            >
              {f.replace(/_/g, ' ')}
            </button>
          ))}
        </div>
      </div>

      {/* High Density Table & Responsive Mobile Cards Container */}
      <div className="bg-white rounded-2xl border border-blue-100 shadow-xl shadow-blue-950/5 overflow-hidden">
        {loading ? (
          <div className="py-16 text-center text-slate-500 flex flex-col items-center justify-center">
            <Loader2 className="w-8 h-8 animate-spin text-[#1677FF] mb-2" />
            <span className="text-xs font-semibold">Updating dispatch telemetry...</span>
          </div>
        ) : filteredTrains.length === 0 ? (
          <div className="py-16 text-center text-slate-500">
            <Train className="w-10 h-10 mx-auto text-blue-300 mb-2" />
            <p className="font-bold text-sm text-slate-800">No trains found matching criteria</p>
          </div>
        ) : (
          <>
            {/* Mobile View: High Contrast Cards */}
            <div className="block md:hidden p-3 space-y-3 bg-[#F8FAFD]">
              {filteredTrains.map((trainItem) => {
                const isDelayed = trainItem.current_delay_minutes > 5;
                const isSevere = trainItem.current_delay_minutes > 30;

                return (
                  <div
                    key={trainItem.train_id}
                    className="p-4 rounded-xl bg-white border border-blue-100 shadow-xs space-y-2.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <Link
                            to={`/operations/train/${trainItem.train_id}`}
                            className="font-mono font-bold text-xs text-blue-800 bg-blue-50 px-2 py-0.5 rounded border border-blue-200"
                          >
                            #{trainItem.train_id}
                          </Link>
                          <span className="font-mono font-semibold text-xs text-slate-500">
                            {Math.round(trainItem.current_speed || 0)} km/h
                          </span>
                        </div>
                        <h4 className="font-bold text-sm text-slate-900 mt-1">{tTrain(trainItem.train_name)}</h4>
                      </div>
                      <span className={`badge-neon text-[10px] ${
                        isSevere ? 'badge-severe' : isDelayed ? 'badge-delayed' : 'badge-on-time'
                      }`}>
                        {tStatus(trainItem.status)}
                      </span>
                    </div>

                    <div className="text-xs text-slate-600 font-medium">
                      {tStation(trainItem.source_station)} → {tStation(trainItem.destination_station)}
                    </div>

                    <div className="p-2 rounded-lg bg-blue-50/70 border border-blue-100 flex items-center justify-between text-xs">
                      <span className="text-slate-600">{t('next_stop', 'Next')}: <strong>{tStation(trainItem.next_station)}</strong></span>
                      <span className="font-mono font-bold text-blue-800">{trainItem.next_station_eta || '—'}</span>
                    </div>

                    <div className="pt-2 border-t border-blue-50 flex items-center justify-between text-xs">
                      <div>
                        <span className="text-slate-500 block text-[10px] uppercase font-bold">{t('col_delay', 'Delay')}</span>
                        <span className={`font-mono font-bold text-sm ${
                          isSevere ? 'text-rose-600' : isDelayed ? 'text-amber-600' : 'text-emerald-700'
                        }`}>
                          {trainItem.current_delay_minutes > 0 ? `+${Math.round(trainItem.current_delay_minutes)}m` : t('on_time', 'On Time')}
                        </span>
                      </div>
                      <Link
                        to={`/operations/train/${trainItem.train_id}`}
                        className="px-3 py-1.5 rounded-lg bg-[#1677FF] hover:bg-blue-800 text-white font-bold text-xs inline-flex items-center gap-1 shadow-xs transition-colors"
                      >
                        Dispatch Console <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Desktop View: Full Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-blue-50/50 text-slate-700 font-bold uppercase tracking-wider border-b border-blue-100">
                  <tr>
                    <th className="px-4 py-3">{t('col_train', 'Train No & Name')}</th>
                    <th className="px-4 py-3">{t('col_route', 'Origin → Destination')}</th>
                    <th className="px-4 py-3 text-right">{t('stat_speed', 'Speed')}</th>
                    <th className="px-4 py-3">{t('col_next_station', 'Next Station (ETA)')}</th>
                    <th className="px-4 py-3 text-right">{t('destination_eta_heading', 'Destination ETA')}</th>
                    <th className="px-4 py-3 text-right">{t('col_delay', 'Current Delay')}</th>
                    <th className="px-4 py-3 text-center">{t('col_status', 'Status')}</th>
                    <th className="px-4 py-3 text-center">{t('col_actions', 'Action')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-blue-50">
                  {filteredTrains.map((trainItem) => {
                    const isDelayed = trainItem.current_delay_minutes > 5;
                    const isSevere = trainItem.current_delay_minutes > 30;

                    return (
                      <tr key={trainItem.train_id} className="hover:bg-blue-50/50 transition-colors">
                        <td className="px-4 py-3.5">
                          <Link to={`/operations/train/${trainItem.train_id}`} className="font-mono font-bold text-[#1677FF] hover:underline block">
                            #{trainItem.train_id}
                          </Link>
                          <span className="text-slate-900 font-bold">{tTrain(trainItem.train_name)}</span>
                        </td>
                        <td className="px-4 py-3.5 text-slate-600 font-medium">
                          {tStation(trainItem.source_station)} → {tStation(trainItem.destination_station)}
                        </td>
                        <td className="px-4 py-3.5 text-right font-mono font-bold text-slate-700">
                          {Math.round(trainItem.current_speed || 0)} km/h
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="font-medium text-slate-800">{tStation(trainItem.next_station)}</div>
                          <div className="font-mono text-blue-700 font-bold text-[11px]">{trainItem.next_station_eta || '—'}</div>
                        </td>
                        <td className="px-4 py-3.5 text-right font-mono font-bold text-slate-900 text-sm">
                          {trainItem.destination_eta || '—'}
                        </td>
                        <td className="px-4 py-3.5 text-right font-mono font-bold">
                          <span className={isSevere ? 'text-rose-600' : isDelayed ? 'text-amber-600' : 'text-emerald-700'}>
                            {trainItem.current_delay_minutes > 0 ? `+${Math.round(trainItem.current_delay_minutes)}m` : t('on_time', 'On Time')}
                          </span>
                        </td>
                        <td className="px-4 py-3.5 text-center">
                          <span className={`badge-neon text-[10px] ${
                            isSevere ? 'badge-severe' : isDelayed ? 'badge-delayed' : 'badge-on-time'
                          }`}>
                            {tStatus(trainItem.status)}
                          </span>
                        </td>
                        <td className="px-4 py-3.5 text-center">
                          <Link
                            to={`/operations/train/${trainItem.train_id}`}
                            className="px-2.5 py-1 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-lg text-blue-900 font-bold text-[11px] inline-flex items-center gap-1 transition-colors"
                          >
                            Dispatch <ArrowRight className="w-3 h-3" />
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
