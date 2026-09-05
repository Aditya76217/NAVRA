import React, { useState, useEffect, useRef } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  Train, Clock, ArrowRight, ArrowLeft, RefreshCw,
  MapPin, Radio, Search, X, Check, ChevronDown, Building2
} from 'lucide-react';
import { getTrains, getStations } from '../services/api';
import type { TrainListItem } from '../types';
import AnnouncementAudio from '../components/AnnouncementAudio';
import { formatDelay, formatTime12h } from '../utils/formatters';
import { useLanguage } from '../context/LanguageContext';
import { addMinutesToClockTime } from '../services/supabaseDataService';

interface StationOption {
  station_code: string;
  station_name: string;
}

const DEFAULT_POPULAR_STATIONS: StationOption[] = [
  { station_code: 'NDLS', station_name: 'New Delhi' },
  { station_code: 'HWH', station_name: 'Howrah Jn' },
  { station_code: 'MMCT', station_name: 'Mumbai Central' },
  { station_code: 'BPL', station_name: 'Bhopal Jn' },
  { station_code: 'AGC', station_name: 'Agra Cantt' },
  { station_code: 'CNB', station_name: 'Kanpur Central' },
  { station_code: 'PRYJ', station_name: 'Prayagraj Jn' },
];

export default function StationDisplay() {
  const location = useLocation();
  const trainBasePath = location.pathname.startsWith('/operations') ? '/operations/train' : '/train';
  const { t, language, tTrain, tStation } = useLanguage();
  const [trains, setTrains] = useState<TrainListItem[]>([]);
  const [now, setNow] = useState(new Date());
  const [countdown, setCountdown] = useState<number>(30);
  const [selectedStation, setSelectedStation] = useState<string>('NEW DELHI (NDLS)');
  const [stationSearchQuery, setStationSearchQuery] = useState<string>('NEW DELHI (NDLS)');
  const [showStationDropdown, setShowStationDropdown] = useState<boolean>(false);
  const [allStations, setAllStations] = useState<StationOption[]>(DEFAULT_POPULAR_STATIONS);
  const [tableSearch, setTableSearch] = useState<string>('');

  const stationDropdownRef = useRef<HTMLDivElement>(null);

  const quickSwitchStations = [
    'ALL TERMINALS',
    'NEW DELHI (NDLS)',
    'HOWRAH JN (HWH)',
    'MUMBAI CENTRAL (MMCT)',
    'BHOPAL JN (BPL)',
    'AGRA CANTT (AGC)',
    'KANPUR CENTRAL (CNB)',
    'PRAYAGRAJ JN (PRYJ)',
  ];

  // Fetch full stations list from backend API
  useEffect(() => {
    getStations()
      .then((data) => {
        if (data?.stations && data.stations.length > 0) {
          setAllStations(data.stations);
        }
      })
      .catch((err) => {
        console.error('Failed to load stations list for StationDisplay:', err);
      });
  }, []);

  // Close station dropdown on click outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        stationDropdownRef.current &&
        !stationDropdownRef.current.contains(event.target as Node)
      ) {
        setShowStationDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const fetchData = async () => {
    try {
      const data = await getTrains();
      setTrains(data.trains || []);
      setCountdown(30); // Reset 30s platform refresh countdown
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    fetchData();
    const dataInterval = setInterval(fetchData, 30000); // 30-second platform sync cycle
    const clockInterval = setInterval(() => {
      setNow(new Date());
      setCountdown((prev) => (prev > 1 ? prev - 1 : 30));
    }, 1000);

    return () => {
      clearInterval(dataInterval);
      clearInterval(clockInterval);
    };
  }, []);

  // Handle station selection
  const handleSelectStation = (stationLabel: string) => {
    setSelectedStation(stationLabel);
    setStationSearchQuery(stationLabel);
    setShowStationDropdown(false);
  };

  // Filter stations based on search input
  const filteredStationOptions = allStations.filter((s) => {
    if (!stationSearchQuery.trim() || stationSearchQuery.toUpperCase() === selectedStation.toUpperCase()) {
      return true;
    }
    const q = stationSearchQuery.toLowerCase();
    return (
      s.station_code.toLowerCase().includes(q) ||
      s.station_name.toLowerCase().includes(q)
    );
  });

  // Helper to extract authentic scheduled arrival or departure for the selected station stop
  const getTrainScheduledTimeForStation = (tItem: TrainListItem, currentStationLabel: string): string => {
    const isTerminalAll = currentStationLabel === 'ALL TERMINALS';
    const cleanStn = currentStationLabel.replace(/\(.*\)/, '').trim().toLowerCase();
    const codeMatch = currentStationLabel.match(/\(([^)]+)\)/);
    const targetCode = codeMatch ? codeMatch[1].toUpperCase() : '';

    if (!isTerminalAll && tItem.schedule_stops && tItem.schedule_stops.length > 0) {
      const matchedStop = tItem.schedule_stops.find(
        (s) =>
          (targetCode && s.station_code?.toUpperCase() === targetCode) ||
          (cleanStn && s.station_name?.toLowerCase().includes(cleanStn))
      );
      if (matchedStop) {
        if (matchedStop.scheduled_departure && matchedStop.scheduled_departure !== '00:00') {
          return matchedStop.scheduled_departure;
        }
        return matchedStop.scheduled_arrival || matchedStop.scheduled_departure || '';
      }
    }

    // If destination matches selected station, it's terminating here -> scheduled arrival
    const isTerminating = !isTerminalAll && tItem.destination_station?.toLowerCase().includes(cleanStn);
    if (isTerminating) {
      return tItem.scheduled_arrival || tItem.route_arrival_time || tItem.scheduled_time || '18:00';
    }

    // Default to train's scheduled departure / time
    return (
      tItem.scheduled_departure ||
      tItem.route_departure_time ||
      tItem.scheduled_time ||
      tItem.scheduled_arrival ||
      '08:00'
    );
  };

  // Filter trains strictly for this station or all terminals
  const filteredTrains = trains.filter((tItem) => {
    const isTerminalAll = selectedStation === 'ALL TERMINALS';
    const cleanStn = selectedStation.replace(/\(.*\)/, '').trim().toLowerCase();
    const codeMatch = selectedStation.match(/\(([^)]+)\)/);
    const targetCode = codeMatch ? codeMatch[1].toUpperCase() : '';

    const matchesStation =
      isTerminalAll ||
      tItem.source_station?.toLowerCase().includes(cleanStn) ||
      tItem.destination_station?.toLowerCase().includes(cleanStn) ||
      (targetCode && (tItem.source_station_code === targetCode || tItem.destination_station_code === targetCode)) ||
      (tItem.intermediate_stations && tItem.intermediate_stations.some((st) => st.toLowerCase().includes(cleanStn))) ||
      (tItem.schedule_stops &&
        tItem.schedule_stops.some(
          (st) =>
            (targetCode && st.station_code?.toUpperCase() === targetCode) ||
            st.station_name?.toLowerCase().includes(cleanStn)
        ));

    if (!matchesStation) return false;

    if (!tableSearch.trim()) return true;
    const q = tableSearch.toLowerCase().trim();
    return (
      tItem.train_id.toLowerCase().includes(q) ||
      tItem.train_name.toLowerCase().includes(q) ||
      tItem.source_station.toLowerCase().includes(q) ||
      tItem.destination_station.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6 select-none text-slate-900 pb-8">
      {/* Top Banner & Station Search Header */}
      <div className="bg-white rounded-2xl p-6 border border-blue-100 shadow-xl shadow-blue-950/5 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-[#1677FF] to-blue-500 flex items-center justify-center shadow-lg shadow-blue-500/20 shrink-0">
            <Train className="w-8 h-8 text-white" />
          </div>
          <div>
            <div className="flex items-center gap-3 flex-wrap">
              <h1 className="font-display font-black text-2xl md:text-3xl tracking-tight text-slate-900">
                {tStation(selectedStation)}
              </h1>
              <span className="border text-xs px-2.5 py-0.5 rounded-full font-bold bg-blue-50 border-blue-200 text-blue-700 shadow-xs">
                {t('pids_title', 'LIVE PASSENGER ARRIVALS & PLATFORM ASSIGNMENTS')}
              </span>
            </div>
            <p className="text-xs mt-1 font-mono tracking-wider text-slate-500 font-medium">
              {t('pids_subtitle', 'POWERED BY NAVRA — INTELLIGENT NAVIGATION & CONTROL SYSTEM')}
            </p>
          </div>
        </div>

        {/* Searchable Station / Terminal Selector & Platform Sync */}
        <div className="flex items-end gap-3 flex-nowrap w-full lg:w-auto shrink-0">
          <div className="relative flex-1 sm:w-80" ref={stationDropdownRef}>
            <label className="text-[11px] font-bold text-slate-600 uppercase tracking-wider font-mono block mb-1">
              {t('select_or_search_station', 'Select or Search Station:')}
            </label>

            <div className="relative">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-blue-600 pointer-events-none" />
              <input
                type="text"
                value={stationSearchQuery}
                onChange={(e) => {
                  setStationSearchQuery(e.target.value);
                  setShowStationDropdown(true);
                }}
                onFocus={() => {
                  setShowStationDropdown(true);
                }}
                placeholder={t('search_station_placeholder', 'Search station name or code...')}
                className="w-full h-11 pl-10 pr-9 bg-white border-2 border-blue-200 text-slate-900 font-bold text-xs sm:text-sm rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-400 focus:border-[#1677FF] shadow-xs transition-all"
              />
              {stationSearchQuery ? (
                <button
                  type="button"
                  onClick={() => {
                    setStationSearchQuery('');
                    setShowStationDropdown(true);
                  }}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600 rounded-md transition-colors"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              ) : (
                <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
              )}
            </div>

            {/* Dropdown Menu */}
            {showStationDropdown && (
              <div className="absolute left-0 right-0 top-full mt-1.5 bg-white border border-blue-100 rounded-xl shadow-2xl z-50 max-h-64 overflow-y-auto divide-y divide-slate-100 animate-in fade-in-50 duration-100">
                <button
                  type="button"
                  onClick={() => handleSelectStation('ALL TERMINALS')}
                  className={`w-full px-3.5 py-2.5 text-left text-xs flex items-center justify-between font-bold transition-colors ${
                    selectedStation === 'ALL TERMINALS'
                      ? 'bg-blue-50 text-[#1677FF]'
                      : 'hover:bg-slate-50 text-slate-700'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <Building2 className="w-3.5 h-3.5 text-[#1677FF]" />
                    <span>{t('all_terminals', 'ALL TERMINALS (Network-Wide)')}</span>
                  </div>
                  <span className="font-mono text-[10px] bg-blue-100 text-blue-800 px-1.5 py-0.5 rounded font-bold">
                    ALL
                  </span>
                </button>

                {filteredStationOptions.map((stn) => {
                  const label = `${stn.station_name.toUpperCase()} (${stn.station_code.toUpperCase()})`;
                  const isSelected = selectedStation.toUpperCase() === label;

                  return (
                    <button
                      key={stn.station_code}
                      type="button"
                      onClick={() => handleSelectStation(label)}
                      className={`w-full px-3.5 py-2 text-left text-xs flex items-center justify-between transition-colors ${
                        isSelected
                          ? 'bg-blue-50 font-bold text-[#1677FF]'
                          : 'hover:bg-blue-50/50 text-slate-800 font-medium'
                      }`}
                    >
                      <div className="flex items-center gap-2 truncate mr-2">
                        <MapPin className={`w-3.5 h-3.5 shrink-0 ${isSelected ? 'text-[#1677FF]' : 'text-slate-400'}`} />
                        <span className="truncate">{tStation(stn.station_name)}</span>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <span className="font-mono font-bold text-[11px] bg-blue-50 border border-blue-200 text-blue-700 px-1.5 py-0.5 rounded">
                          {stn.station_code}
                        </span>
                        {isSelected && <Check className="w-3.5 h-3.5 text-[#1677FF]" />}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="flex items-center gap-2.5 bg-blue-50/90 border border-blue-200 px-3.5 h-11 rounded-xl text-xs shadow-xs shrink-0">
            <RefreshCw className="w-4 h-4 animate-spin text-[#1677FF]" />
            <div className="leading-tight">
              <span className="text-slate-500 font-medium block text-[9px] uppercase tracking-wider">Sync</span>
              <span className="font-mono font-bold text-[#1677FF] text-sm">{countdown}s</span>
            </div>
          </div>
        </div>
      </div>

      {/* Quick Terminal Station Switcher & Digital Clock */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 bg-white p-3.5 rounded-2xl border border-blue-100 shadow-xs">
        <div className="flex items-center gap-2 overflow-x-auto pb-1 md:pb-0 scrollbar-none">
          <span className="text-xs font-bold text-slate-500 uppercase font-mono whitespace-nowrap">
            {t('popular_stations', 'Popular Stations:')}
          </span>
          {quickSwitchStations.map((s) => (
            <button
              key={s}
              onClick={() => handleSelectStation(s)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
                selectedStation === s
                  ? 'bg-[#1677FF] text-white shadow-md shadow-blue-500/20'
                  : 'bg-slate-50 hover:bg-blue-50 text-slate-700 border border-blue-100'
              }`}
            >
              {tStation(s.replace(/\(.*\)/, '').trim())}
            </button>
          ))}
        </div>

        <div className="flex items-center justify-between md:justify-end gap-3 pt-2 md:pt-0 border-t md:border-t-0 border-blue-50">
          <div className="text-left md:text-right">
            <div className="font-mono font-black text-2xl tracking-wider text-[#1677FF]">
              {now.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
            </div>
            <div className="text-[11px] font-semibold text-slate-500">
              {now.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}
            </div>
          </div>
        </div>
      </div>

      {/* PIDS Board Table */}
      <div className="bg-white rounded-2xl border border-blue-100 shadow-xl shadow-blue-950/5 overflow-hidden">
        <div className="p-4 border-b border-blue-100 bg-blue-50/50 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
            <h2 className="font-display font-bold text-sm text-slate-900">
              {t('live_arrivals_departures', 'Live Platform Arrivals & Departures')}
            </h2>
          </div>

          <div className="flex items-center gap-3">
            <div className="relative">
              <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder={t('filter_train_placeholder', 'Filter train no. or name...')}
                value={tableSearch}
                onChange={(e) => setTableSearch(e.target.value)}
                className="pl-8 pr-3 py-1 bg-white border border-blue-200 rounded-lg text-xs font-medium text-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-400 w-48 sm:w-60"
              />
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-blue-50/90 border-b border-blue-100 text-[11px] font-bold text-blue-950 uppercase font-mono tracking-wider">
                <th className="p-3.5 pl-4">{t('col_train_no', 'Train No.')}</th>
                <th className="p-3.5">{t('col_train_name', 'Train Name')}</th>
                <th className="p-3.5">{t('col_route', 'Route')}</th>
                <th className="p-3.5 text-center">{t('col_assigned_platform', 'Assigned Platform')}</th>
                <th className="p-3.5 text-center">{t('col_scheduled', 'Scheduled')}</th>
                <th className="p-3.5 text-center">{t('col_delay', 'Delay')}</th>
                <th className="p-3.5 text-center">{t('col_dynamic_eta', 'Dynamic ETA')}</th>
                <th className="p-3.5 text-center">{t('col_status', 'Status')}</th>
                <th className="p-3.5 pr-4 text-center">{t('col_announcement', 'Announcement')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-blue-50 text-xs">
              {filteredTrains.map((tItem, idx) => {
                const delayMins = Math.round(tItem.current_delay_minutes || 0);
                const isDelayed = delayMins > 0;
                const isSevere = delayMins > 30;
                const platformNo = (parseInt(tItem.train_id) % 7) + 1;
                const scheduledTime = getTrainScheduledTimeForStation(tItem, selectedStation);
                // When delay is 0, dynamicEta is identical to scheduledTime on the platform display
                const dynamicEta = addMinutesToClockTime(scheduledTime, delayMins);
                const isTerminalAll = selectedStation === 'ALL TERMINALS';
                const cleanStn = selectedStation.replace(/\(.*\)/, '').trim().toLowerCase();
                const isTerminating = !isTerminalAll && tItem.destination_station?.toLowerCase().includes(cleanStn);

                const isOrigin = !isTerminalAll && (
                  Boolean(tItem.source_station?.toLowerCase().includes(cleanStn)) ||
                  Boolean(tItem.source_station_code && tItem.source_station_code.toLowerCase() === cleanStn)
                );

                return (
                  <tr
                    key={tItem.train_id}
                    className={`transition-colors ${
                      idx % 2 === 0 ? 'bg-white' : 'bg-slate-50/50'
                    } hover:bg-blue-50/60`}
                  >
                    <td className="p-3.5 pl-4 font-mono font-black text-sm text-[#1677FF]">
                      <Link to={`${trainBasePath}/${tItem.train_id}`} className="bg-blue-50 hover:bg-blue-100 text-[#1677FF] px-2 py-1 rounded border border-blue-200 transition-colors inline-block">
                        #{tItem.train_id}
                      </Link>
                    </td>

                    <td className="p-3.5 font-bold text-slate-900">
                      <Link to={`${trainBasePath}/${tItem.train_id}`} className="hover:text-[#1677FF] transition-colors">
                        {tTrain(tItem.train_name)}
                      </Link>
                    </td>

                    <td className="p-3.5 text-slate-600 font-medium">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-semibold text-slate-800">{tStation(tItem.source_station)}</span>
                        <ArrowRight className="w-3.5 h-3.5 text-blue-500 shrink-0" />
                        <span className="font-semibold text-slate-800">{tStation(tItem.destination_station)}</span>
                      </div>
                    </td>

                    <td className="p-3.5 text-center">
                      <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-blue-100 text-[#1677FF] font-mono font-black text-base border border-blue-200 shadow-xs">
                        {platformNo}
                      </span>
                    </td>

                    <td className="p-3.5 text-center font-mono font-bold text-slate-700">{formatTime12h(scheduledTime)}</td>

                    <td className="p-3.5 text-center font-mono font-bold">
                      {delayMins > 0 ? (
                        <span className={isSevere ? 'text-rose-600' : isDelayed ? 'text-amber-600' : 'text-emerald-600'}>
                          +{formatDelay(delayMins)}
                        </span>
                      ) : (
                        <span className="text-emerald-700">{t('right_time', 'RIGHT TIME')}</span>
                      )}
                    </td>

                    <td className="p-3.5 text-center">
                      <span className="font-mono font-black text-slate-900 bg-blue-50 px-2.5 py-1 rounded border border-blue-200">
                        {formatTime12h(dynamicEta)}
                      </span>
                    </td>

                    <td className="p-3.5 text-center">
                      <span className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold font-mono border ${isSevere ? 'bg-rose-100 text-rose-800 border-rose-200' : isDelayed ? 'bg-amber-100 text-amber-800 border-amber-200' : 'bg-emerald-100 text-emerald-800 border-emerald-200'}`}>
                        {isSevere ? t('severely_delayed', 'SEVERELY DELAYED') : isDelayed ? t('running_late', 'RUNNING LATE') : t('on_time', 'ON TIME')}
                      </span>
                    </td>

                    <td className="p-3.5 pr-4 text-center">
                      <AnnouncementAudio
                        trainNumber={tItem.train_id}
                        trainName={tTrain(tItem.train_name)}
                        destination={tStation(tItem.destination_station)}
                        origin={tStation(tItem.source_station)}
                        currentStation={selectedStation}
                        isOriginStation={isOrigin}
                        scheduledTime={scheduledTime}
                        eta={dynamicEta}
                        delayMinutes={delayMins}
                        platform={String(platformNo)}
                        type={isOrigin ? 'DEPARTURE' : 'ARRIVAL'}
                      />
                    </td>
                  </tr>
                );
              })}

              {filteredTrains.length === 0 && (
                <tr>
                  <td colSpan={9} className="p-12 text-center text-slate-400">
                    <Train className="w-10 h-10 mx-auto mb-2 opacity-30" />
                    <p className="font-semibold text-sm text-slate-600">
                      {t('no_trains_scheduled', 'No trains currently scheduled for this terminal')}
                    </p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
