import React, { useState, useEffect, useRef } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import {
  Building2, Train, Clock, ArrowRight, ArrowDownLeft, ArrowUpRight,
  Search, Loader2, Volume2, RefreshCw, MapPin, X, ChevronDown
} from 'lucide-react';
import AnnouncementAudio from '../components/AnnouncementAudio';
import { getStationTimetable, getStations } from '../services/api';
import { addMinutesToClockTime } from '../services/supabaseDataService';
import { formatDelay, formatTime12h } from '../utils/formatters';
import { useLanguage } from '../context/LanguageContext';

export default function StationBoard() {
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const trainBasePath = location.pathname.startsWith('/operations') ? '/operations/train' : '/train';
  const { t, tTrain, tStation, tStatus } = useLanguage();

  const queryStation = (searchParams.get('station') || searchParams.get('code') || '').trim().toUpperCase();
  const [stationCode, setStationCode] = useState<string>(queryStation || 'PRYJ');

  useEffect(() => {
    if (queryStation && queryStation !== stationCode) {
      setStationCode(queryStation);
    }
  }, [queryStation]);

  const [timetable, setTimetable] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState<string>('');
  const [tab, setTab] = useState<'ARRIVALS' | 'DEPARTURES'>('ARRIVALS');
  const [now, setNow] = useState(new Date());
  const [countdown, setCountdown] = useState<number>(30);

  // Junction / Station Autocomplete Search
  const [junctionInput, setJunctionInput] = useState<string>('');
  const [isSearchingJunction, setIsSearchingJunction] = useState<boolean>(false);
  const searchContainerRef = useRef<HTMLDivElement>(null);

  const popularJunctions = [
    { code: 'PRYJ', name: 'Prayagraj Jn' },
    { code: 'CNB', name: 'Kanpur Central Jn' },
    { code: 'DDU', name: 'Pt. DD Upadhyaya Jn' },
    { code: 'BSB', name: 'Varanasi Jn' },
    { code: 'MTJ', name: 'Mathura Jn' },
    { code: 'GKP', name: 'Gorakhpur Jn' },
    { code: 'NDLS', name: 'New Delhi' },
    { code: 'HWH', name: 'Howrah Jn' },
    { code: 'AGC', name: 'Agra Cantt' },
    { code: 'BPL', name: 'Bhopal Jn' },
    { code: 'MMCT', name: 'Mumbai Central' },
  ];

  const [allStationsList, setAllStationsList] = useState<any[]>(popularJunctions);

  useEffect(() => {
    getStations()
      .then((res) => {
        if (res?.stations && res.stations.length > 0) {
          // Merge with popular junctions ensuring uniqueness
          const map = new Map<string, any>();
          popularJunctions.forEach((j) => map.set(j.code.toUpperCase(), j));
          res.stations.forEach((s: any) => {
            const code = (s.station_code || s.code || '').toUpperCase();
            const name = s.station_name || s.name || code;
            if (code && !map.has(code)) {
              map.set(code, { code, name });
            }
          });
          setAllStationsList(Array.from(map.values()));
        }
      })
      .catch(() => {});
  }, []);

  // Close dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (searchContainerRef.current && !searchContainerRef.current.contains(event.target as Node)) {
        setIsSearchingJunction(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const fetchTimetable = async (code: string) => {
    setLoading(true);
    try {
      const data = await getStationTimetable(code);
      if (data) {
        setTimetable(data);
        setCountdown(30);

        // If current tab has no trains but the other has trains, switch automatically
        if (tab === 'ARRIVALS' && (!data.arrivals || data.arrivals.length === 0) && data.departures?.length > 0) {
          setTab('DEPARTURES');
        } else if (tab === 'DEPARTURES' && (!data.departures || data.departures.length === 0) && data.arrivals?.length > 0) {
          setTab('ARRIVALS');
        }
      }
    } catch (e) {
      console.error('Failed to fetch station timetable:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTimetable(stationCode);
    const interval = setInterval(() => fetchTimetable(stationCode), 30000);
    const clockInterval = setInterval(() => {
      setNow(new Date());
      setCountdown((prev) => (prev > 1 ? prev - 1 : 30));
    }, 1000);

    return () => {
      clearInterval(interval);
      clearInterval(clockInterval);
    };
  }, [stationCode]);

  const rawList = tab === 'ARRIVALS' ? timetable?.arrivals || [] : timetable?.departures || [];
  const trainList = rawList.filter((tItem: any) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      tItem.train_id?.toLowerCase().includes(q) ||
      tItem.train_name?.toLowerCase().includes(q) ||
      tItem.source_station?.toLowerCase().includes(q) ||
      tItem.destination_station?.toLowerCase().includes(q)
    );
  });

  const matchingStations = junctionInput.trim()
    ? allStationsList.filter((s) => {
        const q = junctionInput.toLowerCase();
        return (
          s.code.toLowerCase().includes(q) ||
          s.name.toLowerCase().includes(q)
        );
      }).slice(0, 10)
    : [];

  const handleSelectStation = (code: string) => {
    const cleanedCode = code.trim().toUpperCase();
    if (cleanedCode) {
      setStationCode(cleanedCode);
      setJunctionInput('');
      setIsSearchingJunction(false);
    }
  };

  const handleJunctionSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (matchingStations.length > 0) {
      handleSelectStation(matchingStations[0].code);
    } else if (junctionInput.trim()) {
      handleSelectStation(junctionInput.trim());
    }
  };

  return (
    <div className="space-y-6 text-slate-900">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-blue-100 shadow-xl shadow-blue-950/5">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-xl bg-blue-50 border border-blue-100 flex items-center justify-center text-blue-700 shadow-xs">
            <Building2 className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="font-display font-bold text-xl text-slate-900">
                {tStation(timetable?.station_name || stationCode)} {t('station_board_title')}
              </h1>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-blue-50 border border-blue-200 text-blue-800 font-bold">
                {t('live_timetable')}
              </span>
            </div>
            <p className="text-xs text-blue-900/70 font-medium">
              {t('station_board_desc')}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 text-xs text-slate-600">
          <span className="font-bold flex items-center gap-1.5">
            <Clock className="w-4 h-4 text-blue-700" />
            <span className="font-mono text-blue-800">{now.toLocaleTimeString()}</span>
          </span>
          <div className="h-4 w-px bg-blue-200" />
          <span className="text-blue-900/70 font-medium flex items-center gap-1.5">
            <RefreshCw className="w-3.5 h-3.5 text-emerald-600 animate-spin" />
            Sync: <strong className="text-blue-800 font-mono">{countdown}s</strong>
          </span>
        </div>
      </div>

      {/* Junction & Station Search Card */}
      <div className="bg-white p-4 rounded-2xl border border-blue-100 shadow-md shadow-blue-950/5 space-y-3">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-700">
            <MapPin className="w-4 h-4 text-[#1677FF]" />
            <span>Search Indian Railways Junction or Station:</span>
          </div>

          {/* Autocomplete Search Bar */}
          <div ref={searchContainerRef} className="relative flex-1 max-w-md">
            <form onSubmit={handleJunctionSubmit} className="relative flex items-center">
              <Search className="w-4 h-4 absolute left-3 text-slate-400 pointer-events-none" />
              <input
                type="text"
                placeholder="Search junction / station (e.g. Prayagraj Jn, PRYJ, Varanasi, CNB, DDU)..."
                value={junctionInput}
                onChange={(e) => {
                  setJunctionInput(e.target.value);
                  setIsSearchingJunction(true);
                }}
                onFocus={() => setIsSearchingJunction(true)}
                className="w-full pl-9 pr-20 py-2 bg-slate-50 border border-blue-200 rounded-xl text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#1677FF]/40 focus:border-[#1677FF]"
              />
              {junctionInput && (
                <button
                  type="button"
                  onClick={() => {
                    setJunctionInput('');
                    setIsSearchingJunction(false);
                  }}
                  className="absolute right-12 text-slate-400 hover:text-slate-600"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
              <button
                type="submit"
                className="absolute right-1.5 px-2.5 py-1 bg-[#1677FF] hover:bg-blue-700 text-white rounded-lg text-xs font-bold transition-colors shadow-2xs"
              >
                Go
              </button>
            </form>

            {/* Suggestions Dropdown */}
            {isSearchingJunction && matchingStations.length > 0 && (
              <div className="absolute top-full left-0 right-0 mt-1.5 bg-white border border-blue-100 rounded-xl shadow-xl z-50 overflow-hidden divide-y divide-slate-100 max-h-60 overflow-y-auto">
                {matchingStations.map((s) => (
                  <button
                    key={s.code}
                    type="button"
                    onClick={() => handleSelectStation(s.code)}
                    className="w-full text-left px-3.5 py-2 hover:bg-blue-50/70 flex items-center justify-between text-xs transition-colors"
                  >
                    <div className="flex items-center gap-2">
                      <MapPin className="w-3.5 h-3.5 text-[#1677FF] shrink-0" />
                      <span className="font-bold text-slate-800">{s.name}</span>
                    </div>
                    <span className="font-mono font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded border border-blue-200 text-[10px]">
                      {s.code}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Popular Junction Quick Selectors */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 pt-1 scrollbar-thin">
          <span className="text-[11px] font-bold text-slate-400 shrink-0 mr-1 uppercase tracking-wider">
            Major Junctions:
          </span>
          {popularJunctions.map((s) => (
            <button
              key={s.code}
              type="button"
              onClick={() => handleSelectStation(s.code)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all whitespace-nowrap border shadow-2xs ${
                stationCode === s.code
                  ? 'bg-[#1677FF] text-white border-[#1677FF]'
                  : 'bg-white text-slate-700 border-slate-200 hover:border-blue-300 hover:bg-blue-50/50'
              }`}
            >
              {s.name} ({s.code})
            </button>
          ))}
        </div>
      </div>

      {/* Main Board Container */}
      <div className="bg-white rounded-2xl border border-blue-100 shadow-xl shadow-blue-950/5 overflow-hidden">
        {/* Controls Bar */}
        <div className="p-4 bg-gradient-to-r from-blue-50/80 to-blue-100/40 border-b border-blue-100 flex flex-col md:flex-row items-start md:items-center justify-between gap-3">
          <div className="flex items-center gap-3 flex-wrap">
            <span className="font-mono text-xs text-blue-800 font-bold bg-blue-50 px-2.5 py-1 rounded border border-blue-200">
              {t('terminal')}: {stationCode}
            </span>
            <span className="text-xs font-bold text-slate-900">
              {tStation(timetable?.station_name || stationCode)}
            </span>
            <div className="relative">
              <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder={t('filter_placeholder')}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-8 pr-3 py-1 bg-white border border-blue-200 rounded-lg text-xs font-medium text-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-400 w-48"
              />
            </div>
          </div>

          {/* Tab Selector */}
          <div className="flex items-center gap-1 bg-white p-1 rounded-xl border border-blue-100 shadow-xs">
            <button
              type="button"
              onClick={() => setTab('ARRIVALS')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
                tab === 'ARRIVALS' ? 'bg-[#1677FF] text-white shadow-xs' : 'text-slate-600 hover:text-blue-900 hover:bg-blue-50/50'
              }`}
            >
              <ArrowDownLeft className="w-3.5 h-3.5" /> {t('inbound_arrivals')} ({timetable?.arrivals?.length || 0})
            </button>
            <button
              type="button"
              onClick={() => setTab('DEPARTURES')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
                tab === 'DEPARTURES' ? 'bg-[#1677FF] text-white shadow-xs' : 'text-slate-600 hover:text-blue-900 hover:bg-blue-50/50'
              }`}
            >
              <ArrowUpRight className="w-3.5 h-3.5" /> {t('outbound_departures')} ({timetable?.departures?.length || 0})
            </button>
          </div>
        </div>

        {/* Train Content: Responsive Mobile Cards + Desktop Table */}
        {loading ? (
          <div className="py-16 text-center text-slate-500 flex flex-col items-center justify-center">
            <Loader2 className="w-8 h-8 animate-spin text-[#1677FF] mb-2" />
            <span className="text-xs font-semibold">{t('fetching_timetable')}</span>
          </div>
        ) : trainList.length === 0 ? (
          <div className="py-16 text-center text-slate-500 space-y-3">
            <Train className="w-10 h-10 mx-auto text-blue-300" />
            <p className="font-bold text-sm">
              {tab === 'ARRIVALS' ? t('no_trains_scheduled') : t('no_trains_scheduled')} ({tStation(timetable?.station_name || stationCode)})
            </p>
            {tab === 'ARRIVALS' && (timetable?.departures?.length || 0) > 0 && (
              <button
                type="button"
                onClick={() => setTab('DEPARTURES')}
                className="px-4 py-2 rounded-xl bg-[#1677FF] text-white text-xs font-bold hover:bg-blue-600 transition-colors shadow-xs inline-flex items-center gap-2"
              >
                <ArrowUpRight className="w-4 h-4" /> {t('view_outbound_departures')} ({timetable.departures.length})
              </button>
            )}
            {tab === 'DEPARTURES' && (timetable?.arrivals?.length || 0) > 0 && (
              <button
                type="button"
                onClick={() => setTab('ARRIVALS')}
                className="px-4 py-2 rounded-xl bg-[#1677FF] text-white text-xs font-bold hover:bg-blue-600 transition-colors shadow-xs inline-flex items-center gap-2"
              >
                <ArrowDownLeft className="w-4 h-4" /> {t('view_inbound_arrivals')} ({timetable.arrivals.length})
              </button>
            )}
          </div>
        ) : (
          <>
            {/* Mobile View: High Contrast Cards */}
            <div className="block md:hidden p-3 space-y-3 bg-[#F8FAFD]">
              {trainList.map((tItem: any) => {
                const delayMins = Math.round(tItem.delay_minutes || 0);
                const isDelayed = delayMins > 0;
                const isSevere = delayMins > 30;
                const dynamicEta = isDelayed
                  ? addMinutesToClockTime(tItem.scheduled_time, delayMins)
                  : tItem.scheduled_time;

                const isOrigin = Boolean(
                  (tItem.source_station_code && tItem.source_station_code.toUpperCase() === stationCode.toUpperCase()) ||
                  (tItem.source_station && (
                    tItem.source_station.toUpperCase() === stationCode.toUpperCase() ||
                    tItem.source_station.toUpperCase().includes(stationCode.toUpperCase())
                  ))
                );

                return (
                  <div
                    key={tItem.train_id}
                    className="p-4 rounded-xl bg-white border border-blue-100 shadow-xs space-y-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <Link
                            to={`${trainBasePath}/${tItem.train_id}`}
                            className="font-mono font-bold text-xs text-blue-800 bg-blue-50 px-2 py-0.5 rounded border border-blue-200"
                          >
                            #{tItem.train_id}
                          </Link>
                          <span className={`font-mono font-extrabold text-xs px-2 py-0.5 rounded border ${
                            tItem.platform
                              ? 'text-slate-900 bg-amber-100 border-amber-300'
                              : 'text-slate-500 bg-slate-100 border-slate-200'
                          }`}>
                            {tItem.platform || '—'}
                          </span>
                        </div>
                        <h4 className="font-bold text-sm text-slate-900 mt-1">{tTrain(tItem.train_name)}</h4>
                      </div>
                      <span className={`badge-neon text-[10px] ${
                        isSevere ? 'badge-severe' : isDelayed ? 'badge-delayed' : 'badge-on-time'
                      }`}>
                        {delayMins > 0 ? `${formatDelay(delayMins)} ${t('min_delay')}` : t('on_time')}
                      </span>
                    </div>

                    <div className="text-xs text-slate-600 font-medium">
                      {tStation(tItem.source_station)} → {tStation(tItem.destination_station)}
                    </div>

                    {tItem.intermediate_stations && tItem.intermediate_stations.length > 0 && (
                      <div className="text-[11px] text-blue-900 bg-blue-50/80 px-2 py-1 rounded border border-blue-100 flex items-center gap-1 flex-wrap">
                        <span className="font-bold text-[10px] text-blue-700 font-mono uppercase">{t('via_label')}:</span>
                        <span>{tItem.intermediate_stations.slice(0, 3).map((stn: string) => tStation(stn)).join(', ')}</span>
                      </div>
                    )}

                    <div className="pt-2 border-t border-blue-50 grid grid-cols-2 gap-2 text-xs">
                      <div>
                        <span className="text-slate-500 block text-[10px] uppercase font-bold">{t('col_scheduled')}</span>
                        <span className="font-mono font-medium text-slate-700">{formatTime12h(tItem.scheduled_time)}</span>
                      </div>
                      <div className="text-right">
                        <span className="text-slate-500 block text-[10px] uppercase font-bold">{t('forecasted_eta')}</span>
                        <span className="font-mono font-bold text-sm text-slate-900">{formatTime12h(dynamicEta)}</span>
                      </div>
                    </div>

                    <div className="pt-2 border-t border-blue-50 flex items-center justify-between gap-2">
                      <AnnouncementAudio
                        trainNumber={tItem.train_id}
                        trainName={tTrain(tItem.train_name)}
                        destination={tStation(tItem.destination_station)}
                        origin={tStation(tItem.source_station || tItem.source_station_code || '')}
                        currentStation={stationCode}
                        isOriginStation={isOrigin}
                        scheduledTime={tItem.scheduled_time}
                        eta={dynamicEta}
                        delayMinutes={delayMins}
                        platform={tItem.platform || ''}
                        type={isOrigin ? 'DEPARTURE' : 'ARRIVAL'}
                      />
                      <Link
                        to={`${trainBasePath}/${tItem.train_id}`}
                        className="px-3 py-1.5 rounded-lg bg-[#1677FF] text-white text-xs font-bold"
                      >
                        {t('track_train')} →
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Desktop View: Full Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-blue-50/50 text-slate-700 font-bold uppercase tracking-wider border-b border-blue-100">
                  <tr>
                    <th className="px-4 py-3">{t('train')}</th>
                    <th className="px-4 py-3">{t('col_route')}</th>
                    <th className="px-4 py-3">{t('via_label')}</th>
                    <th className="px-4 py-3 text-center">{t('col_platform')}</th>
                    <th className="px-4 py-3 text-center">{t('col_scheduled')}</th>
                    <th className="px-4 py-3 text-center">{t('col_dynamic_eta')}</th>
                    <th className="px-4 py-3 text-center">{t('col_delay')}</th>
                    <th className="px-4 py-3 text-center">{t('col_announcement')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-blue-50">
                  {trainList.map((tItem: any) => {
                    const delayMins = Math.round(tItem.delay_minutes || 0);
                    const isDelayed = delayMins > 0;
                    const isSevere = delayMins > 30;
                    const dynamicEta = isDelayed
                      ? addMinutesToClockTime(tItem.scheduled_time, delayMins)
                      : tItem.scheduled_time;

                    return (
                      <tr key={tItem.train_id} className="hover:bg-blue-50/50 transition-colors">
                        <td className="px-4 py-3.5">
                          <Link to={`${trainBasePath}/${tItem.train_id}`} className="font-mono font-bold text-[#1677FF] hover:text-blue-900 hover:underline block">
                            #{tItem.train_id}
                          </Link>
                          <span className="text-slate-900 font-bold">{tTrain(tItem.train_name)}</span>
                        </td>
                        <td className="px-4 py-3.5 text-slate-600 font-medium">
                          {tStation(tItem.source_station)} → {tStation(tItem.destination_station)}
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="flex flex-wrap items-center gap-1 max-w-xs">
                            {tItem.intermediate_stations && tItem.intermediate_stations.length > 0 ? (
                              tItem.intermediate_stations.slice(0, 3).map((stn: string, i: number) => (
                                <span
                                  key={i}
                                  className="text-[11px] font-semibold px-2 py-0.5 rounded bg-blue-50 text-blue-900 border border-blue-200"
                                >
                                  {tStation(stn)}
                                </span>
                              ))
                            ) : (
                              <span className="text-xs text-slate-500 font-mono">
                                {t('direct_express')}
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="px-4 py-3.5 text-center">
                          <span className={`font-mono font-extrabold px-2.5 py-0.5 rounded-lg border inline-block ${
                            tItem.platform
                              ? 'text-slate-900 bg-amber-100 border-amber-300'
                              : 'text-slate-500 bg-slate-100 border-slate-200'
                          }`}>
                            {tItem.platform || '—'}
                          </span>
                        </td>
                        <td className="px-4 py-3.5 text-center font-mono text-slate-500 text-xs">
                          {formatTime12h(tItem.scheduled_time)}
                        </td>
                        <td className="px-4 py-3.5 text-center font-mono font-bold text-slate-900 text-sm">
                          {formatTime12h(dynamicEta)}
                        </td>
                        <td className="px-4 py-3.5 text-center">
                          <span className={`font-mono font-bold ${
                            isSevere ? 'text-rose-600' : isDelayed ? 'text-amber-600' : 'text-emerald-700'
                          }`}>
                            {formatDelay(delayMins, { prefixPlus: true, onTimeText: t('on_time') })}
                          </span>
                        </td>
                        <td className="px-4 py-3.5 text-center">
                          <AnnouncementAudio
                            trainNumber={tItem.train_id}
                            trainName={tTrain(tItem.train_name)}
                            destination={tStation(tItem.destination_station)}
                            origin={tStation(tItem.source_station || tItem.source_station_code || '')}
                            currentStation={stationCode}
                            isOriginStation={Boolean(
                              (tItem.source_station_code && tItem.source_station_code.toUpperCase() === stationCode.toUpperCase()) ||
                              (tItem.source_station && (
                                tItem.source_station.toUpperCase() === stationCode.toUpperCase() ||
                                tItem.source_station.toUpperCase().includes(stationCode.toUpperCase())
                              ))
                            )}
                            scheduledTime={tItem.scheduled_time}
                            eta={dynamicEta}
                            delayMinutes={delayMins}
                            platform={tItem.platform || ''}
                            type={tab === 'DEPARTURES' && Boolean(
                              (tItem.source_station_code && tItem.source_station_code.toUpperCase() === stationCode.toUpperCase()) ||
                              (tItem.source_station && (
                                tItem.source_station.toUpperCase() === stationCode.toUpperCase() ||
                                tItem.source_station.toUpperCase().includes(stationCode.toUpperCase())
                              ))
                            ) ? 'DEPARTURE' : 'ARRIVAL'}
                          />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
