import React, { useState, useEffect } from 'react';
import { useParams, Link, useLocation } from 'react-router-dom';
import {
  MapPin, Clock, ArrowRight, Zap, RefreshCw, AlertTriangle,
  CheckCircle2, Circle, Loader2, Settings2, BarChart3, ChevronRight,
  TrendingUp, Compass, Navigation, Star, ShieldAlert
} from 'lucide-react';
import { getTrain, sendSimulationUpdate } from '../services/api';
import { useAuth } from '../context/AuthContext';
import type { SimulationUpdate } from '../types';
import NetworkMap from '../components/NetworkMap';
import Speedometer from '../components/Speedometer';
import SignalPost from '../components/SignalPost';
import WeatherRadar from '../components/WeatherRadar';
import SimulationPresets from '../components/SimulationPresets';
import TrackDiagram from '../components/TrackDiagram';
import WhatIfSimulator from '../components/WhatIfSimulator';
import AnnouncementAudio from '../components/AnnouncementAudio';
import SpeedProfileChart from '../components/SpeedProfileChart';
import ShareDossier from '../components/ShareDossier';
import GPSLiveTrackerCard from '../components/GPSLiveTrackerCard';
import PassengerTrainView from '../components/PassengerTrainView';
import { formatDelay, formatDelayCompact, formatTime12h } from '../utils/formatters';
import { useLanguage } from '../context/LanguageContext';
import {
  useTrainStatesRealtime,
  useTrainLocationsRealtime,
  usePredictionsRealtime,
} from '../hooks/useSupabaseRealtime';
import { addMinutesToClockTime, getStationPlatform, formatPlatformDisplay } from '../services/supabaseDataService';

export default function TrainDetails() {
  const { t, tTrain, tStation, tStatus } = useLanguage();
  const { trainId } = useParams<{ trainId: string }>()!;
  const { toggleWatchlist, isWatchlisted, role, recordVisitedTrain } = useAuth();
  const [trainData, setTrainData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [simOpen, setSimOpen] = useState(false);
  const [simUpdating, setSimUpdating] = useState(false);
  const [operatorPreviewPassenger, setOperatorPreviewPassenger] = useState(false);
  const [simPlatformOverride, setSimPlatformOverride] = useState<string | null>(null);
  const [platformSyncCountdown, setPlatformSyncCountdown] = useState<number | null>(null);

  // Manual sliders
  const [simSpeed, setSimSpeed] = useState(80);
  const [simDelay, setSimDelay] = useState(10);
  const [simSignal, setSimSignal] = useState('GREEN');
  const [simCongestion, setSimCongestion] = useState('LOW');
  const [simTrainsAhead, setSimTrainsAhead] = useState(0);

  const fetchData = async () => {
    if (!trainId) return;
    try {
      setError('');
      const data = await getTrain(trainId, role);
      setTrainData(data);
      if (data.state) {
        setSimSpeed(Math.round(data.state.current_speed || 80));
        setSimDelay(Math.round(data.state.current_delay_minutes || 0));
      }
    } catch (e: any) {
      setError(e.message || 'Error fetching train data');
    } finally {
      setLoading(false);
    }
  };

  // 1. Live State updates from Supabase Realtime
  useTrainStatesRealtime(
    (payload) => {
      if (payload.new && payload.new.train_id === trainId) {
        setTrainData((prev: any) => {
          if (!prev) return prev;
          return {
            ...prev,
            state: {
              ...prev.state,
              ...payload.new,
            },
          };
        });
        if (payload.new.current_speed !== undefined) {
          setSimSpeed(Math.round(payload.new.current_speed));
        }
        if (payload.new.current_delay_minutes !== undefined) {
          setSimDelay(Math.round(payload.new.current_delay_minutes));
        }
      }
    },
    trainId
  );

  // 2. Live GPS Telemetry stream from Supabase Realtime
  useTrainLocationsRealtime(
    (loc) => {
      if (loc && loc.train_id === trainId) {
        setTrainData((prev: any) => {
          if (!prev) return prev;
          return {
            ...prev,
            state: {
              ...prev.state,
              latitude: loc.latitude,
              longitude: loc.longitude,
              current_speed: loc.speed ?? prev.state?.current_speed,
              heading: loc.heading ?? prev.state?.heading,
              timestamp: loc.timestamp,
            },
          };
        });
      }
    },
    trainId
  );

  // 3. Live ML Prediction updates from Supabase Realtime
  usePredictionsRealtime(
    (pred) => {
      if (pred) {
        setTrainData((prev: any) => {
          if (!prev) return prev;
          return {
            ...prev,
            eta: pred,
          };
        });
      }
    },
    trainId
  );

  useEffect(() => {
    if (trainId) {
      recordVisitedTrain(trainId);
    }
    fetchData();
    const interval = setInterval(fetchData, 25000);
    return () => clearInterval(interval);
  }, [trainId, role]);

  useEffect(() => {
    if (platformSyncCountdown === null) return;
    if (platformSyncCountdown <= 0) {
      setPlatformSyncCountdown(null);
      return;
    }
    const timer = setInterval(() => {
      setPlatformSyncCountdown((prev) => (prev && prev > 1 ? prev - 1 : null));
    }, 1000);
    return () => clearInterval(timer);
  }, [platformSyncCountdown]);

  const handleApplySimulation = async (payloadOverride?: SimulationUpdate) => {
    if (!trainId) return;
    setSimUpdating(true);
    setPlatformSyncCountdown(30); // 30-second synchronization ticker for platform change
    try {
      const updatePayload: SimulationUpdate = payloadOverride || {
        speed: simSpeed,
        delay: simDelay,
        signal_aspect: simSignal,
        congestion_level: simCongestion,
        trains_ahead: simTrainsAhead,
      };
      await sendSimulationUpdate(trainId, updatePayload);
      await fetchData(); // Refresh state from central engine
    } catch (e: any) {
      setError(e.message);
    } finally {
      setSimUpdating(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <Loader2 className="w-10 h-10 animate-spin text-blue-700" />
      </div>
    );
  }

  if (error || !trainData) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh]">
        <div className="bg-white p-8 rounded-xl shadow-md border border-rose-200 text-center max-w-md">
          <AlertTriangle className="w-12 h-12 text-rose-500 mx-auto mb-4" />
          <h2 className="text-xl font-bold font-display text-slate-900 mb-2">Train Not Found</h2>
          <p className="text-slate-600 text-sm mb-4">{error || 'No telemetry for this train'}</p>
          <Link to="/" className="text-blue-700 hover:text-blue-900 font-bold text-sm">
            ← Return to Train Tracker
          </Link>
        </div>
      </div>
    );
  }

  const info = trainData?.info || {};
  const state = trainData?.state || {};
  const eta = trainData?.eta || trainData?.prediction || {};
  const schedule = trainData?.schedule || [];
  const delay = state?.current_delay_minutes ?? 0;

  let stationEtas = eta?.station_etas || [];
  if (stationEtas.length === 0 && schedule && schedule.length > 0) {
    stationEtas = schedule.map((s: any, idx: number) => {
      const schedArr = s.scheduled_arrival || s.scheduled_departure || '12:00';
      const schedDep = s.scheduled_departure || s.scheduled_arrival || '12:10';
      return {
        station_code: s.station_code,
        station_name: s.station_name,
        platform: s.platform || null,
        scheduled_arrival: schedArr,
        scheduled_departure: schedDep,
        predicted_arrival: s.is_completed ? schedArr : addMinutesToClockTime(schedArr, delay),
        predicted_departure: s.is_completed ? schedDep : addMinutesToClockTime(schedDep, delay),
        actual_arrival: s.is_completed ? schedArr : null,
        actual_departure: s.is_completed ? schedDep : null,
        expected_delay_minutes: s.is_completed ? 0 : delay,
        predicted_dwell_minutes: s.halt_minutes || 2,
        is_completed: s.is_completed ?? (idx === 0),
        is_current: s.is_current ?? (idx === 1),
        confidence: 0.95,
      };
    });
  }

  // Ensure all stations in stationEtas have platform and schedule timings mapped
  stationEtas = stationEtas.map((s: any) => {
    const schedMatch = schedule.find((sch: any) => sch.station_code === s.station_code);
    const resolvedPlatform = getStationPlatform(
      info?.train_id,
      s.station_code,
      s.platform || schedMatch?.platform
    );
    return {
      ...s,
      platform: resolvedPlatform,
      scheduled_departure: s.scheduled_departure || schedMatch?.scheduled_departure || s.scheduled_arrival,
      halt_minutes: s.predicted_dwell_minutes || schedMatch?.halt_minutes || 2,
    };
  });

  const currentStop = stationEtas.find((s: any) => s.is_current) || null;
  const nextStop =
    stationEtas.find((s: any) => !s.is_completed && !s.is_current) ||
    stationEtas.find((s: any) => !s.is_completed) ||
    stationEtas[stationEtas.length - 1] ||
    null;

  const activePlatformCode = simPlatformOverride || currentStop?.platform || nextStop?.platform || stationEtas[0]?.platform || null;
  const platform = activePlatformCode ? `PF-${activePlatformCode}` : '';

  // Route map coordinates
  const routeCoordinates = schedule
    ?.filter((s: any) => s.latitude && s.longitude)
    .map((s: any) => [s.latitude, s.longitude] as [number, number]) || [];

  const routeStations = schedule?.map((s: any) => ({
    name: s.station_name,
    code: s.station_code,
    lat: s.latitude || 25.0,
    lon: s.longitude || 80.0,
    eta: stationEtas.find((e: any) => e.station_code === s.station_code)?.predicted_arrival,
  })) || [];

  const currentPin = {
    train_id: info.train_id,
    train_name: info.train_name,
    latitude: state?.latitude || (routeCoordinates[0] ? routeCoordinates[0][0] : 28.61),
    longitude: state?.longitude || (routeCoordinates[0] ? routeCoordinates[0][1] : 77.20),
    speed: state?.current_speed || 0,
    delay: state?.current_delay_minutes || 0,
    status: delay > 30 ? 'SEVERELY_DELAYED' : delay > 5 ? 'DELAYED' : 'ON_TIME',
    heading: state?.heading,
    heading_cardinal: state?.heading_cardinal,
    current_location: state?.current_location,
    next_station: eta?.next_station || state?.next_station_name,
    distance_to_next_km: state?.distance_to_next_km,
    route_section: state?.route_section,
    destination_eta: eta?.destination_eta,
    destination_station: info?.destination_station,
  };

  // 1. If in Passenger Portal (not /operations) or Passenger role, render PassengerTrainView
  const isOperationsRoute = location.pathname.startsWith('/operations');
  if (!isOperationsRoute || role === 'PASSENGER' || operatorPreviewPassenger) {
    return (
      <div className="space-y-4">
        {isOperationsRoute && role !== 'PASSENGER' && operatorPreviewPassenger && (
          <div className="bg-amber-50 border border-amber-300 p-3.5 rounded-2xl flex items-center justify-between text-xs text-amber-950 font-bold shadow-xs">
            <div className="flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0" />
              <span>
                Operational Persona ({role}): Currently previewing Passenger Experience
              </span>
            </div>
            <button
              type="button"
              onClick={() => setOperatorPreviewPassenger(false)}
              style={{ backgroundColor: '#1677FF', color: '#ffffff' }}
              className="px-3 py-1.5 rounded-xl text-xs font-bold hover:opacity-90 transition-opacity"
            >
              Return to Operator Telemetry Console
            </button>
          </div>
        )}
        <PassengerTrainView
          trainData={trainData}
          isWatchlisted={trainId ? isWatchlisted(trainId) : false}
          onToggleWatchlist={() => trainId && toggleWatchlist(trainId)}
        />
      </div>
    );
  }

  // 2. Authorized Railway Operations Telemetry Console
  return (
    <div className="space-y-4 sm:space-y-6 text-slate-900">
      {/* Operator Mode Bar */}
      <div className="bg-slate-900 text-white p-4 rounded-2xl border border-slate-800 shadow-xl flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div
            style={{ backgroundColor: '#1677FF' }}
            className="w-10 h-10 rounded-xl flex items-center justify-center text-white shadow-md shadow-blue-500/30"
          >
            <ShieldAlert className="w-5 h-5 text-white" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="font-bold text-sm text-white">Railway Operations Command Console</h2>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-amber-500/20 text-amber-400 border border-amber-500/30">
                {role.replace(/_/g, ' ')}
              </span>
            </div>
            <p className="text-[11px] text-slate-400">
              Authorized division telemetry, kinetic velocity, signalling aspects & what-if sandbox
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setOperatorPreviewPassenger(true)}
            className="px-3.5 py-1.5 rounded-xl text-xs font-bold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition-all flex items-center gap-1.5"
          >
            <span>👁️</span> Preview Passenger View
          </button>
          <button
            type="button"
            onClick={() => setSimOpen(!simOpen)}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
              simOpen ? 'bg-amber-400 text-slate-950 font-black' : 'bg-[#1677FF] text-white hover:bg-blue-800'
            }`}
          >
            <Settings2 className="w-3.5 h-3.5" />
            {simOpen ? 'Close Sandbox' : 'Operational Sandbox'}
          </button>
        </div>
      </div>

      {/* Top Header Card */}
      <div className="bg-white p-4 sm:p-5 rounded-2xl border border-blue-100 shadow-xl shadow-blue-950/5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1 text-xs text-slate-500">
            <Link to="/" className="hover:text-[#1677FF] font-semibold">{t('nav_fleet_overview', 'Overview')}</Link>
            <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
            <span className="text-[#1677FF] font-mono font-bold">{t('train_no_prefix', 'Train')} #{info?.train_id}</span>
          </div>
          <div className="flex items-center gap-2 sm:gap-3 flex-wrap">
            <h1 className="font-display font-bold text-xl sm:text-2xl md:text-3xl text-slate-900">
              {tTrain(info?.train_name)}
            </h1>
            <span className="data-badge simulated">{t('simulation_active')}</span>
          </div>
          <p className="text-xs text-slate-600 mt-1">
            {t('col_source', 'Origin')}: <strong className="text-slate-800">{tStation(info?.source_station)}</strong> ({info?.source_station_code}) → {t('col_destination', 'Destination')}: <strong className="text-slate-800">{tStation(info?.destination_station)}</strong> ({info?.destination_station_code})
          </p>
        </div>

        {/* Action Controls */}
        <div className="flex flex-wrap items-center gap-2">
          <ShareDossier
            trainNumber={info?.train_id || ''}
            trainName={tTrain(info?.train_name || '')}
            origin={tStation(info?.source_station || '')}
            destination={tStation(info?.destination_station || '')}
            destinationEta={eta?.destination_eta || ''}
            currentDelay={delay}
            confidence={eta?.confidence || 0.85}
            platform={platform}
            latitude={state?.latitude}
            longitude={state?.longitude}
            speed={state?.current_speed}
            heading={state?.heading}
            headingCardinal={state?.heading_cardinal}
            nextStation={tStation(eta?.next_station || state?.next_station_name || '')}
            distanceToNextKm={state?.distance_to_next_km}
            routeSection={state?.route_section}
          />
          <AnnouncementAudio
            trainNumber={info?.train_id || ''}
            trainName={tTrain(info?.train_name || '')}
            destination={tStation(info?.destination_station || '')}
            eta={eta?.destination_eta || ''}
            delayMinutes={delay}
            platform={platform}
          />
          <Link
            to={`/train/${trainId}/predictions`}
            className="px-3.5 py-2 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-xl text-xs font-bold text-blue-900 transition-all flex items-center gap-1.5 shadow-xs"
          >
            <BarChart3 className="w-4 h-4 text-[#1677FF]" />
            {t('delay_analytics')}
          </Link>
          {(role === 'SECTION_CONTROLLER' || role === 'ADMIN') && (
            <button
              type="button"
              onClick={() => setSimOpen(!simOpen)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 shadow-xs ${
                simOpen
                  ? 'bg-amber-400 text-slate-950 shadow-sm'
                  : 'bg-[#1677FF] hover:bg-blue-800 text-white'
              }`}
            >
              <Settings2 className="w-4 h-4" />
              {simOpen ? t('close_simulator') : t('dynamic_simulator')}
            </button>
          )}
        </div>
      </div>

      {/* Real-Time GPS Train Telemetry Dossier */}
      <GPSLiveTrackerCard
        trainId={info?.train_id || ''}
        trainName={tTrain(info?.train_name)}
        latitude={state?.latitude}
        longitude={state?.longitude}
        speed={state?.current_speed}
        heading={state?.heading}
        headingCardinal={state?.heading_cardinal}
        headingDisplay={state?.heading_display}
        timestamp={state?.timestamp || state?.last_updated}
        currentLocation={tStation(state?.current_location || state?.current_station_name)}
        previousLocation={tStation(state?.previous_location || state?.previous_station_name)}
        nextStation={tStation(nextStop?.station_name || eta?.next_station || state?.next_station_name)}
        nextStationCode={nextStop?.station_code || eta?.next_station_code}
        nextStationPlatform={nextStop?.platform}
        distanceToNextKm={state?.distance_to_next_km}
        estimatedArrival={formatTime12h(nextStop?.predicted_arrival || eta?.next_station_eta)}
        currentDelay={delay}
        routeSection={state?.route_section}
        dataSource={state?.data_source}
        gpsAccuracyMeters={state?.gps_accuracy_meters}
        satellitesConnected={state?.satellites_connected}
      />

      {/* Schematic Linear Track Block Progression */}
      <TrackDiagram stations={stationEtas} currentSpeed={state?.current_speed || 0} />

      {/* Dynamic Simulation Control Drawer */}
      {simOpen && (
        <div className="bg-white rounded-2xl p-5 sm:p-6 border-2 border-amber-300 shadow-xl shadow-amber-950/5 space-y-5">
          <div className="flex items-center justify-between">
            <h3 className="font-display font-bold text-base text-slate-900 flex items-center gap-2">
              <Settings2 className="w-5 h-5 text-amber-600" />
              {t('dynamic_control_title')}
            </h3>
            <span className="text-xs font-bold text-amber-800 bg-amber-100 px-2.5 py-1 rounded-full border border-amber-200">
              {t('ops_testing_mode')}
            </span>
          </div>

          {/* Quick Scenario Presets */}
          <SimulationPresets onApplyPreset={handleApplySimulation} disabled={simUpdating} />

          {/* Manual Sliders */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 pt-4 border-t border-blue-100">
            <div>
              <div className="flex justify-between text-xs mb-1 font-bold">
                <span className="text-slate-700">{t('stat_speed', 'Speed')}</span>
                <span className="font-mono text-[#1677FF]">{simSpeed} km/h</span>
              </div>
              <input
                type="range"
                min="0"
                max="160"
                value={simSpeed}
                onChange={(e) => setSimSpeed(Number(e.target.value))}
                className="w-full h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-[#1677FF]"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1 font-bold">
                <span className="text-slate-700">{t('current_delay', 'Current Delay')}</span>
                <span className="font-mono text-amber-800">+{simDelay}m</span>
              </div>
              <input
                type="range"
                min="0"
                max="180"
                value={simDelay}
                onChange={(e) => setSimDelay(Number(e.target.value))}
                className="w-full h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-amber-500"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1 font-bold">
                <span className="text-slate-700">{t('trains_ahead', 'Trains Ahead')}</span>
                <span className="font-mono text-purple-600">{simTrainsAhead}</span>
              </div>
              <input
                type="range"
                min="0"
                max="5"
                value={simTrainsAhead}
                onChange={(e) => setSimTrainsAhead(Number(e.target.value))}
                className="w-full h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-purple-600"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">{t('col_signal', 'Signal Aspect')}</label>
              <select
                value={simSignal}
                onChange={(e) => setSimSignal(e.target.value)}
                className="w-full bg-white border border-blue-200 rounded-xl px-2.5 py-1.5 text-xs text-slate-900 font-bold"
              >
                <option value="GREEN">🟢 Green (Line Speed)</option>
                <option value="DOUBLE_YELLOW">🟡🟡 Double Yellow (Attention)</option>
                <option value="YELLOW">🟡 Yellow (Caution)</option>
                <option value="RED">🔴 Red (Stop Hold)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">{t('col_congestion', 'Congestion Level')}</label>
              <select
                value={simCongestion}
                onChange={(e) => setSimCongestion(e.target.value)}
                className="w-full bg-white border border-blue-200 rounded-xl px-2.5 py-1.5 text-xs text-slate-900 font-bold"
              >
                <option value="LOW">Low (Clear Blocks)</option>
                <option value="MODERATE">Moderate (Follow Headway)</option>
                <option value="HIGH">High (Overtake Waiting)</option>
                <option value="SEVERE">Severe (Section Bottleneck)</option>
              </select>
            </div>
          </div>

          {platformSyncCountdown !== null && (
            <div className="bg-amber-50 border border-amber-300 p-3 rounded-xl flex items-center justify-between text-xs text-amber-800">
              <span className="flex items-center gap-2 font-medium">
                <RefreshCw className="w-4 h-4 animate-spin text-amber-600" />
                <span>Platform re-allocation to <strong>{platform}</strong> registered. Live station boards synchronizing...</span>
              </span>
              <span className="font-mono font-bold bg-amber-200 text-amber-900 px-2 py-0.5 rounded">
                Syncs in {platformSyncCountdown}s
              </span>
            </div>
          )}

          <button
            type="button"
            disabled={simUpdating}
            onClick={() => handleApplySimulation()}
            className="w-full py-2.5 bg-[#1677FF] hover:bg-blue-800 text-white font-bold rounded-xl text-xs transition-all shadow flex items-center justify-center gap-2"
          >
            {simUpdating ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
            {t('apply_changes_reforecast')}
          </button>
        </div>
      )}

      {/* Destination ETA & Confidence Master Card */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="md:col-span-2 bg-white rounded-2xl border border-blue-100 p-5 sm:p-6 shadow-xl shadow-blue-950/5 flex flex-col justify-between">
          <div className="flex items-center justify-between mb-4">
            <span className="text-xs font-bold text-blue-700 uppercase tracking-wider flex items-center gap-1.5">
              <Zap className="w-4 h-4" /> {t('destination_eta')}
            </span>
            <div className="flex items-center gap-2">
              <span className="font-mono font-bold text-xs text-slate-900 bg-amber-100 border border-amber-300 px-2 py-0.5 rounded-lg shadow-xs">
                {t('platform', 'PF')} {platform}
              </span>
              <span className="text-xs text-slate-600 hidden sm:inline">
                {t('destination_station', 'Target')}: <strong className="text-slate-900 font-bold">{tStation(eta?.destination)}</strong>
              </span>
            </div>
          </div>

          <div className="my-2">
            <div className="font-mono font-extrabold text-4xl sm:text-5xl md:text-6xl text-slate-900 tracking-tight">
              {formatTime12h(eta?.destination_eta)}
            </div>
            {eta?.eta_range && (
              <div className="mt-2 text-xs text-slate-600 flex items-center gap-2 flex-wrap">
                <span className="text-slate-500 uppercase font-bold text-[11px]">{t('forecast_range')}:</span>
                <span className="font-mono font-bold text-blue-800 bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                  {formatTime12h(eta.eta_range.early)} — {formatTime12h(eta.eta_range.late)}
                </span>
              </div>
            )}
          </div>

          <div className="pt-4 border-t border-blue-50 flex flex-wrap items-center justify-between text-xs gap-2">
            <div>
              <span className="text-slate-500">{t('next_stop', 'Next Stop')}: </span>
              <strong className="text-slate-900 font-bold">{tStation(eta?.next_station)}</strong>
              <span className="font-mono text-blue-700 font-bold ml-2">{t('stat_eta', 'ETA')} {formatTime12h(eta?.next_station_eta)}</span>
            </div>
            <div className="text-slate-600">
              {t('expected_delay', 'Expected Delay')}:{' '}
              <strong className={eta?.expected_destination_delay_minutes > 5 ? 'text-amber-600 font-bold' : 'text-emerald-700 font-bold'}>
                {formatDelay(eta?.expected_destination_delay_minutes, { prefixPlus: true, onTimeText: '0 min (On Time)' })}
              </strong>
            </div>
          </div>
        </div>

        {/* Confidence Gauge */}
        <div className="bg-white rounded-2xl border border-blue-100 p-5 sm:p-6 shadow-xl shadow-blue-950/5 flex flex-col items-center justify-between text-center">
          <span className="text-xs font-bold text-slate-600 uppercase tracking-wider">
            {t('prediction_confidence_title')}
          </span>
          <div className="relative w-28 h-28 sm:w-32 sm:h-32 my-2 flex items-center justify-center">
            <svg className="w-full h-full transform -rotate-90" viewBox="0 0 36 36">
              <circle cx="18" cy="18" r="15.915" fill="none" stroke="#e2e8f0" strokeWidth="3" />
              <circle
                cx="18"
                cy="18"
                r="15.915"
                fill="none"
                stroke="#1677FF"
                strokeWidth="3"
                strokeDasharray={`${(eta?.confidence || 0) * 100}, 100`}
                strokeLinecap="round"
                className="transition-all duration-700 ease-out"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="font-display font-extrabold text-2xl sm:text-3xl text-slate-900">
                {Math.round((eta?.confidence || 0) * 100)}%
              </span>
            </div>
          </div>
          <p className="text-[11px] text-slate-500 leading-tight">
            {(eta?.confidence || 0) > 0.8
              ? t('high_confidence_note')
              : t('low_confidence_note')}
          </p>
        </div>
      </div>

      {/* Telemetry Widgets Grid (Map, Speedometer, Signal, Weather) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 bg-white rounded-2xl border border-blue-100 p-4 sm:p-5 shadow-xl shadow-blue-950/5">
          <div className="flex items-center justify-between mb-3">
            <span className="font-display font-bold text-sm text-slate-900 flex items-center gap-1.5">
              <Navigation className="w-4 h-4 text-[#1677FF]" /> {t('train_geolocation_title')}
            </span>
            <span className="text-xs text-slate-500 font-mono hidden sm:inline">
              GPS: {currentPin.latitude.toFixed(3)}°N, {currentPin.longitude.toFixed(3)}°E
            </span>
          </div>
          <NetworkMap
            trains={[currentPin]}
            selectedTrainId={info.train_id}
            routeCoords={routeCoordinates}
            stations={routeStations}
          />
        </div>

        <div className="space-y-4">
          <Speedometer
            speed={state?.current_speed || 0}
            maxSpeed={info?.train_type === 'Rajdhani' || info?.train_type === 'Shatabdi' || info?.train_type === 'Vande Bharat' ? 160 : 130}
            speedLimit={state?.operational_state?.speed_restriction_kmph || 130}
            trainType={info?.train_type}
            signalAspect={eta?.signal_state?.signal_aspect}
            isAtStation={state?.is_at_station}
          />
          <SignalPost
            aspect={eta?.signal_state?.signal_aspect || 'GREEN'}
            description={eta?.signal_state?.signal_description || 'Proceed at line speed'}
            waitingMinutes={eta?.signal_state?.waiting_time_minutes || 0}
            speedFactor={eta?.signal_state?.speed_factor || 1.0}
          />
          <WeatherRadar weather={eta?.weather_data} />
        </div>
      </div>

      {/* Interactive What-If Scenario Sandbox */}
      <WhatIfSimulator trainId={info.train_id} />

      {/* Sectional Speed & Velocity Compliance Profile */}
      <SpeedProfileChart stations={stationEtas} currentSpeed={state?.current_speed || 0} />

      {/* Station Schedule & Real-Time Dynamic Timeline */}
      <div className="bg-white rounded-2xl border border-blue-100 p-5 sm:p-6 shadow-xl shadow-blue-950/5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-blue-100/70 pb-4 mb-4">
          <div>
            <h3 className="font-display font-bold text-base sm:text-lg text-slate-900 flex items-center gap-2">
              <Clock className="w-5 h-5 text-[#1677FF]" />
              {t('dynamic_schedule_progression')}
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Live intermediate station progress, platform assignments, dynamic delay forecasts & timetable sync
            </p>
          </div>
          <span className="text-xs font-mono font-bold text-blue-800 bg-blue-50 border border-blue-200 px-3 py-1 rounded-xl self-start sm:self-auto">
            {stationEtas.filter((s: any) => s.is_completed).length} / {stationEtas.length} Halts Completed
          </span>
        </div>

        <div className="space-y-0">
          {stationEtas.map((s: any, idx: number) => {
            const isCompleted = s.is_completed;
            const isCurrent = s.is_current;
            const isDelayed = s.expected_delay_minutes > 5;

            return (
              <div key={idx} className="flex items-start gap-3 sm:gap-4 relative">
                {idx < stationEtas.length - 1 && (
                  <div
                    className={`absolute left-[11px] top-6 w-0.5 h-full ${
                      isCompleted ? 'bg-emerald-500' : isCurrent ? 'bg-[#1677FF]' : 'bg-slate-200'
                    }`}
                  />
                )}

                <div className="relative z-10 mt-1 flex-shrink-0">
                  {isCompleted ? (
                    <CheckCircle2 className="w-5 h-5 sm:w-6 sm:h-6 text-emerald-600 bg-white rounded-full" />
                  ) : isCurrent ? (
                    <div className="w-5 h-5 sm:w-6 sm:h-6 rounded-full bg-[#1677FF] border-2 border-white animate-pulse shadow-md" />
                  ) : (
                    <Circle className="w-5 h-5 sm:w-6 sm:h-6 text-slate-300 bg-white" />
                  )}
                </div>

                <div
                  className={`flex-1 pb-6 ${
                    isCurrent ? 'bg-blue-50/60 -mx-2 sm:-mx-3 px-2 sm:px-3 py-2 rounded-xl border border-blue-200' : ''
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-bold text-xs sm:text-sm text-slate-900">{tStation(s.station_name)}</span>
                        <span className="font-mono text-xs text-blue-800 bg-blue-100 px-1.5 py-0.5 rounded font-bold">
                          {s.station_code}
                        </span>
                        <span className={`text-[11px] font-bold px-2 py-0.5 rounded-md border font-mono ${
                          s.platform
                            ? 'bg-slate-100 text-slate-800 border-slate-300'
                            : 'bg-slate-50 text-slate-400 border-slate-200'
                        }`}>
                          {s.platform ? `Platform ${s.platform}` : 'Platform —'}
                        </span>
                        {isCurrent && (
                          <span className="badge-neon badge-on-time text-[9px] py-0 px-1.5 font-bold">{t('current_section')}</span>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-500 mt-1 flex items-center gap-2 flex-wrap">
                        <span>{t('col_sched', 'Sched')}: {formatTime12h(s.scheduled_arrival)}</span>
                        {s.scheduled_departure && s.scheduled_departure !== s.scheduled_arrival && (
                          <span>• Dep: {formatTime12h(s.scheduled_departure)}</span>
                        )}
                        {s.halt_minutes ? (
                          <span>• Halt: {s.halt_minutes}m</span>
                        ) : null}
                      </div>
                    </div>

                    <div className="text-left sm:text-right flex items-center justify-between sm:justify-end gap-3 sm:gap-4 mt-1 sm:mt-0">
                      <div>
                        <span className="text-[11px] text-slate-500 mr-2">{t('col_sched', 'Sched')}: {formatTime12h(s.scheduled_arrival)}</span>
                        <span className="font-mono font-bold text-xs sm:text-sm text-slate-900">
                          {t('stat_eta', 'ETA')} {formatTime12h(s.predicted_arrival)}
                        </span>
                      </div>
                      {!isCompleted && s.expected_delay_minutes !== 0 && (
                        <span
                          className={`font-mono text-xs font-bold ${
                            isDelayed ? 'text-amber-600' : 'text-emerald-700'
                          }`}
                        >
                          {formatDelayCompact(s.expected_delay_minutes, true, '0m')}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
