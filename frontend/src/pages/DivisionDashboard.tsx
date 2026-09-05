import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  ShieldAlert, Lock, CheckCircle2, AlertTriangle, Train,
  Clock, ArrowRight, RefreshCw, Layers, Building2, User,
  Sparkles, Search, Filter, ShieldCheck, MapPin
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getDivision } from '../services/api';
import { fetchSupabaseDivision } from '../services/supabaseDataService';
import { DivisionDashboardData, TrainListItem } from '../types';
import { useLanguage } from '../context/LanguageContext';

export default function DivisionDashboard() {
  const { t, tTrain, tStation, tStatus } = useLanguage();
  const { divisionId = 'pryj' } = useParams<{ divisionId: string }>();
  const navigate = useNavigate();
  const { user, role, loginAs } = useAuth();

  const [data, setData] = useState<DivisionDashboardData | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [errorInfo, setErrorInfo] = useState<{
    status: number;
    message: string;
    divisionName?: string;
    divisionCode?: string;
    requiredLogin?: string;
  } | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [filterDelay, setFilterDelay] = useState<'ALL' | 'DELAYED' | 'ON_TIME'>('ALL');
  const [isSwitching, setIsSwitching] = useState(false);

  const loadDivisionData = async () => {
    setLoading(true);
    setErrorInfo(null);
    try {
      const res = await getDivision(divisionId);
      setData(res);
    } catch (err: any) {
      console.warn('Division load error:', err);
      if (role === 'ADMIN') {
        const fallback = await fetchSupabaseDivision(divisionId);
        setData(fallback);
      } else {
        const errDetail = err?.data?.detail;
        setErrorInfo({
          status: err.status || 403,
          message: typeof errDetail === 'string' ? errDetail : errDetail?.message || err.message || 'Access Restricted',
          divisionName: errDetail?.division_name,
          divisionCode: errDetail?.division_code,
          requiredLogin: errDetail?.required_login,
        });
        setData(null);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDivisionData();
  }, [divisionId, user, role]);

  const handleQuickLogin = async (accountKey: string) => {
    setIsSwitching(true);
    try {
      await loginAs(accountKey);
      await loadDivisionData();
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

    if (!matchesSearch) return false;
    if (filterDelay === 'DELAYED') return (t.current_delay_minutes || 0) > 0;
    if (filterDelay === 'ON_TIME') return (t.current_delay_minutes || 0) <= 0;
    return true;
  });

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-3">
        <RefreshCw className="w-8 h-8 text-[#1677FF] animate-spin" />
        <p className="text-sm font-semibold text-slate-600">Loading Division Control Console ({divisionId.toUpperCase()})...</p>
      </div>
    );
  }

  // 403 Forbidden / Access Restricted View (Never restrict ADMIN)
  if (errorInfo && role !== 'ADMIN') {
    const targetDivisionName = errorInfo.divisionName || `${divisionId.toUpperCase()} Division`;
    const targetCode = errorInfo.divisionCode || divisionId.toUpperCase();
    const suggestedAccount = errorInfo.requiredLogin || `${divisionId.toLowerCase()}.division`;

    return (
      <div className="max-w-4xl mx-auto px-4 py-8">
        <div className="bg-white rounded-2xl border border-rose-200 shadow-xl overflow-hidden text-slate-900">
          {/* Top Warning Banner */}
          <div className="bg-gradient-to-r from-rose-600 to-rose-700 text-white p-6 flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-white/20 flex items-center justify-center shrink-0 border border-white/30">
              <Lock className="w-6 h-6 text-amber-300" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded bg-rose-900/60 text-rose-200 text-xs font-mono font-bold uppercase tracking-wider">
                  HTTP 403 • FORBIDDEN
                </span>
                <span className="text-xs font-mono text-rose-100">RBAC Enforcement Active</span>
              </div>
              <h2 className="text-xl font-display font-bold mt-1">
                Division Access Restricted: {targetDivisionName} ({targetCode})
              </h2>
            </div>
          </div>

          <div className="p-6 sm:p-8 space-y-6">
            <div className="bg-rose-50 border border-rose-200 rounded-xl p-4 text-sm text-rose-900 leading-relaxed">
              <p className="font-semibold">{errorInfo.message}</p>
              <p className="text-xs text-rose-700 mt-1">
                Zero data leakage enforced: live telemetry, GPS coordinates, signal interlocking, and train movement lists are confidential to authorized operators of this division.
              </p>
            </div>

            {/* Current user info */}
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
                {user?.division_id && (
                  <p className="text-xs text-indigo-700 mt-2 font-mono">
                    Authorized Division: <strong>{user.division_id.toUpperCase()}</strong>
                  </p>
                )}
              </div>

              <div className="bg-blue-50/60 border border-blue-200 rounded-xl p-4">
                <span className="text-xs font-bold text-blue-700 uppercase tracking-wider block mb-1">
                  Required Authorization
                </span>
                <p className="text-sm font-bold text-slate-900">{targetDivisionName}</p>
                <p className="text-xs text-slate-600 mt-0.5">
                  Assigned Controller Account: <code className="text-blue-800 font-bold bg-blue-100 px-1.5 py-0.5 rounded">{suggestedAccount}</code>
                </p>
                <p className="text-[11px] text-slate-500 mt-1">
                  Or sign in with <code>admin@navra.in</code> (Board Admin).
                </p>
              </div>
            </div>

            {/* 1-Click Fast Switch Buttons */}
            <div className="border-t border-slate-100 pt-6">
              <h3 className="text-sm font-bold text-slate-900 mb-3 flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-amber-500" />
                1-Click Demo Controller Switcher (Instant Authorization):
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
                      Switch to {targetDivisionName} Controller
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
                      Full All-Division Access
                    </span>
                  </div>
                  <ShieldCheck className="w-4 h-4 text-amber-400 shrink-0" />
                </button>
              </div>
            </div>

          </div>
        </div>
      </div>
    );
  }

  // 200 OK Authorized View
  const div = data?.division;
  const kpis = data?.kpis;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* Breadcrumb & Scope Hierarchy */}
      <div className="flex items-center justify-between flex-wrap gap-3 pb-2 border-b border-slate-200">
        <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
          <span className="text-slate-700 font-bold">Indian Railways</span>
          <span>/</span>
          {role === 'ZONE_CONTROLLER' || role === 'ADMIN' ? (
            <Link to={`/operations/zone/${div?.zone_id || 'ncr'}`} className="text-blue-600 hover:underline font-semibold">
              {div?.zone_name} ({div?.zone_code})
            </Link>
          ) : (
            <span className="text-slate-600 font-semibold">
              {div?.zone_name} ({div?.zone_code})
            </span>
          )}
          <span>/</span>
          <span className="text-slate-900 font-bold bg-indigo-50 text-indigo-800 px-2 py-0.5 rounded border border-indigo-200 font-mono">
            {div?.name} ({div?.code})
          </span>
        </div>

        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
            Division Authorized: {data?.authorized_user?.username || user?.name}
          </span>
        </div>
      </div>

      {/* Zone & Division Switcher Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs space-y-3">
        {/* Zone Selector */}
        <div className="flex items-center justify-between flex-wrap gap-2 pb-2 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <Building2 className="w-4 h-4 text-[#1677FF]" />
            <span className="text-xs font-bold uppercase tracking-wider text-slate-700 font-mono">
              Railway Zone:
            </span>
          </div>
          <div className="flex items-center gap-1.5 flex-wrap">
            {[
              { id: 'ncr', name: 'NCR (North Central)', defaultDiv: 'pryj' },
              { id: 'nr', name: 'NR (Northern)', defaultDiv: 'dli' },
              { id: 'er', name: 'ER (Eastern)', defaultDiv: 'hwh' },
              { id: 'cr', name: 'CR (Central)', defaultDiv: 'bb' },
              { id: 'wr', name: 'WR (Western)', defaultDiv: 'bct' },
            ].map((zItem) => {
              const isActive = (div?.zone_id || 'ncr').toLowerCase() === zItem.id;
              return (
                <button
                  key={zItem.id}
                  type="button"
                  onClick={() => navigate(`/operations/division/${zItem.defaultDiv}`)}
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

        {/* Division Selector for active zone */}
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div className="flex items-center gap-2">
            <Layers className="w-4 h-4 text-indigo-600" />
            <span className="text-xs font-bold uppercase tracking-wider text-slate-700 font-mono">
              {div?.zone_code || 'NCR'} Divisions:
            </span>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            {((div?.zone_id || 'ncr').toLowerCase() === 'nr'
              ? [
                  { id: 'dli', code: 'DLI', name: 'Delhi Division' },
                  { id: 'lko', code: 'LKO', name: 'Lucknow Division' },
                  { id: 'umb', code: 'UMB', name: 'Ambala Division' },
                ]
              : (div?.zone_id || 'ncr').toLowerCase() === 'er'
              ? [{ id: 'hwh', code: 'HWH', name: 'Howrah Division' }]
              : (div?.zone_id || 'ncr').toLowerCase() === 'cr'
              ? [{ id: 'bb', code: 'BB', name: 'Mumbai Division' }]
              : (div?.zone_id || 'ncr').toLowerCase() === 'wr'
              ? [{ id: 'bct', code: 'BCT', name: 'Mumbai Central Division' }]
              : [
                  { id: 'pryj', code: 'PRYJ', name: 'Prayagraj Division' },
                  { id: 'agc', code: 'AGC', name: 'Agra Division' },
                  { id: 'jhs', code: 'JHS', name: 'Jhansi Division' },
                ]
            ).map((dItem) => {
              const isCurrent = divisionId.toLowerCase() === dItem.id;
              return (
                <button
                  key={dItem.id}
                  type="button"
                  onClick={() => navigate(`/operations/division/${dItem.id}`)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                    isCurrent
                      ? 'bg-indigo-600 text-white shadow-sm ring-2 ring-indigo-300'
                      : 'bg-slate-100 hover:bg-slate-200 text-slate-800'
                  }`}
                >
                  <span className="font-mono text-[11px] bg-white/20 px-1 py-0.2 rounded font-black">
                    {dItem.code}
                  </span>
                  <span>{dItem.name}</span>
                  {isCurrent && <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Main Division Header Card */}
      <div className="bg-gradient-to-r from-[#1677FF] via-[#0958D9] to-[#003EB3] text-white rounded-2xl p-6 shadow-xl relative overflow-hidden">
        <div className="relative z-10 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="px-2.5 py-0.5 rounded bg-white/20 text-blue-200 text-xs font-mono font-bold">
                DIVISION CONTROL CONSOLE
              </span>
              <span className="text-xs text-blue-200 font-mono">HQ: {div?.headquarters}</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-display font-black tracking-tight text-white">
              {div?.name}
            </h1>
            <p className="text-xs sm:text-sm text-blue-200 mt-1 max-w-2xl">
              Real-time operational headway control, yard clearance, and automated dispatch management for {div?.name}.
            </p>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <Link
              to={`/operations/corridor?zone=${div?.zone_id || 'ncr'}&division=${divisionId}`}
              className="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-xs font-bold text-white transition-all flex items-center gap-1.5"
            >
              <Layers className="w-3.5 h-3.5 text-amber-300" />
              Corridor Flow
            </Link>
            <Link
              to={`/operations/station-board?station=${div?.code || 'PRYJ'}`}
              className="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-xs font-bold text-white transition-all flex items-center gap-1.5"
            >
              <Building2 className="w-3.5 h-3.5 text-cyan-300" />
              Station Board
            </Link>
          </div>
        </div>
      </div>

      {/* Operational KPIs */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
          <span className="text-xs text-slate-500 font-semibold block">Active Trains in Division</span>
          <div className="text-2xl font-bold font-mono text-slate-900 mt-1">
            {kpis?.total_active_trains || 0}
          </div>
          <span className="text-[11px] text-blue-600 font-medium mt-0.5 block">Monitored live</span>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
          <span className="text-xs text-slate-500 font-semibold block">On-Time Trains</span>
          <div className="text-2xl font-bold font-mono text-emerald-600 mt-1">
            {kpis?.on_time_trains || 0}
          </div>
          <span className="text-[11px] text-emerald-700 font-medium mt-0.5 block">Delay &le; 10 mins</span>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
          <span className="text-xs text-slate-500 font-semibold block">Delayed Trains</span>
          <div className="text-2xl font-bold font-mono text-rose-600 mt-1">
            {kpis?.delayed_trains || 0}
          </div>
          <span className="text-[11px] text-rose-700 font-medium mt-0.5 block">Delay &gt; 10 mins</span>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
          <span className="text-xs text-slate-500 font-semibold block">Punctuality Rate</span>
          <div className="text-2xl font-bold font-mono text-indigo-700 mt-1">
            {kpis?.punctuality_rate || 100}%
          </div>
          <span className="text-[11px] text-indigo-600 font-medium mt-0.5 block">Zonal benchmark 90%</span>
        </div>
      </div>

      {/* Trains Section with Search & Filter */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Train className="w-4 h-4 text-[#1677FF]" />
              Active Trains in {div?.name} ({filteredTrains.length})
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Strictly filtered to trains operating within or passing through {div?.code} division.
            </p>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search train or station..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-8 pr-3 py-1.5 rounded-lg border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 w-44 sm:w-56"
              />
            </div>

            <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg text-xs font-semibold text-slate-600">
              <button
                onClick={() => setFilterDelay('ALL')}
                className={`px-2 py-0.5 rounded ${filterDelay === 'ALL' ? 'bg-white shadow-xs text-slate-900 font-bold' : ''}`}
              >
                All
              </button>
              <button
                onClick={() => setFilterDelay('DELAYED')}
                className={`px-2 py-0.5 rounded ${filterDelay === 'DELAYED' ? 'bg-rose-600 text-white font-bold' : 'text-rose-600'}`}
              >
                Delayed
              </button>
              <button
                onClick={() => setFilterDelay('ON_TIME')}
                className={`px-2 py-0.5 rounded ${filterDelay === 'ON_TIME' ? 'bg-emerald-600 text-white font-bold' : 'text-emerald-700'}`}
              >
                On-Time
              </button>
            </div>
          </div>
        </div>

        {/* Train Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-600">
            <thead className="bg-slate-50 text-slate-500 text-[11px] font-bold uppercase tracking-wider border-b border-slate-100">
              <tr>
                <th className="py-3 px-4">Train # & Name</th>
                <th className="py-3 px-4">Current Station</th>
                <th className="py-3 px-4">Next Station & ETA</th>
                <th className="py-3 px-4">Speed</th>
                <th className="py-3 px-4">Delay Status</th>
                <th className="py-3 px-4 text-right">Operator Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredTrains.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-400">
                    No active trains match the filter in this division.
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
                          className="px-2.5 py-1 bg-[#1677FF] hover:bg-blue-700 text-white rounded-lg text-xs font-bold transition-all shadow-xs inline-flex items-center gap-1"
                        >
                          {t('track_train', 'Track')} <ArrowRight className="w-3 h-3" />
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
