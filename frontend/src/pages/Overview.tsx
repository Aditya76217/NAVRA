import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Search, Train, Clock, AlertTriangle, TrendingUp, RefreshCw,
  Activity, MapPin, ArrowRight, ShieldCheck, Filter, Star, Sparkles, User,
  Building2, Monitor, Shield, ChevronRight, LayoutGrid, List, Map, Volume2,
  Navigation, Satellite
} from 'lucide-react';
import { getTrains, getTrainsOverview } from '../services/api';
import { useAuth } from '../context/AuthContext';
import type { TrainListItem, OverviewStats } from '../types';
import NetworkMap from '../components/NetworkMap';
import AnnouncementAudio from '../components/AnnouncementAudio';
import { formatDelay, formatTime12h } from '../utils/formatters';
import { useLanguage } from '../context/LanguageContext';
import { useTrainStatesRealtime } from '../hooks/useSupabaseRealtime';
import TrainSearch from './TrainSearch';

export default function Overview() {
  const { t, tTrain, tStation, tStatus } = useLanguage();
  const { user, role, watchlist, toggleWatchlist, isWatchlisted } = useAuth();
  const [trains, setTrains] = useState<TrainListItem[]>([]);
  const [stats, setStats] = useState<OverviewStats | null>(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'WATCHLIST' | 'ON_TIME' | 'DELAYED' | 'SEVERELY_DELAYED'>('ALL');
  const [viewMode, setViewMode] = useState<'grid' | 'table' | 'map'>('grid');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [lastRefreshed, setLastRefreshed] = useState<Date>(new Date());
  const navigate = useNavigate();

  const fetchData = async () => {
    try {
      setError('');
      const [trainRes, statsRes] = await Promise.all([
        getTrains(search || undefined),
        getTrainsOverview(),
      ]);
      const rawTrains: TrainListItem[] = trainRes.trains || [];
      const userZone = (user?.zone_id || '').toLowerCase();
      const isZonal = role === 'ZONE_CONTROLLER' && !!userZone;

      if (isZonal) {
        // Show ONLY zonal trains details, nothing extra
        const zonalTrains = rawTrains.filter((t: any) => {
          const tz = (t.zone_id || t.zone || t.responsible_zone || '').toLowerCase();
          return tz === userZone || tz.includes(userZone);
        });

        // Compute tailored zonal fleet metrics
        const total = zonalTrains.length;
        const onTime = zonalTrains.filter((t) => t.status === 'ON_TIME').length;
        const delayed = zonalTrains.filter((t) => t.status === 'DELAYED').length;
        const severelyDelayed = zonalTrains.filter((t) => t.status === 'SEVERELY_DELAYED').length;
        const pct = total > 0 ? Math.round((onTime / total) * 100) : 100;

        setTrains(zonalTrains);
        setStats({
          total_active_trains: total,
          on_time_trains: onTime,
          delayed_trains: delayed,
          severely_delayed_trains: severelyDelayed,
          on_time_percentage: pct,
          weather_service_status: statsRes?.weather_service_status || {},
          simulation_mode: statsRes?.simulation_mode ?? true,
          last_updated: new Date().toISOString(),
        });
      } else {
        // ADMIN & Central Operations: Full system-wide visibility with all trains and details
        setTrains(rawTrains);
        setStats(statsRes);
      }
      setLastRefreshed(new Date());
    } catch (e: any) {
      setError(e.message || 'Failed to connect to NAVRA API');
    } finally {
      setLoading(false);
    }
  };

  // Instant Realtime updates for trains when states change in Supabase
  useTrainStatesRealtime((payload) => {
    if (payload.new && payload.new.train_id) {
      const updatedState = payload.new;
      setTrains((prev) =>
        prev.map((t) => {
          if (t.train_id === updatedState.train_id) {
            const delay = updatedState.current_delay_minutes ?? t.current_delay_minutes;
            let status: 'ON_TIME' | 'DELAYED' | 'SEVERELY_DELAYED' = 'ON_TIME';
            if (delay > 30) status = 'SEVERELY_DELAYED';
            else if (delay > 5) status = 'DELAYED';

            return {
              ...t,
              current_delay_minutes: delay,
              current_speed: updatedState.current_speed ?? t.current_speed,
              status,
              latitude: updatedState.latitude ?? t.latitude,
              longitude: updatedState.longitude ?? t.longitude,
              current_station: updatedState.current_station_name ?? t.current_station,
              next_station: updatedState.next_station_name ?? t.next_station,
              last_updated: updatedState.last_updated || new Date().toISOString(),
            };
          }
          return t;
        })
      );
      setLastRefreshed(new Date());
    }
  });

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 30000);
    return () => clearInterval(interval);
  }, [search, role, user?.zone_id]);

  useEffect(() => {
    if (role !== 'PASSENGER' && statusFilter === 'WATCHLIST') {
      setStatusFilter('ALL');
    }
    if (role === 'PASSENGER' && viewMode === 'map') {
      setViewMode('grid');
    }
  }, [role, statusFilter, viewMode]);

  const filteredTrains = trains.filter((t) => {
    if (role === 'PASSENGER' && statusFilter === 'WATCHLIST') {
      return isWatchlisted(t.train_id);
    }
    if (statusFilter !== 'ALL' && statusFilter !== 'WATCHLIST' && t.status !== statusFilter) return false;
    return true;
  });

  const mapTrainPins = trains.map((t) => ({
    train_id: t.train_id,
    train_name: t.train_name,
    latitude: t.latitude || 24.0 + (parseInt(t.train_id) % 80) * 0.08,
    longitude: t.longitude || 78.0 + (parseInt(t.train_id) % 100) * 0.08,
    speed: t.current_speed || 75,
    delay: t.current_delay_minutes || 0,
    status: t.status,
    heading: t.heading,
    heading_cardinal: t.heading_cardinal,
    current_location: t.current_location,
    next_station: t.next_station,
    distance_to_next_km: t.distance_to_next_km,
    route_section: t.route_section,
    destination_eta: t.destination_eta,
    destination_station: t.destination_station,
  }));

  const getRoleIcon = () => {
    switch (role) {
      case 'PASSENGER':
        return <User className="w-5 h-5 text-sky-700" />;
      case 'ZONE_CONTROLLER':
        return <Monitor className="w-5 h-5 text-blue-700" />;
      case 'DIVISION_CONTROLLER':
        return <Building2 className="w-5 h-5 text-indigo-700" />;
      case 'STATION_MASTER':
        return <Building2 className="w-5 h-5 text-emerald-700" />;
      case 'DIVISION_STATION_MASTER':
        return <Building2 className="w-5 h-5 text-teal-700" />;
      case 'SECTION_CONTROLLER':
        return <Monitor className="w-5 h-5 text-indigo-700" />;
      case 'ROUTE_SECTION_OPERATOR':
        return <Activity className="w-5 h-5 text-cyan-700" />;
      case 'ADMIN':
        return <Shield className="w-5 h-5 text-amber-700" />;
      default:
        return <Train className="w-5 h-5 text-blue-700" />;
    }
  };

  if (error && trains.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh] px-4">
        <div className="bg-white p-6 sm:p-8 rounded-2xl shadow-xl shadow-blue-950/5 border border-rose-200 text-center max-w-md w-full">
          <AlertTriangle className="w-12 h-12 text-rose-500 mx-auto mb-4" />
          <h2 className="text-lg sm:text-xl font-bold font-display text-slate-900 mb-2">Platform Feed Unavailable</h2>
          <p className="text-slate-600 text-xs sm:text-sm mb-4">{error}</p>
          <button
            onClick={fetchData}
            className="w-full sm:w-auto px-5 py-2.5 bg-[#1677FF] hover:bg-blue-800 text-white rounded-xl text-xs sm:text-sm font-semibold transition-all shadow-sm"
          >
            Retry Connection
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="p-4 sm:p-5 rounded-2xl bg-white border border-blue-100 shadow-xl shadow-blue-950/5 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-center gap-3 sm:gap-3.5">
          <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl bg-blue-50/80 border border-blue-100 flex items-center justify-center shrink-0 shadow-xs">
            {getRoleIcon()}
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-display font-bold text-sm sm:text-base text-slate-900">
                Welcome, {user?.name || 'NAVRA User'}
              </span>
              <span className="text-[10px] sm:text-[11px] font-mono px-2 sm:px-2.5 py-0.5 rounded-full bg-blue-50 border border-blue-200 text-blue-800 font-bold">
                {role.replace(/_/g, ' ')}
              </span>
              {user?.zone_id && (
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-blue-100 text-blue-800 font-bold">
                  ZONE: {user.zone_id.toUpperCase()}
                </span>
              )}
              {user?.division_id && (
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-indigo-100 text-indigo-800 font-bold">
                  DIV: {user.division_id.toUpperCase()}
                </span>
              )}
            </div>
            <p className="text-xs text-blue-900/70 font-medium mt-0.5 leading-relaxed">
              {role === 'PASSENGER' && 'Search coaching trains, track live arrival countdowns, and set travel alerts.'}
              {role === 'ZONE_CONTROLLER' && `Railway Zone Control Active. Direct oversight of ${user?.zone_name || 'NCR'} constituent divisions, headway spacing, and fleet punctuality.`}
              {role === 'DIVISION_CONTROLLER' && `Division Operational Authority: ${user?.division_name || 'Prayagraj Division'}. Real-time headway clearance, yard routing & station platform control.`}
              {role === 'STATION_MASTER' && 'Manage NDLS station platform allocations with 30s broadcast sync & audio triggers.'}
              {role === 'DIVISION_STATION_MASTER' && 'Eastern Railway Howrah terminal yard interlocking, routing & division-wide dwell overrides.'}
              {role === 'SECTION_CONTROLLER' && 'Zone Control Console: Monitor HDN trunk headway spacing, speed restrictions (PSR), and simulation.'}
              {role === 'ROUTE_SECTION_OPERATOR' && 'Zone Control Console: Central trunk line block telemetry, clearance coordination & localized alerts.'}
              {role === 'ADMIN' && 'Central command monitoring national fleet performance, cross-zonal telemetry, and machine learning accuracy.'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 w-full md:w-auto flex-wrap">
          {role === 'ZONE_CONTROLLER' && (
            <button
              onClick={() => navigate(`/operations/zone/${user?.zone_id || 'ncr'}`)}
              className="w-full sm:w-auto px-4 py-2 rounded-xl bg-[#1677FF] hover:bg-blue-800 text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-xs transition-colors"
            >
              <Monitor className="w-4 h-4 text-amber-300" />
              Open Zone Control Console
            </button>
          )}
          {role === 'DIVISION_CONTROLLER' && (
            <button
              onClick={() => navigate(`/operations/division/${user?.division_id || 'pryj'}`)}
              className="w-full sm:w-auto px-4 py-2 rounded-xl bg-[#1677FF] hover:bg-blue-800 text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-xs transition-colors"
            >
              <Building2 className="w-4 h-4 text-amber-300" />
              Open Division Control Console
            </button>
          )}
          {role === 'ADMIN' && (
            <div className="flex items-center gap-1.5">
              <button
                onClick={() => navigate('/operations/zone/ncr')}
                className="px-3 py-2 rounded-xl bg-[#1677FF] hover:bg-blue-600 text-white text-xs font-bold flex items-center gap-1 shadow-xs transition-colors"
              >
                <Monitor className="w-3.5 h-3.5 text-amber-300" />
                NCR Zone Control
              </button>
              <button
                onClick={() => navigate('/operations/division/pryj')}
                className="px-3 py-2 rounded-xl bg-[#0958D9] hover:bg-[#003EB3] text-white text-xs font-bold flex items-center gap-1 shadow-xs transition-colors"
              >
                <Building2 className="w-3.5 h-3.5 text-cyan-300" />
                PRYJ Division
              </button>
            </div>
          )}
          {(role === 'SECTION_CONTROLLER' || role === 'ROUTE_SECTION_OPERATOR') && (
            <button
              onClick={() => navigate(`/operations/zone/${user?.zone_id || 'ncr'}`)}
              className="w-full sm:w-auto px-4 py-2 rounded-xl bg-[#1677FF] hover:bg-blue-600 text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-xs transition-colors"
            >
              <Monitor className="w-4 h-4 text-amber-300" />
              Open Zone Control
            </button>
          )}
          {role === 'PASSENGER' && (
            <span className="text-xs text-blue-900 bg-blue-50 px-3 py-1.5 rounded-xl border border-blue-200 font-medium w-full sm:w-auto text-center">
              Saved Journeys: <strong className="text-amber-600 font-bold">{watchlist.length}</strong>
            </span>
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <KPIBox
          icon={Train}
          label="Active Trains"
          value={stats?.total_active_trains ?? 0}
          accent="text-blue-700"
          border="border-blue-200"
          bg="bg-blue-50/50"
        />
        <KPIBox
          icon={Clock}
          label="On-Time Performance"
          value={stats ? `${stats.on_time_percentage}%` : '0%'}
          sub={`${stats?.on_time_trains ?? 0} on time`}
          accent="text-emerald-700"
          border="border-emerald-200"
          bg="bg-emerald-50/50"
        />
        <KPIBox
          icon={TrendingUp}
          label="Moderate (6-30m)"
          value={stats?.delayed_trains ?? 0}
          sub="Recovery Active"
          accent="text-amber-700"
          border="border-amber-200"
          bg="bg-amber-50/50"
        />
        <KPIBox
          icon={AlertTriangle}
          label="Severe (>30m)"
          value={stats?.severely_delayed_trains ?? 0}
          sub="Dispatcher Alert"
          accent="text-rose-700"
          border="border-rose-200"
          bg="bg-rose-50/50"
        />
      </div>

      <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
        <div className="relative flex-1 max-w-xl">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-blue-600/60" />
          <input
            type="text"
            placeholder="Search train #, name, or station (e.g., 12951, Rajdhani, NDLS)..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 bg-white border border-blue-200/80 rounded-xl text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100 transition-all font-sans shadow-xs"
          />
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex items-center bg-white border border-blue-100 p-1 rounded-xl shadow-xs">
            <button
              onClick={() => setViewMode('grid')}
              className={`p-1.5 rounded-lg text-xs font-bold transition-all ${
                viewMode === 'grid' ? 'bg-[#1677FF] text-white shadow-xs' : 'text-slate-500 hover:text-slate-800'
              }`}
              title="Grid Cards View"
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
            <button
              onClick={() => setViewMode('table')}
              className={`p-1.5 rounded-lg text-xs font-bold transition-all ${
                viewMode === 'table' ? 'bg-[#1677FF] text-white shadow-xs' : 'text-slate-500 hover:text-slate-800'
              }`}
              title="Schedule List View"
            >
              <List className="w-4 h-4" />
            </button>
            {role !== 'PASSENGER' && (
              <button
                onClick={() => setViewMode('map')}
                className={`p-1.5 rounded-lg text-xs font-bold transition-all ${
                  viewMode === 'map' ? 'bg-[#1677FF] text-white shadow-xs' : 'text-slate-500 hover:text-slate-800'
                }`}
                title="Full Map View"
              >
                <Map className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-1 p-1 bg-white border border-blue-100 rounded-xl overflow-x-auto shadow-xs scrollbar-none">
            {role === 'PASSENGER' && (
              <button
                onClick={() => setStatusFilter('WATCHLIST')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-all flex items-center gap-1.5 ${
                  statusFilter === 'WATCHLIST'
                    ? 'bg-amber-400 text-slate-950 shadow-xs'
                    : 'text-slate-600 hover:text-blue-950 hover:bg-blue-50/60'
                }`}
              >
                <Star className="w-3.5 h-3.5 fill-current" />
                Wishlist ({watchlist.length})
              </button>
            )}

            {(['ALL', 'ON_TIME', 'DELAYED', 'SEVERELY_DELAYED'] as const).map((filter) => {
              const isActive = statusFilter === filter;
              return (
                <button
                  key={filter}
                  onClick={() => setStatusFilter(filter)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all ${
                    isActive
                      ? 'bg-[#1677FF] text-white shadow-xs font-bold'
                      : 'text-slate-600 hover:text-blue-950 hover:bg-blue-50/60'
                  }`}
                >
                  {filter.replace(/_/g, ' ')}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {role !== 'PASSENGER' && (viewMode === 'map' || viewMode === 'grid') && (
        <div className="bg-white rounded-2xl border border-blue-100 p-4 sm:p-5 shadow-xl shadow-blue-950/5">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h2 className="font-display font-bold text-sm sm:text-base text-slate-900 flex items-center gap-2">
                <MapPin className="w-4 h-4 sm:w-5 sm:h-5 text-blue-700" />
                National Railway Telemetry Map
              </h2>
              <p className="text-xs text-blue-900/70 font-medium">Live spatial position of tracked coaching trains</p>
            </div>
            <div className="flex items-center gap-2 text-xs text-slate-500 font-mono">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
              <span className="text-blue-900/70 font-medium hidden sm:inline">Sync: {lastRefreshed.toLocaleTimeString()}</span>
            </div>
          </div>
          <NetworkMap trains={mapTrainPins} />
        </div>
      )}

      {viewMode !== 'map' && (
        <>
          {loading ? (
            <div className="py-16 text-center text-slate-500 flex flex-col items-center justify-center bg-white rounded-2xl border border-blue-100">
              <RefreshCw className="w-8 h-8 animate-spin text-[#1677FF] mb-3" />
              <span className="font-semibold text-sm">
                {role === 'PASSENGER' ? 'Loading train schedules...' : 'Fetching railway telemetry...'}
              </span>
            </div>
          ) : filteredTrains.length === 0 ? (
            <div className="py-12 text-center text-slate-500 bg-white rounded-2xl border border-blue-100 p-8 shadow-xs">
              <Train className="w-10 h-10 mx-auto text-blue-300 mb-2" />
              <p className="font-bold text-slate-800 text-sm">No trains match your search criteria</p>
              {role === 'PASSENGER' && statusFilter === 'WATCHLIST' && (
                <p className="text-xs text-slate-500 mt-1">
                  Your wishlist is empty. Click the star icon ⭐ on any train to pin it to your saved journeys.
                </p>
              )}
            </div>
          ) : viewMode === 'grid' ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredTrains.map((trainItem) => {
                const isDelayed = trainItem.current_delay_minutes > 5;
                const isSevere = trainItem.current_delay_minutes > 30;
                const pinned = isWatchlisted(trainItem.train_id);

                return (
                  <div
                    key={trainItem.train_id}
                    className="bg-white rounded-2xl border border-blue-100/80 p-4 sm:p-5 group flex flex-col justify-between hover:shadow-lg hover:shadow-blue-950/5 hover:border-blue-300 transition-all relative shadow-xs"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2 mb-2">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-mono font-bold text-xs text-blue-800 bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                              #{trainItem.train_id}
                            </span>
                            {role === 'PASSENGER' && (
                              <button
                                onClick={(e) => {
                                  e.preventDefault();
                                  e.stopPropagation();
                                  toggleWatchlist(trainItem.train_id);
                                }}
                                className={`p-1 rounded-md transition-colors ${
                                  pinned
                                    ? 'text-amber-500 hover:text-slate-400'
                                    : 'text-slate-300 hover:text-amber-500'
                                }`}
                                title={pinned ? 'Remove from Wishlist' : 'Add to Wishlist'}
                              >
                                <Star className={`w-4 h-4 ${pinned ? 'fill-amber-500' : ''}`} />
                              </button>
                            )}
                          </div>
                          <Link to={`/operations/train/${trainItem.train_id}`}>
                            <h3 className="font-display font-bold text-sm sm:text-base text-slate-900 group-hover:text-blue-700 transition-colors mt-1.5 line-clamp-1">
                              {tTrain(trainItem.train_name)}
                            </h3>
                          </Link>
                        </div>
                        <span className={`badge-neon text-[10px] sm:text-[11px] ${isSevere ? 'badge-severe' : isDelayed ? 'badge-delayed' : 'badge-on-time'}`}>
                          {tStatus(trainItem.status)}
                        </span>
                      </div>

                      <div className="text-xs text-slate-600 flex items-center gap-2 mb-2 font-medium">
                        <span className="truncate max-w-[110px]">{tStation(trainItem.source_station)}</span>
                        <ArrowRight className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                        <span className="truncate max-w-[110px]">{tStation(trainItem.destination_station)}</span>
                      </div>

                      {trainItem.intermediate_summary && (
                        <div className="text-[11px] text-blue-900 bg-blue-50/60 px-2.5 py-1 rounded-lg border border-blue-100/80 mb-3 flex items-center gap-1.5 flex-wrap">
                          <span className="font-bold text-[10px] text-blue-700 font-mono uppercase">{t('via_label', 'Via')}:</span>
                          <span className="truncate">{tStation(trainItem.intermediate_summary)}</span>
                        </div>
                      )}

                      {trainItem.next_station && (
                        <div className="mb-3 p-2 rounded-xl bg-blue-50/70 border border-blue-100 flex items-center justify-between text-xs">
                          <span className="text-slate-500 font-medium text-[11px]">{t('next_stop', 'Next')}: <strong>{tStation(trainItem.next_station)}</strong></span>
                          <span className="font-mono font-bold text-blue-800 text-[11px]">{trainItem.next_station_eta || 'Approaching'}</span>
                        </div>
                      )}
                    </div>

                    <div>
                      <div className="pt-3 border-t border-blue-50 grid grid-cols-2 gap-2 text-xs">
                        <div>
                          <span className="text-slate-500 block text-[10px] uppercase font-bold">{t('forecast_heading', 'Predicted ETA')}</span>
                          <span className="font-mono font-bold text-sm text-slate-900">{formatTime12h(trainItem.destination_eta)}</span>
                        </div>
                        <div className="text-right">
                          <span className="text-slate-500 block text-[10px] uppercase font-bold">{t('current_delay', 'Delay Status')}</span>
                          <span className={`font-mono font-bold text-sm ${isSevere ? 'text-rose-600' : isDelayed ? 'text-amber-600' : 'text-emerald-700'}`}>
                            {formatDelay(trainItem.current_delay_minutes, { prefixPlus: true, onTimeText: t('on_time', 'On Time') })}
                          </span>
                        </div>
                      </div>

                      <div className="mt-3 pt-2 border-t border-blue-50 flex items-center justify-between text-xs">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-[11px] font-mono font-bold text-slate-700 bg-slate-100 px-1.5 py-0.5 rounded">
                            {trainItem.current_speed} km/h
                          </span>
                          {trainItem.heading_display && (
                            <span className="text-[10px] font-mono font-bold text-blue-800 bg-blue-50 px-1.5 py-0.5 rounded border border-blue-200 flex items-center gap-1">
                              <Navigation className="w-2.5 h-2.5 fill-blue-600" />
                              {trainItem.heading_display}
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-2">
                          <AnnouncementAudio
                            trainNumber={trainItem.train_id}
                            trainName={tTrain(trainItem.train_name)}
                            destination={tStation(trainItem.destination_station)}
                            eta={trainItem.destination_eta || '18:00'}
                            delayMinutes={trainItem.current_delay_minutes}
                            platform={`PF-${(parseInt(trainItem.train_id || '1') % 7) + 1}`}
                          />
                          <Link
                            to={`/operations/train/${trainItem.train_id}`}
                            className="text-xs font-bold text-[#1677FF] hover:text-blue-900 flex items-center gap-1 group-hover:translate-x-0.5 transition-transform"
                          >
                            {t('view_details', 'Details')} <ArrowRight className="w-3.5 h-3.5" />
                          </Link>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="bg-white rounded-2xl border border-blue-100 shadow-xl shadow-blue-950/5 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-blue-50/80 border-b border-blue-100 text-[11px] font-bold text-blue-900 uppercase font-mono">
                      <th className="p-3 pl-4">{t('col_train', 'Train # / Name')}</th>
                      <th className="p-3">{t('col_route', 'Route')}</th>
                      <th className="p-3">{role === 'PASSENGER' ? t('stat_speed', 'Speed') : t('gps_telemetry_title', 'GPS Telemetry')}</th>
                      <th className="p-3">{t('col_next_station', 'Next Station')}</th>
                      <th className="p-3">{t('destination_eta_heading', 'Destination ETA')}</th>
                      <th className="p-3">{t('col_delay', 'Delay')}</th>
                      <th className="p-3">{t('col_status', 'Status')}</th>
                      <th className="p-3 pr-4 text-right">{t('col_actions', 'Actions')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-blue-50 text-xs">
                    {filteredTrains.map((trainItem) => {
                      const isDelayed = trainItem.current_delay_minutes > 5;
                      const isSevere = trainItem.current_delay_minutes > 30;
                      return (
                        <tr key={trainItem.train_id} className="hover:bg-blue-50/40 transition-colors">
                          <td className="p-3 pl-4 font-medium">
                            <div className="flex items-center gap-2">
                              <span className="font-mono font-bold text-blue-800 bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                                {trainItem.train_id}
                              </span>
                              <span className="font-bold text-slate-900">{tTrain(trainItem.train_name)}</span>
                            </div>
                          </td>
                          <td className="p-3 text-slate-600 font-medium">
                            <div className="font-semibold text-slate-800">{tStation(trainItem.source_station)} → {tStation(trainItem.destination_station)}</div>
                            {trainItem.intermediate_summary && (
                              <div className="text-[11px] text-blue-700 font-medium mt-0.5">
                                {t('via_label', 'Via')}: {tStation(trainItem.intermediate_summary)}
                              </div>
                            )}
                          </td>
                          <td className="p-3">
                            <div className="flex items-center gap-1.5 font-mono text-[11px]">
                              <span className="font-bold text-slate-800">{trainItem.current_speed} km/h</span>
                              {trainItem.heading_display && (
                                <span className="text-blue-700 bg-blue-50 px-1 py-0.5 rounded text-[10px] font-bold border border-blue-100">
                                  {trainItem.heading_display}
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="p-3 font-mono font-bold text-blue-900">
                            {tStation(trainItem.next_station) || '—'} ({formatTime12h(trainItem.next_station_eta)})
                          </td>
                          <td className="p-3 font-mono font-bold text-slate-900">
                            {formatTime12h(trainItem.destination_eta)}
                          </td>
                          <td className="p-3 font-mono font-bold">
                            <span className={isSevere ? 'text-rose-600' : isDelayed ? 'text-amber-600' : 'text-emerald-700'}>
                              {formatDelay(trainItem.current_delay_minutes, { prefixPlus: true, onTimeText: t('on_time', '0m (On Time)') })}
                            </span>
                          </td>
                          <td className="p-3">
                            <span className={`badge-neon text-[10px] ${isSevere ? 'badge-severe' : isDelayed ? 'badge-delayed' : 'badge-on-time'}`}>
                              {tStatus(trainItem.status)}
                            </span>
                          </td>
                          <td className="p-3 pr-4 text-right">
                            <Link
                              to={`/operations/train/${trainItem.train_id}`}
                              className="px-3 py-1.5 rounded-lg bg-[#1677FF] hover:bg-blue-800 text-white font-bold text-xs inline-flex items-center gap-1 shadow-xs transition-colors"
                            >
                              {t('track_train', 'Track')} →
                            </Link>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}

function KPIBox({ icon: Icon, label, value, sub, accent, border, bg }: {
  icon: any; label: string; value: string | number; sub?: string; accent: string; border: string; bg: string;
}) {
  return (
    <div className={`bg-white p-3.5 sm:p-5 rounded-2xl border ${border} ${bg} shadow-xl shadow-blue-950/5 relative overflow-hidden`}>
      <div className="flex items-center justify-between mb-1.5 sm:mb-2">
        <Icon className={`w-4 h-4 sm:w-5 sm:h-5 ${accent}`} />
        {sub && <span className="text-[10px] sm:text-[11px] font-bold text-slate-500 hidden xs:inline">{sub}</span>}
      </div>
      <div className="font-display font-extrabold text-xl sm:text-2xl text-slate-900 tracking-tight">{value}</div>
      <div className="text-[11px] sm:text-xs text-slate-600 font-medium mt-0.5 truncate">{label}</div>
    </div>
  );
}
