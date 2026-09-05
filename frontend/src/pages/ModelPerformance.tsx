import React, { useState, useEffect } from 'react';
import { BarChart3, Trophy, Loader2 } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { getModelMetrics } from '../services/api';
import type { ModelMetric } from '../types';

export default function ModelPerformance() {
  const [metrics, setMetrics] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetch = async () => {
      try {
        const data = await getModelMetrics();
        setMetrics(data);
      } catch (e) { console.error(e); }
      finally { setLoading(false); }
    };
    fetch();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <Loader2 className="w-8 h-8 animate-spin text-blue-700" />
      </div>
    );
  }

  const models: ModelMetric[] = metrics?.models || [];

  const barData = models.map(m => ({
    name: m.model_name.slice(0, 20),
    MAE: m.mae_minutes,
    RMSE: m.rmse_minutes,
  }));

  const accuracyData = models.map(m => ({
    name: m.model_name.slice(0, 20),
    '±5 min': m.within_5_min_pct,
    '±10 min': m.within_10_min_pct,
    '±15 min': m.within_15_min_pct,
  }));

  return (
    <div className="space-y-6 text-slate-900">
      <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between">
        <div>
          <h1 className="font-display font-bold text-xl md:text-2xl text-slate-900 flex items-center gap-2.5">
            <BarChart3 className="w-6 h-6 text-blue-700" />
            Machine Learning Model Performance & Evaluation
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">Computed metrics from live XGBoost & LightGBM section training</p>
        </div>
      </div>

      {/* Selected Model Banner */}
      {metrics?.selected_model && (
        <div className="bg-emerald-50 p-5 rounded-xl border border-emerald-200 shadow-sm">
          <div className="flex items-center gap-3">
            <Trophy className="w-6 h-6 text-emerald-700 shrink-0" />
            <div>
              <div className="font-bold text-emerald-900 text-sm">Champion Model: {metrics.selected_model}</div>
              <div className="text-xs text-emerald-800 mt-0.5">{metrics.selection_reason}</div>
            </div>
          </div>
        </div>
      )}

      {/* Metrics Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 bg-slate-50">
          <h3 className="font-bold text-sm text-slate-900">Model Evaluation Comparison Matrix</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 text-slate-700 font-bold uppercase tracking-wider border-b border-slate-200">
              <tr>
                <th className="px-6 py-3 text-left">Model Name</th>
                <th className="px-6 py-3 text-right">MAE (min)</th>
                <th className="px-6 py-3 text-right">RMSE (min)</th>
                <th className="px-6 py-3 text-right">Within ±5m</th>
                <th className="px-6 py-3 text-right">Within ±10m</th>
                <th className="px-6 py-3 text-right">Within ±15m</th>
                <th className="px-6 py-3 text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {models.map((m, i) => (
                <tr key={i} className={`hover:bg-blue-50/40 ${m.is_selected ? 'bg-emerald-50/60' : ''}`}>
                  <td className="px-6 py-4">
                    <div className="font-bold text-slate-900">{m.model_name}</div>
                    <div className="text-[11px] text-slate-500 font-medium">{m.model_type}</div>
                  </td>
                  <td className="px-6 py-4 text-right font-mono font-bold text-slate-800">{m.mae_minutes.toFixed(2)}</td>
                  <td className="px-6 py-4 text-right font-mono font-bold text-slate-800">{m.rmse_minutes.toFixed(2)}</td>
                  <td className="px-6 py-4 text-right font-mono font-bold text-emerald-700">{m.within_5_min_pct.toFixed(1)}%</td>
                  <td className="px-6 py-4 text-right font-mono font-bold text-blue-700">{m.within_10_min_pct.toFixed(1)}%</td>
                  <td className="px-6 py-4 text-right font-mono font-bold text-slate-700">{m.within_15_min_pct.toFixed(1)}%</td>
                  <td className="px-6 py-4 text-center">
                    {m.is_selected ? (
                      <span className="px-2.5 py-1 bg-emerald-100 text-emerald-800 border border-emerald-300 rounded-full text-[10px] font-extrabold">Active</span>
                    ) : (
                      <span className="text-xs text-slate-400 font-bold">—</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Visual Error Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <h3 className="font-bold text-sm text-slate-900 mb-4">Error Metrics Comparison (MAE vs RMSE)</h3>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={barData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="name" stroke="#64748b" tick={{ fill: '#334155', fontSize: 11 }} />
                <YAxis stroke="#64748b" tick={{ fill: '#334155', fontSize: 11 }} />
                <Tooltip contentStyle={{ backgroundColor: '#ffffff', borderColor: '#cbd5e1', borderRadius: 8, color: '#0f172a' }} />
                <Legend />
                <Bar dataKey="MAE" fill="#0284c7" name="MAE (minutes)" />
                <Bar dataKey="RMSE" fill="#d97706" name="RMSE (minutes)" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <h3 className="font-bold text-sm text-slate-900 mb-4">Accuracy Window Distribution</h3>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={accuracyData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="name" stroke="#64748b" tick={{ fill: '#334155', fontSize: 11 }} />
                <YAxis stroke="#64748b" tick={{ fill: '#334155', fontSize: 11 }} />
                <Tooltip contentStyle={{ backgroundColor: '#ffffff', borderColor: '#cbd5e1', borderRadius: 8, color: '#0f172a' }} />
                <Legend />
                <Bar dataKey="±5 min" fill="#059669" name="Within ±5m (%)" />
                <Bar dataKey="±10 min" fill="#0284c7" name="Within ±10m (%)" />
                <Bar dataKey="±15 min" fill="#d97706" name="Within ±15m (%)" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
