import React, { useState, useEffect } from 'react';
import { Outlet, Link, useLocation } from 'react-router-dom';
import {
  Train, FileText, Activity, Building2, Star, ShieldAlert,
  Menu, X, Sparkles, Clock, ExternalLink
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import WatchlistDrawer from './WatchlistDrawer';
import LanguageSwitcher from './LanguageSwitcher';

export default function PassengerLayout() {
  const location = useLocation();
  const { t } = useLanguage();
  const {
    watchlist,
    setIsWatchlistDrawerOpen,
  } = useAuth();

  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [currentTime, setCurrentTime] = useState<string>('');

  // Live IST Clock
  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setCurrentTime(
        now.toLocaleTimeString('en-IN', {
          timeZone: 'Asia/Kolkata',
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
          hour12: true,
        }) + ' IST'
      );
    };
    updateTime();
    const timer = setInterval(updateTime, 1000);
    return () => clearInterval(timer);
  }, []);

  // Close mobile menu on route change
  useEffect(() => {
    setIsMobileMenuOpen(false);
  }, [location.pathname]);

  const passengerNavItems = [
    { path: '/', label: t('nav_train_search', 'Train Search'), icon: Train },
    { path: '/pnr', label: t('nav_pnr_enquiry', 'PNR Enquiry'), icon: FileText },
    { path: '/stations', label: t('nav_station_timetable', 'Station Timetable'), icon: Building2 },
    { path: '/station-display', label: t('nav_platform_display', 'Platform Display'), icon: Activity },
    { path: '/alerts', label: t('nav_passenger_alerts', 'Travel Alerts'), icon: ShieldAlert },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#F4F7FB] text-slate-900 selection:bg-blue-600 selection:text-white pb-16 lg:pb-0">
      {/* Top Header - Indian Railways Blue */}
      <header
        style={{ backgroundColor: '#1677FF' }}
        className="bg-[#1677FF] text-white shadow-md sticky top-0 z-[100]"
      >
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16 gap-2">
            
            {/* Left: Mobile Menu Button & Brand */}
            <div className="flex items-center gap-2 sm:gap-3">
              <button
                type="button"
                onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                className="lg:hidden p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-colors"
                aria-label="Toggle passenger menu"
              >
                {isMobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>

              <Link to="/" className="flex items-center gap-2.5 sm:gap-3 group shrink-0">
                <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-white/15 border border-white/25 flex items-center justify-center text-white shadow-xs backdrop-blur-xs">
                  <Train className="w-5 h-5 text-amber-300" />
                </div>
                <div>
                  <span className="font-display font-black text-base sm:text-lg text-white tracking-tight block">NAVRA</span>
                  <p className="text-[9px] sm:text-[10px] text-blue-100 font-medium tracking-wide hidden xs:block">
                    Intelligent Navigation & Control System
                  </p>
                </div>
              </Link>
            </div>

            {/* Middle: Passenger Navigation Links (Desktop) */}
            <nav className="hidden lg:flex items-center gap-1">
              {passengerNavItems.map(({ path, label, icon: Icon }) => {
                const isActive = path === '/'
                  ? (location.pathname === '/' || location.pathname === '/search' || location.pathname === '/passenger')
                  : (location.pathname === path || location.pathname.startsWith(`${path}/`) || location.pathname === `/passenger${path}`);
                return (
                  <Link
                    key={path}
                    to={path}
                    className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                      isActive
                        ? 'bg-white text-[#1677FF] shadow-sm font-bold'
                        : 'text-blue-100 hover:text-white hover:bg-white/15'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    {label}
                  </Link>
                );
              })}
            </nav>

            {/* Right: Language Switcher, Wishlist, IST Clock & Ops Gateway Link */}
            <div className="flex items-center gap-1.5 sm:gap-2.5">
              
              {/* IST Live Clock */}
              <div className="hidden md:flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/10 border border-white/15 text-[11px] font-mono text-blue-100">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                <span>{currentTime || 'IST Live'}</span>
              </div>

              {/* Language Switcher (EN | हिन्दी) - STRICTLY IN PASSENGER PORTAL ONLY */}
              <LanguageSwitcher />

              {/* Passenger Wishlist Button */}
              <button
                type="button"
                onClick={() => setIsWatchlistDrawerOpen(true)}
                className="relative p-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-white transition-all flex items-center gap-1.5"
                title="My Saved Journeys"
              >
                <Star className={`w-4 h-4 ${watchlist.length > 0 ? 'fill-amber-300 text-amber-300' : 'text-blue-100'}`} />
                {watchlist.length > 0 && (
                  <span className="text-[11px] font-bold text-amber-300 hidden sm:inline">
                    {watchlist.length}
                  </span>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Mobile Slide-Out Drawer Navigation */}
        {isMobileMenuOpen && (
          <div className="lg:hidden fixed inset-0 z-[150] flex">
            <div
              className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs"
              onClick={() => setIsMobileMenuOpen(false)}
            />
            <div className="relative w-4/5 max-w-xs bg-white text-slate-900 h-full shadow-2xl flex flex-col justify-between p-5 z-10 animate-in slide-in-from-left duration-200">
              <div className="space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-blue-100">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-xl bg-[#1677FF] text-white flex items-center justify-center shadow-xs">
                      <Train className="w-4 h-4 text-amber-300" />
                    </div>
                    <div>
                      <span className="font-display font-black text-base text-slate-900 block">Passenger Menu</span>
                      <span className="text-[10px] text-emerald-600 font-bold uppercase">Public Access</span>
                    </div>
                  </div>
                  <button
                    onClick={() => setIsMobileMenuOpen(false)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-blue-50"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                {/* Language Switcher in Mobile Drawer */}
                <div className="p-2.5 rounded-xl bg-blue-50 border border-blue-100 flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-700">Language / भाषा:</span>
                  <LanguageSwitcher />
                </div>

                {/* Navigation Items */}
                <nav className="space-y-1">
                  {passengerNavItems.map(({ path, label, icon: Icon }) => {
                    const isActive = path === '/'
                      ? (location.pathname === '/' || location.pathname === '/search' || location.pathname === '/passenger')
                      : (location.pathname === path || location.pathname.startsWith(`${path}/`) || location.pathname === `/passenger${path}`);
                    return (
                      <Link
                        key={path}
                        to={path}
                        onClick={() => setIsMobileMenuOpen(false)}
                        className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all ${
                          isActive
                            ? 'bg-[#1677FF] text-white shadow-xs'
                            : 'text-slate-700 hover:bg-blue-50'
                        }`}
                      >
                        <Icon className="w-4 h-4" />
                        {label}
                      </Link>
                    );
                  })}
                </nav>
              </div>

              <div className="pt-4 border-t border-blue-100 space-y-2">
                <div className="text-[11px] text-slate-500 font-mono">
                  Clock: {currentTime}
                </div>
              </div>
            </div>
          </div>
        )}
      </header>

      {/* Main Content Area */}
      <main className="flex-1">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-4 sm:py-6">
          <Outlet />
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-blue-100 bg-white/90 backdrop-blur-xs py-4 mt-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row justify-between items-center text-xs text-slate-500 gap-2">
          <span className="font-semibold text-slate-700 text-center sm:text-left">
            NAVRA — Navigation, Analysis, Visibility, Routing & Automation • Indian Railways
          </span>
          <span className="font-mono text-blue-600/70 text-center sm:text-right">
            Public Gateway • No Login Required
          </span>
        </div>
      </footer>

      {/* Bottom Mobile Navigation Bar */}
      <div className="lg:hidden fixed bottom-0 left-0 right-0 bg-white/95 backdrop-blur-md border-t border-blue-100 z-40 py-1.5 px-3 flex items-center justify-around shadow-lg">
        {passengerNavItems.slice(0, 4).map(({ path, label, icon: Icon }) => {
          const isActive = path === '/'
            ? (location.pathname === '/' || location.pathname === '/search' || location.pathname === '/passenger')
            : (location.pathname === path || location.pathname.startsWith(`${path}/`) || location.pathname === `/passenger${path}`);
          return (
            <Link
              key={path}
              to={path}
              className={`flex flex-col items-center gap-0.5 py-1 px-2.5 rounded-lg text-[10px] font-bold transition-all ${
                isActive ? 'text-[#1677FF]' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <Icon className={`w-4 h-4 ${isActive ? 'stroke-[2.5]' : ''}`} />
              <span className="truncate max-w-[65px]">{label.split(' ')[0]}</span>
            </Link>
          );
        })}
        <button
          onClick={() => setIsWatchlistDrawerOpen(true)}
          className="flex flex-col items-center gap-0.5 py-1 px-2.5 rounded-lg text-[10px] font-bold text-amber-600"
        >
          <Star className={`w-4 h-4 ${watchlist.length > 0 ? 'fill-amber-500' : ''}`} />
          <span>Wishlist ({watchlist.length})</span>
        </button>
      </div>

      {/* Saved Journeys Drawer */}
      <WatchlistDrawer />
    </div>
  );
}
