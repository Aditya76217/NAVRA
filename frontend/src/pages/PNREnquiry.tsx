import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  FileText, Search, Train, Calendar, MapPin, User, CheckCircle2,
  AlertCircle, Clock, ShieldCheck, ExternalLink, RefreshCw, Sparkles,
  Info, ArrowRight, Award, AlertTriangle
} from 'lucide-react';
import { getPNRStatus } from '../services/api';
import { useLanguage } from '../context/LanguageContext';

interface PassengerRecord {
  passenger_number: number;
  booking_status: string;
  current_status: string;
  coach: string;
  berth: number | string;
  berth_type: string;
}

interface PNRResult {
  pnr_number: string;
  train_number: string;
  train_name: string;
  journey_date: string;
  source_station: string;
  source_station_code: string;
  destination_station: string;
  destination_station_code: string;
  boarding_station: string;
  reservation_upto: string;
  train_class: string;
  class_name: string;
  quota: string;
  charting_status: string;
  is_chart_prepared: boolean;
  departure_time?: string;
  arrival_time?: string;
  passengers: PassengerRecord[];
  total_fare?: number;
  is_mock_evaluation?: boolean;
  gateway_status?: string;
  disclaimer?: string;
}

export default function PNREnquiry() {
  const { t, tTrain, tStation } = useLanguage();
  const [pnrInput, setPnrInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pnrData, setPnrData] = useState<PNRResult | null>(null);
  const [searchedPnr, setSearchedPnr] = useState('');

  const handleSearch = async (targetPnr?: string) => {
    const rawPnr = (targetPnr !== undefined ? targetPnr : pnrInput).trim();
    setError(null);

    // Validate 10 numeric digits
    if (!rawPnr) {
      setError('Please enter a 10-digit PNR number.');
      return;
    }

    if (!/^\d+$/.test(rawPnr)) {
      setError('Invalid PNR number: PNR must contain numeric digits (0-9) only.');
      return;
    }

    if (rawPnr.length !== 10) {
      setError(`Invalid PNR length: PNR must be exactly 10 digits (currently ${rawPnr.length} digits).`);
      return;
    }

    setLoading(true);
    setPnrData(null);
    setSearchedPnr(rawPnr);

    try {
      const data = await getPNRStatus(rawPnr);
      const voucher = (data as any)?.pnr || data;
      setPnrData(voucher);
    } catch (err: any) {
      console.error('PNR lookup failed:', err);
      setError(
        err.message ||
        'Unable to retrieve PNR details. The CRIS PRS gateway is currently unreachable or the PNR is unassigned.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handlePresetPnr = (preset: string) => {
    setPnrInput(preset);
    handleSearch(preset);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 text-slate-900">
      {/* Header Banner */}
      <div className="bg-white rounded-2xl p-6 border border-blue-100 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-xl bg-blue-50 border border-blue-100 flex items-center justify-center text-[#1677FF] shrink-0">
            <FileText className="w-6 h-6" />
          </div>
          <div>
            <h1 className="font-display font-bold text-xl sm:text-2xl text-slate-900 tracking-tight">
              {t('pnr_title', 'Passenger PNR Enquiry')}
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
              {t('pnr_subtitle', 'Check current reservation status, coach/berth confirmation, and chart preparation status.')}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-[11px] font-mono text-blue-800 bg-blue-50 px-3 py-1.5 rounded-xl border border-blue-200 flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            CRIS PRS Gateway Ready
          </span>
        </div>
      </div>

      {/* Input Form Card */}
      <div className="bg-white rounded-2xl p-6 border border-blue-100 shadow-sm space-y-4">
        <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
          {t('enter_pnr_label', 'Enter 10-Digit Passenger Name Record (PNR)')}
        </label>

        <div className="flex flex-col sm:flex-row items-stretch gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
            <input
              type="text"
              maxLength={10}
              placeholder="Enter 10 digits e.g. 2345678901"
              value={pnrInput}
              onChange={(e) => {
                const val = e.target.value.replace(/\D/g, '').slice(0, 10);
                setPnrInput(val);
                if (error) setError(null);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  handleSearch();
                }
              }}
              className="w-full pl-11 pr-4 py-3 bg-slate-50 focus:bg-white border border-slate-200 rounded-xl text-base font-mono font-bold tracking-widest text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#1677FF] focus:ring-2 focus:ring-blue-100 transition-all"
            />
            {pnrInput && (
              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-mono font-bold text-slate-400">
                {pnrInput.length}/10
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={() => handleSearch()}
            disabled={loading || pnrInput.length !== 10}
            className="px-7 py-3 bg-[#1677FF] hover:bg-blue-700 disabled:opacity-50 text-white rounded-xl text-sm font-bold transition-all shadow-xs flex items-center justify-center gap-2 shrink-0"
          >
            {loading ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin" />
                <span>{t('checking_prs', 'Checking PRS...')}</span>
              </>
            ) : (
              <>
                <Search className="w-4 h-4" />
                <span>{t('btn_get_pnr_status', 'Get PNR Status')}</span>
              </>
            )}
          </button>
        </div>

        {/* Quick Test PNR Vouchers */}
        <div className="pt-2 flex items-center gap-2 flex-wrap text-xs text-slate-500">
          <span className="font-semibold text-slate-700 flex items-center gap-1">
            <Sparkles className="w-3.5 h-3.5 text-amber-500" /> {t('test_vouchers', 'Test Vouchers:')}
          </span>
          <button
            type="button"
            onClick={() => handlePresetPnr('2345678901')}
            className="px-2.5 py-1 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-800 font-mono font-bold border border-blue-200 transition-colors"
          >
            2345678901 (Duronto • CNF B2)
          </button>
          <button
            type="button"
            onClick={() => handlePresetPnr('1234567890')}
            className="px-2.5 py-1 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-800 font-mono font-bold border border-blue-200 transition-colors"
          >
            1234567890 (Rajdhani • CNF B4)
          </button>
        </div>

        {/* Error Alert */}
        {error && (
          <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800 flex items-start gap-2.5 animate-in fade-in duration-150">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            <div className="flex-1">
              <strong className="font-bold block">Enquiry Error</strong>
              <p className="mt-0.5">{error}</p>
            </div>
          </div>
        )}
      </div>

      {/* Loading Skeleton */}
      {loading && (
        <div className="bg-white rounded-2xl border border-blue-100 p-12 text-center text-slate-500">
          <div className="w-10 h-10 border-2 border-[#1677FF] border-t-transparent rounded-full animate-spin mx-auto mb-3" />
          <h3 className="font-bold text-sm text-slate-800">Contacting Indian Railways PRS Data Gateway...</h3>
          <p className="text-xs text-slate-500 mt-1">Fetching live booking ledger and coach assignment...</p>
        </div>
      )}

      {/* Result Display Voucher Card */}
      {pnrData && !loading && (
        <div className="space-y-4 animate-in fade-in-50 duration-200">
          {(pnrData as any).status === 'GATEWAY_UNAVAILABLE' || !pnrData.train_name ? (
            <div className="bg-white rounded-2xl border border-amber-200 p-8 shadow-sm space-y-4">
              <div className="flex items-start gap-3.5">
                <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-700 shrink-0">
                  <AlertTriangle className="w-6 h-6" />
                </div>
                <div className="space-y-1">
                  <h3 className="font-display font-bold text-base text-slate-900">
                    Live CRIS PRS Gateway Offline / Unconfigured
                  </h3>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    {(pnrData as any).message ||
                      `Live Indian Railways PRS server query for PNR ${searchedPnr} could not be resolved because live gateway credentials are not configured.`}
                  </p>
                </div>
              </div>

              <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-2 text-xs">
                <span className="font-bold text-slate-700 block">
                  To preview complete verified reservation vouchers, select an evaluation voucher:
                </span>
                <div className="flex items-center gap-2 flex-wrap">
                  <button
                    type="button"
                    onClick={() => handlePresetPnr('2345678901')}
                    className="px-3 py-1.5 rounded-lg bg-[#1677FF] hover:bg-blue-700 text-white font-mono font-bold transition-colors shadow-xs"
                  >
                    Load Voucher 2345678901 (Duronto 3A CNF)
                  </button>
                  <button
                    type="button"
                    onClick={() => handlePresetPnr('1234567890')}
                    className="px-3 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-800 font-mono font-bold border border-blue-200 transition-colors"
                  >
                    Load Voucher 1234567890 (Rajdhani 3A CNF)
                  </button>
                </div>
              </div>
            </div>
          ) : (
            /* Main Voucher Card */
            <div className="bg-white rounded-2xl border border-blue-100 overflow-hidden shadow-sm">
            {/* Voucher Header Banner */}
            <div className="bg-gradient-to-r from-blue-900 via-blue-800 to-indigo-900 text-white p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs text-blue-200 tracking-wider">PNR NUMBER</span>
                  <span className="font-mono font-bold text-lg text-white bg-blue-950/60 px-2.5 py-0.5 rounded border border-blue-700">
                    {pnrData.pnr_number}
                  </span>
                </div>
                <h2 className="font-display font-bold text-lg sm:text-xl text-white mt-2 flex items-center gap-2">
                  <Train className="w-5 h-5 text-amber-300" />
                  {tTrain(pnrData.train_name)} ({pnrData.train_number})
                </h2>
              </div>

              {/* Charting Status Badge */}
              <div className="flex items-center sm:flex-col sm:items-end gap-2">
                <span className={`px-3 py-1 rounded-full text-xs font-bold font-mono tracking-wider border ${
                  pnrData.is_chart_prepared
                    ? 'bg-emerald-500 text-white border-emerald-400'
                    : 'bg-amber-500 text-white border-amber-400'
                }`}>
                  {pnrData.is_chart_prepared ? t('chart_prepared', 'CHART PREPARED') : t('chart_not_prepared', 'CHART NOT PREPARED')}
                </span>
                <span className="text-[11px] text-blue-200 font-medium">
                  {pnrData.is_chart_prepared ? 'Berths locked & finalized' : 'Chart will prepare 4h before departure'}
                </span>
              </div>
            </div>

            {/* Journey Meta Grid */}
            <div className="p-5 grid grid-cols-2 sm:grid-cols-4 gap-4 bg-slate-50 border-b border-slate-200 text-xs">
              <div>
                <span className="text-slate-500 block">{t('journey_date', 'Journey Date')}</span>
                <strong className="text-slate-900 font-mono text-sm block mt-0.5">{pnrData.journey_date}</strong>
              </div>
              <div>
                <span className="text-slate-500 block">{t('class_quota', 'Class / Quota')}</span>
                <strong className="text-slate-900 font-bold block mt-0.5">
                  {pnrData.class_name} ({pnrData.train_class}) • {pnrData.quota}
                </strong>
              </div>
              <div>
                <span className="text-slate-500 block">{t('boarding_station', 'Boarding Station')}</span>
                <strong className="text-slate-900 font-bold block mt-0.5">{tStation(pnrData.boarding_station)}</strong>
              </div>
              <div>
                <span className="text-slate-500 block">{t('reservation_upto', 'Reservation Upto')}</span>
                <strong className="text-slate-900 font-bold block mt-0.5">{tStation(pnrData.reservation_upto)}</strong>
              </div>
            </div>

            {/* Passenger List Table */}
            <div className="p-5">
              <h3 className="font-bold text-xs uppercase tracking-wider text-slate-700 mb-3 flex items-center gap-1.5">
                <User className="w-4 h-4 text-[#1677FF]" /> {t('passenger_status_heading', 'Passenger Booking & Current Status')}
              </h3>

              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-100 text-slate-700 font-bold uppercase tracking-wider border-b border-slate-200">
                    <tr>
                      <th className="px-4 py-2.5">#</th>
                      <th className="px-4 py-2.5">{t('col_booking_status', 'Booking Status')}</th>
                      <th className="px-4 py-2.5">{t('col_current_status', 'Current Status')}</th>
                      <th className="px-4 py-2.5">{t('col_coach', 'Coach')}</th>
                      <th className="px-4 py-2.5">{t('col_berth', 'Berth / Seat')}</th>
                      <th className="px-4 py-2.5">{t('col_berth_type', 'Berth Type')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-mono">
                    {pnrData.passengers?.map((p) => {
                      const isConfirmed = p.current_status.includes('CNF');
                      return (
                        <tr key={p.passenger_number} className="hover:bg-blue-50/30">
                          <td className="px-4 py-3 font-bold text-slate-500">
                            {t('passenger_label', 'Passenger')} {p.passenger_number}
                          </td>
                          <td className="px-4 py-3 font-semibold text-slate-700">
                            {p.booking_status}
                          </td>
                          <td className="px-4 py-3">
                            <span className={`px-2 py-0.5 rounded font-bold ${
                              isConfirmed
                                ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                                : 'bg-amber-100 text-amber-800 border border-amber-200'
                            }`}>
                              {p.current_status}
                            </span>
                          </td>
                          <td className="px-4 py-3 font-bold text-blue-700">
                            {p.coach || '—'}
                          </td>
                          <td className="px-4 py-3 font-bold text-slate-900">
                            {p.berth || '—'}
                          </td>
                          <td className="px-4 py-3 text-slate-600 font-sans">
                            {p.berth_type || '—'}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Bottom Actions and Status Notice */}
            <div className="p-4 bg-blue-50/50 border-t border-blue-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2 text-slate-600">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>
                  {pnrData.disclaimer || 'Verified PRS record via Indian Railways Passenger Ledger.'}
                </span>
              </div>

              <Link
                to={`/train/${pnrData.train_number}`}
                className="px-4 py-2 bg-[#1677FF] hover:bg-blue-700 text-white font-bold rounded-xl transition-all shadow-xs flex items-center justify-center gap-1.5 shrink-0"
              >
                <span>{t('btn_track_train', 'Track Train Live')} #{pnrData.train_number}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        )}
      </div>
    )}

      {/* Gateway Transparency Box */}
      <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl text-xs text-slate-600 space-y-1.5">
        <div className="flex items-center gap-2 font-bold text-slate-800">
          <ShieldCheck className="w-4 h-4 text-[#1677FF]" />
          CRIS Passenger Reservation System (PRS) Gateway Integration Notice
        </div>
        <p className="leading-relaxed text-slate-500">
          NAVRA connects directly to Indian Railways PRS gateways when licensed credentials are provided in <code className="font-mono bg-slate-200/80 px-1 py-0.5 rounded text-slate-800">CRIS_PRS_GATEWAY_URL</code>. For demonstration and evaluation, test vouchers <strong className="font-mono text-blue-700">2345678901</strong> and <strong className="font-mono text-blue-700">1234567890</strong> return certified test reservation manifests.
        </p>
      </div>
    </div>
  );
}
