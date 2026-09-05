import React from 'react';
import { Link } from 'react-router-dom';
import {
  Train, Users, Shield, ArrowRight, Activity, Search,
  FileText, Clock, Radio, Landmark, Layers, Sparkles, CheckCircle2, Lock
} from 'lucide-react';

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-[#F4F7FB] flex flex-col justify-between selection:bg-blue-600 selection:text-white">
      {/* Header */}
      <header className="bg-white border-b border-blue-100 shadow-xs sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#1677FF] flex items-center justify-center text-white shadow-md shadow-blue-500/20">
              <Train className="w-5 h-5 text-amber-300" />
            </div>
            <div>
              <span className="font-display font-black text-xl text-slate-900 tracking-tight block">NAVRA</span>
              <p className="text-[10px] text-slate-500 font-medium tracking-wide">
                Intelligent Navigation & Control System • Indian Railways
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Link
              to="/operations/login"
              className="text-xs font-bold text-slate-700 hover:text-[#1677FF] px-3 py-1.5 rounded-lg border border-slate-200 hover:border-blue-200 bg-white transition-all flex items-center gap-1.5"
            >
              <Lock className="w-3.5 h-3.5 text-slate-400" />
              Staff Login
            </Link>
            <Link
              to="/passenger"
              className="text-xs font-bold text-white bg-[#1677FF] hover:bg-blue-600 px-3.5 py-1.5 rounded-lg shadow-sm transition-all flex items-center gap-1"
            >
              Passenger Portal →
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <main className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 w-full flex flex-col items-center justify-center">
        <div className="text-center max-w-3xl mb-12 sm:mb-16">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 border border-blue-200 text-[#1677FF] text-xs font-bold font-mono mb-4 shadow-2xs">
            <Sparkles className="w-3.5 h-3.5 text-amber-500" />
            <span>SIH 2026 • PS 26028 • SECTIONAL ETA PLATFORM</span>
          </div>

          <h1 className="text-3xl sm:text-5xl font-display font-black text-slate-900 tracking-tight leading-tight">
            Next-Generation Railway Intelligence & Dynamic ETA
          </h1>

          <p className="mt-4 text-sm sm:text-base text-slate-600 leading-relaxed max-w-2xl mx-auto">
            Choose your gateway below. Passengers enjoy instant public train lookup and PNR tracking with no login required, while authorized operational personnel access protected sectional dispatch and zonal control.
          </p>
        </div>

        {/* Dual Portal Gateway Selection */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 w-full max-w-5xl items-stretch">
          
          {/* 1. PASSENGER PORTAL CARD (Completely Public, No Login) */}
          <div className="bg-white rounded-3xl p-7 sm:p-9 border border-blue-100 shadow-xl shadow-blue-900/5 hover:shadow-2xl hover:shadow-blue-900/10 hover:border-blue-300 transition-all flex flex-col justify-between relative group overflow-hidden">
            <div className="absolute top-0 right-0 bg-gradient-to-l from-emerald-50 to-transparent p-6 pointer-events-none">
              <span className="text-[11px] font-mono font-bold text-emerald-700 bg-emerald-100/80 border border-emerald-300 px-2.5 py-1 rounded-full uppercase tracking-wider">
                Public Access • No Login
              </span>
            </div>

            <div>
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-sky-500 to-blue-600 text-white flex items-center justify-center mb-6 shadow-md shadow-blue-500/20 group-hover:scale-105 transition-transform">
                <Users className="w-7 h-7" />
              </div>

              <div className="space-y-2">
                <h2 className="text-2xl font-display font-black text-slate-900">
                  Passenger Portal
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                  Search trains, check PNR, view train status and access passenger information.
                </p>
              </div>

              {/* Feature Checklist */}
              <div className="mt-6 space-y-2.5 pt-6 border-t border-slate-100 text-xs text-slate-700">
                <div className="flex items-center gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                  <span>Train search from source → destination & train number lookup</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                  <span>Real-time running status, delay analysis & humanized locations</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                  <span>PNR Enquiry with live confirmation probability & coach guide</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                  <span>Bilingual audio station announcements (English & हिन्दी)</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                  <span>12-hour AM/PM schedule times & Station Timetable</span>
                </div>
              </div>
            </div>

            <div className="mt-8 pt-4">
              <Link
                to="/passenger"
                className="w-full py-3.5 px-6 rounded-2xl bg-[#1677FF] hover:bg-blue-600 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-md shadow-blue-600/20 hover:shadow-lg transition-all"
              >
                <span>Enter Passenger Portal</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </Link>
              <p className="text-center text-[11px] text-slate-400 mt-2 font-medium">
                No username or password required • Open immediately
              </p>
            </div>
          </div>

          {/* 2. RAILWAY OPERATIONS PORTAL CARD (Login First) */}
          <div className="bg-white rounded-3xl p-7 sm:p-9 border border-blue-100 shadow-xl shadow-blue-900/5 hover:shadow-2xl hover:shadow-blue-900/10 hover:border-blue-300 transition-all flex flex-col justify-between relative group overflow-hidden">
            <div className="absolute top-0 right-0 bg-gradient-to-l from-blue-50 to-transparent p-6 pointer-events-none">
              <span className="text-[11px] font-mono font-bold text-[#1677FF] bg-blue-50 border border-blue-200 px-2.5 py-1 rounded-full uppercase tracking-wider">
                Authorized Personnel Only
              </span>
            </div>

            <div>
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-[#1677FF] to-[#0958D9] text-white flex items-center justify-center mb-6 shadow-md shadow-blue-500/20 group-hover:scale-105 transition-transform font-bold">
                <Shield className="w-7 h-7 text-amber-300" />
              </div>

              <div className="space-y-2">
                <h2 className="text-2xl font-display font-black text-slate-900">
                  Railway Operations Portal
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                  Authorized railway personnel — monitor railway operations, trains, alerts, analytics and operational information.
                </p>
              </div>

              {/* Operations Feature Checklist */}
              <div className="mt-6 space-y-2.5 pt-6 border-t border-slate-100 text-xs text-slate-700">
                <div className="flex items-center gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[#1677FF] shrink-0" />
                  <span>Strict Role-Based Access Control (Zone, Division, Station)</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[#1677FF] shrink-0" />
                  <span>Corridor headway, signal telemetry & block section status</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[#1677FF] shrink-0" />
                  <span>Division line clearance, platform dwell & yard interlocking</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[#1677FF] shrink-0" />
                  <span>Caution orders, PSR logging & operational dispatch alerts</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[#1677FF] shrink-0" />
                  <span>Machine learning ETA feature engineering & model retraining</span>
                </div>
              </div>
            </div>

            <div className="mt-8 pt-4">
              <Link
                to="/operations/login"
                className="w-full py-3.5 px-6 rounded-2xl bg-[#1677FF] hover:bg-blue-600 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-md shadow-blue-600/20 hover:shadow-lg transition-all"
              >
                <Lock className="w-4 h-4" />
                <span>Operations Login</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </Link>
              <p className="text-center text-[11px] text-slate-400 mt-2 font-medium">
                Authentication required before viewing any operational screen
              </p>
            </div>
          </div>

        </div>
      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-blue-100 py-6">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row justify-between items-center text-xs text-slate-500 gap-3">
          <div className="flex items-center gap-2">
            <span className="font-bold text-slate-800">NAVRA</span>
            <span>•</span>
            <span>Navigation, Analysis, Visibility, Routing & Automation</span>
          </div>
          <div className="font-mono text-[11px] text-slate-400">
            Strict Two-Portal System: Public Passenger / Secure Operations
          </div>
        </div>
      </footer>
    </div>
  );
}
