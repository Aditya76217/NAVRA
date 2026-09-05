/**
 * RailPulse — Centralized API Service
 * 
 * All frontend API requests go through this module.
 * The frontend NEVER performs ML calculations.
 */

const API_BASE = import.meta.env.VITE_API_BASE_URL || '';

function getAuthHeader(): Record<string, string> {
  const token = localStorage.getItem('railpulse_token');
  return token ? { Authorization: `Bearer ${token}` } : {};
}

async function fetchJSON<T>(url: string): Promise<T> {
  const response = await fetch(`${API_BASE}${url}`, {
    headers: {
      ...getAuthHeader(),
    }
  });
  if (!response.ok) {
    let errBody: any = null;
    try {
      errBody = await response.json();
    } catch (_) {}
    const err: any = new Error(
      typeof errBody?.detail === 'string'
        ? errBody.detail
        : errBody?.detail?.message || `API error: ${response.status} ${response.statusText}`
    );
    err.status = response.status;
    err.data = errBody;
    throw err;
  }
  return response.json();
}

async function postJSON<T>(url: string, data: any): Promise<T> {
  const response = await fetch(`${API_BASE}${url}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...getAuthHeader(),
    },
    body: JSON.stringify(data),
  });
  if (!response.ok) {
    let errBody: any = null;
    try {
      errBody = await response.json();
    } catch (_) {}
    const err: any = new Error(
      typeof errBody?.detail === 'string'
        ? errBody.detail
        : errBody?.detail?.message || `API error: ${response.status} ${response.statusText}`
    );
    err.status = response.status;
    err.data = errBody;
    throw err;
  }
  return response.json();
}

// Health
export const getHealth = () => fetchJSON<any>('/api/health');

// Auth & Users
export const getDemoUsers = () => fetchJSON<any>('/api/auth/demo-users');
export const loginUser = (data: { email?: string; username?: string; password?: string; role_override?: string }) =>
  postJSON<any>('/api/auth/login', data);
export const registerUser = (data: any) => postJSON<any>('/api/auth/register', data);
export const logoutUser = () => postJSON<any>('/api/auth/logout', {});
export const getMe = () => fetchJSON<any>('/api/auth/me');
export const toggleWatchlistAPI = (trainId: string) =>
  postJSON<any>('/api/auth/watchlist/toggle', { train_id: trainId });

// Hierarchy & RBAC (Zone & Division)
export const getZones = () => fetchJSON<any>('/api/zones');
export const getZone = (zoneId: string) => fetchJSON<any>(`/api/zone/${zoneId}`);
export const getDivisions = (zoneId?: string) =>
  fetchJSON<any>(zoneId ? `/api/divisions?zone_id=${zoneId}` : '/api/divisions');
export const getDivision = (divisionId: string) => fetchJSON<any>(`/api/division/${divisionId}`);

// Incidents & Dispatch Alerts
export const getIncidents = (corridorId?: string, trainId?: string, status?: string) => {
  const params = new URLSearchParams();
  if (corridorId) params.append('corridor_id', corridorId);
  if (trainId) params.append('train_id', trainId);
  if (status) params.append('status', status);
  const qs = params.toString() ? `?${params.toString()}` : '';
  return fetchJSON<any>(`/api/incidents${qs}`);
};
export const createIncident = (data: any) => postJSON<any>('/api/incidents', data);
export const resolveIncident = (incidentId: string) => postJSON<any>(`/api/incidents/${incidentId}/resolve`, {});

// Trains & Stations
export const getStations = () => fetchJSON<{ stations: Array<{ station_code: string; station_name: string; latitude?: number; longitude?: number }>; total: number }>('/api/stations');

export const getTrains = (query?: string, zoneId?: string, divisionId?: string, source?: string, destination?: string) => {
  const params = new URLSearchParams();
  if (query) params.append('query', query);
  if (source) params.append('source', source);
  if (destination) params.append('destination', destination);
  if (zoneId) params.append('zone_id', zoneId);
  if (divisionId) params.append('division_id', divisionId);
  const qs = params.toString() ? `?${params.toString()}` : '';
  return fetchJSON<any>(`/api/trains${qs}`);
};

export const searchTrainsByRoute = (source: string, destination: string) => {
  const params = new URLSearchParams({ source, destination });
  return fetchJSON<any>(`/api/trains?${params.toString()}`);
};

export const getTrainsOverview = () => fetchJSON<any>('/api/trains/overview');

export const getTrain = (trainId: string, role?: string) =>
  fetchJSON<any>(`/api/train/${trainId}${role ? `?role=${encodeURIComponent(role)}` : ''}`);

export const getTrainRoute = (trainId: string) => fetchJSON<any>(`/api/train/${trainId}/route`);

// ETA Predictions
export const getTrainETA = (trainId: string, refresh = false) =>
  fetchJSON<any>(`/api/train/${trainId}/eta${refresh ? '?refresh=true' : ''}`);

export const getTrainPredictions = (trainId: string) =>
  fetchJSON<any>(`/api/train/${trainId}/predictions`);

// Model Metrics
export const getModelMetrics = () => fetchJSON<any>('/api/model/metrics');

// Weather
export const getWeatherStatus = () => fetchJSON<any>('/api/weather/status');

// Simulation
export const sendSimulationUpdate = (trainId: string, update: any) =>
  postJSON<any>(`/api/simulation/update/${trainId}`, update);

export const tickSimulation = (trainId?: string) =>
  postJSON<any>(`/api/simulation/tick${trainId ? `?train_id=${trainId}` : ''}`, {});

export const getSimulationStatus = () => fetchJSON<any>('/api/simulation/status');

// Corridors
export const getCorridors = (zoneId?: string) => {
  const qs = zoneId ? `?zone_id=${encodeURIComponent(zoneId)}` : '';
  return fetchJSON<any>(`/api/corridors${qs}`);
};

// PNR Enquiry
export const getPNRStatus = (pnr: string) => {
  return fetchJSON<any>(`/api/pnr/${encodeURIComponent(pnr)}`);
};
