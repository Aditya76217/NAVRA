import React, { useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  Train, Clock, MapPin, CheckCircle2, Circle, AlertTriangle,
  Sparkles, Star, Share2, Volume2, CloudSun, Compass, ShieldCheck,
  ChevronRight, ArrowRight, Eye, Navigation, Bell
} from 'lucide-react';
import NetworkMap from './NetworkMap';
import AnnouncementAudio from './AnnouncementAudio';
import ShareDossier from './ShareDossier';
import { formatDelay, formatDelayCompact, formatTime12h } from '../utils/formatters';
import { addMinutesToClockTime, getStationPlatform, formatPlatformDisplay } from '../services/supabaseDataService';
import { useLanguage } from '../context/LanguageContext';

interface PassengerTrainViewProps {
  trainData: any;
  isWatchlisted: boolean;
  onToggleWatchlist: () => void;
}

export default function PassengerTrainView({
  trainData,
  isWatchlisted,
  onToggleWatchlist,
}: PassengerTrainViewProps) {
  const mapSectionRef = useRef<HTMLDivElement>(null);
  const { t, tTrain, tStation, tStatus } = useLanguage();

  const info = trainData?.info || {};
  const state = trainData?.state || {};
  const eta = trainData?.eta || trainData?.prediction || {};
  const schedule = trainData?.schedule || [];
  const weather_summary = trainData?.weather_summary;
  const humanized_location = trainData?.humanized_location;

  const currentDelay = state?.current_delay_minutes ?? 0;
  const destDelay = eta?.expected_destination_delay_minutes ?? currentDelay;
  const isDelayed = currentDelay > 5;
  const isSevere = currentDelay > 30;

  // Station ETAs with dynamic schedule fallback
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
        predicted_arrival: s.is_completed ? schedArr : addMinutesToClockTime(schedArr, currentDelay),
        predicted_departure: s.is_completed ? schedDep : addMinutesToClockTime(schedDep, currentDelay),
        actual_arrival: s.is_completed ? schedArr : null,
        actual_departure: s.is_completed ? schedDep : null,
        expected_delay_minutes: s.is_completed ? 0 : currentDelay,
        predicted_dwell_minutes: s.halt_minutes || 2,
        is_completed: s.is_completed ?? (idx === 0),
        is_current: s.is_current ?? (idx === 1),
        confidence: 0.95,
      };
    });
  }

  // Ensure all stops have canonical platform and schedule timing resolved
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

  const activePlatformCode = currentStop?.platform || nextStop?.platform || stationEtas[0]?.platform || null;
  const passengerPlatform = activePlatformCode ? `PF-${activePlatformCode}` : '';

  // Determine current humanized location string
  const displayLocation =
    humanized_location ||
    state?.current_location_text ||
    (state?.is_at_station
      ? `At ${state?.current_location || state?.current_station_name || 'Station'}`
      : `Near ${state?.current_location || state?.current_station_name || 'Next Station'}`);

  // Route map coordinates for passenger map
  const routeCoordinates =
    schedule
      ?.filter((s: any) => s.latitude && s.longitude)
      .map((s: any) => [s.latitude, s.longitude] as [number, number]) || [];

  const routeStations =
    schedule?.map((s: any) => ({
      name: s.station_name,
      code: s.station_code,
      lat: s.latitude || 25.0,
      lon: s.longitude || 80.0,
      eta: stationEtas.find((e: any) => e.station_code === s.station_code)?.predicted_arrival,
    })) || [];

  // Approximate current train pin for passenger map
  const passengerTrainPin = {
    train_id: info?.train_id || '',
    train_name: info?.train_name || '',
    latitude: state?.latitude || (routeCoordinates[0] ? routeCoordinates[0][0] : 28.61),
    longitude: state?.longitude || (routeCoordinates[0] ? routeCoordinates[0][1] : 77.20),
    speed: state?.current_speed || 0,
    delay: currentDelay,
    status: isSevere ? 'SEVERELY_DELAYED' : isDelayed ? 'DELAYED' : 'ON_TIME',
    current_location: displayLocation,
    next_station: eta?.next_station || state?.next_station_name,
    distance_to_next_km: state?.distance_to_next_km,
    destination_eta: eta?.destination_eta,
    destination_station: info?.destination_station,
  };

  const scrollToMap = () => {
    if (mapSectionRef.current) {
      mapSectionRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  };

  // Weather formatting
  const weather = weather_summary || {
    temperature_c: 29,
    condition: 'Normal',
    visibility_km: 10,
    alert: null,
  };

  return (
    <div className="space-y-5 text-slate-900">
      {/* 1. Passenger Journey Summary Header */}
      <div className="bg-white p-5 sm:p-6 rounded-2xl border border-blue-100 shadow-xl shadow-blue-950/5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1.5 text-xs text-slate-500">
              <Link to="/" className="hover:text-[#1677FF] font-semibold">
                {t('home')}
              </Link>
              <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
              <span className="text-[#1677FF] font-mono font-bold">{t('train_no_prefix')} #{info?.train_id}</span>
            </div>

            <div className="flex items-center gap-3 flex-wrap">
              <h1 className="font-display font-extrabold text-2xl sm:text-3xl text-slate-900 tracking-tight">
                {tTrain(info?.train_name)}
              </h1>
              <span className="font-mono text-sm font-black text-[#1677FF] bg-blue-50 border border-blue-200 px-2.5 py-0.5 rounded-xl">
                #{info?.train_id}
              </span>

              {/* Wishlist Toggle Button */}
              <button
                type="button"
                onClick={onToggleWatchlist}
                className={`p-2 rounded-xl border transition-all flex items-center gap-1.5 text-xs font-bold ${
                  isWatchlisted
                    ? 'bg-amber-50 border-amber-300 text-amber-600 shadow-xs'
                    : 'bg-white border-blue-200 text-slate-400 hover:text-amber-500 hover:border-amber-300'
                }`}
                title={isWatchlisted ? t('saved_in_journeys') : t('save_journey_title')}
              >
                <Star className={`w-4 h-4 ${isWatchlisted ? 'fill-amber-500 text-amber-500' : ''}`} />
                <span>{isWatchlisted ? t('saved_journey') : t('save_journey')}</span>
              </button>
            </div>

            <div className="flex items-center gap-2 mt-2 text-sm text-slate-700 font-medium flex-wrap">
              <span className="font-bold text-slate-900">{tStation(info?.source_station)}</span>
              <span className="text-slate-400">({info?.source_station_code})</span>
              <ArrowRight className="w-4 h-4 text-[#1677FF]" />
              <span className="font-bold text-slate-900">{tStation(info?.destination_station)}</span>
              <span className="text-slate-400">({info?.destination_station_code})</span>
            </div>
          </div>

          {/* Passenger Actions: Share & Audio Announcement */}
          <div className="flex flex-wrap items-center gap-2">
            <ShareDossier
              trainNumber={info?.train_id || ''}
              trainName={tTrain(info?.train_name || '')}
              origin={tStation(info?.source_station || '')}
              destination={tStation(info?.destination_station || '')}
              destinationEta={formatTime12h(eta?.destination_eta) || ''}
              currentDelay={currentDelay}
              confidence={eta?.confidence || 0.85}
              platform={passengerPlatform}
              nextStation={tStation(nextStop?.station_name || eta?.next_station || state?.next_station_name || '')}
              distanceToNextKm={state?.distance_to_next_km}
            />
            <AnnouncementAudio
              trainNumber={info?.train_id || ''}
              trainName={tTrain(info?.train_name || '')}
              destination={tStation(info?.destination_station || '')}
              eta={eta?.destination_eta || ''}
              delayMinutes={currentDelay}
              platform={passengerPlatform}
            />
          </div>
        </div>

        {/* Core Status Highlights Bar */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-5 mt-5 border-t border-blue-50">
          <div className="bg-slate-50/80 p-3.5 rounded-xl border border-slate-200/80">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
              {t('running_status')}
            </span>
            <div className="flex items-center gap-2 mt-1">
              <span
                className={`w-2.5 h-2.5 rounded-full ${
                  state?.is_at_station
                    ? 'bg-blue-500'
                    : isSevere
                    ? 'bg-rose-500'
                    : isDelayed
                    ? 'bg-amber-500'
                    : 'bg-emerald-500'
                } animate-pulse`}
              />
              <span className="font-bold text-sm text-slate-900">
                {state?.is_at_station ? t('halted_at_station') : t('running_smoothly')}
              </span>
            </div>
          </div>

          <div className="bg-slate-50/80 p-3.5 rounded-xl border border-slate-200/80">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
              {t('current_delay')}
            </span>
            <div className="mt-1">
              <span
                className={`font-mono font-black text-base ${
                  isSevere ? 'text-rose-600' : isDelayed ? 'text-amber-600' : 'text-emerald-700'
                }`}
              >
                {formatDelay(currentDelay, { prefixPlus: true, onTimeText: t('on_time') })}
              </span>
            </div>
          </div>

          <div className="bg-slate-50/80 p-3.5 rounded-xl border border-slate-200/80">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
              {t('next_stop')}
            </span>
            <div className="mt-1 font-bold text-sm text-slate-900 truncate flex items-center gap-1.5 flex-wrap">
              <span>{tStation(nextStop?.station_name || eta?.next_station || state?.next_station_name || t('approaching'))}</span>
              {nextStop?.station_code && (
                <span className="font-mono text-[11px] text-blue-700 font-bold bg-blue-50 px-1 py-0.2 rounded border border-blue-200">
                  {nextStop.station_code}
                </span>
              )}
            </div>
            <div className="flex items-center gap-2 mt-1 flex-wrap">
              <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md border font-mono ${
                nextStop?.platform
                  ? 'bg-blue-100/90 text-blue-900 border-blue-300'
                  : 'bg-slate-100 text-slate-500 border-slate-200'
              }`}>
                {nextStop?.platform ? `Platform ${nextStop.platform}` : 'Platform —'}
              </span>
              {(nextStop?.predicted_arrival || eta?.next_station_eta) && (
                <span className="text-[11px] text-blue-800 font-mono font-bold">
                  ETA {formatTime12h(nextStop?.predicted_arrival || eta?.next_station_eta)}
                </span>
              )}
              {((nextStop?.expected_delay_minutes ?? currentDelay) > 0) && (
                <span className="text-[10px] font-mono text-amber-600 font-bold">
                  +{nextStop?.expected_delay_minutes ?? currentDelay}m
                </span>
              )}
            </div>
          </div>

          <div className="bg-slate-50/80 p-3.5 rounded-xl border border-slate-200/80">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
              {t('destination_eta_heading')}
            </span>
            <div className="mt-1 font-mono font-black text-base text-slate-900">
              {formatTime12h(eta?.destination_eta)}
            </div>
            {destDelay > 0 && (
              <span className="text-[11px] font-mono text-amber-600 font-bold block">
                +{destDelay} {t('min_delay')}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* 2. Passenger Location Card (Humanized, No Raw Telemetry) */}
      <div className="bg-gradient-to-r from-blue-50/90 via-white to-blue-50/50 p-5 rounded-2xl border border-blue-200/80 shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <div
            style={{ backgroundColor: '#1677FF' }}
            className="w-12 h-12 rounded-2xl text-white flex items-center justify-center shrink-0 shadow-md shadow-blue-500/25 mt-0.5"
          >
            <Train className="w-6 h-6 text-white" />
          </div>
          <div>
            <span className="text-[11px] font-bold text-blue-800 uppercase tracking-wider flex items-center gap-1.5">
              <Navigation className="w-3.5 h-3.5 text-[#1677FF]" /> {t('current_location')}
            </span>
            <h3 className="font-display font-bold text-base sm:text-lg text-slate-900 mt-0.5">
              {tStation(displayLocation)}
            </h3>
            <p className="text-xs text-slate-600 mt-0.5">
              {state?.distance_to_next_km
                ? t('approx_km_to_next').replace('{km}', Math.round(state.distance_to_next_km).toString())
                : t('gps_active')}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={scrollToMap}
          style={{ backgroundColor: '#1677FF', color: '#ffffff' }}
          className="px-4 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 shadow-sm hover:opacity-90 shrink-0"
        >
          <MapPin className="w-4 h-4 text-white" />
          {t('view_on_map')}
        </button>
      </div>

      {/* 3. Delay Prediction & Route Weather Row */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Simple AI Delay Prediction Card */}
        <div className="bg-white rounded-2xl border border-blue-100 p-5 shadow-xl shadow-blue-950/5 flex flex-col justify-between">
          <div>
            <span className="text-xs font-bold text-[#1677FF] uppercase tracking-wider flex items-center gap-1.5">
              <Sparkles className="w-4 h-4" /> {t('forecast_heading')}
            </span>
            <div className="mt-3 flex items-baseline justify-between">
              <div>
                <span className="text-xs text-slate-500 block">{t('expected_arrival_at')} {tStation(info?.destination_station)}:</span>
                <span className="font-mono font-black text-3xl sm:text-4xl text-slate-900">
                  {formatTime12h(eta?.destination_eta)}
                </span>
              </div>
              <div className="text-right">
                <span className="text-xs text-slate-500 block">{t('forecast_confidence')}</span>
                <span className="font-mono font-bold text-lg text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-xl inline-block mt-0.5">
                  {Math.round((eta?.confidence || 0.85) * 100)}%
                </span>
              </div>
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-blue-50 text-xs text-slate-500 flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-blue-600 shrink-0" />
            <span>{t('prediction_disclaimer')}</span>
          </div>
        </div>

        {/* Simplified Passenger Route Weather Card */}
        <div className="bg-white rounded-2xl border border-blue-100 p-5 shadow-xl shadow-blue-950/5 flex flex-col justify-between">
          <div>
            <span className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
              <CloudSun className="w-4 h-4 text-amber-500" /> {t('weather_route')}
            </span>
            <div className="mt-3 flex items-center justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-3xl">🌤️</span>
                  <span className="font-display font-extrabold text-2xl text-slate-900">
                    {weather.temperature_c}°C
                  </span>
                </div>
                <p className="text-xs text-slate-600 mt-1">
                  {t('weather_conditions')} <strong className="text-slate-800">{tStatus(weather.condition)}</strong> • {t('visibility')} {weather.visibility_km} km
                </p>
              </div>

              <div className="text-right">
                <span className="text-xs px-2.5 py-1 rounded-full font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                  {t('normal_weather')}
                </span>
              </div>
            </div>
          </div>

          {weather.alert ? (
            <div className="mt-3 p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-800 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
              <span>{weather.alert}</span>
            </div>
          ) : (
            <div className="mt-4 pt-3 border-t border-blue-50 text-xs text-slate-500">
              {t('visibility_clear')}
            </div>
          )}
        </div>
      </div>

      {/* 4. Station-by-Station Dynamic Schedule & Forecast Progression */}
      <div className="bg-white rounded-2xl border border-blue-100 p-5 sm:p-6 shadow-xl shadow-blue-950/5 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-blue-100/70 pb-4">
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

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Passenger Journey Timeline */}
          <div>
            <h4 className="font-display font-bold text-xs uppercase tracking-wider text-slate-500 mb-3 flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-[#1677FF]" /> {t('progress_timeline')}
            </h4>

            <div className="space-y-0">
              {stationEtas.map((s: any, idx: number) => {
                const isCompleted = s.is_completed;
                const isCurrent = s.is_current;

                return (
                  <div key={idx} className="flex items-start gap-3.5 relative">
                    {idx < stationEtas.length - 1 && (
                      <div
                        className={`absolute left-[11px] top-6 w-0.5 h-full ${
                          isCompleted ? 'bg-emerald-500' : isCurrent ? 'bg-[#1677FF]' : 'bg-slate-200'
                        }`}
                      />
                    )}

                    <div className="relative z-10 mt-1 shrink-0">
                      {isCompleted ? (
                        <CheckCircle2 className="w-5 h-5 text-emerald-600 bg-white rounded-full" />
                      ) : isCurrent ? (
                        <div
                          style={{ backgroundColor: '#1677FF' }}
                          className="w-5 h-5 rounded-full border-2 border-white animate-pulse shadow-md"
                        />
                      ) : (
                        <Circle className="w-5 h-5 text-slate-300 bg-white" />
                      )}
                    </div>

                    <div
                      className={`flex-1 pb-5 ${
                        isCurrent
                          ? 'bg-blue-50/70 -mx-2.5 px-3 py-2.5 rounded-xl border border-blue-200'
                          : ''
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-bold text-sm text-slate-900">
                              {tStation(s.station_name)}
                            </span>
                            <span className="font-mono text-[11px] text-blue-700 bg-blue-100 px-1.5 py-0.2 rounded font-bold">
                              {s.station_code}
                            </span>
                            <span className={`text-[11px] font-bold px-2 py-0.5 rounded-md border font-mono ${
                              s.platform
                                ? 'bg-slate-100 text-slate-800 border-slate-300'
                                : 'bg-slate-50 text-slate-500 border-slate-200'
                            }`}>
                              {s.platform ? `Platform ${s.platform}` : 'Platform —'}
                            </span>
                            {isCurrent && (
                              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#1677FF] text-white animate-pulse">
                                {t('next_stop')}
                              </span>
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

                        <div className="text-right">
                          <div className="font-mono font-bold text-xs text-slate-900">
                            {isCompleted
                              ? t('departed')
                              : `ETA ${formatTime12h(s.predicted_arrival || s.scheduled_arrival)}`}
                          </div>
                          {!isCompleted && s.expected_delay_minutes > 0 && (
                            <span className="text-[10px] font-mono text-amber-600 font-bold block mt-0.5">
                              +{s.expected_delay_minutes} {t('min')}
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

          {/* Passenger Station-by-Station Table */}
          <div className="flex flex-col justify-between">
            <div>
              <h4 className="font-display font-bold text-xs uppercase tracking-wider text-slate-500 mb-3 flex items-center gap-1.5">
                <Train className="w-3.5 h-3.5 text-[#1677FF]" /> {t('station_timetable')}
              </h4>

              <div className="overflow-x-auto rounded-xl border border-slate-200/90">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase tracking-wider text-[11px]">
                      <th className="px-3 py-2.5">{t('station')}</th>
                      <th className="px-2.5 py-2.5 text-center">{t('col_platform', 'Platform')}</th>
                      <th className="px-2.5 py-2.5 text-center">{t('scheduled')}</th>
                      <th className="px-2.5 py-2.5 text-center">{t('expected')}</th>
                      <th className="px-2.5 py-2.5 text-center">{t('status')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-medium">
                    {stationEtas.map((st: any, idx: number) => {
                      const isPassed = st.is_completed;
                      const isCurrent = st.is_current;
                      const delayMins = st.expected_delay_minutes || 0;

                      return (
                        <tr
                          key={idx}
                          className={isCurrent ? 'bg-blue-50/60 font-bold' : 'hover:bg-slate-50/60'}
                        >
                          <td className="px-3 py-2.5">
                            <div className="font-bold text-slate-900">{tStation(st.station_name)}</div>
                            <div className="font-mono text-[10px] text-slate-500">{st.station_code}</div>
                          </td>
                          <td className="px-2.5 py-2.5 text-center">
                            <span className={`px-2 py-0.5 rounded-md font-mono text-[11px] font-bold border inline-block ${
                              st.platform
                                ? 'bg-slate-100 text-slate-800 border-slate-300'
                                : 'bg-slate-50 text-slate-400 border-slate-200'
                            }`}>
                              {st.platform ? `Platform ${st.platform}` : 'Platform —'}
                            </span>
                          </td>
                          <td className="px-2.5 py-2.5 text-center font-mono text-slate-600">
                            <div>{formatTime12h(st.scheduled_arrival)}</div>
                            {st.scheduled_departure && st.scheduled_departure !== st.scheduled_arrival && (
                              <div className="text-[10px] text-slate-400">Dep {formatTime12h(st.scheduled_departure)}</div>
                            )}
                          </td>
                          <td className="px-2.5 py-2.5 text-center font-mono font-bold text-slate-900">
                            {formatTime12h(st.predicted_arrival || st.scheduled_arrival)}
                          </td>
                          <td className="px-2.5 py-2.5 text-center">
                            {isPassed ? (
                              <span className="inline-flex items-center gap-1 text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full font-bold text-[10px]">
                                ✓ {t('departed')}
                              </span>
                            ) : isCurrent ? (
                              <span className="inline-flex items-center gap-1 text-blue-700 bg-blue-100 px-2 py-0.5 rounded-full font-bold text-[10px]">
                                🚆 {t('next_stop')}
                              </span>
                            ) : delayMins > 0 ? (
                              <span className="inline-flex items-center gap-1 text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full font-mono font-bold text-[10px]">
                                +{delayMins} {t('min')}
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-slate-600 bg-slate-100 px-2 py-0.5 rounded-full font-bold text-[10px]">
                                {t('on_time')}
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="mt-4 pt-3 border-t border-blue-50 text-[11px] text-slate-500">
              {t('platform_notice')}
            </div>
          </div>
        </div>
      </div>

      {/* 5. Passenger Live Route Map */}
      <div
        ref={mapSectionRef}
        className="bg-white rounded-2xl border border-blue-100 p-5 sm:p-6 shadow-xl shadow-blue-950/5"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-4 gap-2">
          <div>
            <h3 className="font-display font-bold text-base text-slate-900 flex items-center gap-2">
              <MapPin className="w-4 h-4 text-[#1677FF]" /> {t('live_journey_map')}
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              {t('live_journey_map_desc')}
            </p>
          </div>
          <span className="text-xs font-mono font-bold text-blue-800 bg-blue-50 border border-blue-200 px-3 py-1 rounded-xl self-start sm:self-auto">
            {tStation(displayLocation)}
          </span>
        </div>

        {/* Clean Passenger NetworkMap */}
        <NetworkMap
          trains={[passengerTrainPin]}
          selectedTrainId={info?.train_id}
          routeCoords={routeCoordinates}
          stations={routeStations}
        />
      </div>
    </div>
  );
}
