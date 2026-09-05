import React, { useState, useEffect } from 'react';
import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Train, LayoutDashboard, BarChart3, Monitor, Activity,
  Layers, Building2, Radio, ShieldAlert, User,
  ChevronDown, LogOut, Sparkles, Shield, Menu, X, Clock,
  CheckCircle2, Bell, Landmark, ShieldCheck, MapPin, Lock
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import NotificationCenter from './NotificationCenter';

export default function OperationsLayout() {
  const location = useLocation();
  const navigate = useNavigate();
  const {
    user,
    role,
    logout,
    isAuthenticated,
  } = useAuth();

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

  // Dynamic Navigation per Role for Operations Portal
  const getNavItemsForRole = () => {
    switch (role) {
      case 'ZONE_CONTROLLER':
        return [
          { path: `/operations/zone/${user?.zone_id || 'ncr'}`, label: 'Zone Control', icon: Monitor },
          { path: `/operations/division/${user?.authorized_divisions?.[0] || 'pryj'}`, label: 'Division Monitor', icon: Landmark },
          { path: '/operations/corridor', label: 'Corridor Monitor', icon: Layers },
          { path: '/operations/incidents', label: 'Zonal Incidents', icon: ShieldAlert },
          { path: '/operations/dashboard', label: 'Fleet Overview', icon: LayoutDashboard },
        ];
      case 'DIVISION_CONTROLLER':
        return [
          { path: `/operations/division/${user?.division_id || 'pryj'}`, label: 'Division Control', icon: Landmark },
          { path: '/operations/station-board', label: 'Station Board', icon: Building2 },
          { path: '/operations/corridor', label: 'Corridor Monitor', icon: Layers },
          { path: '/operations/incidents', label: 'Division Incidents', icon: ShieldAlert },
        ];
      case 'STATION_MASTER':
        return [
          { path: '/operations/station-board', label: 'Station Board & Timetable', icon: Building2 },
          { path: '/operations/station-display', label: 'Yard PIDS Display', icon: Activity },
          { path: '/operations/dashboard', label: 'All Trains Overview', icon: LayoutDashboard },
          { path: '/operations/incidents', label: 'Local Station Alerts', icon: ShieldAlert },
        ];
      case 'DIVISION_STATION_MASTER':
        return [
          { path: '/operations/station-board', label: 'Division Terminal Board', icon: Building2 },
          { path: '/operations/station-display', label: 'Yard PIDS Display', icon: Activity },
          { path: '/operations/corridor', label: 'Divisional Flow', icon: Layers },
          { path: '/operations/incidents', label: 'Alerts & PSR', icon: ShieldAlert },
          { path: '/operations/dashboard', label: 'Fleet Overview', icon: LayoutDashboard },
        ];
      case 'SECTION_CONTROLLER':
        return [
          { path: `/operations/zone/${user?.zone_id || 'ncr'}`, label: 'Zone Control', icon: Monitor },
          { path: '/operations/corridor', label: 'Headway Monitor', icon: Layers },
          { path: '/operations/control-room', label: 'Control Room Console', icon: Monitor },
          { path: '/operations/incidents', label: 'Incidents & PSR', icon: ShieldAlert },
          { path: '/operations/dashboard', label: 'Fleet Overview', icon: LayoutDashboard },
        ];
      case 'ROUTE_SECTION_OPERATOR':
        return [
          { path: `/operations/zone/${user?.zone_id || 'ncr'}`, label: 'Zone Control', icon: Monitor },
          { path: '/operations/corridor', label: 'Route Headway', icon: Layers },
          { path: '/operations/control-room', label: 'Telemetry Console', icon: Monitor },
          { path: '/operations/incidents', label: 'Route Restrictions', icon: ShieldAlert },
          { path: '/operations/dashboard', label: 'Train Flow Tracker', icon: LayoutDashboard },
        ];
      case 'ADMIN':
      default:
        return [
          { path: '/operations/dashboard', label: 'Fleet Overview', icon: LayoutDashboard },
          { path: '/operations/zone/ncr', label: 'Zone Control', icon: Monitor },
          { path: '/operations/division/pryj', label: 'Division Control', icon: Landmark },
          { path: '/operations/corridor', label: 'Corridor Monitor', icon: Layers },
          { path: '/operations/incidents', label: 'Incidents & PSR', icon: ShieldAlert },
          { path: '/operations/model-performance', label: 'ML Metrics', icon: BarChart3 },
        ];
    }
  };

  const navItems = getNavItemsForRole();

  const handleSignOut = () => {
    setIsUserMenuOpen(false);
    logout();
    navigate('/operations/login');
  };

  const getRoleBadgeStyle = (r: string) => {
    switch (r) {
      case 'ZONE_CONTROLLER':
        return 'bg-blue-100 text-blue-900 border-blue-300';
      case 'DIVISION_CONTROLLER':
        return 'bg-indigo-100 text-indigo-900 border-indigo-300';
      case 'STATION_MASTER':
        return 'bg-emerald-100 text-emerald-900 border-emerald-300';
      case 'ADMIN':
        return 'bg-amber-100 text-amber-900 border-amber-300';
      default:
        return 'bg-slate-100 text-slate-800 border-slate-300';
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F4F7FB] text-slate-900 selection:bg-blue-600 selection:text-white pb-16 lg:pb-0">
      {/* Top Operations Header - Vibrant Indian Railways Blue matching Passenger Portal */}
      <header
        style={{ backgroundColor: '#1677FF' }}
        className="bg-[#1677FF] text-white shadow-md sticky top-0 z-[100]"
      >
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16 gap-2">
            
            {/* Left: Mobile Menu & Logo */}
            <div className="flex items-center gap-2 sm:gap-3">
              <button
                type="button"
                onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                className="lg:hidden p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-colors"
                aria-label="Toggle operations navigation"
              >
                {isMobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>

              <Link to="/operations/dashboard" className="flex items-center gap-2.5 sm:gap-3 group shrink-0">
                <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-white/15 border border-white/25 flex items-center justify-center text-white shadow-xs backdrop-blur-xs">
                  <Shield className="w-5 h-5 text-amber-300" />
                </div>
                <div>
                  <span className="font-display font-black text-base sm:text-lg text-white tracking-tight block">NAVRA</span>
                  <p className="text-[9px] sm:text-[10px] text-blue-100 font-medium tracking-wide hidden xs:block">
                    Intelligent Navigation & Control System
                  </p>
                </div>
              </Link>
            </div>

            {/* Middle: Operations Navigation Links (Desktop) */}
            <nav className="hidden lg:flex items-center gap-1">
              {navItems.map(({ path, label, icon: Icon }) => {
                const isActive = location.pathname === path || (path !== '/operations/dashboard' && location.pathname.startsWith(path));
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

            {/* Right: Scope Indicator, Clock, Notifications & Operator Menu */}
            <div className="flex items-center gap-1.5 sm:gap-2.5">
              {/* Header Scope Indicator */}
              <div className="hidden lg:flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-white/15 border border-white/20 text-xs font-mono backdrop-blur-xs">
                {role === 'ADMIN' ? (
                  <span className="flex items-center gap-1 text-amber-200 font-bold text-[11px]">
                    <ShieldCheck className="w-3.5 h-3.5 text-amber-300" />
                    RAILWAY BOARD (ALL ZONES)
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

              {/* IST Live Clock */}
              <div className="hidden md:flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/10 border border-white/15 text-[11px] font-mono text-blue-100">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                <span>{currentTime || 'IST Live'}</span>
              </div>

              {/* Notification Center */}
              <NotificationCenter />

              {/* User Menu / Sign Out */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
                  className="flex items-center gap-2 pl-2 pr-1.5 py-1 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-white transition-all text-xs"
                >
                  <div className="w-6 h-6 rounded-lg bg-white text-[#1677FF] font-black flex items-center justify-center text-[10px] shadow-xs">
                    {user?.name ? user.name.charAt(0).toUpperCase() : 'O'}
                  </div>
                  <span className="font-semibold text-xs hidden sm:inline truncate max-w-[100px]">
                    {user?.name?.split(' ')[0] || 'Operator'}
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

                    <div className="pt-2 border-t border-blue-50">
                      <button
                        onClick={handleSignOut}
                        className="w-full text-left px-3 py-2 text-xs text-rose-600 hover:bg-rose-50 rounded-lg flex items-center gap-2 font-semibold transition-colors"
                      >
                        <LogOut className="w-3.5 h-3.5" />
                        Sign Out (End Operations Session)
                      </button>
                    </div>
                  </div>
                )}
              </div>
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
                    <div className="w-8 h-8 rounded-xl bg-[#1677FF] text-white flex items-center justify-center shadow-xs font-bold">
                      <Shield className="w-4 h-4 text-amber-300" />
                    </div>
                    <div>
                      <span className="font-display font-black text-base text-slate-900 block">Operations</span>
                      <span className="text-[10px] text-blue-700 font-bold uppercase">Staff Console</span>
                    </div>
                  </div>
                  <button
                    onClick={() => setIsMobileMenuOpen(false)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-blue-50"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                {/* Active Scope Pill */}
                <div className="p-3 rounded-xl bg-blue-50 border border-blue-100">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-blue-700 block mb-1">Active Identity</span>
                  <div className="font-bold text-xs text-slate-900">{user?.name}</div>
                  <div className="text-[11px] font-mono text-slate-500 mt-0.5">{role.replace(/_/g, ' ')}</div>
                </div>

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
                <div className="text-[11px] text-slate-500 font-mono">
                  Clock: {currentTime}
                </div>
                <button
                  onClick={handleSignOut}
                  className="w-full py-2.5 px-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-600 font-bold text-xs flex items-center justify-center gap-2"
                >
                  <LogOut className="w-4 h-4" />
                  Sign Out
                </button>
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
            Secured Railway Operations Network • Role-Based Access Control Active
          </span>
        </div>
      </footer>
    </div>
  );
}
