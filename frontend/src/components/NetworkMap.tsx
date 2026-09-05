import React, { useEffect, useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap } from 'react-leaflet';
import { Link } from 'react-router-dom';
import L from 'leaflet';
import { Compass, Navigation, Layers, Crosshair, ExternalLink, MapPin } from 'lucide-react';
import { formatDelayCompact } from '../utils/formatters';
import { useLanguage } from '../context/LanguageContext';
import { useTrainLocationsRealtime } from '../hooks/useSupabaseRealtime';

export interface TrainPin {
  train_id: string;
  train_name: string;
  latitude: number;
  longitude: number;
  speed: number;
  delay: number;
  status: string;
  platform?: string;
  destination_eta?: string;
  destination_station?: string;
  heading?: number;
  heading_cardinal?: string;
  current_location?: string;
  next_station?: string;
  distance_to_next_km?: number;
  route_section?: string;
}

interface NetworkMapProps {
  trains: TrainPin[];
  selectedTrainId?: string;
  onSelectTrain?: (trainId: string) => void;
  routeCoords?: [number, number][];
  stations?: { name: string; code: string; lat: number; lon: number; eta?: string }[];
}

// Directional train icon rotating with true heading angle
const createDirectionalTrainIcon = (status: string, isSelected: boolean, heading: number = 0, speed: number = 0) => {
  const color = status === 'ON_TIME' ? '#10b981' : status === 'DELAYED' ? '#f59e0b' : '#ef4444';
  const size = isSelected ? 40 : 32;
  const roundedSpeed = Math.round(speed);

  return L.divIcon({
    className: 'custom-train-marker',
    html: `
      <div style="position: relative; width: ${size}px; height: ${size}px; display: flex; align-items: center; justify-content: center;">
        <!-- Pulsing radar wave -->
        <div style="position: absolute; inset: -4px; border-radius: 50%; background: ${color}; opacity: ${isSelected ? '0.4' : '0.2'}; animation: ping 2s cubic-bezier(0, 0, 0.2, 1) infinite;"></div>
        
        <!-- Outer colored shell -->
        <div style="position: absolute; inset: 0; border-radius: 50%; background: #ffffff; border: 2.5px solid ${isSelected ? '#1677FF' : color}; box-shadow: 0 4px 12px rgba(0,0,0,0.25); display: flex; align-items: center; justify-content: center; z-index: 2;">
          <span style="font-size: ${size * 0.42}px;">🚆</span>
        </div>

        <!-- Directional Pointer Arrow aligned to heading -->
        <div style="position: absolute; inset: -6px; transform: rotate(${heading}deg); pointer-events: none; z-index: 3; display: flex; justify-content: center;">
          <div style="width: 0; height: 0; border-left: 5px solid transparent; border-right: 5px solid transparent; border-bottom: 9px solid ${isSelected ? '#1677FF' : '#0f172a'}; filter: drop-shadow(0 1px 2px rgba(0,0,0,0.3));"></div>
        </div>

        <!-- Mini Speed Pill Badge -->
        <div style="position: absolute; bottom: -14px; left: 50%; transform: translateX(-50%); background: #0f172a; color: #ffffff; font-family: monospace; font-size: 9px; font-weight: 800; padding: 1px 4px; border-radius: 4px; border: 1px solid rgba(255,255,255,0.2); white-space: nowrap; z-index: 4; box-shadow: 0 2px 4px rgba(0,0,0,0.3);">
          ${roundedSpeed}k
        </div>
      </div>
    `,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
  });
};

// Station dot icon
const stationIcon = L.divIcon({
  className: 'custom-station-marker',
  html: `
    <div style="width: 12px; height: 12px; border-radius: 50%; background: #1677FF; border: 2.5px solid #ffffff; box-shadow: 0 2px 6px rgba(0,0,0,0.3);"></div>
  `,
  iconSize: [12, 12],
  iconAnchor: [6, 6],
});

// Helper component to auto-pan when selected train changes
function MapRecenter({ center }: { center?: [number, number] }) {
  const map = useMap();
  useEffect(() => {
    if (center && center[0] && center[1]) {
      map.flyTo(center, 7, { duration: 1.5 });
    }
  }, [center, map]);
  return null;
}

// Controller for custom map buttons
function MapControls({ onRecenterNational, onRecenterTrain, hasSelectedTrain }: { onRecenterNational: () => void; onRecenterTrain: () => void; hasSelectedTrain: boolean }) {
  return (
    <div className="absolute bottom-4 right-3 z-10 flex flex-col gap-1.5 shadow-md">
      {hasSelectedTrain && (
        <button
          type="button"
          onClick={onRecenterTrain}
          className="p-2 bg-white hover:bg-blue-50 text-blue-700 rounded-lg border border-slate-200 text-xs font-bold flex items-center gap-1.5 transition-all shadow-xs"
          title="Center on Selected Train"
        >
          <Crosshair className="w-3.5 h-3.5 text-[#1677FF]" />
        </button>
      )}
      <button
        type="button"
        onClick={onRecenterNational}
        className="p-2 bg-white hover:bg-slate-50 text-slate-700 rounded-lg border border-slate-200 text-xs font-bold transition-all shadow-xs"
        title="Reset to National View"
      >
        <MapPin className="w-3.5 h-3.5 text-slate-700" />
      </button>
    </div>
  );
}

export default function NetworkMap({
  trains,
  selectedTrainId,
  onSelectTrain,
  routeCoords,
  stations,
}: NetworkMapProps) {
  const { t, tTrain, tStation } = useLanguage();
  const defaultCenter: [number, number] = [22.8, 79.5]; // Center of Indian Railways Network
  const [tileMode, setTileMode] = useState<'standard' | 'light' | 'dark'>('standard');
  const [currentMap, setCurrentMap] = useState<L.Map | null>(null);

  const [liveOverrides, setLiveOverrides] = useState<Record<string, { lat: number; lon: number; speed?: number; heading?: number }>>({});

  useTrainLocationsRealtime((loc) => {
    if (loc && loc.train_id && loc.latitude && loc.longitude) {
      setLiveOverrides((prev) => ({
        ...prev,
        [loc.train_id]: {
          lat: loc.latitude,
          lon: loc.longitude,
          speed: loc.speed,
          heading: loc.heading,
        },
      }));
    }
  });

  const selectedTrain = trains.find((t) => t.train_id === selectedTrainId);
  const selectedLive = selectedTrainId ? liveOverrides[selectedTrainId] : null;
  const mapCenter = (selectedLive?.lat && selectedLive?.lon)
    ? [selectedLive.lat, selectedLive.lon] as [number, number]
    : (selectedTrain?.latitude && selectedTrain?.longitude
      ? [selectedTrain.latitude, selectedTrain.longitude] as [number, number]
      : defaultCenter);

  const tileUrls = {
    standard: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
    light: 'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png',
    dark: 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png',
  };

  const handleRecenterNational = () => {
    if (currentMap) {
      currentMap.flyTo(defaultCenter, 5, { duration: 1.2 });
    }
  };

  const handleRecenterTrain = () => {
    if (currentMap && selectedTrain?.latitude && selectedTrain?.longitude) {
      currentMap.flyTo([selectedTrain.latitude, selectedTrain.longitude], 7, { duration: 1.2 });
    }
  };

  return (
    <div className="w-full h-full min-h-[440px] rounded-2xl overflow-hidden border border-blue-100 relative shadow-xl shadow-blue-950/5 bg-slate-900 z-0 isolate">
      {/* Top Banner & Layer Switcher */}
      <div className="absolute top-3 left-3 z-10 bg-white/95 backdrop-blur-md px-3 py-1.5 rounded-xl border border-blue-200 text-xs flex items-center gap-2 shadow-sm text-slate-800 font-semibold">
        <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-ping"></span>
        <span className="font-bold text-slate-900">Live RTIS & GPS Geolocation</span>
      </div>

      {/* Layer Toggle Button */}
      <div className="absolute top-3 right-3 z-10 flex items-center bg-white/95 backdrop-blur-md p-1 rounded-xl border border-blue-200 shadow-sm text-xs font-bold">
        <button
          type="button"
          onClick={() => setTileMode('standard')}
          className={`px-2 py-1 rounded-lg transition-colors ${tileMode === 'standard' ? 'bg-[#1677FF] text-white' : 'text-slate-600 hover:text-slate-900'}`}
        >
          OSM
        </button>
        <button
          type="button"
          onClick={() => setTileMode('light')}
          className={`px-2 py-1 rounded-lg transition-colors ${tileMode === 'light' ? 'bg-[#1677FF] text-white' : 'text-slate-600 hover:text-slate-900'}`}
        >
          Voyager
        </button>
        <button
          type="button"
          onClick={() => setTileMode('dark')}
          className={`px-2 py-1 rounded-lg transition-colors ${tileMode === 'dark' ? 'bg-[#1677FF] text-white' : 'text-slate-600 hover:text-slate-900'}`}
        >
          Night Radar
        </button>
      </div>

      <MapContainer
        center={mapCenter}
        zoom={selectedTrainId ? 6 : 5}
        style={{ width: '100%', height: '100%', minHeight: '440px' }}
        attributionControl={false}
        ref={setCurrentMap}
      >
        <MapRecenter center={selectedTrain ? [selectedTrain.latitude, selectedTrain.longitude] : undefined} />

        {/* Dynamic Tile Layer based on user selection */}
        <TileLayer
          url={tileUrls[tileMode]}
          maxZoom={19}
        />

        {/* Route Polyline if provided */}
        {routeCoords && routeCoords.length > 1 && (
          <Polyline
            positions={routeCoords}
            pathOptions={{
              color: '#1677FF',
              weight: 4,
              opacity: 0.9,
              dashArray: '6, 6',
            }}
          />
        )}

        {/* Station Markers along Route */}
        {stations?.map((s, idx) => (
          <Marker key={idx} position={[s.lat, s.lon]} icon={stationIcon}>
            <Popup>
              <div className="p-1 font-sans text-slate-900 min-w-[150px]">
                <div className="font-bold text-xs text-[#1677FF] uppercase tracking-wider">Scheduled Stop</div>
                <div className="font-bold text-sm text-slate-900 mt-0.5">{s.name} ({s.code})</div>
                {s.eta && (
                  <div className="text-xs text-slate-600 mt-1 flex items-center justify-between">
                    <span>Forecast:</span>
                    <span className="font-mono font-bold text-slate-900">{s.eta}</span>
                  </div>
                )}
              </div>
            </Popup>
          </Marker>
        ))}

        {/* Active Trains with Directional Heading Marker */}
        {trains.map((train) => {
          const live = liveOverrides[train.train_id];
          const trainLat = live?.lat ?? train.latitude;
          const trainLon = live?.lon ?? train.longitude;
          const trainSpeed = live?.speed ?? train.speed;
          const headingDeg = live?.heading ?? train.heading ?? 0;

          if (!trainLat || !trainLon) return null;
          const isSelected = train.train_id === selectedTrainId;
          const platformNumber = train.platform || `PF-${(parseInt(train.train_id) % 7) + 1}`;
          const cardinal = train.heading_cardinal || 'N';

          return (
            <Marker
              key={train.train_id}
              position={[trainLat, trainLon]}
              icon={createDirectionalTrainIcon(train.status, isSelected, headingDeg, trainSpeed)}
              eventHandlers={{
                click: () => onSelectTrain && onSelectTrain(train.train_id),
              }}
            >
              <Popup>
                <div className="p-2.5 font-sans min-w-[240px] space-y-2.5 text-slate-900">
                  {/* Top Bar: Train Number, Name, Platform */}
                  <div className="flex items-center justify-between border-b border-blue-50 pb-2">
                    <div>
                      <span className="font-mono font-extrabold text-[#1677FF] text-xs">#{train.train_id}</span>
                      <h4 className="font-bold text-sm text-slate-900 leading-tight">{tTrain(train.train_name)}</h4>
                    </div>
                    <span className="font-mono font-bold text-[11px] text-slate-900 bg-amber-100 border border-amber-300 px-2 py-0.5 rounded-md shadow-2xs">
                      {platformNumber}
                    </span>
                  </div>

                  {/* Telemetry Metrics: Speed, Heading, Delay */}
                  <div className="grid grid-cols-3 gap-1.5 py-1 text-center bg-blue-50/50 rounded-xl p-1.5 border border-blue-100">
                    <div>
                      <span className="text-[10px] text-slate-500 font-bold block uppercase">{t('stat_speed', 'Speed')}</span>
                      <span className="font-mono font-extrabold text-xs text-slate-900">{Math.round(train.speed)} km/h</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-500 font-bold block uppercase">{t('heading', 'Heading')}</span>
                      <span className="font-mono font-bold text-xs text-blue-700">{Math.round(headingDeg)}° {cardinal}</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-500 font-bold block uppercase">{t('col_delay', 'Delay')}</span>
                      <span className={`font-mono font-extrabold text-xs ${train.delay > 5 ? 'text-amber-600' : 'text-emerald-700'}`}>
                        {formatDelayCompact(train.delay, true, '0m')}
                      </span>
                    </div>
                  </div>

                  {/* Section & GPS Coordinates */}
                  <div className="text-[11px] text-slate-600 space-y-1">
                    {train.route_section && (
                      <div className="flex items-center justify-between">
                        <span className="text-slate-500 font-bold">{t('rail_section', 'Section')}:</span>
                        <span className="font-mono text-slate-800 font-bold truncate max-w-[130px]">{train.route_section}</span>
                      </div>
                    )}
                    {train.next_station && (
                      <div className="flex items-center justify-between">
                        <span className="text-slate-500 font-bold">{t('next_stop', 'Next Station')}:</span>
                        <span className="font-bold text-slate-800">{tStation(train.next_station)}</span>
                      </div>
                    )}
                    <div className="flex items-center justify-between pt-1 border-t border-slate-100 font-mono text-[10px] text-slate-500">
                      <span>{t('coordinates', 'Coordinates')}:</span>
                      <span>{train.latitude.toFixed(4)}°N, {train.longitude.toFixed(4)}°E</span>
                    </div>
                  </div>

                  {/* Action Links */}
                  <div className="flex items-center gap-1.5 pt-1">
                    <a
                      href={`https://www.google.com/maps?q=${train.latitude},${train.longitude}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="py-1.5 px-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-lg transition-colors flex items-center justify-center gap-1"
                      title="Open in Google Maps"
                    >
                      <ExternalLink className="w-3 h-3" />
                      <span>{t('open_in_maps', 'Map')}</span>
                    </a>
                    <a
                      href={`/train/${train.train_id}`}
                      className="flex-1 py-1.5 bg-[#1677FF] hover:bg-blue-800 text-white font-bold text-xs text-center rounded-lg shadow-xs transition-all"
                    >
                      {t('view_details', 'Train Details')} →
                    </a>
                  </div>
                </div>
              </Popup>
            </Marker>
          );
        })}
      </MapContainer>

      <MapControls
        onRecenterNational={handleRecenterNational}
        onRecenterTrain={handleRecenterTrain}
        hasSelectedTrain={!!selectedTrain}
      />
    </div>
  );
}

