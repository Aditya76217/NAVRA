import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { getIncidents, createIncident, resolveIncident } from '../services/api';
import { OperationalIncident } from '../types';
import {
  AlertTriangle, ShieldAlert, Plus, CheckCircle2,
  Clock, CloudRain, Radio, Search, Train
} from 'lucide-react';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { useIncidentsRealtime } from '../hooks/useSupabaseRealtime';

export default function IncidentLog() {
  const { role, user } = useAuth();
  const [incidents, setIncidents] = useState<OperationalIncident[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCorridor, setSelectedCorridor] = useState('ALL');
  const [selectedSeverity, setSelectedSeverity] = useState('ALL');
  const [searchTerm, setSearchTerm] = useState('');
  const [showCreateModal, setShowCreateModal] = useState(false);

  // Form state
  const [newType, setNewType] = useState('SIGNAL_HOLD');
  const [newSeverity, setNewSeverity] = useState('HIGH');
  const [newCorridor, setNewCorridor] = useState('NCR-COR-01');
  const [newSection, setNewSection] = useState('Tundla - Firozabad Block Section');
  const [newTitle, setNewTitle] = useState('');
  const [newDescription, setNewDescription] = useState('');
  const [newAffectedTrains, setNewAffectedTrains] = useState('12951, 12002');
  const [newImpactEta, setNewImpactEta] = useState(10);
  const [submitting, setSubmitting] = useState(false);

  const fetchAllIncidents = async () => {
    try {
      setLoading(true);
      const data = await getIncidents();
      setIncidents(data.incidents || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  // Dedicated Supabase Realtime subscription
  useIncidentsRealtime((payload) => {
    if (payload.eventType === 'INSERT' && payload.new) {
      setIncidents((prev) => {
        if (prev.some((i) => i.id === payload.new.id)) return prev;
        return [payload.new, ...prev];
      });
    } else if (payload.eventType === 'UPDATE' && payload.new) {
      setIncidents((prev) =>
        prev.map((i) => (i.id === payload.new.id ? { ...i, ...payload.new } : i))
      );
    } else if (payload.eventType === 'DELETE' && payload.old) {
      setIncidents((prev) => prev.filter((i) => i.id !== payload.old.id));
    } else {
      fetchAllIncidents();
    }
  });

  useEffect(() => {
    fetchAllIncidents();
  }, []);

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle || !newDescription) return;
    setSubmitting(true);
    try {
      const trains = newAffectedTrains.split(',').map((t) => t.trim()).filter(Boolean);
      await createIncident({
        type: newType,
        severity: newSeverity,
        corridor_id: newCorridor,
        section: newSection,
        title: newTitle,
        description: newDescription,
        affected_trains: trains,
        impact_eta_min: Number(newImpactEta),
        logged_by: user?.email || 'controller@railpulse.in',
      });
      setShowCreateModal(false);
      setNewTitle('');
      setNewDescription('');
      await fetchAllIncidents();
    } catch (err) {
      console.error(err);
    } finally {
      setSubmitting(false);
    }
  };

  const handleResolve = async (incidentId: string) => {
    try {
      await resolveIncident(incidentId);
      await fetchAllIncidents();
    } catch (err) {
      console.error(err);
    }
  };

  const filteredIncidents = incidents.filter((inc) => {
    const matchCorridor = selectedCorridor === 'ALL' || inc.corridor_id === selectedCorridor;
    const matchSeverity = selectedSeverity === 'ALL' || inc.severity === selectedSeverity;
    const matchSearch =
      !searchTerm ||
      inc.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      inc.section.toLowerCase().includes(searchTerm.toLowerCase()) ||
      inc.affected_trains.some((t) => t.includes(searchTerm));
    return matchCorridor && matchSeverity && matchSearch;
  });

  const getSeverityStyle = (severity: string) => {
    switch (severity) {
      case 'CRITICAL':
        return 'bg-rose-50 text-rose-700 border-rose-200';
      case 'HIGH':
        return 'bg-amber-50 text-amber-700 border-amber-200';
      case 'MEDIUM':
        return 'bg-blue-50 text-blue-700 border-blue-200';
      default:
        return 'bg-slate-100 text-slate-700 border-slate-200';
    }
  };

  return (
    <div className="space-y-6 text-slate-900">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-blue-100 shadow-xl shadow-blue-950/5">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <ShieldAlert className="w-5 h-5 text-amber-600" />
            <h1 className="font-display font-bold text-xl text-slate-900">
              Dispatch Incidents & Speed Restrictions (PSR)
            </h1>
          </div>
          <p className="text-xs text-blue-900/70 font-medium">
            Real-time track restrictions, signal holds, and operational anomalies propagating through the ETA engine
          </p>
        </div>

        {(role === 'SECTION_CONTROLLER' || role === 'ROUTE_SECTION_OPERATOR' || role === 'STATION_MASTER' || role === 'DIVISION_STATION_MASTER' || role === 'ADMIN') && (
          <button
            onClick={() => setShowCreateModal(true)}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-[#1677FF] hover:bg-blue-800 text-white font-bold text-xs shadow-xs transition-all"
          >
            <Plus className="w-4 h-4" />
            Log Operational Incident / PSR
          </button>
        )}
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
        <div className="sm:col-span-6 relative">
          <Search className="w-4 h-4 text-blue-600/60 absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="Search by section, title, or train number (e.g. 12951)..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-white border border-blue-200/80 rounded-xl pl-9 pr-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100 shadow-xs"
          />
        </div>

        <div className="sm:col-span-3">
          <select
            value={selectedCorridor}
            onChange={(e) => setSelectedCorridor(e.target.value)}
            className="w-full bg-white border border-blue-200/80 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-blue-600 shadow-xs font-medium"
          >
            <option value="ALL">All Corridors (NCR & NR)</option>
            <option value="NCR-COR-01">NCR-COR-01 (Ghaziabad - Prayagraj)</option>
            <option value="NCR-COR-02">NCR-COR-02 (Palwal - Agra Cantt)</option>
            <option value="NCR-COR-03">NCR-COR-03 (Gwalior - Jhansi)</option>
            <option value="NR-COR-01">NR-COR-01 (New Delhi - Amritsar)</option>
          </select>
        </div>

        <div className="sm:col-span-3">
          <select
            value={selectedSeverity}
            onChange={(e) => setSelectedSeverity(e.target.value)}
            className="w-full bg-white border border-blue-200/80 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-blue-600 shadow-xs font-medium"
          >
            <option value="ALL">All Severities</option>
            <option value="CRITICAL">Critical</option>
            <option value="HIGH">High</option>
            <option value="MEDIUM">Medium</option>
            <option value="LOW">Low</option>
          </select>
        </div>
      </div>

      {/* Incidents Table / Cards */}
      <div className="space-y-3">
        {loading ? (
          <div className="flex flex-col items-center justify-center h-48 space-y-3">
            <div className="w-8 h-8 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
            <p className="text-xs text-slate-500">Loading incident telemetry feed...</p>
          </div>
        ) : filteredIncidents.length === 0 ? (
          <div className="text-center py-12 bg-white rounded-2xl border border-blue-100 space-y-3 shadow-xs">
            <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto" />
            <h3 className="font-bold text-slate-900 text-sm">No Matching Incidents</h3>
            <p className="text-xs text-slate-500">All corridors running under normal operational headway parameters.</p>
          </div>
        ) : (
          filteredIncidents.map((inc) => {
            const isResolved = inc.status === 'RESOLVED';
            return (
              <div
                key={inc.id}
                className={`p-5 rounded-2xl border transition-all shadow-xs ${
                  isResolved
                    ? 'bg-slate-50/70 border-slate-200 opacity-75'
                    : 'bg-white border-blue-100/80 hover:border-blue-300 hover:shadow-md'
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <span className="font-mono text-xs font-bold text-blue-800 bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                      {inc.id}
                    </span>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded border font-mono uppercase ${getSeverityStyle(
                        inc.severity
                      )}`}
                    >
                      {inc.severity}
                    </span>
                    <span className="text-xs font-mono font-bold text-slate-700 bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
                      {inc.corridor_id}
                    </span>
                    <span
                      className={`text-[10px] font-mono px-2 py-0.5 rounded font-bold ${
                        isResolved
                          ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                          : 'bg-amber-100 text-amber-800 border border-amber-200'
                      }`}
                    >
                      {inc.status}
                    </span>
                  </div>

                  <span className="text-[11px] font-mono text-slate-500 flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5" />
                    {inc.timestamp.replace('T', ' ').replace('Z', ' UTC')}
                  </span>
                </div>

                <div className="mt-2.5">
                  <h3 className="font-display font-bold text-sm text-slate-900">{inc.title}</h3>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">{inc.description}</p>
                </div>

                <div className="mt-3.5 pt-3 border-t border-blue-50 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                  <div className="flex items-center gap-4 flex-wrap">
                    <span className="text-slate-500">
                      <strong className="text-slate-800">Section:</strong> {inc.section}
                    </span>
                    <span className="text-slate-500">
                      <strong className="text-slate-800">Affected Trains:</strong>{' '}
                      {inc.affected_trains.map((t) => (
                        <span
                          key={t}
                          className="inline-flex items-center gap-1 bg-blue-50 border border-blue-200 px-1.5 py-0.5 rounded text-blue-800 font-mono text-[11px] mr-1 font-bold"
                        >
                          <Train className="w-3 h-3" /> {t}
                        </span>
                      ))}
                    </span>
                    <span className="text-slate-500 font-mono">
                      <strong className="text-slate-800">ETA Weight:</strong> +{inc.impact_eta_min} min
                    </span>
                  </div>

                  {!isResolved && (role === 'SECTION_CONTROLLER' || role === 'ROUTE_SECTION_OPERATOR' || role === 'ADMIN' || role === 'STATION_MASTER' || role === 'DIVISION_STATION_MASTER') && (
                    <button
                      onClick={() => handleResolve(inc.id)}
                      className="px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center gap-1.5 transition-colors shadow-xs"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Mark Resolved
                    </button>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Create Incident Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-[#1677FF]/40 backdrop-blur-xs"
            onClick={() => setShowCreateModal(false)}
          />
          <div className="relative w-full max-w-lg bg-white border border-blue-100 rounded-2xl p-6 shadow-2xl shadow-blue-950/20 z-10 space-y-4 text-slate-900">
            <h2 className="font-display font-bold text-lg text-slate-900">
              Log Dispatch Advisory / Caution Order
            </h2>
            <form onSubmit={handleCreateSubmit} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Incident Type</label>
                  <select
                    value={newType}
                    onChange={(e) => setNewType(e.target.value)}
                    className="w-full bg-white border border-blue-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                  >
                    <option value="PERMANENT_SPEED_RESTRICTION">Speed Restriction (PSR)</option>
                    <option value="SIGNAL_HOLD">Signal Aspect Hold</option>
                    <option value="WEATHER_ADVISORY">Weather / Fog Caution</option>
                    <option value="PLATFORM_REALLOCATION">Platform Re-allocation</option>
                    <option value="HEADWAY_CONFLICT">Headway Conflict</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Severity</label>
                  <select
                    value={newSeverity}
                    onChange={(e) => setNewSeverity(e.target.value)}
                    className="w-full bg-white border border-blue-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                  >
                    <option value="LOW">Low</option>
                    <option value="MEDIUM">Medium</option>
                    <option value="HIGH">High</option>
                    <option value="CRITICAL">Critical</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Corridor</label>
                  <select
                    value={newCorridor}
                    onChange={(e) => setNewCorridor(e.target.value)}
                    className="w-full bg-white border border-blue-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                  >
                    <option value="NCR-COR-01">NCR-COR-01 (Ghaziabad - Prayagraj)</option>
                    <option value="NCR-COR-02">NCR-COR-02 (Palwal - Agra Cantt)</option>
                    <option value="NCR-COR-03">NCR-COR-03 (Gwalior - Jhansi)</option>
                    <option value="NR-COR-01">NR-COR-01 (New Delhi - Amritsar)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Impact on ETA (min)</label>
                  <input
                    type="number"
                    min="1"
                    max="120"
                    value={newImpactEta}
                    onChange={(e) => setNewImpactEta(Number(e.target.value))}
                    className="w-full bg-white border border-blue-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Section / Location</label>
                <input
                  type="text"
                  required
                  value={newSection}
                  onChange={(e) => setNewSection(e.target.value)}
                  className="w-full bg-white border border-blue-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                  placeholder="e.g. Aligarh Jn - Tundla Jn"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Advisory Title</label>
                <input
                  type="text"
                  required
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  className="w-full bg-white border border-blue-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                  placeholder="e.g. PSR 30 km/h on Loop Line 2"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Detailed Description</label>
                <textarea
                  required
                  rows={3}
                  value={newDescription}
                  onChange={(e) => setNewDescription(e.target.value)}
                  className="w-full bg-white border border-blue-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                  placeholder="Explain reason, speed limit, signal conditions..."
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Affected Train Numbers (comma-separated)
                </label>
                <input
                  type="text"
                  value={newAffectedTrains}
                  onChange={(e) => setNewAffectedTrains(e.target.value)}
                  className="w-full bg-white border border-blue-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                  placeholder="12951, 12002, 12424"
                />
              </div>

              <div className="pt-3 flex justify-end gap-2 border-t border-blue-50">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2 rounded-xl bg-blue-50 hover:bg-blue-100 text-slate-700 text-xs font-bold transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 rounded-xl bg-[#1677FF] hover:bg-blue-800 text-white text-xs font-bold shadow-xs transition-colors"
                >
                  {submitting ? 'Broadcasting...' : 'Broadcast Advisory'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
