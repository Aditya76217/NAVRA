import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  Search,
  Train,
  ArrowRight,
  ArrowLeftRight,
  Clock,
  MapPin,
  X,
  History,
  RotateCcw,
  Star,
  CheckCircle2,
  AlertCircle,
  ChevronRight,
  Info,
  FileText
} from 'lucide-react';
import { getTrains, getStations, searchTrainsByRoute } from '../services/api';
import { fetchSupabaseTrains, fetchSupabaseStations } from '../services/supabaseDataService';
import { useTrainsRealtime, useStationsRealtime } from '../hooks/useSupabaseRealtime';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import type { TrainListItem } from '../types';
import { formatDelay, formatTime12h } from '../utils/formatters';

const RECENT_SEARCHES_STORAGE_KEY = 'railpulse_recent_train_searches';
const MAX_RECENT_SEARCHES = 5;

interface StationOption {
  station_code: string;
  station_name: string;
}

export default function TrainSearch() {
  const { watchlist, toggleWatchlist, isWatchlisted } = useAuth();
  const { t, tTrain, tStation, tStatus, tDays, tStationList } = useLanguage();

  // Search Mode: 'number' (by train number) or 'route' (source -> destination)
  const [activeTab, setActiveTab] = useState<'number' | 'route'>('number');

  // Train Number / Name Search state
  const [trainQueryInput, setTrainQueryInput] = useState('');
  const [allTrainsList, setAllTrainsList] = useState<TrainListItem[]>([]);
  const [trainSuggestions, setTrainSuggestions] = useState<TrainListItem[]>([]);
  const [showTrainDropdown, setShowTrainDropdown] = useState(false);
  const [recentSearches, setRecentSearches] = useState<string[]>([]);

  // Source -> Destination Route Search state
  const [fromStation, setFromStation] = useState('');
  const [toStation, setToStation] = useState('');
  const [stationsList, setStationsList] = useState<StationOption[]>([]);
  const [fromSuggestions, setFromSuggestions] = useState<StationOption[]>([]);
  const [toSuggestions, setToSuggestions] = useState<StationOption[]>([]);
  const [showFromDropdown, setShowFromDropdown] = useState(false);
  const [showToDropdown, setShowToDropdown] = useState(false);

  // Search Results state
  const [searchResults, setSearchResults] = useState<TrainListItem[] | null>(null);
  const [isSearching, setIsSearching] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [hasSearched, setHasSearched] = useState(false);
  const [lastSearchQuery, setLastSearchQuery] = useState('');

  const trainDropdownRef = useRef<HTMLDivElement>(null);
  const fromDropdownRef = useRef<HTMLDivElement>(null);
  const toDropdownRef = useRef<HTMLDivElement>(null);

  // Load Recent Searches from localStorage on mount
  useEffect(() => {
    try {
      const stored = localStorage.getItem(RECENT_SEARCHES_STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed)) {
          setRecentSearches(parsed.slice(0, MAX_RECENT_SEARCHES));
        }
      }
    } catch {
      // Ignore parse error
    }
  }, []);

  // Fetch all trains once for instant train number & train name autocompletion (Supabase first)
  useEffect(() => {
    fetchSupabaseTrains()
      .then((supaTrains) => {
        if (supaTrains && supaTrains.length > 0) {
          setAllTrainsList(supaTrains);
        } else {
          return getTrains().then((res) => {
            if (res?.trains) setAllTrainsList(res.trains);
          });
        }
      })
      .catch(() => {
        getTrains()
          .then((res) => {
            if (res?.trains) setAllTrainsList(res.trains);
          })
          .catch(() => {});
      });
  }, []);

  // Fetch stations list for autocomplete (Supabase first)
  useEffect(() => {
    fetchSupabaseStations()
      .then((supaStations) => {
        if (supaStations && supaStations.length > 0) {
          setStationsList(supaStations);
        } else {
          return getStations().then((res) => {
            if (res?.stations) setStationsList(res.stations);
          });
        }
      })
      .catch(() => {
        getStations()
          .then((res) => {
            if (res?.stations) setStationsList(res.stations);
          })
          .catch(() => {});
      });
  }, []);

  // Realtime subscription to Supabase trains table
  useTrainsRealtime((payload) => {
    if (payload.eventType === 'INSERT' && payload.new) {
      setAllTrainsList((prev) => [payload.new, ...prev.filter((t) => t.train_id !== payload.new.train_id)]);
    } else if (payload.eventType === 'UPDATE' && payload.new) {
      setAllTrainsList((prev) =>
        prev.map((t) => (t.train_id === payload.new.train_id ? { ...t, ...payload.new } : t))
      );
    } else if (payload.eventType === 'DELETE' && payload.old) {
      setAllTrainsList((prev) => prev.filter((t) => t.train_id !== payload.old.train_id));
    }
  });

  // Realtime subscription to Supabase stations table
  useStationsRealtime((payload) => {
    if (payload.eventType === 'INSERT' && payload.new) {
      setStationsList((prev) => [...prev.filter((s) => s.station_code !== payload.new.station_code), payload.new]);
    } else if (payload.eventType === 'UPDATE' && payload.new) {
      setStationsList((prev) =>
        prev.map((s) => (s.station_code === payload.new.station_code ? { ...s, ...payload.new } : s))
      );
    } else if (payload.eventType === 'DELETE' && payload.old) {
      setStationsList((prev) => prev.filter((s) => s.station_code !== payload.old.station_code));
    }
  });

  // Close dropdowns when clicking outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (trainDropdownRef.current && !trainDropdownRef.current.contains(e.target as Node)) {
        setShowTrainDropdown(false);
      }
      if (fromDropdownRef.current && !fromDropdownRef.current.contains(e.target as Node)) {
        setShowFromDropdown(false);
      }
      if (toDropdownRef.current && !toDropdownRef.current.contains(e.target as Node)) {
        setShowToDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Filter train suggestions as user types train number or name
  const handleTrainInputChange = (val: string) => {
    setTrainQueryInput(val);
    if (!val.trim()) {
      setTrainSuggestions([]);
      setShowTrainDropdown(false);
      return;
    }
    const q = val.trim().toLowerCase();
    const filtered = allTrainsList.filter(
      (t) =>
        t.train_id.toLowerCase().includes(q) ||
        (t.train_number && t.train_number.toLowerCase().includes(q)) ||
        t.train_name.toLowerCase().includes(q)
    );
    setTrainSuggestions(filtered.slice(0, 8));
    setShowTrainDropdown(true);
  };

  // Filter station suggestions for "From"
  const handleFromInputChange = (val: string) => {
    setFromStation(val);
    if (!val.trim()) {
      setFromSuggestions([]);
      setShowFromDropdown(false);
      return;
    }
    const q = val.trim().toLowerCase();
    const filtered = stationsList.filter(
      (s) => s.station_code.toLowerCase().includes(q) || s.station_name.toLowerCase().includes(q)
    );
    setFromSuggestions(filtered.slice(0, 8));
    setShowFromDropdown(true);
  };

  // Filter station suggestions for "To"
  const handleToInputChange = (val: string) => {
    setToStation(val);
    if (!val.trim()) {
      setToSuggestions([]);
      setShowToDropdown(false);
      return;
    }
    const q = val.trim().toLowerCase();
    const filtered = stationsList.filter(
      (s) => s.station_code.toLowerCase().includes(q) || s.station_name.toLowerCase().includes(q)
    );
    setToSuggestions(filtered.slice(0, 8));
    setShowToDropdown(true);
  };

  // Save searched train query to recent searches (FIFO max 5, deduplicated to top)
  const saveRecentSearch = (query: string) => {
    const cleaned = query.trim();
    if (!cleaned) return;
    setRecentSearches((prev) => {
      const filtered = prev.filter((item) => item.toLowerCase() !== cleaned.toLowerCase());
      const updated = [cleaned, ...filtered].slice(0, MAX_RECENT_SEARCHES);
      try {
        localStorage.setItem(RECENT_SEARCHES_STORAGE_KEY, JSON.stringify(updated));
      } catch {
        // LocalStorage fallback
      }
      return updated;
    });
  };

  // Clear recent searches
  const clearRecentSearches = () => {
    setRecentSearches([]);
    try {
      localStorage.removeItem(RECENT_SEARCHES_STORAGE_KEY);
    } catch {
      // Ignore
    }
  };

  // Execute Train Search by Number or Name
  const executeTrainSearch = async (queryToSearch?: string) => {
    const query = (queryToSearch !== undefined ? queryToSearch : trainQueryInput).trim();
    if (!query) return;

    setShowTrainDropdown(false);
    setIsSearching(true);
    setErrorMessage('');
    setHasSearched(true);
    setLastSearchQuery(query);

    try {
      const res = await getTrains(query);
      const trains: TrainListItem[] = res.trains || [];
      // Filter matching train_number, train_id or train_name substring
      const qLower = query.toLowerCase();
      const matched = trains.filter(
        (t) =>
          t.train_id.toLowerCase().includes(qLower) ||
          (t.train_number && t.train_number.toLowerCase().includes(qLower)) ||
          t.train_name.toLowerCase().includes(qLower)
      );
      setSearchResults(matched);
      saveRecentSearch(query);
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to search trains. Please check your connection.');
      setSearchResults([]);
    } finally {
      setIsSearching(false);
    }
  };

  // Execute Source -> Destination Route Search
  const executeRouteSearch = async () => {
    const fromClean = fromStation.trim();
    const toClean = toStation.trim();

    if (!fromClean || !toClean) {
      setErrorMessage('Please specify both From and To stations.');
      return;
    }

    if (fromClean.toLowerCase() === toClean.toLowerCase()) {
      setErrorMessage('Source and Destination stations must be different. Please select two distinct stations.');
      return;
    }

    setIsSearching(true);
    setErrorMessage('');
    setHasSearched(true);
    setLastSearchQuery(`${fromClean} → ${toClean}`);

    try {
      const res = await searchTrainsByRoute(fromClean, toClean);
      const trains: TrainListItem[] = res.trains || [];
      setSearchResults(trains);
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to find route trains. Please try again.');
      setSearchResults([]);
    } finally {
      setIsSearching(false);
    }
  };

  // Swap From and To stations
  const swapStations = () => {
    const temp = fromStation;
    setFromStation(toStation);
    setToStation(temp);
  };

  // Reset/Clear Search
  const handleReset = () => {
    setTrainQueryInput('');
    setTrainSuggestions([]);
    setShowTrainDropdown(false);
    setFromStation('');
    setToStation('');
    setSearchResults(null);
    setHasSearched(false);
    setErrorMessage('');
    setLastSearchQuery('');
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Top Banner / Heading */}
      <div className="bg-white rounded-2xl p-6 border border-blue-100 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-blue-50 border border-blue-100 flex items-center justify-center text-[#1677FF] shrink-0">
              <Train className="w-6 h-6" />
            </div>
            <div>
              <h1 className="font-display font-bold text-xl sm:text-2xl text-slate-900 tracking-tight">
                {t('train_search_title', 'Train Search')}
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                {t('train_search_subtitle', 'Find passenger trains by Train Number or Train Name, or find trains operating between stations.')}
              </p>
            </div>
          </div>

          <Link
            to="/pnr"
            className="px-4 py-2 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-800 text-xs font-bold border border-blue-200 flex items-center gap-1.5 transition-colors self-start sm:self-auto shrink-0 shadow-xs"
          >
            <FileText className="w-4 h-4 text-[#1677FF]" />
            <span>{t('btn_check_pnr', 'Check PNR Status')}</span>
          </Link>
        </div>

        {/* Tab Switcher */}
        <div className="flex border-b border-slate-200 mt-6 gap-6">
          <button
            type="button"
            onClick={() => {
              setActiveTab('number');
              setErrorMessage('');
            }}
            className={`pb-3 text-sm font-bold flex items-center gap-2 border-b-2 transition-all ${
              activeTab === 'number'
                ? 'border-[#1677FF] text-[#1677FF]'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Search className="w-4 h-4" />
            {t('tab_search_number', 'Search by Train No. / Name')}
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab('route');
              setErrorMessage('');
            }}
            className={`pb-3 text-sm font-bold flex items-center gap-2 border-b-2 transition-all ${
              activeTab === 'route'
                ? 'border-[#1677FF] text-[#1677FF]'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <ArrowRight className="w-4 h-4" />
            {t('tab_search_route', 'Source → Destination')}
          </button>
        </div>

        {/* TAB 1: Search by Train Number or Name */}
        {activeTab === 'number' && (
          <div className="mt-6 space-y-4">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                executeTrainSearch();
              }}
              className="flex flex-col sm:flex-row gap-2.5 items-stretch"
            >
              <div className="relative flex-1" ref={trainDropdownRef}>
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  id="train-search-input"
                  type="text"
                  placeholder={t('input_train_number_placeholder', 'Enter train number or train name (e.g. 12259, Duronto, Rajdhani)...')}
                  value={trainQueryInput}
                  onChange={(e) => handleTrainInputChange(e.target.value)}
                  onFocus={() => {
                    if (trainQueryInput.trim()) setShowTrainDropdown(true);
                  }}
                  className="w-full pl-10 pr-9 py-3 bg-slate-50 hover:bg-slate-50/80 focus:bg-white border border-slate-200 rounded-xl text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#1677FF] focus:ring-2 focus:ring-blue-100 transition-all font-sans shadow-xs"
                />
                {trainQueryInput && (
                  <button
                    type="button"
                    onClick={() => {
                      setTrainQueryInput('');
                      setTrainSuggestions([]);
                      setShowTrainDropdown(false);
                    }}
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600 rounded-md"
                    title="Clear input"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}

                {/* Train Autocomplete Suggestions Dropdown */}
                {showTrainDropdown && trainSuggestions.length > 0 && (
                  <div className="absolute left-0 right-0 top-full mt-1 bg-white border border-slate-200 rounded-xl shadow-lg z-50 max-h-60 overflow-y-auto py-1">
                    {trainSuggestions.map((tItem) => (
                      <button
                        key={`train-sugg-${tItem.train_id}`}
                        type="button"
                        onClick={() => {
                          setTrainQueryInput(tItem.train_id);
                          executeTrainSearch(tItem.train_id);
                        }}
                        className="w-full px-3.5 py-2.5 text-left hover:bg-blue-50 flex items-center justify-between text-xs transition-colors group"
                      >
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-bold text-blue-700 bg-blue-100/70 px-1.5 py-0.5 rounded text-[11px]">
                            #{tItem.train_id}
                          </span>
                          <span className="font-bold text-slate-900 group-hover:text-blue-700 transition-colors">
                            {tTrain(tItem.train_name)}
                          </span>
                        </div>
                        <span className="text-[11px] text-slate-500 hidden sm:inline">
                          {tStation(tItem.source_station)} → {tStation(tItem.destination_station)}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="submit"
                  disabled={isSearching || !trainQueryInput.trim()}
                  className="w-full sm:w-auto px-6 py-3 bg-[#1677FF] hover:bg-blue-700 disabled:opacity-50 text-white rounded-xl text-sm font-bold transition-all shadow-xs flex items-center justify-center gap-2"
                >
                  <Search className="w-4 h-4" />
                  {isSearching ? t('searching_network', 'Searching...') : t('btn_search_train', 'Search Train')}
                </button>

                {(hasSearched || trainQueryInput) && (
                  <button
                    type="button"
                    onClick={handleReset}
                    className="px-3.5 py-3 border border-slate-200 hover:bg-slate-50 text-slate-600 rounded-xl text-xs font-semibold transition-all"
                    title="Reset Search"
                  >
                    <RotateCcw className="w-4 h-4" />
                  </button>
                )}
              </div>
            </form>

            {/* Recent 5 Searches Section */}
            {recentSearches.length > 0 && (
              <div className="pt-2">
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
                    <History className="w-3.5 h-3.5 text-blue-600" />
                    {t('recent_searches', 'Recent Searches')}
                  </span>
                  <button
                    type="button"
                    onClick={clearRecentSearches}
                    className="text-[11px] text-slate-400 hover:text-rose-600 font-medium transition-colors"
                  >
                    {t('clear_history', 'Clear History')}
                  </button>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  {recentSearches.map((item) => (
                    <button
                      key={item}
                      type="button"
                      onClick={() => {
                        setTrainQueryInput(item);
                        executeTrainSearch(item);
                      }}
                      className="px-3 py-1.5 rounded-lg bg-blue-50/70 hover:bg-blue-100/90 text-blue-900 border border-blue-200 text-xs font-medium flex items-center gap-1.5 transition-all group"
                      title={`Search "${item}"`}
                    >
                      <span className={/^\d+$/.test(item) ? "font-mono font-bold" : "font-semibold"}>
                        {/^\d+$/.test(item) ? `#${item}` : (tTrain(item) !== item ? tTrain(item) : tStation(item))}
                      </span>
                      <ChevronRight className="w-3 h-3 text-blue-400 group-hover:translate-x-0.5 transition-transform" />
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 2: Search by Source -> Destination */}
        {activeTab === 'route' && (
          <div className="mt-6 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-[1fr,auto,1fr] gap-2.5 items-center">
              {/* FROM Station Input */}
              <div className="relative" ref={fromDropdownRef}>
                <label className="block text-xs font-bold text-slate-600 mb-1">
                  {t('from_station_label', 'From (Source Station)')}
                </label>
                <div className="relative">
                  <MapPin className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-emerald-600" />
                  <input
                    id="from-station-input"
                    type="text"
                    placeholder={t('from_station_placeholder', 'e.g. Sealdah (SDAH) or SDAH...')}
                    value={fromStation}
                    onChange={(e) => handleFromInputChange(e.target.value)}
                    onFocus={() => {
                      if (fromStation.trim()) setShowFromDropdown(true);
                    }}
                    className="w-full pl-10 pr-8 py-2.5 bg-slate-50 hover:bg-slate-50/80 focus:bg-white border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#1677FF] focus:ring-2 focus:ring-blue-100 transition-all font-sans"
                  />
                  {fromStation && (
                    <button
                      type="button"
                      onClick={() => {
                        setFromStation('');
                        setShowFromDropdown(false);
                      }}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                {/* Autocomplete Dropdown for From */}
                {showFromDropdown && fromSuggestions.length > 0 && (
                  <div className="absolute left-0 right-0 top-full mt-1 bg-white border border-slate-200 rounded-xl shadow-lg z-50 max-h-52 overflow-y-auto py-1">
                    {fromSuggestions.map((s) => (
                      <button
                        key={`from-${s.station_code}`}
                        type="button"
                        onClick={() => {
                          setFromStation(`${s.station_name} (${s.station_code})`);
                          setShowFromDropdown(false);
                        }}
                        className="w-full px-3.5 py-2 text-left hover:bg-blue-50 flex items-center justify-between text-xs transition-colors"
                      >
                        <span className="font-semibold text-slate-800">{tStation(s.station_name)}</span>
                        <span className="font-mono font-bold text-blue-700 bg-blue-100/60 px-1.5 py-0.5 rounded text-[11px]">
                          {s.station_code}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Station Swap Button */}
              <div className="flex justify-center sm:pt-5">
                <button
                  type="button"
                  onClick={swapStations}
                  className="p-2.5 rounded-xl border border-slate-200 hover:border-blue-300 hover:bg-blue-50 text-slate-600 hover:text-blue-700 transition-all"
                  title="Swap From and To stations"
                >
                  <ArrowLeftRight className="w-4 h-4" />
                </button>
              </div>

              {/* TO Station Input */}
              <div className="relative" ref={toDropdownRef}>
                <label className="block text-xs font-bold text-slate-600 mb-1">
                  {t('to_station_label', 'To (Destination Station)')}
                </label>
                <div className="relative">
                  <MapPin className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-rose-600" />
                  <input
                    id="to-station-input"
                    type="text"
                    placeholder={t('to_station_placeholder', 'e.g. New Delhi (NDLS) or NDLS...')}
                    value={toStation}
                    onChange={(e) => handleToInputChange(e.target.value)}
                    onFocus={() => {
                      if (toStation.trim()) setShowToDropdown(true);
                    }}
                    className="w-full pl-10 pr-8 py-2.5 bg-slate-50 hover:bg-slate-50/80 focus:bg-white border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#1677FF] focus:ring-2 focus:ring-blue-100 transition-all font-sans"
                  />
                  {toStation && (
                    <button
                      type="button"
                      onClick={() => {
                        setToStation('');
                        setShowToDropdown(false);
                      }}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                {/* Autocomplete Dropdown for To */}
                {showToDropdown && toSuggestions.length > 0 && (
                  <div className="absolute left-0 right-0 top-full mt-1 bg-white border border-slate-200 rounded-xl shadow-lg z-50 max-h-52 overflow-y-auto py-1">
                    {toSuggestions.map((s) => (
                      <button
                        key={`to-${s.station_code}`}
                        type="button"
                        onClick={() => {
                          setToStation(`${s.station_name} (${s.station_code})`);
                          setShowToDropdown(false);
                        }}
                        className="w-full px-3.5 py-2 text-left hover:bg-blue-50 flex items-center justify-between text-xs transition-colors"
                      >
                        <span className="font-semibold text-slate-800">{tStation(s.station_name)}</span>
                        <span className="font-mono font-bold text-blue-700 bg-blue-100/60 px-1.5 py-0.5 rounded text-[11px]">
                          {s.station_code}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={executeRouteSearch}
                disabled={isSearching || !fromStation.trim() || !toStation.trim()}
                className="px-6 py-2.5 bg-[#1677FF] hover:bg-blue-700 disabled:opacity-50 text-white rounded-xl text-sm font-bold transition-all shadow-xs flex items-center gap-2"
              >
                <Search className="w-4 h-4" />
                {isSearching ? t('finding_trains', 'Finding Trains...') : t('btn_find_trains', 'Find Trains')}
              </button>

              {(hasSearched || fromStation || toStation) && (
                <button
                  type="button"
                  onClick={handleReset}
                  className="px-4 py-2.5 border border-slate-200 hover:bg-slate-50 text-slate-600 rounded-xl text-xs font-semibold transition-all flex items-center gap-1.5"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  {t('btn_reset', 'Reset')}
                </button>
              )}
            </div>
          </div>
        )}

        {/* Error message alert */}
        {errorMessage && (
          <div className="mt-4 p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
            <span>{errorMessage}</span>
          </div>
        )}
      </div>

      {/* RESULTS SECTION - Rendered ONLY after user executes a search */}
      {hasSearched && (
        <div className="space-y-4">
          <div className="flex items-center justify-between px-1">
            <div className="flex items-center gap-2">
              <h2 className="font-display font-bold text-base sm:text-lg text-slate-900">
                {t('search_results', 'Search Results')}
              </h2>
              {searchResults !== null && (
                <span className="text-xs font-bold text-blue-800 bg-blue-50 border border-blue-200 px-2 py-0.5 rounded-full font-mono">
                  {searchResults.length} {searchResults.length === 1 ? t('train_found', 'train found') : t('trains_found', 'trains found')}
                </span>
              )}
            </div>
            {lastSearchQuery && (
              <span className="text-xs text-slate-500 font-medium">
                Query: <strong className="text-slate-800">{lastSearchQuery}</strong>
              </span>
            )}
          </div>

          {/* Loading Indicator */}
          {isSearching && (
            <div className="bg-white rounded-2xl border border-blue-100 p-12 text-center text-slate-500">
              <div className="w-8 h-8 border-2 border-[#1677FF] border-t-transparent rounded-full animate-spin mx-auto mb-3" />
              <p className="font-semibold text-sm text-slate-700">{t('searching_network', 'Searching Indian Railways network...')}</p>
            </div>
          )}

          {/* No Trains Found Empty State */}
          {!isSearching && searchResults && searchResults.length === 0 && (
            <div className="bg-white rounded-2xl border border-slate-200 p-8 sm:p-12 text-center">
              <div className="w-12 h-12 rounded-2xl bg-amber-50 border border-amber-200 text-amber-600 flex items-center justify-center mx-auto mb-3">
                <Train className="w-6 h-6 opacity-80" />
              </div>
              <h3 className="font-display font-bold text-base text-slate-900 mb-1">
                {t('no_trains_found', 'No trains found')}
              </h3>
              <p className="text-xs sm:text-sm text-slate-500 max-w-md mx-auto mb-4">
                {activeTab === 'number'
                  ? `No train matches "${trainQueryInput}". Please check the train number or name and try again.`
                  : `No direct or connecting trains found between "${fromStation}" and "${toStation}". Check station codes or names.`}
              </p>
              <button
                type="button"
                onClick={handleReset}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition-colors"
              >
                {t('btn_reset', 'Clear Search')}
              </button>
            </div>
          )}

          {/* Result Cards */}
          {!isSearching && searchResults && searchResults.length > 0 && (
            <div className="grid grid-cols-1 gap-3 sm:gap-4">
              {searchResults.map((train) => {
                const isDelayed = (train.current_delay_minutes || 0) > 5;
                const isSevere = (train.current_delay_minutes || 0) > 30;
                const pinned = isWatchlisted(train.train_id);

                return (
                  <div
                    key={train.train_id}
                    className="bg-white rounded-2xl border border-blue-100 p-5 hover:border-blue-300 hover:shadow-md transition-all shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    {/* Train Info */}
                    <div className="space-y-2 flex-1">
                      <div className="flex items-center gap-2.5 flex-wrap">
                        <span className="font-mono font-bold text-xs text-blue-800 bg-blue-50 px-2.5 py-0.5 rounded-md border border-blue-200">
                          #{train.train_id}
                        </span>

                        {train.train_type && (
                          <span className="text-[11px] font-semibold text-slate-600 bg-slate-100 px-2 py-0.5 rounded-md">
                            {tStatus(train.train_type)}
                          </span>
                        )}

                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-md font-mono ${
                            isSevere
                              ? 'bg-rose-100 text-rose-800 border border-rose-200'
                              : isDelayed
                              ? 'bg-amber-100 text-amber-800 border border-amber-200'
                              : 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                          }`}
                        >
                          {isSevere
                            ? `${t('delayed_badge', 'Delayed')} +${Math.round(train.current_delay_minutes)}m`
                            : isDelayed
                            ? `${t('late_badge', 'Late')} +${Math.round(train.current_delay_minutes)}m`
                            : t('on_time_badge', 'On Time')}
                        </span>

                        {/* Wishlist toggle */}
                        <button
                          type="button"
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            toggleWatchlist(train.train_id);
                          }}
                          className={`p-1 rounded-md transition-colors ${
                            pinned ? 'text-amber-500 hover:text-slate-400' : 'text-slate-300 hover:text-amber-500'
                          }`}
                          title={pinned ? 'Remove from Saved' : 'Save this train'}
                        >
                          <Star className={`w-4 h-4 ${pinned ? 'fill-amber-500' : ''}`} />
                        </button>
                      </div>

                      <Link to={`/train/${train.train_id}`}>
                        <h3 className="font-display font-bold text-base text-slate-900 hover:text-[#1677FF] transition-colors">
                          {tTrain(train.train_name)}
                        </h3>
                      </Link>

                      {/* Route details */}
                      <div className="flex items-center gap-2 text-xs text-slate-600 flex-wrap">
                        <span className="font-semibold text-slate-800">
                          {tStation(train.matched_source || train.source_station)}
                          {train.source_station_code && ` (${train.source_station_code})`}
                        </span>
                        {(train.route_departure_time || train.scheduled_departure) && (
                          <span className="font-mono text-slate-500 text-[11px]">
                            • {t('dep_time', 'Dep')}: {formatTime12h(train.route_departure_time || train.scheduled_departure)}
                          </span>
                        )}

                        <ArrowRight className="w-3.5 h-3.5 text-blue-500 shrink-0" />

                        <span className="font-semibold text-slate-800">
                          {tStation(train.matched_destination || train.destination_station)}
                          {train.destination_station_code && ` (${train.destination_station_code})`}
                        </span>
                        {(train.route_arrival_time || train.scheduled_arrival) && (
                          <span className="font-mono text-slate-500 text-[11px]">
                            • {t('arr_time', 'Arr')}: {formatTime12h(train.route_arrival_time || train.scheduled_arrival)}
                          </span>
                        )}
                      </div>

                      {/* Distance or Via summary if available */}
                      {train.intermediate_summary && (
                        <p className="text-[11px] text-slate-500">
                          <span className="font-medium text-slate-600">{t('via_label', 'Via')}:</span> {tStationList(train.intermediate_summary)}
                        </p>
                      )}

                      {/* Operational Authority, Running Days & Corridor */}
                      <div className="flex items-center gap-1.5 pt-1 flex-wrap">
                        {train.running_days && (
                          <span className="text-[10px] font-semibold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                            📅 {tDays(train.running_days)}
                          </span>
                        )}
                        {(train.responsible_zone || train.zone) && (
                          <span className="text-[10px] font-mono text-blue-800 bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                            {t('zone_label', 'Zone')}: {train.responsible_zone || train.zone}
                          </span>
                        )}
                        {train.responsible_division && (
                          <span className="text-[10px] font-mono text-indigo-800 bg-indigo-50 px-2 py-0.5 rounded border border-indigo-200">
                            {t('div_label', 'Div')}: {train.responsible_division}
                          </span>
                        )}
                        {train.responsible_corridor && (
                          <span className="text-[10px] text-slate-600 bg-slate-100 px-2 py-0.5 rounded border border-slate-200 truncate max-w-[260px]" title={train.responsible_corridor}>
                            🛤️ {train.responsible_corridor}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Right side: Action Button */}
                    <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-100">
                      <Link
                        to={`/train/${train.train_id}`}
                        className="w-full sm:w-auto px-4 py-2 bg-[#1677FF] hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition-all shadow-xs flex items-center justify-center gap-1.5"
                      >
                        <span>{t('btn_live_tracking', 'Live Tracking')}</span>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Default Empty State (Before search is performed) */}
      {!hasSearched && (
        <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-8 sm:p-12 text-center">
          <div className="w-12 h-12 rounded-2xl bg-blue-50 text-[#1677FF] flex items-center justify-center mx-auto mb-3">
            <Search className="w-6 h-6 opacity-70" />
          </div>
          <h3 className="font-display font-bold text-base text-slate-800 mb-1">
            {t('search_prompt_title', 'Search for any Indian Railways train')}
          </h3>
          <p className="text-xs sm:text-sm text-slate-500 max-w-md mx-auto">
            {t('search_prompt_desc', 'Enter a train number or name (e.g., 12259, Duronto, Rajdhani) or select source and destination stations above to see running details and schedules.')}
          </p>
        </div>
      )}
    </div>
  );
}
