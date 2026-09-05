import React, { useState, useEffect } from 'react';
import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Train, LayoutDashboard, BarChart3, Monitor, Activity,
  Layers, Building2, Radio, Star, ShieldAlert, User,
  ChevronDown, LogOut, Sparkles, Shield, Menu, X, Clock,
  CheckCircle2, Bell, Landmark, ShieldCheck, MapPin, Lock, FileText
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import WatchlistDrawer from './WatchlistDrawer';
import NotificationCenter from './NotificationCenter';
import RoleSwitcherModal from './RoleSwitcherModal';
import LanguageSwitcher from './LanguageSwitcher';

export default function Layout() {
  const location = useLocation();
  const navigate = useNavigate();
  const { t, language } = useLanguage();
  const {
    user,
    role,
    watchlist,
    setIsWatchlistDrawerOpen,
    logout,
    isAuthenticated,
  } = useAuth();

  const [isRoleModalOpen, setIsRoleModalOpen] = useState(false);
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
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

  // Dynamic Navigation per Role
  const getNavItemsForRole = () => {
    switch (role) {
      case 'PASSENGER':
        return [
          { path: '/', label: t('nav_train_search', 'Train Search'), icon: Train },
          { path: '/pnr', label: t('nav_pnr_enquiry', 'PNR Enquiry'), icon: FileText },
          { path: '/station-display', label: t('nav_platform_display', 'Platform Display'), icon: Activity },
          { path: '/station-board', label: t('nav_station_timetable', 'Station Timetable'), icon: Building2 },
        ];
      case 'ZONE_CONTROLLER':
        return [
          { path: `/zone/${user?.zone_id || 'ncr'}`, label: t('nav_zone_control', 'Zone Control'), icon: Monitor },
          { path: `/division/${user?.authorized_divisions?.[0] || 'pryj'}`, label: t('nav_division_monitor', 'Division Monitor'), icon: Landmark },
          { path: '/corridor', label: t('nav_corridor_monitor', 'Corridor Monitor'), icon: Layers },
          { path: '/incidents', label: t('nav_incidents', 'Zonal Incidents'), icon: ShieldAlert },
          { path: '/', label: t('nav_fleet_overview', 'Fleet Overview'), icon: LayoutDashboard },
        ];
      case 'DIVISION_CONTROLLER':
        return [
          { path: `/division/${user?.division_id || 'pryj'}`, label: t('nav_division_control', 'Division Control'), icon: Landmark },
          { path: '/station-board', label: t('nav_station_timetable', 'Station Board'), icon: Building2 },
          { path: '/corridor', label: t('nav_corridor_monitor', 'Corridor Monitor'), icon: Layers },
          { path: '/incidents', label: t('nav_incidents', 'Division Incidents'), icon: ShieldAlert },
        ];
      case 'STATION_MASTER':
        return [
          { path: '/station-board', label: t('nav_station_timetable', 'Station Board & Timetable'), icon: Building2 },
          { path: '/station-display', label: t('nav_platform_display', 'Station Display (PIDS)'), icon: Activity },
          { path: '/', label: t('nav_fleet_overview', 'All Trains Overview'), icon: LayoutDashboard },
          { path: '/incidents', label: t('nav_incidents', 'Local Station Alerts'), icon: ShieldAlert },
        ];
      case 'DIVISION_STATION_MASTER':
        return [
          { path: '/station-board', label: t('nav_station_timetable', 'Division Terminal Board'), icon: Building2 },
          { path: '/station-display', label: t('nav_platform_display', 'Yard PIDS Display'), icon: Activity },
          { path: '/corridor', label: t('nav_corridor_monitor', 'Divisional Corridor Flow'), icon: Layers },
          { path: '/incidents', label: t('nav_incidents', 'Divisional Alerts & PSR'), icon: ShieldAlert },
          { path: '/', label: t('nav_fleet_overview', 'Fleet Overview'), icon: LayoutDashboard },
        ];
      case 'SECTION_CONTROLLER':
        return [
          { path: `/zone/${user?.zone_id || 'ncr'}`, label: t('nav_zone_control', 'Zone Control'), icon: Monitor },
          { path: '/corridor', label: t('nav_corridor_monitor', 'Corridor Headway Monitor'), icon: Layers },
          { path: '/control-room', label: 'Control Room Console', icon: Monitor },
          { path: '/incidents', label: t('nav_incidents', 'Incidents & PSR'), icon: ShieldAlert },
          { path: '/', label: t('nav_fleet_overview', 'Fleet Overview'), icon: LayoutDashboard },
        ];
      case 'ROUTE_SECTION_OPERATOR':
        return [
          { path: `/zone/${user?.zone_id || 'ncr'}`, label: t('nav_zone_control', 'Zone Control'), icon: Monitor },
          { path: '/corridor', label: t('nav_corridor_monitor', 'Route Block Headway'), icon: Layers },
          { path: '/control-room', label: 'Zone Telemetry Console', icon: Monitor },
          { path: '/incidents', label: t('nav_incidents', 'Route Speed Restrictions'), icon: ShieldAlert },
          { path: '/', label: t('nav_fleet_overview', 'Train Flow Tracker'), icon: LayoutDashboard },
        ];
      case 'ADMIN':
      default:
        return [
          { path: '/', label: t('nav_fleet_overview', 'Fleet Overview'), icon: LayoutDashboard },
          { path: '/zone/ncr', label: t('nav_zone_control', 'Zone Control'), icon: Monitor },
          { path: '/division/pryj', label: t('nav_division_control', 'Division Control'), icon: Landmark },
          { path: '/corridor', label: t('nav_corridor_monitor', 'Corridor Monitor'), icon: Layers },
          { path: '/incidents', label: t('nav_incidents', 'Incidents & PSR'), icon: ShieldAlert },
          { path: '/model-performance', label: t('nav_ml_metrics', 'ML Metrics'), icon: BarChart3 },
        ];
    }
  };

  const navItems = getNavItemsForRole();

  const getRoleBadgeStyle = (r: string) => {
    switch (r) {
      case 'PASSENGER':
        return 'bg-sky-100 text-sky-900 border-sky-300';
      case 'ZONE_CONTROLLER':
        return 'bg-blue-100 text-blue-900 border-blue-300';
      case 'DIVISION_CONTROLLER':
        return 'bg-indigo-100 text-indigo-900 border-indigo-300';
      case 'STATION_MASTER':
        return 'bg-emerald-100 text-emerald-900 border-emerald-300';
      case 'DIVISION_STATION_MASTER':
        return 'bg-teal-100 text-teal-900 border-teal-300';
      case 'SECTION_CONTROLLER':
        return 'bg-indigo-100 text-indigo-900 border-indigo-300';
      case 'ROUTE_SECTION_OPERATOR':
        return 'bg-cyan-100 text-cyan-900 border-cyan-300';
      case 'ADMIN':
        return 'bg-amber-100 text-amber-900 border-amber-300';
      default:
        return 'bg-blue-100 text-blue-900 border-blue-300';
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F4F7FB] text-slate-900 selection:bg-blue-600 selection:text-white pb-16 lg:pb-0">
      {/* Top Header - Vibrant Indian Railways Blue */}
      <header
        style={{ backgroundColor: '#1677FF' }}
        className="bg-[#1677FF] text-white shadow-md sticky top-0 z-[100]"
      >
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16 gap-2">
            
            {/* Left: Mobile Menu Button & Logo */}
            <div className="flex items-center gap-2 sm:gap-3">
              <button
                type="button"
                onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                className="lg:hidden p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-colors"
                aria-label="Toggle navigation menu"
              >
                {isMobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>

              <Link to="/" className="flex items-center gap-2.5 sm:gap-3 group shrink-0">
                <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-white/15 border border-white/25 flex items-center justify-center text-white shadow-xs backdrop-blur-xs">
                  <Train className="w-5 h-5 text-amber-300" />
                </div>
                <div>
                  <h1 className="font-display font-black text-base sm:text-lg text-white tracking-tight block">NAVRA</h1>
                  <p className="text-[9px] sm:text-[10px] text-blue-100 font-medium tracking-wide hidden xs:block">
                    Intelligent Navigation & Control System
                  </p>
                </div>
              </Link>
            </div>

            {/* Middle: Role-Specific Navigation Links (Desktop) */}
            <nav className="hidden lg:flex items-center gap-1">
              {navItems.map(({ path, label, icon: Icon }) => {
                const isActive = location.pathname === path;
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

            {/* Right: Controls, Live Clock, Notifications & User Avatar */}
            <div className="flex items-center gap-1.5 sm:gap-2.5">
              {/* Header Scope Indicator for Operations */}
              {role !== 'PASSENGER' && (
                <div className="hidden lg:flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-white/15 border border-white/20 text-xs backdrop-blur-xs font-mono">
                  {role === 'ADMIN' ? (
                    <span className="flex items-center gap-1 text-amber-200 font-bold text-[11px]">
                      <ShieldCheck className="w-3.5 h-3.5 text-amber-300" />
                      ALL ZONES (BOARD)
                    </span>
                  ) : role === 'ZONE_CONTROLLER' ? (
                    <span className="flex items-center gap-1 text-white font-bold text-[11px]">
                      <Landmark className="w-3.5 h-3.5 text-amber-300" />
                      ZONE: {user?.zone_id?.toUpperCase() || 'NCR'}
                    </span>
                  ) : (
                    <span className="flex items-center gap-1 text-white font-bold text-[11px]">
                      <MapPin className="w-3.5 h-3.5 text-cyan-300" />
                      {user?.division_id?.toUpperCase() || 'PRYJ'} ({user?.zone_id?.toUpperCase() || 'NCR'})
                    </span>
                  )}
                </div>
              )}

              {/* IST Live Clock (Hidden on small mobile) */}
              <div className="hidden md:flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/10 border border-white/15 text-[11px] font-mono text-blue-100">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                <span>{currentTime || 'IST Live'}</span>
              </div>

              {/* Language Switcher (EN | हिन्दी) - ONLY FOR PASSENGER */}
              {role === 'PASSENGER' && <LanguageSwitcher />}

              {/* Wishlist Button - ONLY FOR PASSENGER */}
              {role === 'PASSENGER' && (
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
              )}

              {/* Persona Switcher Quick Button */}
              <button
                type="button"
                onClick={() => setIsRoleModalOpen(true)}
                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-xs font-bold text-white transition-all"
                title="Switch Operational Persona"
              >
                <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                <span className="hidden sm:inline">Persona</span>
              </button>

              {/* Notification Center */}
              <NotificationCenter />

              {/* User Profile / Menu */}
              {isAuthenticated ? (
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
                    className="flex items-center gap-2 pl-2 pr-1.5 py-1 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-white transition-all text-xs"
                  >
                    <div className="w-6 h-6 rounded-lg bg-white text-[#1677FF] font-bold flex items-center justify-center text-[10px] shadow-xs">
                      {user?.name ? user.name.charAt(0).toUpperCase() : 'U'}
                    </div>
                    <span className="font-semibold text-xs hidden sm:inline truncate max-w-[90px]">
                      {user?.name?.split(' ')[0] || 'User'}
                    </span>
                    <ChevronDown className="w-3.5 h-3.5 opacity-80" />
                  </button>

                  {/* Dropdown Menu */}
                  {isUserMenuOpen && (
                    <div
                      className="absolute right-0 mt-2 w-72 bg-white rounded-2xl shadow-xl shadow-blue-950/15 border border-blue-100 p-2 z-50 text-slate-800 animate-in fade-in-50 duration-100"
                      onClick={() => setIsUserMenuOpen(false)}
                    >
                      <div className="p-2.5 border-b border-blue-50">
                        <p className="font-bold text-sm text-slate-900 truncate">{user?.name}</p>
                        <p className="text-xs text-slate-500 truncate font-mono">{user?.email}</p>
                        <div className="mt-2 flex items-center gap-1.5 flex-wrap">
                          <span className={`text-[10px] font-mono px-2 py-0.5 rounded-md border font-bold ${getRoleBadgeStyle(role)}`}>
                            {role.replace(/_/g, ' ')}
                          </span>
                          {user?.zone_id && (
                            <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-blue-50 text-blue-800 border border-blue-200">
                              🏛️ {user.zone_id.toUpperCase()}
                            </span>
                          )}
                          {user?.division_id && (
                            <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-800 border border-indigo-200">
                              📍 {user.division_id.toUpperCase()}
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="p-1 space-y-0.5">
                        <button
                          onClick={() => setIsRoleModalOpen(true)}
                          className="w-full text-left px-3 py-2 text-xs text-slate-700 hover:bg-blue-50/80 rounded-lg flex items-center justify-between font-semibold transition-colors"
                        >
                          <span className="flex items-center gap-2">
                            <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                            Switch Persona
                          </span>
                          <span className="text-[10px] text-blue-700 font-bold bg-blue-50 px-1.5 py-0.5 rounded">
                            6 Roles
                          </span>
                        </button>
                      </div>
                      <div className="pt-1 border-t border-blue-50">
                        <button
                          onClick={() => {
                            setIsUserMenuOpen(false);
                            logout();
                            navigate('/login');
                          }}
                          className="w-full text-left px-3 py-2 text-xs text-rose-600 hover:bg-rose-50 rounded-lg flex items-center gap-2 font-semibold transition-colors"
                        >
                          <LogOut className="w-3.5 h-3.5" />
                          Sign Out
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <Link
                  to="/login"
                  className="px-3 py-1.5 rounded-xl bg-white text-[#1677FF] font-bold text-xs shadow-sm hover:bg-blue-50 transition-colors"
                >
                  Sign In
                </Link>
              )}
            </div>
          </div>
        </div>

        {/* Mobile Slide-Out Drawer Navigation */}
        {isMobileMenuOpen && (
          <div className="lg:hidden fixed inset-0 z-[150] flex">
            {/* Backdrop */}
            <div
              className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs"
              onClick={() => setIsMobileMenuOpen(false)}
            />
            {/* Drawer */}
            <div className="relative w-4/5 max-w-xs bg-white text-slate-900 h-full shadow-2xl flex flex-col justify-between p-5 z-10 animate-in slide-in-from-left duration-200">
              <div className="space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-blue-100">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-xl bg-[#1677FF] text-white flex items-center justify-center shadow-xs">
                      <Train className="w-4 h-4 text-amber-300" />
                    </div>
                    <span className="font-display font-black text-base text-slate-900">NAVRA Menu</span>
                  </div>
                  <button
                    onClick={() => setIsMobileMenuOpen(false)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-blue-50"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                {/* Role Pill */}
                <div className="p-3 rounded-xl bg-blue-50 border border-blue-100">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-blue-700 block mb-1">Active Role</span>
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-xs text-slate-900">{role.replace(/_/g, ' ')}</span>
                    <button
                      onClick={() => {
                        setIsMobileMenuOpen(false);
                        setIsRoleModalOpen(true);
                      }}
                      className="text-[11px] font-bold text-blue-700 hover:underline"
                    >
                      Change →
                    </button>
                  </div>
                </div>

                {/* Language Switcher in Mobile Drawer - ONLY FOR PASSENGER */}
                {role === 'PASSENGER' && (
                  <div className="p-2.5 rounded-xl bg-blue-50 border border-blue-100 flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-700">Language / भाषा:</span>
                    <LanguageSwitcher />
                  </div>
                )}

                {/* Navigation Items */}
                <nav className="space-y-1">
                  {navItems.map(({ path, label, icon: Icon }) => {
                    const isActive = location.pathname === path;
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
                <div className="flex items-center justify-between text-[11px] text-slate-500 font-mono">
                  <span>Clock: {currentTime}</span>
                </div>
                {isAuthenticated ? (
                  <button
                    onClick={() => {
                      setIsMobileMenuOpen(false);
                      logout();
                      navigate('/login');
                    }}
                    className="w-full py-2 px-3 rounded-xl bg-rose-50 text-rose-600 font-bold text-xs flex items-center justify-center gap-2"
                  >
                    <LogOut className="w-4 h-4" /> Sign Out
                  </button>
                ) : (
                  <Link
                    to="/login"
                    onClick={() => setIsMobileMenuOpen(false)}
                    className="w-full py-2.5 px-3 rounded-xl bg-[#1677FF] text-white font-bold text-xs flex items-center justify-center"
                  >
                    Sign In to Portal
                  </Link>
                )}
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
            NAVRA — Navigation, Analysis, Visibility, Routing & Automation
          </span>
          <span className="font-mono text-blue-600/70 text-center sm:text-right">
            Sectional Machine Learning & Headway Propagation
          </span>
        </div>
      </footer>

      {/* Bottom Mobile Navigation Bar for Quick Thumb Navigation */}
      <div className="lg:hidden fixed bottom-0 left-0 right-0 bg-white/95 backdrop-blur-md border-t border-blue-100 z-40 py-1.5 px-3 flex items-center justify-around shadow-lg">
        {navItems.slice(0, 4).map(({ path, label, icon: Icon }) => {
          const isActive = location.pathname === path;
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
        {role === 'PASSENGER' && (
          <button
            onClick={() => setIsWatchlistDrawerOpen(true)}
            className="flex flex-col items-center gap-0.5 py-1 px-2.5 rounded-lg text-[10px] font-bold text-amber-600"
          >
            <Star className={`w-4 h-4 ${watchlist.length > 0 ? 'fill-amber-500' : ''}`} />
            <span>Wishlist ({watchlist.length})</span>
          </button>
        )}
      </div>

      {/* Drawers & Modals (Watchlist only active for Passenger) */}
      {role === 'PASSENGER' && <WatchlistDrawer />}
      <RoleSwitcherModal
        isOpen={isRoleModalOpen}
        onClose={() => setIsRoleModalOpen(false)}
      />
    </div>
  );
}
