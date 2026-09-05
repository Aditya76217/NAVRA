import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  BarChart3, TrendingUp, Cloud, Signal, AlertTriangle, Loader2,
  ArrowLeft, Clock, ShieldCheck, Zap, Layers
} from 'lucide-react';
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  LineChart, Line, BarChart, Bar
} from 'recharts';
import { getTrainPredictions } from '../services/api';
import { formatDelay } from '../utils/formatters';

export default function PredictionView() {
  const { trainId } = useParams<{ trainId: string }>()!;
  const [predictions, setPredictions] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!trainId) return;
    const fetch = async () => {
      try {
        const data = await getTrainPredictions(trainId);
        setPredictions(data);
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };
    fetch();
    const interval = setInterval(fetch, 10000);
    return () => clearInterval(interval);
  }, [trainId]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <Loader2 className="w-10 h-10 animate-spin text-blue-700" />
      </div>
    );
  }

  if (!predictions) {
    return (
      <div className="text-center py-16 bg-white rounded-xl border border-slate-200 p-8">
        <AlertTriangle className="w-12 h-12 text-amber-500 mx-auto mb-3" />
        <p className="text-slate-800 font-bold text-base">No prediction telemetry found</p>
        <Link to="/" className="text-blue-700 mt-2 inline-block font-bold">← Back to Train Tracker</Link>
      </div>
    );
  }

  const delayData = predictions.delay_trajectory?.map((d: any) => ({
    station: d.station,
    expected_delay: Math.round(d.expected_delay),
  })) || [];

  const historyData = predictions.eta_history?.map((h: any, i: number) => ({
    updateNumber: `#${i + 1}`,
    delay: Math.round(h.delay || 0),
    confidence: Math.round((h.confidence || 0) * 100),
  })) || [];

  return (
    <div className="space-y-6 text-slate-900">
      {/* Header */}
      <div className="flex items-center justify-between bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
        <div className="flex items-center gap-3">
          <Link
            to={`/operations/train/${trainId}`}
            className="p-2 bg-slate-100 border border-slate-200 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-200 transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <h1 className="font-display font-bold text-xl md:text-2xl text-slate-900">
              Dynamic Forecast & Delay Propagation Analytics
            </h1>
            <p className="text-xs text-slate-500">
              Train #{trainId} — Multi-station journey delay evolution model
            </p>
          </div>
        </div>
        <span className="data-badge simulated">ML Inference Active</span>
      </div>

      {/* KPI Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <AnalyticsKPI
          label="Current Train Delay"
          value={formatDelay(predictions.current_delay_minutes, { prefixPlus: false, onTimeText: '0 min' })}
          sub="At present GPS coordinate"
          color="text-amber-700"
          border="border-amber-200"
          bg="bg-amber-50/50"
        />
        <AnalyticsKPI
          label="Forecasted Transit Time"
          value={`${Math.round(predictions.total_predicted_travel_time_min || 0)} min`}
          sub="Across remaining route"
          color="text-blue-700"
          border="border-blue-200"
          bg="bg-blue-50/50"
        />
        <AnalyticsKPI
          label="Station Dwell Allocation"
          value={`${Math.round(predictions.total_predicted_dwell_time_min || 0)} min`}
          sub="Halt & passenger exchange"
          color="text-emerald-700"
          border="border-emerald-200"
          bg="bg-emerald-50/50"
        />
        <AnalyticsKPI
          label="Network Congestion Penalty"
          value={`+${Math.round(predictions.total_congestion_impact_min || 0)} min`}
          sub="Headway & bottleneck impact"
          color="text-rose-700"
          border="border-rose-200"
          bg="bg-rose-50/50"
        />
      </div>

      {/* Delay Trajectory Chart */}
      <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="font-display font-bold text-base text-slate-900 flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-amber-600" />
              Multi-Station Delay Trajectory Forecast
            </h3>
            <p className="text-xs text-slate-500">Projected delay minutes accumulating through each upcoming station</p>
          </div>
          <span className="font-mono text-xs font-bold text-blue-800 bg-blue-50 px-2.5 py-1 rounded border border-blue-200">
            Destination: {predictions.destination_eta || '—'}
          </span>
        </div>

        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={delayData}>
              <defs>
                <linearGradient id="trajGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#d97706" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#d97706" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="station" stroke="#64748b" tick={{ fill: '#334155', fontSize: 11, fontWeight: 600 }} />
              <YAxis stroke="#64748b" tick={{ fill: '#334155', fontSize: 11 }} label={{ value: 'Delay (min)', angle: -90, position: 'insideLeft', fill: '#475569', fontSize: 11 }} />
              <Tooltip contentStyle={{ backgroundColor: '#ffffff', borderColor: '#cbd5e1', borderRadius: 8, color: '#0f172a', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)' }} />
              <Area type="monotone" dataKey="expected_delay" stroke="#d97706" strokeWidth={3} fill="url(#trajGrad)" dot={{ r: 4, fill: '#d97706' }} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Delay Factor Attribution */}
      {predictions.explanation_factors && predictions.explanation_factors.length > 0 && (
        <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
          <h3 className="font-display font-bold text-base text-slate-900 mb-4 flex items-center gap-2">
            <Zap className="w-5 h-5 text-blue-700" />
            Explainable ETA Attribution (Contributing Factors)
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {predictions.explanation_factors.map((f: any, idx: number) => (
              <div key={idx} className="bg-slate-50 p-4 rounded-xl border border-slate-200 flex items-start justify-between shadow-xs">
                <div>
                  <span className="font-bold text-sm text-slate-900">{f.factor}</span>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">{f.description}</p>
                </div>
                <span className={`font-mono font-bold text-base shrink-0 ml-2 ${f.impact_minutes > 0 ? 'text-amber-700' : 'text-emerald-700'}`}>
                  {f.impact_minutes > 0 ? `+${f.impact_minutes.toFixed(1)}m` : `${f.impact_minutes.toFixed(1)}m`}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Real-Time ETA Update History */}
      {historyData.length > 1 && (
        <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
          <h3 className="font-display font-bold text-base text-slate-900 mb-4 flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-blue-700" />
            Live Platform Prediction Convergence History
          </h3>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={historyData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="updateNumber" stroke="#64748b" tick={{ fill: '#334155', fontSize: 11 }} />
                <YAxis stroke="#64748b" tick={{ fill: '#334155', fontSize: 11 }} />
                <Tooltip contentStyle={{ backgroundColor: '#ffffff', borderColor: '#cbd5e1', borderRadius: 8, color: '#0f172a' }} />
                <Line type="monotone" dataKey="delay" name="Expected Delay (m)" stroke="#d97706" strokeWidth={2.5} />
                <Line type="monotone" dataKey="confidence" name="Confidence (%)" stroke="#0284c7" strokeWidth={2.5} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}
    </div>
  );
}

function AnalyticsKPI({ label, value, sub, color, border, bg }: {
  label: string; value: string; sub: string; color: string; border: string; bg: string;
}) {
  return (
    <div className={`bg-white p-5 rounded-xl border ${border} ${bg} shadow-sm`}>
      <span className="text-xs font-bold text-slate-600 block mb-1">{label}</span>
      <div className={`font-mono font-extrabold text-2xl ${color}`}>{value}</div>
      <span className="text-[11px] text-slate-500 mt-1 block">{sub}</span>
    </div>
  );
}
