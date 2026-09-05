import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShieldAlert, ArrowLeft, Landmark, Monitor, Home } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

interface AccessDeniedProps {
  reason?: string;
  assignedZone?: string | null;
  assignedDivision?: string | null;
}

export default function AccessDenied({
  reason = 'You do not have authorization to access this operational sector.',
  assignedZone,
  assignedDivision,
}: AccessDeniedProps) {
  const { user, role } = useAuth();
  const navigate = useNavigate();

  const getAuthorizedDestination = () => {
    if (role === 'DIVISION_CONTROLLER' && user?.division_id) {
      return `/operations/division/${user.division_id}`;
    }
    if (role === 'ZONE_CONTROLLER' && user?.zone_id) {
      return `/operations/zone/${user.zone_id}`;
    }
    if (role === 'ADMIN') {
      return '/operations/dashboard';
    }
    return '/operations/dashboard';
  };

  return (
    <div className="min-h-[70vh] flex items-center justify-center py-12 px-4">
      <div className="max-w-md w-full bg-white rounded-3xl p-8 border border-rose-100 shadow-xl shadow-rose-950/5 text-center">
        <div className="w-16 h-16 rounded-2xl bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center mx-auto mb-5 shadow-inner">
          <ShieldAlert className="w-8 h-8" />
        </div>

        <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-rose-600 bg-rose-50 px-2.5 py-1 rounded-full border border-rose-200 inline-block mb-3">
          403 Forbidden • Access Restricted
        </span>

        <h2 className="text-xl font-display font-black text-slate-900 mb-2">
          Organizational Sector Restricted
        </h2>

        <p className="text-xs text-slate-600 leading-relaxed mb-6">
          {reason}
        </p>

        {/* User Scope Info */}
        <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-4 mb-6 text-left space-y-2 text-xs">
          <div className="flex justify-between items-center text-slate-500">
            <span>Active Operator:</span>
            <span className="font-semibold text-slate-800">{user?.name || 'Authorized Personnel'}</span>
          </div>
          <div className="flex justify-between items-center text-slate-500">
            <span>Authorized Role:</span>
            <span className="font-mono font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded border border-indigo-200">
              {role?.replace(/_/g, ' ')}
            </span>
          </div>
          {user?.zone_id && (
            <div className="flex justify-between items-center text-slate-500">
              <span>Assigned Zone:</span>
              <span className="font-bold text-blue-700 font-mono">
                {user.zone_id.toUpperCase()}
              </span>
            </div>
          )}
          {user?.division_id && (
            <div className="flex justify-between items-center text-slate-500">
              <span>Assigned Division:</span>
              <span className="font-bold text-cyan-700 font-mono">
                {user.division_id.toUpperCase()}
              </span>
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="space-y-2">
          <Link
            to={getAuthorizedDestination()}
            className="w-full py-2.5 px-4 rounded-xl bg-[#1677FF] hover:bg-blue-600 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-sm transition-all"
          >
            <Home className="w-4 h-4" /> Return to My Assigned Dashboard
          </Link>
          <button
            onClick={() => navigate(-1)}
            className="w-full py-2 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs flex items-center justify-center gap-1.5 transition-all"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Go Back
          </button>
        </div>
      </div>
    </div>
  );
}
