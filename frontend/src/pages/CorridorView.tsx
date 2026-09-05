import React, { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Layers, ArrowRight, Train, AlertTriangle, ShieldCheck, Activity,
  RefreshCw, Loader2, Gauge, Zap, Landmark, Building2, ChevronRight, Lock
} from 'lucide-react';
import { getCorridors } from '../services/api';
import { DEFAULT_VERIFIED_TRAINS } from '../services/supabaseDataService';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { formatTime12h } from '../utils/formatters';

interface CorridorItem {
  corridor_id: string;
  zone_id: string;
  zone_name: string;
  division_id?: string;
  division_name?: string;
  name: string;
  section: string;
  length_km: number;
  congestion_level: string;
  track_type: string;
  speed_limit_kmph: number;
  active_trains?: any[];
  train_ids?: string[];
}

const AVAILABLE_ZONES = [
  { id: 'ncr', name: 'North Central Railway', code: 'NCR', hq: 'Prayagraj' },
  { id: 'nr', name: 'Northern Railway', code: 'NR', hq: 'New Delhi' },
  { id: 'er', name: 'Eastern Railway', code: 'ER', hq: 'Kolkata' },
  { id: 'wr', name: 'Western Railway', code: 'WR', hq: 'Mumbai' },
  { id: 'cr', name: 'Central Railway', code: 'CR', hq: 'Mumbai CSMT' },
  { id: 'ecr', name: 'East Central Railway', code: 'ECR', hq: 'Hajipur / Patna' },
];

export default function CorridorView() {
  const { user, role } = useAuth();
  const { t, tTrain, tStation, tStatus } = useLanguage();
  const [searchParams, setSearchParams] = useSearchParams();

  const urlZone = searchParams.get('zone');
  const urlDivision = searchParams.get('division');
  const urlCorridor = searchParams.get('corridor');

  // Zone Controller must be strictly bound to their assigned zone
  const isZoneController = role === 'ZONE_CONTROLLER';
  const isDivisionController = role === 'DIVISION_CONTROLLER';
  const isAdmin = role === 'ADMIN';

  const defaultZoneId = (isAdmin && urlZone)
    ? urlZone.toLowerCase()
    : (user?.zone_id?.toLowerCase() || (urlZone ? urlZone.toLowerCase() : 'ncr'));

  const [selectedZone, setSelectedZone] = useState<string>(defaultZoneId);
  const [corridors, setCorridors] = useState<CorridorItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedCorridor, setSelectedCorridor] = useState<string>('');

  // Keep selectedZone in sync if user changes or switches persona
  useEffect(() => {
    if (isZoneController || isDivisionController) {
      setSelectedZone(user?.zone_id?.toLowerCase() || 'ncr');
    } else if (urlZone && isAdmin) {
      setSelectedZone(urlZone.toLowerCase());
    }
  }, [user, isZoneController, isDivisionController, urlZone, isAdmin]);

  const fetchCorridorsForZone = async (zoneId: string) => {
    setLoading(true);
    setError(null);
    try {
      const data = await getCorridors(zoneId);
      const rawList: CorridorItem[] = data.corridors || [];
      // Remove any legacy HDN-1 or NCR-CDR so only division corridors (e.g. NCR-COR-01, NCR-COR-02, NCR-COR-03) are displayed
      const filteredList = rawList.filter(
        (c) => c.corridor_id !== 'HDN-1' && c.corridor_id !== 'NCR-CDR'
      );
      // Ensure each corridor has active_trains populated
      const list = filteredList.map((c) => {
        if (!c.active_trains || c.active_trains.length === 0) {
          const matchingTrains = DEFAULT_VERIFIED_TRAINS.filter(
            (t) => (c.train_ids && c.train_ids.includes(t.train_id)) || (c.division_id && t.division_id === c.division_id)
          );
          return {
            ...c,
            active_trains: matchingTrains,
            active_trains_count: matchingTrains.length,
          };
        }
        return c;
      });
      setCorridors(list);

      if (list.length > 0) {
        setSelectedCorridor((prev) => {
          if (urlCorridor) {
            const matchCorr = list.find((c) => c.corridor_id.toLowerCase() === urlCorridor.toLowerCase());
            if (matchCorr) return matchCorr.corridor_id;
          }
          if (urlDivision) {
            const matchDiv = list.find((c) => c.division_id?.toLowerCase() === urlDivision.toLowerCase());
            if (matchDiv) return matchDiv.corridor_id;
          }
          const exists = list.some((c) => c.corridor_id === prev);
          return exists ? prev : list[0].corridor_id;
        });
      } else {
        setSelectedCorridor('');
      }
    } catch (e: any) {
      console.error('Failed to fetch corridors:', e);
      setError(e.message || 'Access restricted or failed to load zone corridors.');
      setCorridors([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCorridorsForZone(selectedZone);
    const interval = setInterval(() => fetchCorridorsForZone(selectedZone), 20000);
    return () => clearInterval(interval);
  }, [selectedZone, urlDivision, urlCorridor]);

  const activeZoneMeta = AVAILABLE_ZONES.find((z) => z.id === selectedZone) || {
    id: selectedZone,
    name: `${selectedZone.toUpperCase()} Zone`,
    code: selectedZone.toUpperCase(),
    hq: 'Zonal Headquarters'
  };

  const activeCorridor = corridors.find((c) => c.corridor_id === selectedCorridor) || corridors[0];

  return (
    <div className="space-y-6 text-slate-900">
      {/* Railway Hierarchy Navigation Breadcrumb Banner */}
      <div className="bg-gradient-to-r from-[#1677FF] via-[#0958D9] to-[#003EB3] text-white p-5 rounded-2xl shadow-md border border-blue-400/30 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono text-blue-300 font-bold mb-1.5 flex-wrap">
            <span className="flex items-center gap-1">
              <Landmark className="w-3.5 h-3.5 text-amber-400" /> {t('indian_railways', 'Indian Railways')}
            </span>
            <ChevronRight className="w-3 h-3 text-blue-400" />
            <span className="text-white bg-blue-800/80 px-2 py-0.5 rounded border border-blue-600">
              {t('zone_label', 'Zone')}: {activeZoneMeta.name} ({activeZoneMeta.code})
            </span>
            {activeCorridor?.division_name && (
              <>
                <ChevronRight className="w-3 h-3 text-blue-400" />
                <span className="text-indigo-200 bg-indigo-900/60 px-2 py-0.5 rounded border border-indigo-700">
                  {t('div_label', 'Division')}: {activeCorridor.division_name}
                </span>
              </>
            )}
            <ChevronRight className="w-3 h-3 text-blue-400" />
            <span className="text-emerald-300 font-bold">{activeCorridor?.corridor_id || activeZoneMeta.code} / {t('nav_corridor_monitor', 'Corridors')}</span>
          </div>

          <h1 className="font-display font-bold text-xl md:text-2xl text-white flex items-center gap-2.5">
            <Layers className="w-6 h-6 text-blue-400" />
            {t('corridor_monitor_title', 'High-Density Network & Zonal Corridor Monitor')}
          </h1>
          <p className="text-xs text-blue-200/80 mt-0.5">
            {t('corridor_monitor_desc', 'Operating authority partitioned strictly by Railway Zone and Section Divisions')}
          </p>
        </div>

        {/* Zone Selector: Available to Admin or showing locked badge to Zone Controller */}
        <div className="flex items-center gap-3">
          {isAdmin ? (
            <div className="bg-white/10 backdrop-blur-md p-2 rounded-xl border border-white/20 flex items-center gap-2">
              <Building2 className="w-4 h-4 text-blue-300" />
              <select
                value={selectedZone}
                onChange={(e) => {
                  const newZ = e.target.value;
                  setSelectedZone(newZ);
                  setSearchParams({ zone: newZ });
                }}
                className="bg-slate-900 text-white text-xs font-bold font-mono py-1.5 px-3 rounded-lg border border-blue-500/50 focus:outline-none focus:ring-1 focus:ring-blue-400"
              >
                {AVAILABLE_ZONES.map((z) => (
                  <option key={z.id} value={z.id} className="bg-slate-900 text-white">
                    {z.code} — {z.name}
                  </option>
                ))}
              </select>
            </div>
          ) : isZoneController || isDivisionController ? (
            <div className="bg-blue-800/60 border border-blue-600/60 px-3.5 py-2 rounded-xl flex items-center gap-2 text-xs">
              <Lock className="w-3.5 h-3.5 text-amber-300" />
              <div>
                <span className="block text-[10px] text-blue-300 uppercase tracking-wider font-mono">{t('authorized_zone', 'Authorized Zone')}</span>
                <span className="font-bold text-white">{activeZoneMeta.name} ({activeZoneMeta.code})</span>
              </div>
            </div>
          ) : (
            <div className="bg-white/10 backdrop-blur-md px-3 py-1.5 rounded-xl border border-white/20 text-xs">
              <span className="text-blue-200">{t('zone_label', 'Zone')}: <strong>{activeZoneMeta.code}</strong></span>
            </div>
          )}
        </div>
      </div>

      {error && (
        <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800 flex items-center gap-3">
          <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0" />
          <div className="flex-1">
            <h4 className="font-bold">Access Restricted or Corridor Load Error</h4>
            <p className="text-rose-700 mt-0.5">{error}</p>
          </div>
        </div>
      )}

      {loading ? (
        <div className="flex flex-col items-center justify-center min-h-[40vh] bg-white rounded-2xl border border-slate-200 p-12">
          <Loader2 className="w-10 h-10 animate-spin text-[#1677FF] mb-3" />
          <p className="text-xs font-bold text-slate-600">{t('loading_corridors', 'Loading Zonal Corridors...')}</p>
        </div>
      ) : corridors.length === 0 ? (
        <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-12 text-center">
          <Layers className="w-10 h-10 text-slate-400 mx-auto mb-3" />
          <h3 className="font-bold text-base text-slate-800">{t('no_corridors', 'No Corridors Registered for {zone}').replace('{zone}', activeZoneMeta.name)}</h3>
          <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
            Corridors are strictly isolated by Railway Zone. Switch your operational zone or check your assigned authority.
          </p>
        </div>
      ) : (
        <>
          {/* Corridor Selector Cards for Selected Zone */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
            {corridors.map((c) => {
              const isSelected = c.corridor_id === selectedCorridor;
              const isHighCongestion = c.congestion_level === 'HIGH';

              return (
                <button
                  key={c.corridor_id}
                  type="button"
                  onClick={() => setSelectedCorridor(c.corridor_id)}
                  className={`p-4 text-left rounded-xl border transition-all relative shadow-sm ${
                    isSelected
                      ? 'bg-blue-50/90 border-[#1677FF] ring-2 ring-blue-600/20 shadow-md'
                      : 'bg-white border-slate-200 hover:border-blue-300 hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-mono font-bold text-xs text-blue-800 bg-blue-100/80 px-2 py-0.5 rounded border border-blue-200">
                      {c.corridor_id}
                    </span>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded border font-mono ${
                      isHighCongestion
                        ? 'bg-rose-50 text-rose-700 border-rose-200'
                        : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    }`}>
                      {tStatus(c.congestion_level)} {t('traffic_level', 'TRAFFIC')}
                    </span>
                  </div>

                  <h3 className="font-display font-bold text-sm text-slate-900 line-clamp-1">{c.name}</h3>
                  <p className="text-xs text-slate-500 mt-1 line-clamp-1">{c.section}</p>

                  <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-600">
                    <span className="font-semibold">{c.division_name || `${c.zone_name}`}</span>
                    <span className="font-mono font-bold text-[#1677FF]">{c.length_km} KM</span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Selected Corridor Live Schematic & Headway Visualizer */}
          {activeCorridor && (
            <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-6 shadow-sm">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-xs text-blue-700 font-bold uppercase tracking-wider font-mono bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                      {activeCorridor.corridor_id} {t('trunk_section', 'Trunk Section')}
                    </span>
                    {activeCorridor.division_name && (
                      <span className="text-xs font-mono font-bold text-indigo-800 bg-indigo-50 px-2 py-0.5 rounded border border-indigo-200">
                        {activeCorridor.division_name}
                      </span>
                    )}
                    <span className="text-xs font-mono text-slate-500">
                      {t('speed_limit_label', 'Speed Limit:')} {activeCorridor.speed_limit_kmph || 130} km/h
                    </span>
                  </div>
                  <h2 className="font-display font-bold text-lg text-slate-900">{activeCorridor.section}</h2>
                </div>

                <div className="text-xs text-slate-600 bg-slate-50 border border-slate-200 px-3.5 py-2 rounded-xl">
                  {t('active_trains_count', 'Active Coaching Trains on Section:')} <strong className="text-slate-900 font-mono font-bold text-sm ml-1">{activeCorridor.active_trains?.length || 0}</strong>
                </div>
              </div>

              {/* Linear Corridor Headway Track Visualizer */}
              <div className="space-y-2">
                <div className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                  <Activity className="w-4 h-4 text-blue-700" /> {t('headway_progression_title', 'Live Train Separation & Headway Progression')}
                </div>

                {(!activeCorridor.active_trains || activeCorridor.active_trains.length === 0) ? (
                  <div className="bg-slate-50 p-8 rounded-xl border border-dashed border-slate-300 text-center">
                    <Train className="w-8 h-8 text-slate-400 mx-auto mb-2 opacity-60" />
                    <p className="text-xs font-bold text-slate-600">No active trains on this section</p>
                    <p className="text-[11px] text-slate-400 mt-0.5">Section headway clear. All block sections reported clear.</p>
                  </div>
                ) : (
                  <div className="bg-slate-50 p-6 rounded-xl border border-slate-200 relative min-h-[140px] flex items-center overflow-x-auto shadow-inner">
                    {/* Rail Line */}
                    <div className="absolute left-6 right-6 top-1/2 -translate-y-1/2 h-2.5 bg-slate-300 rounded-full" />

                    {/* Positioned Trains */}
                    <div className="w-full flex justify-around relative z-10">
                      {activeCorridor.active_trains.map((train: any) => {
                        const isDelayed = (train.current_delay_minutes || 0) > 5;
                        const isSevere = (train.current_delay_minutes || 0) > 30;

                        return (
                          <Link
                            key={train.train_id}
                            to={`/operations/train/${train.train_id}`}
                            className="group flex flex-col items-center cursor-pointer transition-transform hover:scale-105"
                          >
                            <div className="mb-2 bg-white border border-slate-300 px-2.5 py-1 rounded-lg text-center shadow-xs group-hover:border-[#1677FF]">
                              <span className="font-mono font-bold text-xs text-blue-800 block">#{train.train_id}</span>
                              <span className="text-[10px] text-slate-700 font-bold truncate max-w-[110px] block">{tTrain(train.train_name)}</span>
                            </div>

                            <div className={`w-9 h-9 rounded-full border-2 flex items-center justify-center shadow-md ${
                              isSevere
                                ? 'bg-rose-100 border-rose-500 text-rose-700'
                                : isDelayed
                                ? 'bg-amber-100 border-amber-500 text-amber-700'
                                : 'bg-emerald-100 border-emerald-500 text-emerald-700'
                            }`}>
                              <Train className="w-4 h-4" />
                            </div>

                            <div className="mt-2 text-center">
                              <span className="text-[10px] font-mono font-bold text-slate-900 block">
                                ETA {formatTime12h(train.destination_eta)}
                              </span>
                              <span className={`text-[9px] font-mono font-bold block ${
                                isSevere ? 'text-rose-600' : isDelayed ? 'text-amber-600' : 'text-emerald-700'
                              }`}>
                                {(train.current_delay_minutes || 0) > 0 ? `+${Math.round(train.current_delay_minutes)}m` : '0m'}
                              </span>
                            </div>
                          </Link>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              {/* Corridor Fleet Comparison Table */}
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-50 text-slate-700 font-bold uppercase tracking-wider border-b border-slate-200">
                    <tr>
                      <th className="px-4 py-3">{t('col_train', 'Train')}</th>
                      <th className="px-4 py-3">{t('col_route', 'Origin → Destination')}</th>
                      <th className="px-4 py-3 text-right">{t('stat_speed', 'Speed')}</th>
                      <th className="px-4 py-3 text-right">{t('col_delay', 'Current Delay')}</th>
                      <th className="px-4 py-3 text-right">{t('col_forecast_eta', 'Forecast Destination ETA')}</th>
                      <th className="px-4 py-3 text-center">{t('col_status', 'Status')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {(!activeCorridor.active_trains || activeCorridor.active_trains.length === 0) ? (
                      <tr>
                        <td colSpan={6} className="px-4 py-8 text-center text-slate-500 font-medium">
                          No active trains on this section
                        </td>
                      </tr>
                    ) : (
                      activeCorridor.active_trains.map((tItem: any) => (
                        <tr key={tItem.train_id} className="hover:bg-blue-50/40 transition-colors">
                          <td className="px-4 py-3.5 font-mono font-bold text-blue-700">
                            <Link to={`/operations/train/${tItem.train_id}`} className="hover:underline">
                              #{tItem.train_id} {tTrain(tItem.train_name)}
                            </Link>
                          </td>
                          <td className="px-4 py-3.5 text-slate-600 font-medium">
                            {tStation(tItem.source_station)} → {tStation(tItem.destination_station)}
                          </td>
                          <td className="px-4 py-3.5 text-right font-mono text-slate-700 font-bold">{Math.round(tItem.current_speed || 0)} km/h</td>
                          <td className={`px-4 py-3.5 text-right font-mono font-bold ${
                            tItem.current_delay_minutes > 30 ? 'text-rose-600' : tItem.current_delay_minutes > 5 ? 'text-amber-600' : 'text-emerald-700'
                          }`}>
                            {tItem.current_delay_minutes > 0 ? `+${Math.round(tItem.current_delay_minutes)}m` : '0m'}
                          </td>
                          <td className="px-4 py-3.5 text-right font-mono font-bold text-slate-900 text-sm">
                            {formatTime12h(tItem.destination_eta)}
                          </td>
                          <td className="px-4 py-3.5 text-center">
                            <span className="badge-neon badge-on-time text-[9px]">{tStatus(tItem.status)}</span>
                          </td>
                        </tr>
                      ))
                    )}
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
