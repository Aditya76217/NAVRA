export interface TrainListItem {
  train_id: string;
  train_name: string;
  source_station: string;
  destination_station: string;
  current_delay_minutes: number;
  current_station: string;
  current_speed: number;
  next_station: string;
  next_station_eta: string;
  destination_eta: string;
  expected_destination_delay: number;
  confidence: number;
  status: 'ON_TIME' | 'DELAYED' | 'SEVERELY_DELAYED';
  latitude?: number;
  longitude?: number;
  heading?: number;
  heading_display?: string;
  heading_cardinal?: string;
  current_location?: string;
  previous_location?: string;
  is_at_station?: boolean;
  distance_to_next_km?: number;
  intermediate_stations?: string[];
  intermediate_station_names?: string;
  intermediate_summary?: string;
  scheduled_departure?: string;
  scheduled_arrival?: string;
  scheduled_time?: string;
  schedule_stops?: Array<{
    station_code: string;
    station_name: string;
    scheduled_arrival: string;
    scheduled_departure: string;
    platform?: string | null;
  }>;
  route_section?: string;
  timestamp?: string;
  zone_id?: string;
  division_id?: string;
  zone?: string;
  last_updated: string;
  data_source: string;
  train_number?: string;
  train_type?: string;
  source_station_code?: string;
  destination_station_code?: string;
  matched_source?: string;
  matched_source_code?: string;
  matched_destination?: string;
  matched_destination_code?: string;
  route_departure_time?: string;
  route_arrival_time?: string;
  route_distance_km?: number;
  total_distance_km?: number;
  running_days?: string;
  responsible_zone?: string;
  responsible_division?: string;
  responsible_corridor?: string;
}

export interface ETARange {
  early: string;
  late: string;
}

export interface StationETA {
  station_code: string;
  station_name: string;
  platform?: string | null;
  scheduled_arrival: string;
  scheduled_departure?: string | null;
  predicted_arrival: string;
  predicted_departure?: string | null;
  actual_arrival?: string | null;
  actual_departure?: string | null;
  expected_delay_minutes: number;
  predicted_dwell_minutes: number;
  is_completed: boolean;
  is_current: boolean;
  confidence: number;
}

export interface ETAPrediction {
  train_id: string;
  train_name: string;
  current_location: string;
  current_speed: number;
  current_delay_minutes: number;
  next_station: string;
  next_station_code: string;
  next_station_eta: string;
  destination: string;
  destination_eta: string;
  expected_destination_delay_minutes: number;
  confidence: number;
  eta_range: ETARange | null;
  station_etas: StationETA[];
  updated_at: string;
  data_source: string;
}

export interface DelayFactor {
  factor: string;
  impact_minutes: number;
  description: string;
}

export interface PredictionDetail {
  train_id: string;
  current_delay_minutes: number;
  delay_trajectory: Array<{ station: string; expected_delay: number }>;
  station_etas: StationETA[];
  total_predicted_travel_time_min: number;
  total_predicted_dwell_time_min: number;
  total_congestion_impact_min: number;
  signal_state: Record<string, any> | null;
  weather_data: Record<string, any> | null;
  congestion_state: Record<string, any> | null;
  explanation_factors: DelayFactor[];
  eta_history: Array<{ destination_eta: string; confidence: number; delay: number; timestamp: string }>;
  confidence: number;
  eta_range: ETARange | null;
  updated_at: string;
  data_source: string;
}

export interface ModelMetric {
  model_name: string;
  model_type: string;
  mae_minutes: number;
  rmse_minutes: number;
  within_5_min_pct: number;
  within_10_min_pct: number;
  within_15_min_pct: number;
  is_selected: boolean;
  trained_at: string | null;
  training_samples: number;
  validation_samples: number;
}

export interface AllModelMetrics {
  models: ModelMetric[];
  selected_model: string;
  selection_reason: string;
}

export interface OverviewStats {
  total_active_trains: number;
  on_time_trains: number;
  delayed_trains: number;
  severely_delayed_trains: number;
  on_time_percentage: number;
  weather_service_status: Record<string, any>;
  simulation_mode: boolean;
  last_updated: string;
}

export interface RouteStation {
  station_code: string;
  station_name: string;
  sequence_number: number;
  scheduled_arrival: string;
  scheduled_departure: string;
  distance_from_source: number;
  day: number;
  halt_minutes: number;
  latitude: number;
  longitude: number;
  is_completed: boolean;
  is_current: boolean;
  is_upcoming: boolean;
  predicted_arrival: string;
  expected_delay_minutes: number;
  confidence: number;
}

export interface TrainRoute {
  train_id: string;
  train_name: string;
  stations: RouteStation[];
  current_station_index: number;
  total_distance_km: number;
}

export interface SimulationUpdate {
  speed?: number;
  delay?: number;
  signal_aspect?: string;
  signal_waiting?: number;
  congestion_level?: string;
  trains_ahead?: number;
  speed_restriction?: boolean;
  speed_restriction_kmph?: number;
}

export type UserRole =
  | 'PASSENGER'
  | 'ZONE_CONTROLLER'
  | 'DIVISION_CONTROLLER'
  | 'ZONE_OPERATOR'
  | 'STATION_MASTER'
  | 'DIVISION_STATION_MASTER'
  | 'SECTION_CONTROLLER'
  | 'ROUTE_SECTION_OPERATOR'
  | 'ADMIN';

export interface UserProfile {
  id: string;
  username?: string;
  name: string;
  email: string;
  role: UserRole;
  zone_id?: string | null;
  zone_name?: string | null;
  division_id?: string | null;
  division_name?: string | null;
  authorized_divisions?: string[];
  station_code?: string | null;
  section?: string | null;
  avatar: string;
  watchlist: string[];
  phone?: string;
  preferences?: Record<string, any>;
}

export interface DemoUserProfile {
  id?: string;
  username?: string;
  email: string;
  name: string;
  role: UserRole;
  zone_id?: string | null;
  zone_name?: string | null;
  division_id?: string | null;
  division_name?: string | null;
  authorized_divisions?: string[];
  section?: string | null;
  station_code?: string | null;
  avatar: string;
  description: string;
  is_locked?: boolean;
}

export interface RailwayZone {
  id: string;
  zone_id: string;
  name: string;
  zone_name: string;
  code: string;
  zone_code: string;
  headquarters: string;
  divisions: string[];
  active_divisions_count?: number;
  is_authorized?: boolean;
}

export interface RailwayDivision {
  id: string;
  division_id: string;
  name: string;
  division_name: string;
  code: string;
  division_code: string;
  zone_id: string;
  zone_name: string;
  zone_code: string;
  headquarters: string;
  is_active_demo?: boolean;
  is_authorized?: boolean;
  required_account?: string;
  active_trains_count?: number;
  delayed_trains_count?: number;
}

export interface DivisionDashboardData {
  division: RailwayDivision;
  kpis: {
    total_active_trains: number;
    on_time_trains: number;
    delayed_trains: number;
    punctuality_rate: number;
    critical_alerts_count: number;
  };
  trains: TrainListItem[];
  authorized_user: {
    username: string;
    role: string;
    division_id?: string;
  };
}

export interface ZoneDashboardData {
  zone: RailwayZone;
  divisions: RailwayDivision[];
  active_trains_count: number;
  trains: TrainListItem[];
  caller_authorized: boolean;
}

export interface OperationalIncident {
  id: string;
  timestamp: string;
  type: 'PERMANENT_SPEED_RESTRICTION' | 'PLATFORM_REALLOCATION' | 'WEATHER_ADVISORY' | 'HEADWAY_CONFLICT' | 'SIGNAL_HOLD' | 'OVERTAKE_ACTION';
  severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  corridor_id?: string;
  station_code?: string;
  section: string;
  title: string;
  description: string;
  affected_trains: string[];
  status: 'ACTIVE' | 'RESOLVED';
  logged_by: string;
  impact_eta_min: number;
  resolved_at?: string;
}


