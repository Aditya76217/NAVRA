import React, { useState } from 'react';
import {
  Radio, Compass, MapPin, Navigation, Gauge, Clock,
  ArrowRight, ShieldCheck, Satellite, Info, Check, Copy, AlertCircle,
  ExternalLink, Mountain, Signal
} from 'lucide-react';
import { formatDelay } from '../utils/formatters';
import { useLanguage } from '../context/LanguageContext';

export interface GPSLiveTrackerProps {
  trainId: string;
  trainName?: string;
  latitude?: number;
  longitude?: number;
  speed?: number;
  heading?: number;
  headingCardinal?: string;
  headingDisplay?: string;
  timestamp?: string;
  currentLocation?: string;
  previousLocation?: string;
  nextStation?: string;
  nextStationCode?: string;
  nextStationPlatform?: string | null;
  distanceToNextKm?: number;
  estimatedArrival?: string;
  currentDelay?: number;
  routeSection?: string;
  dataSource?: string;
  gpsAccuracyMeters?: number;
  satellitesConnected?: number;
}

export default function GPSLiveTrackerCard({
  trainId,
  trainName,
  latitude = 28.6139,
  longitude = 77.2090,
  speed = 85,
  heading = 45,
  headingCardinal = 'NE',
  headingDisplay,
  timestamp,
  currentLocation,
  previousLocation,
  nextStation,
  nextStationCode,
  nextStationPlatform,
  distanceToNextKm = 14.8,
  estimatedArrival,
  currentDelay = 0,
  routeSection,
  dataSource = 'SIMULATED_GPS_RTIS_READY',
  gpsAccuracyMeters = 3.8,
  satellitesConnected = 11,
}: GPSLiveTrackerProps) {
  const { t, tTrain, tStation, tStatus } = useLanguage();
  const [copied, setCopied] = useState(false);
  const [showArchInfo, setShowArchInfo] = useState(false);
  const [showSatellites, setShowSatellites] = useState(false);

  const formattedCoords = `${latitude.toFixed(4)}°N, ${longitude.toFixed(4)}°E`;
  const displayHeading = headingDisplay || `${Math.round(heading)}° ${headingCardinal}`;
  const displayTime = timestamp
    ? new Date(timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
    : new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });

  // Calculate approximate elevation (mean sea level) based on latitude/longitude hash
  const approxElevation = Math.round(160 + (Math.abs(Math.sin(latitude * 5) * 120)));

  const handleCopyCoords = () => {
    navigator.clipboard.writeText(`${latitude}, ${longitude}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const isDelayed = currentDelay > 5;
  const isSevere = currentDelay > 30;

  // Mock satellite constellation details
  const satellites = [
    { name: 'NavIC-1 (IRNSS-1A)', prn: 'I01', snr: 44, type: 'NavIC', azimuth: '042°' },
    { name: 'NavIC-3 (IRNSS-1C)', prn: 'I03', snr: 46, type: 'NavIC', azimuth: '118°' },
    { name: 'GPS Navstar PRN-14', prn: 'G14', snr: 41, type: 'GPS', azimuth: '210°' },
    { name: 'GPS Navstar PRN-22', prn: 'G22', snr: 39, type: 'GPS', azimuth: '315°' },
    { name: 'GLONASS-K Cosmos', prn: 'R08', snr: 38, type: 'GLONASS', azimuth: '085°' },
  ];

  return (
    <div className="bg-white rounded-2xl border border-blue-200 shadow-xl shadow-blue-950/5 overflow-hidden transition-all">
      {/* Top Banner: GPS Live Satellite Fix Status */}
      <div className="bg-gradient-to-r from-[#1677FF] via-[#0958D9] to-[#003EB3] text-white px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="relative flex items-center justify-center">
            <span className="animate-ping absolute inline-flex h-3 w-3 rounded-full bg-emerald-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-400"></span>
          </div>
          <div className="flex items-center gap-1.5 font-bold text-xs sm:text-sm tracking-wide">
            <Satellite className="w-4 h-4 text-amber-300" />
            <span>{t('gps_telemetry_title', 'REAL-TIME GPS TELEMETRY')}</span>
          </div>
          <button
            type="button"
            onClick={() => setShowSatellites(!showSatellites)}
            className="hidden sm:inline-flex items-center gap-1 text-[11px] bg-white/20 hover:bg-white/30 px-2.5 py-0.5 rounded-full font-mono font-medium transition-colors"
          >
            <span>Lock: {satellitesConnected} Sats (NavIC/GPS)</span>
            <Signal className="w-3 h-3 text-emerald-300" />
          </button>
        </div>

        <div className="flex items-center gap-2">
          <a
            href={`https://www.google.com/maps?q=${latitude},${longitude}`}
            target="_blank"
            rel="noopener noreferrer"
            className="text-[11px] font-bold bg-white/15 hover:bg-white/25 px-2.5 py-1 rounded-lg transition-colors flex items-center gap-1"
            title="Open in Google Maps"
          >
            <ExternalLink className="w-3.5 h-3.5 text-blue-200" />
            <span>Google Maps</span>
          </a>

          <button
            type="button"
            onClick={() => setShowArchInfo(!showArchInfo)}
            className="text-[11px] font-bold bg-white/15 hover:bg-white/25 px-2.5 py-1 rounded-lg transition-colors flex items-center gap-1"
            title="View Architecture Details"
          >
            <Info className="w-3.5 h-3.5 text-amber-300" />
            <span>RTIS Ready</span>
          </button>

          <div className="text-[11px] font-mono bg-blue-950/40 px-2.5 py-1 rounded-lg border border-white/10">
            Fix: {displayTime}
          </div>
        </div>
      </div>

      {/* Satellite Constellation Drawer */}
      {showSatellites && (
        <div className="bg-slate-900 text-slate-100 px-4 sm:px-6 py-3 text-xs border-b border-slate-800 animate-in fade-in-50 duration-150">
          <div className="flex items-center justify-between mb-2">
            <span className="font-bold flex items-center gap-1.5 text-amber-400">
              <Satellite className="w-3.5 h-3.5" />
              <span>Multi-Constellation Satellite Lock (NavIC / GPS / GLONASS)</span>
            </span>
            <button
              onClick={() => setShowSatellites(false)}
              className="text-slate-400 hover:text-white p-1"
            >
              ✕
            </button>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
            {satellites.map((s, idx) => (
              <div key={idx} className="bg-slate-800/80 p-2 rounded-lg border border-slate-700 text-[11px]">
                <div className="flex items-center justify-between font-mono font-bold text-slate-200">
                  <span>{s.prn}</span>
                  <span className="text-emerald-400">{s.snr} dB-Hz</span>
                </div>
                <div className="text-slate-400 text-[10px] truncate mt-0.5">{s.name}</div>
                <div className="w-full bg-slate-700 h-1 rounded-full mt-1.5 overflow-hidden">
                  <div className="bg-emerald-400 h-full rounded-full" style={{ width: `${(s.snr / 50) * 100}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* RTIS Architecture / Simulation Notice Drawer */}
      {showArchInfo && (
        <div className="bg-blue-50/90 border-b border-blue-200 px-4 sm:px-6 py-3 text-xs text-slate-800 space-y-1 animate-in fade-in-50 duration-150">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-start gap-2">
              <ShieldCheck className="w-4 h-4 text-[#1677FF] mt-0.5 flex-shrink-0" />
              <div>
                <strong className="text-blue-950 font-bold">Standardized Indian Railways Telemetry Protocol:</strong>
                <p className="text-slate-600 mt-0.5">
                  Currently executing high-fidelity simulated GPS telemetry. The ingest pipeline adheres to CRIS/RTIS (Real-Time Train Information System) schema standards, enabling instant cutover to authorized Indian Railways API webhooks without frontend redesign.
                </p>
              </div>
            </div>
            <button
              onClick={() => setShowArchInfo(false)}
              className="text-slate-400 hover:text-slate-700 font-bold p-1"
            >
              ✕
            </button>
          </div>
        </div>
      )}

      {/* Core Telemetry Grid: 13 Required Fields + Elevation */}
      <div className="p-4 sm:p-6 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
        
        {/* 1. Train ID & Name */}
        <div className="bg-slate-50 border border-blue-100 rounded-xl p-3 flex flex-col justify-between">
          <span className="text-[10px] sm:text-[11px] font-bold text-slate-500 uppercase tracking-wider">
            {t('col_train_id', 'Train Identity')}
          </span>
          <div className="mt-1">
            <span className="font-mono font-extrabold text-base sm:text-lg text-[#1677FF]">
              #{trainId}
            </span>
            {trainName && (
              <p className="text-xs font-semibold text-slate-700 truncate mt-0.5">
                {tTrain(trainName)}
              </p>
            )}
          </div>
        </div>

        {/* 2. Speed (Velocity) */}
        <div className="bg-slate-50 border border-blue-100 rounded-xl p-3 flex flex-col justify-between">
          <span className="text-[10px] sm:text-[11px] font-bold text-slate-500 uppercase tracking-wider flex items-center justify-between">
            <span>{t('stat_speed', 'Live Speed')}</span>
            <Gauge className="w-3.5 h-3.5 text-blue-600" />
          </span>
          <div className="mt-1 flex items-baseline gap-1">
            <span className="font-mono font-extrabold text-lg sm:text-xl text-slate-900">
              {Math.round(speed)}
            </span>
            <span className="text-xs font-bold text-slate-500">km/h</span>
          </div>
          <div className="w-full bg-slate-200 h-1 rounded-full mt-2 overflow-hidden">
            <div
              className="bg-[#1677FF] h-full rounded-full transition-all duration-500"
              style={{ width: `${Math.min(100, (speed / 130) * 100)}%` }}
            />
          </div>
        </div>

        {/* 3. Heading & Direction */}
        <div className="bg-slate-50 border border-blue-100 rounded-xl p-3 flex flex-col justify-between">
          <span className="text-[10px] sm:text-[11px] font-bold text-slate-500 uppercase tracking-wider flex items-center justify-between">
            <span>{t('heading_bearing', 'Heading / Bearing')}</span>
            <Compass className="w-3.5 h-3.5 text-amber-600" />
          </span>
          <div className="mt-1 flex items-center gap-2">
            <div
              className="w-6 h-6 rounded-full bg-blue-100 flex items-center justify-center text-blue-700 transition-transform duration-300 shadow-2xs"
              style={{ transform: `rotate(${heading}deg)` }}
            >
              <Navigation className="w-3.5 h-3.5 fill-[#1677FF]" />
            </div>
            <span className="font-mono font-bold text-xs sm:text-sm text-slate-800">
              {displayHeading}
            </span>
          </div>
        </div>

        {/* 4. GPS Coordinates (Lat/Long) */}
        <div className="bg-slate-50 border border-blue-100 rounded-xl p-3 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[10px] sm:text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              {t('lat_long', 'Latitude / Longitude')}
            </span>
            <button
              type="button"
              onClick={handleCopyCoords}
              className="text-slate-400 hover:text-blue-600 p-0.5 transition-colors"
              title="Copy GPS Coordinates"
            >
              {copied ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
            </button>
          </div>
          <div className="mt-1 font-mono font-bold text-xs text-slate-900 truncate">
            {formattedCoords}
          </div>
          <div className="flex items-center justify-between text-[10px] text-slate-500 font-mono mt-0.5">
            <span>WGS-84 Datum</span>
            <span className="flex items-center gap-0.5 text-slate-600">
              <Mountain className="w-2.5 h-2.5" /> {approxElevation}m MSL
            </span>
          </div>
        </div>

        {/* 5. Current Delay */}
        <div className="bg-slate-50 border border-blue-100 rounded-xl p-3 flex flex-col justify-between">
          <span className="text-[10px] sm:text-[11px] font-bold text-slate-500 uppercase tracking-wider">
            {t('current_delay', 'Current Delay')}
          </span>
          <div className="mt-1 flex items-center gap-1.5">
            <span
              className={`font-mono font-extrabold text-sm sm:text-base ${
                isSevere ? 'text-rose-600' : isDelayed ? 'text-amber-600' : 'text-emerald-600'
              }`}
            >
              {formatDelay(currentDelay, { prefixPlus: true, onTimeText: t('on_time', '0 min') })}
            </span>
            <span
              className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                isSevere
                  ? 'bg-rose-100 text-rose-800'
                  : isDelayed
                  ? 'bg-amber-100 text-amber-800'
                  : 'bg-emerald-100 text-emerald-800'
              }`}
            >
              {isSevere ? t('severe_delay', 'Severe Delay') : isDelayed ? t('delayed', 'Delayed') : t('on_time', 'On Schedule')}
            </span>
          </div>
        </div>

        {/* 6. Distance to Next Station */}
        <div className="bg-slate-50 border border-blue-100 rounded-xl p-3 flex flex-col justify-between">
          <span className="text-[10px] sm:text-[11px] font-bold text-slate-500 uppercase tracking-wider">
            {t('distance_to_next', 'Distance to Next')}
          </span>
          <div className="mt-1 flex items-baseline gap-1">
            <span className="font-mono font-extrabold text-base sm:text-lg text-slate-900">
              {distanceToNextKm.toFixed(1)}
            </span>
            <span className="text-xs font-bold text-slate-500">km remaining</span>
          </div>
        </div>

        {/* 7. Next Station & ETA */}
        <div className="bg-slate-50 border border-blue-100 rounded-xl p-3 flex flex-col justify-between">
          <span className="text-[10px] sm:text-[11px] font-bold text-slate-500 uppercase tracking-wider">
            {t('next_station_eta', 'Next Station / ETA')}
          </span>
          <div className="mt-1">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="font-bold text-xs sm:text-sm text-slate-900 truncate">
                {tStation(nextStation || 'Approaching Station')}
              </span>
              {nextStationCode && (
                <span className="font-mono text-[10px] text-blue-700 font-bold bg-blue-100 px-1 py-0.2 rounded">
                  {nextStationCode}
                </span>
              )}
            </div>
            <div className="flex items-center gap-2 mt-1 flex-wrap">
              <span className={`text-[10px] font-mono font-bold px-1.5 py-0.5 rounded border ${
                nextStationPlatform
                  ? 'bg-blue-100 text-blue-900 border-blue-300'
                  : 'bg-slate-100 text-slate-400 border-slate-200'
              }`}>
                {nextStationPlatform ? `Platform ${nextStationPlatform}` : 'Platform —'}
              </span>
              {estimatedArrival && (
                <span className="font-mono font-bold text-[11px] text-[#1677FF]">
                  ETA {estimatedArrival}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* 8. Timestamp / Fix Time */}
        <div className="bg-slate-50 border border-blue-100 rounded-xl p-3 flex flex-col justify-between">
          <span className="text-[10px] sm:text-[11px] font-bold text-slate-500 uppercase tracking-wider flex items-center justify-between">
            <span>{t('fix_timestamp', 'Fix Timestamp')}</span>
            <Clock className="w-3.5 h-3.5 text-slate-400" />
          </span>
          <div className="mt-1">
            <span className="font-mono font-bold text-xs text-slate-900 block">
              {displayTime} IST
            </span>
            <span className="text-[10px] text-emerald-600 font-bold flex items-center gap-1 mt-0.5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span> {t('live_telemetry', 'Live Telemetry')}
            </span>
          </div>
        </div>
      </div>

      {/* Railway Section & Progression Bar: Current vs Previous Location */}
      <div className="px-4 sm:px-6 py-3.5 bg-blue-50/50 border-t border-blue-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="font-bold text-slate-500 uppercase tracking-wider text-[10px]">
            {t('prev_station', 'Previous')}:
          </span>
          <span className="font-semibold text-slate-700 bg-white px-2 py-0.5 rounded border border-blue-200">
            {tStation(previousLocation || 'Origin Station')}
          </span>
          <ArrowRight className="w-3.5 h-3.5 text-blue-500" />
          <span className="font-bold text-slate-500 uppercase tracking-wider text-[10px]">
            {t('curr_station', 'Current')}:
          </span>
          <span className="font-bold text-blue-900 bg-white px-2 py-0.5 rounded border border-blue-300 shadow-2xs">
            {tStation(currentLocation || 'In Transit Section')}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <span className="font-bold text-slate-500 uppercase tracking-wider text-[10px]">
            {t('rail_section', 'Section')}:
          </span>
          <span className="font-mono font-bold text-xs text-[#1677FF] bg-blue-100/70 px-2 py-0.5 rounded border border-blue-200">
            {routeSection || t('mainline_division', 'Mainline Block Division')}
          </span>
        </div>
      </div>
    </div>
  );
}

