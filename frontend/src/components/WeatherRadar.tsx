import React from 'react';
import { CloudRain, Thermometer, Eye, Wind, Sun, CloudFog } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

interface WeatherRadarProps {
  weather?: {
    temperature_c?: number;
    rainfall_mm?: number;
    visibility_km?: number;
    weather_condition?: string;
    weather_description?: string;
    wind_speed_kmph?: number;
    humidity_pct?: number;
    is_extreme_weather?: boolean;
    data_source?: string;
  } | null;
}

export default function WeatherRadar({ weather }: WeatherRadarProps) {
  const { t, tStatus } = useLanguage();
  const temp = weather?.temperature_c ?? 28;
  const rain = weather?.rainfall_mm ?? 0;
  const vis = weather?.visibility_km ?? 10;
  const wind = weather?.wind_speed_kmph ?? 12;
  const condition = weather?.weather_condition ?? 'Clear';
  const isExtreme = weather?.is_extreme_weather ?? false;

  return (
    <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex flex-col justify-between relative overflow-hidden text-slate-900">
      <div className="flex items-center justify-between text-xs text-slate-600 font-bold mb-2">
        <span className="flex items-center gap-1.5 text-blue-700">
          <CloudRain className="w-4 h-4" /> {t('weather_telemetry_title', 'Real-time Weather Telemetry')}
        </span>
        <span className="data-badge simulated">
          {weather?.data_source ?? 'OpenWeather API'}
        </span>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 my-2">
        {/* Temperature */}
        <div className="bg-slate-50 p-3 rounded-lg border border-slate-200 flex flex-col items-center justify-center">
          <Thermometer className="w-5 h-5 text-amber-600 mb-1" />
          <div className="font-display font-extrabold text-lg text-slate-900">{temp.toFixed(1)}°C</div>
          <div className="text-[10px] text-slate-500 font-bold uppercase mt-0.5">{t('temperature_label', 'Temperature')}</div>
        </div>

        {/* Rainfall */}
        <div className="bg-slate-50 p-3 rounded-lg border border-slate-200 flex flex-col items-center justify-center">
          <CloudRain className={`w-5 h-5 ${rain > 10 ? 'text-rose-600' : 'text-blue-600'} mb-1`} />
          <div className="font-display font-extrabold text-lg text-slate-900">{rain.toFixed(1)} mm</div>
          <div className="text-[10px] text-slate-500 font-bold uppercase mt-0.5">{t('rainfall_label', 'Rainfall')}</div>
        </div>

        {/* Visibility */}
        <div className="bg-slate-50 p-3 rounded-lg border border-slate-200 flex flex-col items-center justify-center">
          <Eye className={`w-5 h-5 ${vis < 2 ? 'text-amber-600' : 'text-emerald-600'} mb-1`} />
          <div className="font-display font-extrabold text-lg text-slate-900">{vis.toFixed(1)} km</div>
          <div className="text-[10px] text-slate-500 font-bold uppercase mt-0.5">{t('visibility_label', 'Visibility')}</div>
        </div>

        {/* Wind Speed */}
        <div className="bg-slate-50 p-3 rounded-lg border border-slate-200 flex flex-col items-center justify-center">
          <Wind className="w-5 h-5 text-teal-600 mb-1" />
          <div className="font-display font-extrabold text-lg text-slate-900">{wind.toFixed(0)} km/h</div>
          <div className="text-[10px] text-slate-500 font-bold uppercase mt-0.5">{t('wind_speed_label', 'Wind')}</div>
        </div>
      </div>

      {/* Atmospheric Impact on ML */}
      <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
        <span className="text-slate-600">{t('weather_conditions_label', 'Condition:')} <strong className="text-slate-900 font-bold">{tStatus(condition)}</strong></span>
        <span className={`px-2 py-0.5 rounded font-mono font-bold text-[10px] ${
          isExtreme ? 'bg-rose-100 text-rose-800 border border-rose-200' : 'bg-emerald-100 text-emerald-800 border border-emerald-200'
        }`}>
          {isExtreme ? t('adverse_weather_alert', 'WEATHER CAUTION') : t('optimal_weather', 'NORMAL CONDITIONS')}
        </span>
      </div>
    </div>
  );
}
