import React, { useState } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  Shield, Lock, Mail, ArrowRight, Eye, EyeOff,
  Landmark, Monitor, Building2, AlertCircle, Sparkles, CheckCircle2,
  Train, ChevronRight, MapPin
} from 'lucide-react';

export default function OperationsLogin() {
  const { login, loginAs, demoUsers } = useAuth();
  const [usernameOrEmail, setUsernameOrEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'quick' | 'credentials'>('quick');
  const navigate = useNavigate();
  const location = useLocation();

  const redirectAfterLogin = (userRole: string, divId?: string, zoneId?: string) => {
    // If Zonal Controller, directly reach Zone Control first
    if (userRole === 'ZONE_CONTROLLER') {
      navigate(`/operations/zone/${zoneId || 'ncr'}`);
      return;
    }

    if (userRole === 'DIVISION_CONTROLLER') {
      navigate(`/operations/division/${divId || 'pryj'}`);
      return;
    }

    const from = (location.state as any)?.from;
    if (from && from !== '/operations/login' && from.startsWith('/operations')) {
      navigate(from);
      return;
    }

    navigate('/operations/dashboard');
  };

  const handleSelectAccount = async (account: any) => {
    setIsLoading(true);
    setError(null);
    try {
      await loginAs(account.username || account.email);
      redirectAfterLogin(account.role, account.division_id, account.zone_id);
    } catch (err: any) {
      setError(err?.message || 'Authentication failed. Please check credentials.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleCredentialsSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!usernameOrEmail.trim() || !password.trim()) {
      setError('Please provide both Operator Username/ID and Password.');
      return;
    }
    setIsLoading(true);
    setError(null);
    try {
      await login(usernameOrEmail.trim(), password.trim());
      const savedUserStr = localStorage.getItem('railpulse_user');
      const savedUser = savedUserStr ? JSON.parse(savedUserStr) : null;
      if (savedUser && savedUser.role && savedUser.role !== 'PASSENGER') {
        redirectAfterLogin(savedUser.role, savedUser.division_id, savedUser.zone_id);
      } else {
        navigate('/operations/dashboard');
      }
    } catch (err: any) {
      setError(err?.message || 'Invalid operational credentials. Authorized personnel only.');
    } finally {
      setIsLoading(false);
    }
  };

  // The main operations portal login exposes ONLY the higher-level access profiles:
  // - NCR Zone Controller
  // - NR Zone Controller
  // - Board Admin
  // (Division Controller roles and authorization remain intact internally in backend and AuthContext)
  const operationalAccounts = demoUsers.filter(
    (u) => u.role === 'ZONE_CONTROLLER' || u.role === 'ADMIN'
  );

  return (
    <div className="min-h-screen bg-[#F4F7FB] text-slate-900 flex flex-col justify-between selection:bg-blue-600 selection:text-white">
      {/* Header - Indian Railways Blue matching Passenger Portal */}
      <header className="bg-white border-b border-blue-100 px-6 py-4 flex items-center justify-between shadow-2xs">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#1677FF] text-white flex items-center justify-center font-black shadow-md shadow-blue-500/20">
            <Train className="w-5 h-5 text-amber-300" />
          </div>
          <div>
            <span className="font-display font-black text-lg text-slate-900 tracking-tight block">NAVRA</span>
            <p className="text-[10px] text-slate-500 font-mono">Navigation, Analysis, Visibility, Routing & Automation</p>
          </div>
        </div>

      </header>

      {/* Main Login Card */}
      <main className="flex-1 flex items-center justify-center p-4 sm:p-6 my-6">
        <div className="w-full max-w-4xl grid grid-cols-1 lg:grid-cols-12 rounded-3xl bg-white border border-blue-100 shadow-xl shadow-blue-900/5 overflow-hidden">
          
          {/* Left Hero Column - Indian Railways Blue Gradient */}
          <div className="lg:col-span-5 bg-gradient-to-br from-[#1677FF] via-[#0958D9] to-[#003EB3] text-white p-8 flex flex-col justify-between border-b lg:border-b-0 lg:border-r border-blue-400/30 relative">
            <div className="space-y-4">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 border border-white/25 text-white text-[11px] font-mono font-bold backdrop-blur-xs">
                <Shield className="w-3.5 h-3.5 text-amber-300" />
                <span>RESTRICTED OPERATIONS ACCESS</span>
              </div>

              <h1 className="text-2xl sm:text-3xl font-display font-black text-white leading-tight">
                Railway Operations Portal
              </h1>

              <p className="text-xs text-blue-100 leading-relaxed">
                Authorized railway personnel only. Access sectional headway dispatching, division line clearance, terminal platform management and zonal network telemetry.
              </p>

              <div className="pt-4 border-t border-white/15 space-y-3 text-xs text-blue-100">
                <div className="flex items-center gap-2.5">
                  <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                  <span>Central CRIS / Sectional Signalling Sync</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <div className="w-2 h-2 rounded-full bg-amber-300" />
                  <span>Hierarchical Scope: Zone → Division → Station</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <div className="w-2 h-2 rounded-full bg-white" />
                  <span>Strict Server-Side Role-Based Authorization</span>
                </div>
              </div>
            </div>

            <div className="mt-8 p-3.5 rounded-2xl bg-white/10 border border-white/15 text-[11px] text-blue-100 backdrop-blur-xs">
              <span className="text-amber-300 font-bold block mb-1">Security Notice</span>
              All operational telemetry actions and schedule changes are audited under Indian Railways protocols.
            </div>
          </div>

          {/* Right Form Column */}
          <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between bg-white">
            <div>
              {/* Tab Selector */}
              <div className="flex items-center gap-2 p-1 rounded-2xl bg-slate-100 border border-slate-200 mb-6">
                <button
                  type="button"
                  onClick={() => setActiveTab('quick')}
                  className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold transition-all ${
                    activeTab === 'quick'
                      ? 'bg-[#1677FF] text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Authorized Personnel Select
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('credentials')}
                  className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold transition-all ${
                    activeTab === 'credentials'
                      ? 'bg-[#1677FF] text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Manual Credentials
                </button>
              </div>

              {/* Error Display */}
              {error && (
                <div className="mb-5 p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2.5 animate-in fade-in-50">
                  <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              {/* Tab 1: Authorized Staff Quick Fill */}
              {activeTab === 'quick' && (
                <div className="space-y-3">
                  <div className="text-xs text-slate-500 mb-2 font-medium">
                    Select an authorized higher-level operational profile to authenticate:
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {operationalAccounts.map((acc) => {
                      const isFullWidth = acc.role === 'ADMIN';
                      return (
                        <button
                          key={acc.username}
                          type="button"
                          onClick={() => handleSelectAccount(acc)}
                          disabled={isLoading}
                          className={`text-left p-4 rounded-2xl bg-blue-50/50 hover:bg-blue-50/90 border border-blue-100 hover:border-[#1677FF] transition-all group flex flex-col justify-between shadow-2xs ${
                            isFullWidth
                              ? 'sm:col-span-2 bg-gradient-to-r from-blue-50/70 via-indigo-50/40 to-blue-50/70 border-indigo-100 hover:border-[#1677FF]'
                              : ''
                          }`}
                        >
                          <div>
                            <div className="flex items-center justify-between mb-2">
                              <span className="text-[10px] font-mono font-bold text-blue-800 bg-white px-2.5 py-0.5 rounded-full border border-blue-200">
                                {acc.role === 'ADMIN' ? 'BOARD ADMIN' : 'ZONE CONTROLLER'}
                              </span>
                              <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-[#1677FF] group-hover:translate-x-0.5 transition-all" />
                            </div>
                            <div className="font-bold text-sm text-slate-900 group-hover:text-[#1677FF] transition-colors">
                              {acc.name}
                            </div>
                            <div className="text-[11px] text-slate-500 font-mono mt-1">
                              {acc.zone_id
                                ? `Zone: ${acc.zone_id.toUpperCase()} • Higher-Level Regional Control`
                                : 'All Zones & Constituent Divisions Oversight'}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Tab 2: Manual Credentials Form */}
              {activeTab === 'credentials' && (
                <form onSubmit={handleCredentialsSubmit} className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Operator ID / Username / Email
                    </label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                        <Mail className="w-4 h-4" />
                      </div>
                      <input
                        type="text"
                        value={usernameOrEmail}
                        onChange={(e) => setUsernameOrEmail(e.target.value)}
                        placeholder="e.g. ncr.zone or admin@navra.in"
                        required
                        className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 placeholder-slate-400 text-xs focus:outline-none focus:border-[#1677FF] focus:bg-white transition-colors font-mono"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Password
                    </label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                        <Lock className="w-4 h-4" />
                      </div>
                      <input
                        type={showPassword ? 'text' : 'password'}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="••••••••"
                        required
                        className="w-full pl-9 pr-10 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 placeholder-slate-400 text-xs focus:outline-none focus:border-[#1677FF] focus:bg-white transition-colors font-mono"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600"
                        title={showPassword ? 'Hide password' : 'Show password'}
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={isLoading}
                    className="w-full py-3 px-4 rounded-xl bg-[#1677FF] hover:bg-blue-600 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-md shadow-blue-500/20 transition-all mt-4 disabled:opacity-50"
                  >
                    {isLoading ? (
                      <span>Verifying Credentials...</span>
                    ) : (
                      <>
                        <Lock className="w-4 h-4" />
                        <span>Authenticate & Open Operations Console</span>
                        <ArrowRight className="w-4 h-4" />
                      </>
                    )}
                  </button>
                </form>
              )}
            </div>

            <div className="mt-8 pt-4 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-400">
              <span>Security Tier: CRIS Stage 2</span>
              <span>NAVRA Operations Console v1.2</span>
            </div>
          </div>

        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-blue-100 bg-white py-3 text-center text-[11px] text-slate-500">
        NAVRA — Navigation, Analysis, Visibility, Routing & Automation • Authorized Operational Personnel Only
      </footer>
    </div>
  );
}
