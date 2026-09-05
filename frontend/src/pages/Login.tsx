import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { UserRole } from '../types';
import {
  Train, Shield, User, Building2, Monitor, ArrowRight,
  Lock, Mail, CheckCircle2, Sparkles, Zap, Radio, Landmark,
  Compass, Cpu
} from 'lucide-react';

export default function Login() {
  const { login, loginAs, demoUsers, user } = useAuth();
  const [email, setEmail] = useState('prayagraj.division');
  const [password, setPassword] = useState('Demo@123');
  const [selectedRole, setSelectedRole] = useState<string>('DIVISION_CONTROLLER');
  const [isLoading, setIsLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<'quick' | 'credentials'>('quick');
  const navigate = useNavigate();

  const handleSelectAccount = async (account: any) => {
    setIsLoading(true);
    try {
      await loginAs(account.username || account.email);
      if (account.role === 'DIVISION_CONTROLLER') {
        navigate(`/division/${account.division_id || 'pryj'}`);
      } else if (account.role === 'ZONE_CONTROLLER') {
        navigate(`/zone/${account.zone_id || 'ncr'}`);
      } else if (account.role === 'ADMIN') {
        navigate('/zone/ncr');
      } else {
        navigate('/');
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleCredentialsSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      await login(email, password, selectedRole);
      if (selectedRole === 'DIVISION_CONTROLLER') {
        navigate('/division/pryj');
      } else if (selectedRole === 'ZONE_CONTROLLER') {
        navigate('/zone/ncr');
      } else if (selectedRole === 'ADMIN') {
        navigate('/zone/ncr');
      } else {
        navigate('/');
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  const roleIcons: Record<string, React.ReactNode> = {
    PASSENGER: <User className="w-5 h-5 text-sky-700" />,
    DIVISION_CONTROLLER: <Landmark className="w-5 h-5 text-indigo-700" />,
    ZONE_CONTROLLER: <Monitor className="w-5 h-5 text-blue-700" />,
    ADMIN: <Shield className="w-5 h-5 text-amber-700" />,
    STATION_MASTER: <Building2 className="w-5 h-5 text-emerald-700" />,
    DIVISION_STATION_MASTER: <Landmark className="w-5 h-5 text-teal-700" />,
  };

  const getRoleBadgeStyle = (r: string) => {
    switch (r) {
      case 'PASSENGER':
        return 'bg-sky-50 text-sky-800 border-sky-200';
      case 'ZONE_CONTROLLER':
        return 'bg-blue-50 text-blue-800 border-blue-200';
      case 'DIVISION_CONTROLLER':
        return 'bg-indigo-50 text-indigo-800 border-indigo-200';
      case 'ADMIN':
        return 'bg-amber-50 text-amber-800 border-amber-200';
      default:
        return 'bg-slate-50 text-slate-800 border-slate-200';
    }
  };

  return (
    <div className="min-h-[82vh] flex items-center justify-center py-6">
      <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        
        {/* Left Column: Indian Railways Identity */}
        <div className="lg:col-span-5 bg-gradient-to-br from-[#1677FF] via-[#0958D9] to-[#003EB3] text-white rounded-2xl p-8 flex flex-col justify-between shadow-xl shadow-blue-600/20 relative overflow-hidden border border-blue-400/30">
          <div className="relative z-10">
            {/* Logo */}
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl bg-white/15 border border-white/25 flex items-center justify-center text-white shadow-inner backdrop-blur-xs">
                <Train className="w-6 h-6 text-amber-300" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="font-display font-black text-2xl text-white tracking-tight">NAVRA</h2>
                  <span className="text-[9px] bg-white/20 text-white border border-white/30 px-1.5 py-0.5 rounded font-mono font-bold">
                    v1.2 PRO
                  </span>
                </div>
                <p className="text-xs text-blue-100 font-mono font-semibold">INTELLIGENT NAVIGATION & CONTROL SYSTEM</p>
              </div>
            </div>

            <div className="mt-7 space-y-2.5">
              <h3 className="font-display font-bold text-xl text-white leading-snug">
                Navigation, Analysis, Visibility, Routing & Automation
              </h3>
              <p className="text-xs text-blue-100/90 leading-relaxed">
                Log in to experience dedicated workspaces engineered for passenger travel updates, station platform synchronization, and sectional headway control.
              </p>
            </div>

            {/* Role Capabilities Quick List */}
            <div className="mt-6 space-y-2">
              <div className="p-2.5 rounded-xl bg-white/10 border border-white/10 text-xs backdrop-blur-xs">
                <span className="font-bold text-sky-200 block mb-0.5">🚆 Passenger Experience</span>
                <span className="text-blue-100/80 text-[11px]">Next-stop countdowns, live status, bilingual audio & saved journeys.</span>
              </div>

              <div className="p-2.5 rounded-xl bg-white/10 border border-white/10 text-xs backdrop-blur-xs">
                <span className="font-bold text-indigo-200 block mb-0.5">📍 Division Controllers (PRYJ & DLI)</span>
                <span className="text-blue-100/80 text-[11px]">Division yard management, active train lists, line dispatch & delay intervention.</span>
              </div>

              <div className="p-2.5 rounded-xl bg-white/10 border border-white/10 text-xs backdrop-blur-xs">
                <span className="font-bold text-blue-200 block mb-0.5">🏛️ Zone Controllers (NCR & NR)</span>
                <span className="text-blue-100/80 text-[11px]">Multi-division oversight, corridor flow, PSR restrictions & zonal punctuality.</span>
              </div>

              <div className="p-2.5 rounded-xl bg-white/10 border border-white/10 text-xs backdrop-blur-xs">
                <span className="font-bold text-amber-200 block mb-0.5">🛡️ Railway Board Super Admin</span>
                <span className="text-blue-100/80 text-[11px]">All-India fleet visibility, cross-zonal telemetry & full authorization override.</span>
              </div>
            </div>
          </div>

          <div className="pt-6 border-t border-white/15 flex items-center justify-between text-[11px] text-blue-100 relative z-10">
            <span>Ministry of Railways • CRIS Central</span>
            <span className="flex items-center gap-1.5 text-emerald-300 font-medium">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" /> Live Telemetry Feed
            </span>
          </div>
        </div>

        {/* Right Column: Clean Modern Blue Box */}
        <div className="lg:col-span-7 bg-white border border-blue-100 rounded-2xl p-6 sm:p-8 shadow-xl shadow-blue-950/5 flex flex-col justify-between">
          <div>
            {/* Tab switch */}
            <div className="flex rounded-xl bg-blue-50/60 p-1 border border-blue-100 mb-6">
              <button
                type="button"
                onClick={() => setActiveTab('quick')}
                className={`flex-1 py-2 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-2 ${
                  activeTab === 'quick'
                    ? 'bg-[#1677FF] text-white shadow-xs'
                    : 'text-slate-600 hover:text-blue-900 hover:bg-blue-100/40'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                1-Click Persona Login
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('credentials')}
                className={`flex-1 py-2 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-2 ${
                  activeTab === 'credentials'
                    ? 'bg-[#1677FF] text-white shadow-xs'
                    : 'text-slate-600 hover:text-blue-900 hover:bg-blue-100/40'
                }`}
              >
                <Lock className="w-3.5 h-3.5" />
                Staff Credentials
              </button>
            </div>

            {activeTab === 'quick' ? (
              <div className="space-y-3.5">
                <div>
                  <h4 className="font-display font-bold text-base text-slate-900">Select Operational Persona</h4>
                  <p className="text-xs text-blue-800/70 font-medium">
                    Choose one of 6 official accounts to test realistic RBAC authority:
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[440px] overflow-y-auto pr-1">
                  {demoUsers.map((u) => {
                    const isCurrent = !!user && (
                      (user.id && u.id && user.id === u.id) ||
                      (user.username && u.username && user.username.toLowerCase() === u.username.toLowerCase()) ||
                      (user.email && u.email && user.email.toLowerCase() === u.email.toLowerCase())
                    );
                    return (
                      <button
                        key={u.username || u.email}
                        type="button"
                        onClick={() => handleSelectAccount(u)}
                        disabled={isLoading}
                        className={`text-left p-3.5 rounded-xl border transition-all text-slate-900 group ${
                          isCurrent
                            ? 'bg-blue-50/80 border-[#1677FF] ring-2 ring-blue-600/20 shadow-xs'
                            : 'bg-white border-blue-100/80 hover:border-blue-300 hover:bg-blue-50/40 hover:shadow-xs'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-2">
                          <div className="p-2 rounded-lg bg-blue-50/80 border border-blue-100">
                            {roleIcons[u.role] || <User className="w-5 h-5 text-blue-700" />}
                          </div>
                          <div className="flex items-center gap-1.5">
                            {isCurrent && (
                              <span className="flex items-center gap-1 text-[10px] font-bold text-[#1677FF] bg-blue-100/80 px-2 py-0.5 rounded-full border border-blue-300">
                                <CheckCircle2 className="w-3 h-3 text-[#1677FF]" /> Active
                              </span>
                            )}
                            <span className={`text-[10px] font-mono px-2 py-0.5 rounded border font-bold ${getRoleBadgeStyle(u.role)}`}>
                              {u.role.replace(/_/g, ' ')}
                            </span>
                          </div>
                        </div>
                        <h5 className="font-display font-bold text-sm text-slate-900">{u.name}</h5>
                        <p className="text-[11px] text-slate-500 line-clamp-2 mt-1 leading-snug">
                          {u.description}
                        </p>
                        <div className="flex items-center gap-1.5 mt-2 flex-wrap">
                          {u.division_id && (
                            <span className="text-[10px] font-mono text-indigo-800 bg-indigo-50 px-1.5 py-0.5 rounded border border-indigo-200">
                              DIV: {u.division_id.toUpperCase()}
                            </span>
                          )}
                          {u.zone_id && (
                            <span className="text-[10px] font-mono text-blue-800 bg-blue-50 px-1.5 py-0.5 rounded border border-blue-200">
                              ZONE: {u.zone_id.toUpperCase()}
                            </span>
                          )}
                        </div>
                        <div className="mt-3 flex items-center justify-between text-[11px] text-[#1677FF] font-bold">
                          <span>Sign In & Launch</span>
                          <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : (
              <form onSubmit={handleCredentialsSubmit} className="space-y-4">
                <div>
                  <h4 className="font-display font-bold text-base text-slate-900">Sign In with Credentials</h4>
                  <p className="text-xs text-blue-800/70 font-medium">Enter your assigned railway staff username and password</p>
                </div>

                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Email Address
                    </label>
                    <div className="relative">
                      <Mail className="w-4 h-4 text-blue-600/60 absolute left-3 top-2.5" />
                      <input
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="w-full bg-white border border-blue-200 rounded-xl pl-9 pr-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100 shadow-xs"
                        placeholder="officer@navra.in"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Password
                    </label>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-blue-600/60 absolute left-3 top-2.5" />
                      <input
                        type="password"
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="w-full bg-white border border-blue-200 rounded-xl pl-9 pr-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100 shadow-xs"
                        placeholder="••••••••"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Assigned Role
                    </label>
                    <select
                      value={selectedRole}
                      onChange={(e) => setSelectedRole(e.target.value)}
                      className="w-full bg-white border border-blue-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100 shadow-xs font-medium"
                    >
                      <option value="PASSENGER">Passenger (Tracking, Alerts & Wishlist)</option>
                      <option value="DIVISION_CONTROLLER">Division Controller (Prayagraj / Delhi Division Yard & Trains)</option>
                      <option value="ZONE_CONTROLLER">Zone Controller (North Central / Northern Zone Headway)</option>
                      <option value="ADMIN">Super Admin (CRIS & Railway Board Central View)</option>
                    </select>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full py-2.5 rounded-xl bg-[#1677FF] hover:bg-[#0958D9] text-white font-bold text-xs shadow-md shadow-blue-500/20 transition-all flex items-center justify-center gap-2 mt-4"
                >
                  {isLoading ? 'Signing In...' : 'Sign In & Launch Dashboard'}
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>
            )}
          </div>

          <div className="mt-6 pt-4 border-t border-blue-100 flex items-center justify-between text-xs text-slate-500">
            <span className="text-blue-900/70 font-medium">Direct Public Access</span>
            <button
              onClick={() => handleSelectAccount({ role: 'PASSENGER', email: 'passenger@railpulse.in', username: 'passenger' })}
              className="text-blue-700 hover:text-blue-900 hover:underline font-bold transition-colors"
            >
              Continue as Passenger →
            </button>
          </div>
        </div>

      </div>
    </div>
  );
}
