import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  ShieldAlert, Lock, CheckCircle2, AlertTriangle, Train,
  Clock, ArrowRight, RefreshCw, Layers, Building2, User,
  Sparkles, Search, ShieldCheck, MapPin, Landmark
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getZone, getZones } from '../services/api';
import { fetchSupabaseZone } from '../services/supabaseDataService';
import { ZoneDashboardData, RailwayZone, RailwayDivision, TrainListItem } from '../types';
import { useLanguage } from '../context/LanguageContext';

export default function ZoneDashboard() {
  const { t, tTrain, tStation, tStatus } = useLanguage();
  const { zoneId = 'ncr' } = useParams<{ zoneId: string }>();
  const navigate = useNavigate();
  const { user, role, loginAs } = useAuth();

  const [data, setData] = useState<ZoneDashboardData | null>(null);
  const [allZones, setAllZones] = useState<RailwayZone[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [errorInfo, setErrorInfo] = useState<{
    status: number;
    message: string;
    zoneName?: string;
    zoneCode?: string;
    requiredLogin?: string;
  } | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [isSwitching, setIsSwitching] = useState(false);

  const loadZoneData = async () => {
    setLoading(true);
    setErrorInfo(null);
    try {
      const [res, zonesRes] = await Promise.all([
        getZone(zoneId),
        getZones().catch(() => ({ zones: [] })),
      ]);
      setData(res);
      setAllZones(zonesRes.zones || []);
    } catch (err: any) {
      console.warn('Zone load error, using Supabase data source:', err);
      const fallbackData = await fetchSupabaseZone(zoneId);
      if (fallbackData) {
        setData(fallbackData);
      } else {
        const errDetail = err?.data?.detail;
        setErrorInfo({
          status: err.status || 403,
          message: typeof errDetail === 'string' ? errDetail : errDetail?.message || err.message || 'Access Restricted',
          zoneName: errDetail?.zone_name,
          zoneCode: errDetail?.zone_code,
          requiredLogin: errDetail?.required_login,
        });
        setData(null);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadZoneData();
  }, [zoneId, user, role]);

  const handleQuickLogin = async (accountKey: string) => {
    setIsSwitching(true);
    try {
      await loginAs(accountKey);
      await loadZoneData();
    } finally {
      setIsSwitching(false);
    }
  };

  // Filter trains
  const filteredTrains = (data?.trains || []).filter((t: TrainListItem) => {
    const matchesSearch =
      t.train_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.train_id.includes(searchQuery) ||
      t.source_station.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.destination_station.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesSearch;
  });

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-3">
        <RefreshCw className="w-8 h-8 text-[#1677FF] animate-spin" />
        <p className="text-sm font-semibold text-slate-600">Loading Zone Control Console ({zoneId.toUpperCase()})...</p>
      </div>
    );
  }

  // 403 Forbidden / Access Restricted View (Never restrict ADMIN)
  if (errorInfo && role !== 'ADMIN') {
    const targetZoneName = errorInfo.zoneName || `${zoneId.toUpperCase()} Zone`;
    const targetCode = errorInfo.zoneCode || zoneId.toUpperCase();
    const suggestedAccount = errorInfo.requiredLogin || `${zoneId.toLowerCase()}.zone`;

    return (
      <div className="max-w-4xl mx-auto px-4 py-8">
        <div className="bg-white rounded-2xl border border-rose-200 shadow-xl overflow-hidden text-slate-900">
          <div className="bg-gradient-to-r from-rose-600 to-rose-700 text-white p-6 flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-white/20 flex items-center justify-center shrink-0 border border-white/30">
              <Lock className="w-6 h-6 text-amber-300" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded bg-rose-900/60 text-rose-200 text-xs font-mono font-bold uppercase tracking-wider">
                  HTTP 403 • FORBIDDEN
                </span>
                <span className="text-xs font-mono text-rose-100">Zone-Level RBAC Enforcement</span>
              </div>
              <h2 className="text-xl font-display font-bold mt-1">
                Zone Access Restricted: {targetZoneName} ({targetCode})
              </h2>
            </div>
          </div>

          <div className="p-6 sm:p-8 space-y-6">
            <div className="bg-rose-50 border border-rose-200 rounded-xl p-4 text-sm text-rose-900 leading-relaxed">
              <p className="font-semibold">{errorInfo.message}</p>
              <p className="text-xs text-rose-700 mt-1">
                Railway operations and signaling across {targetZoneName} are restricted to authorized Zonal Operators and Railway Board administrators.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-4">
                <span className="text-xs font-bold text-slate-500 uppercase tracking-wider block mb-1">
                  Your Current Persona
                </span>
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-blue-100 text-[#1677FF] flex items-center justify-center font-bold text-xs">
                    {user?.name?.charAt(0) || 'U'}
                  </div>
                  <div>
                    <p className="text-sm font-bold text-slate-900">{user?.name || 'Anonymous Passenger'}</p>
                    <p className="text-xs font-mono text-slate-500">{role} • {user?.email}</p>
                  </div>
                </div>
                {user?.zone_id && (
                  <p className="text-xs text-blue-700 mt-2 font-mono">
                    Authorized Zone: <strong>{user.zone_id.toUpperCase()}</strong>
                  </p>
                )}
              </div>

              <div className="bg-blue-50/60 border border-blue-200 rounded-xl p-4">
                <span className="text-xs font-bold text-blue-700 uppercase tracking-wider block mb-1">
                  Required Authorization
                </span>
                <p className="text-sm font-bold text-slate-900">{targetZoneName}</p>
                <p className="text-xs text-slate-600 mt-0.5">
                  Required Controller Account: <code className="text-blue-800 font-bold bg-blue-100 px-1.5 py-0.5 rounded">{suggestedAccount}</code>
                </p>
                <p className="text-[11px] text-slate-500 mt-1">
                  Or sign in with <code>admin@navra.in</code>.
                </p>
              </div>
            </div>

            {/* 1-Click Switch Button */}
            <div className="border-t border-slate-100 pt-6">
              <h3 className="text-sm font-bold text-slate-900 mb-3 flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-amber-500" />
                1-Click Demo Controller Switcher:
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  disabled={isSwitching}
                  onClick={() => handleQuickLogin(suggestedAccount)}
                  className="p-3.5 rounded-xl bg-[#1677FF] hover:bg-blue-700 text-white font-bold text-xs flex items-center justify-between shadow-md shadow-blue-500/20 transition-all text-left"
                >
                  <div>
                    <span className="block text-sm font-bold">
                      Switch to {targetZoneName} Controller
                    </span>
                    <span className="text-blue-200 text-[11px] font-normal">
                      Account: {suggestedAccount}
                    </span>
                  </div>
                  <ArrowRight className="w-4 h-4 shrink-0" />
                </button>

                <button
                  type="button"
                  disabled={isSwitching}
                  onClick={() => handleQuickLogin('admin@navra.in')}
                  className="p-3.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs flex items-center justify-between shadow-md transition-all text-left"
                >
                  <div>
                    <span className="block text-sm font-bold">
                      Switch to Board Super Admin
                    </span>
                    <span className="text-slate-400 text-[11px] font-normal">
                      Full Multi-Zone Access
                    </span>
                  </div>
                  <ShieldCheck className="w-4 h-4 text-amber-400 shrink-0" />
                </button>
              </div>
            </div>

            {/* Zone Links */}
            <div className="bg-slate-50 rounded-xl p-4 border border-slate-200 flex items-center justify-between flex-wrap gap-2">
              <span className="text-xs font-semibold text-slate-600">
                Switch to Available Zones:
              </span>
              <div className="flex items-center gap-2">
                <Link
                  to="/operations/zone/ncr"
                  className={`text-xs px-2.5 py-1 rounded-lg border font-mono font-bold ${
                    zoneId === 'ncr' ? 'bg-[#1677FF] text-white border-blue-600' : 'bg-white text-slate-700 border-slate-300 hover:bg-blue-50'
                  }`}
                >
                  NCR (North Central)
                </Link>
                <Link
                  to="/operations/zone/nr"
                  className={`text-xs px-2.5 py-1 rounded-lg border font-mono font-bold ${
                    zoneId === 'nr' ? 'bg-[#1677FF] text-white border-blue-600' : 'bg-white text-slate-700 border-slate-300 hover:bg-blue-50'
                  }`}
                >
                  NR (Northern)
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // 200 OK Authorized View
  const zone = data?.zone;
  const divisions = data?.divisions || [];
  const trains = data?.trains || [];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* Breadcrumb Hierarchy */}
      <div className="flex items-center justify-between flex-wrap gap-3 pb-2 border-b border-slate-200">
        <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
          <span className="text-slate-700 font-bold">Indian Railways</span>
          <span>/</span>
          <span className="text-slate-900 font-bold bg-blue-50 text-blue-800 px-2 py-0.5 rounded border border-blue-200 font-mono">
            {zone?.name} ({zone?.code})
          </span>
        </div>

        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
            Zone Control Authorized: {user?.name}
          </span>
        </div>
      </div>

      {/* Zone Switcher Bar */}
      <div className="bg-white p-3 rounded-2xl border border-slate-200 shadow-xs flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-2">
          <Building2 className="w-4 h-4 text-[#1677FF]" />
          <span className="text-xs font-bold uppercase tracking-wider text-slate-700 font-mono">
            {role === 'ADMIN' ? 'Select Railway Zone (Admin Global Oversight):' : 'Railway Zones:'}
          </span>
        </div>
        <div className="flex items-center gap-1.5 flex-wrap">
          {[
            { id: 'ncr', name: 'NCR (North Central)', hq: 'Prayagraj' },
            { id: 'nr', name: 'NR (Northern)', hq: 'New Delhi' },
            { id: 'er', name: 'ER (Eastern)', hq: 'Kolkata' },
            { id: 'cr', name: 'CR (Central)', hq: 'Mumbai' },
            { id: 'wr', name: 'WR (Western)', hq: 'Mumbai' },
          ].map((zItem) => {
            const isActive = zoneId.toLowerCase() === zItem.id;
            return (
              <button
                key={zItem.id}
                type="button"
                onClick={() => navigate(`/operations/zone/${zItem.id}`)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                  isActive
                    ? 'bg-[#1677FF] text-white shadow-sm'
                    : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                }`}
              >
                <span>{zItem.name}</span>
                {isActive && <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Zone Header Card */}
      <div className="bg-gradient-to-r from-[#1677FF] via-[#0958D9] to-[#003EB3] text-white rounded-2xl p-6 shadow-xl relative overflow-hidden">
        <div className="relative z-10 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="px-2.5 py-0.5 rounded bg-white/20 text-blue-200 text-xs font-mono font-bold">
                RAILWAY ZONE CONTROL
              </span>
              <span className="text-xs text-blue-200 font-mono">HQ: {zone?.headquarters}</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-display font-black tracking-tight text-white">
              {zone?.name}
            </h1>
            <p className="text-xs sm:text-sm text-blue-200 mt-1 max-w-2xl">
              Zonal oversight across {divisions.length} constituent divisions. Direct monitoring of corridor headways, line clear propagation, and fleet punctuality.
            </p>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <Link
              to={`/operations/corridor?zone=${zoneId}`}
              className="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-xs font-bold text-white transition-all flex items-center gap-1.5"
            >
              <Layers className="w-3.5 h-3.5 text-amber-300" />
              Zone Corridors
            </Link>
            {role !== 'ADMIN' && (
              <Link
                to="/operations/incidents"
                className="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-xs font-bold text-white transition-all flex items-center gap-1.5"
              >
                <ShieldAlert className="w-3.5 h-3.5 text-rose-300" />
                Zonal Incidents & PSR
              </Link>
            )}
          </div>
        </div>
      </div>

      {/* Constituent Divisions Section */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <Landmark className="w-4 h-4 text-[#1677FF]" />
            Constituent Divisions ({divisions.length})
          </h2>
          <span className="text-xs text-slate-500 font-mono">
            Indian Railways &gt; {zone?.code}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {divisions.map((d: RailwayDivision) => {
            const isAuthorized = d.is_authorized;
            return (
              <div
                key={d.division_id}
                className={`rounded-2xl border p-5 transition-all shadow-xs flex flex-col justify-between ${
                  isAuthorized
                    ? 'bg-white border-blue-200 hover:border-[#1677FF] hover:shadow-md'
                    : 'bg-slate-50/80 border-slate-200 opacity-80'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-blue-50 text-blue-800 border border-blue-200">
                      {d.code}
                    </span>
                    {isAuthorized ? (
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                        <CheckCircle2 className="w-3 h-3" />
                        Authorized
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200">
                        <Lock className="w-3 h-3" />
                        Locked for Division User
                      </span>
                    )}
                  </div>

                  <h3 className="font-bold text-slate-900 text-base">{d.name}</h3>
                  <p className="text-xs text-slate-500 mt-0.5">Headquarters: {d.headquarters}</p>

                  <div className="grid grid-cols-2 gap-2 mt-4 pt-3 border-t border-slate-100 text-xs">
                    <div>
                      <span className="text-[10px] text-slate-400 block font-semibold">Active Trains</span>
                      <span className="text-sm font-bold font-mono text-slate-800">
                        {d.active_trains_count ?? '--'}
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400 block font-semibold">Delayed</span>
                      <span className="text-sm font-bold font-mono text-rose-600">
                        {d.delayed_trains_count ?? 0}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-100">
                  <Link
                    to={`/operations/division/${d.division_id}`}
                    className={`w-full py-2 px-3 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 transition-all ${
                      isAuthorized
                        ? 'bg-[#1677FF] hover:bg-blue-700 text-white shadow-xs'
                        : 'bg-slate-200 hover:bg-slate-300 text-slate-700'
                    }`}
                  >
                    {isAuthorized ? 'Open Division Console' : 'View Division Access'}
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Zone Active Trains Monitor */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Train className="w-4 h-4 text-[#1677FF]" />
              Zone Train Operations ({filteredTrains.length} trains)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Live fleet tracking across all divisions in {zone?.name}.
            </p>
          </div>

          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search train or station..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-8 pr-3 py-1.5 rounded-lg border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 w-48 sm:w-64"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-600">
            <thead className="bg-slate-50 text-slate-500 text-[11px] font-bold uppercase tracking-wider border-b border-slate-100">
              <tr>
                <th className="py-3 px-4">Train # & Name</th>
                <th className="py-3 px-4">Division</th>
                <th className="py-3 px-4">Current Station</th>
                <th className="py-3 px-4">Next Station & ETA</th>
                <th className="py-3 px-4">Speed</th>
                <th className="py-3 px-4">Delay Status</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredTrains.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-400">
                    No active trains in this zone matching the search.
                  </td>
                </tr>
              ) : (
                filteredTrains.map((trainItem) => {
                  const delayMin = trainItem.current_delay_minutes || 0;
                  const isDelayed = delayMin > 10;
                  return (
                    <tr key={trainItem.train_id} className="hover:bg-blue-50/30 transition-colors">
                      <td className="py-3 px-4">
                        <div className="font-bold text-slate-900">{tTrain(trainItem.train_name)}</div>
                        <div className="text-[11px] font-mono text-blue-700">#{trainItem.train_id}</div>
                      </td>
                      <td className="py-3 px-4">
                        <span className="font-mono font-bold text-slate-700 bg-slate-100 px-2 py-0.5 rounded">
                          {trainItem.division_id ? trainItem.division_id.toUpperCase() : zone?.code}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-semibold text-slate-800">{tStation(trainItem.current_station) || t('in_transit', 'In Transit')}</div>
                        <div className="text-[10px] text-slate-400 font-mono">
                          {tStation(trainItem.source_station)} → {tStation(trainItem.destination_station)}
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-semibold text-slate-800">{tStation(trainItem.next_station) || t('terminal', 'Terminus')}</div>
                        <div className="text-[10px] text-blue-600 font-mono">{trainItem.next_station_eta || '--:--'}</div>
                      </td>
                      <td className="py-3 px-4 font-mono font-semibold text-slate-700">
                        {trainItem.current_speed ? `${Math.round(trainItem.current_speed)} km/h` : '0 km/h'}
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold font-mono border ${
                            isDelayed
                              ? 'bg-rose-50 text-rose-700 border-rose-200'
                              : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          }`}
                        >
                          <Clock className="w-3 h-3" />
                          {delayMin <= 0 ? t('on_time', 'ON TIME') : `+${delayMin}m`}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <Link
                          to={`/operations/train/${trainItem.train_id}`}
                          className="px-2.5 py-1 rounded bg-[#1677FF] hover:bg-blue-700 text-white text-[11px] font-bold shadow-xs inline-flex items-center gap-1"
                        >
                          {t('track_train', 'Control')}
                          <ArrowRight className="w-3 h-3" />
                        </Link>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
