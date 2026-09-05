/**
 * NAVRA — Supabase Data Service
 * 
 * Direct query layer for Supabase PostgreSQL tables with automatic fallback
 * to NAVRA backend APIs if Supabase is temporarily unreachable.
 */

import { supabase, isSupabaseConfigured } from '../lib/supabase';
import type { TrainListItem, OperationalIncident } from '../types';

export interface SupabaseTrain {
  train_id: string;
  train_name: string;
  train_type: string;
  source_station: string;
  source_station_code: string;
  destination_station: string;
  destination_station_code: string;
  total_distance_km: number;
  zone: string;
}

export interface SupabaseStation {
  station_code: string;
  station_name: string;
  state?: string;
  zone?: string;
  latitude?: number;
  longitude?: number;
}

export interface SupabaseScheduleItem {
  id?: number;
  train_id: string;
  station_code: string;
  station_name: string;
  sequence_number: number;
  scheduled_arrival: string;
  scheduled_departure: string;
  distance_from_source: number;
  day: number;
  halt_minutes: number;
}

export interface SupabaseTrainState {
  train_id: string;
  latitude: number;
  longitude: number;
  current_speed: number;
  current_delay_minutes: number;
  current_station_code?: string;
  current_station_name?: string;
  next_station_code?: string;
  next_station_name?: string;
  current_section_progress: number;
  is_at_station: boolean;
  data_source: string;
  last_updated: string;
}

export interface SupabaseTrainLocation {
  id?: number;
  train_id: string;
  latitude: number;
  longitude: number;
  speed: number;
  heading: number;
  nearest_section?: string;
  data_source?: string;
  is_anomaly?: boolean;
  timestamp: string;
}

// ── Trains & States ─────────────────────────────────────────────────────────

export async function fetchSupabaseTrains(): Promise<TrainListItem[] | null> {
  if (!isSupabaseConfigured) return null;

  try {
    const [trainsRes, statesRes] = await Promise.all([
      supabase.from('trains').select('*'),
      supabase.from('train_states').select('*'),
    ]);

    if (trainsRes.error || !trainsRes.data || trainsRes.data.length === 0) {
      return null;
    }

    const statesMap = new Map<string, SupabaseTrainState>();
    if (statesRes.data) {
      for (const st of statesRes.data) {
        statesMap.set(st.train_id, st);
      }
    }

    return trainsRes.data.map((t: SupabaseTrain) => {
      const st = statesMap.get(t.train_id);
      const delay = st?.current_delay_minutes ?? 0;
      let status: 'ON_TIME' | 'DELAYED' | 'SEVERELY_DELAYED' = 'ON_TIME';
      if (delay > 30) status = 'SEVERELY_DELAYED';
      else if (delay > 5) status = 'DELAYED';

      return {
        train_id: t.train_id,
        train_name: t.train_name,
        train_type: t.train_type || 'Express',
        source_station: t.source_station,
        source_station_code: t.source_station_code,
        destination_station: t.destination_station,
        destination_station_code: t.destination_station_code,
        total_distance_km: t.total_distance_km,
        zone: t.zone,
        current_speed: st?.current_speed ?? 80,
        current_delay_minutes: delay,
        status,
        latitude: st?.latitude,
        longitude: st?.longitude,
        current_station: st?.current_station_name || t.source_station,
        next_station: st?.next_station_name || t.destination_station,
        next_station_eta: '12:30',
        destination_eta: '18:45',
        expected_destination_delay: delay,
        confidence: 0.94,
        data_source: st?.data_source || 'SIMULATED',
        is_at_station: st?.is_at_station ?? false,
        last_updated: st?.last_updated || new Date().toISOString(),
      };
    });
  } catch (err) {
    console.warn('Failed to fetch trains from Supabase, falling back:', err);
    return null;
  }
}

// ── Stations ───────────────────────────────────────────────────────────────

export async function fetchSupabaseStations(): Promise<SupabaseStation[] | null> {
  if (!isSupabaseConfigured) return null;

  try {
    const { data, error } = await supabase
      .from('stations')
      .select('*')
      .order('station_name', { ascending: true });

    if (error || !data || data.length === 0) return null;
    return data;
  } catch (err) {
    console.warn('Failed to fetch stations from Supabase:', err);
    return null;
  }
}

// ── Schedules ──────────────────────────────────────────────────────────────

export async function fetchSupabaseSchedule(trainId: string): Promise<SupabaseScheduleItem[] | null> {
  if (!isSupabaseConfigured || !trainId) return null;

  try {
    const { data, error } = await supabase
      .from('schedules')
      .select('*')
      .eq('train_id', trainId)
      .order('sequence_number', { ascending: true });

    if (error || !data || data.length === 0) return null;
    return data;
  } catch (err) {
    console.warn(`Failed to fetch schedule for train ${trainId} from Supabase:`, err);
    return null;
  }
}

// ── Train Locations (GPS Telemetry) ────────────────────────────────────────

export async function fetchSupabaseTrainLocations(trainId: string, limit = 20): Promise<SupabaseTrainLocation[] | null> {
  if (!isSupabaseConfigured || !trainId) return null;

  try {
    const { data, error } = await supabase
      .from('train_locations')
      .select('*')
      .eq('train_id', trainId)
      .order('timestamp', { ascending: false })
      .limit(limit);

    if (error || !data) return null;
    return data;
  } catch (err) {
    console.warn(`Failed to fetch train locations from Supabase:`, err);
    return null;
  }
}

// ── Predictions ────────────────────────────────────────────────────────────

export async function fetchSupabaseLatestPrediction(trainId: string): Promise<any | null> {
  if (!isSupabaseConfigured || !trainId) return null;

  try {
    const { data, error } = await supabase
      .from('predictions')
      .select('*')
      .eq('train_id', trainId)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error || !data) return null;
    return data.prediction_data;
  } catch (err) {
    console.warn(`Failed to fetch prediction from Supabase:`, err);
    return null;
  }
}

// ── Incidents & Operational Alerts ─────────────────────────────────────────

export async function fetchSupabaseIncidents(status?: string): Promise<OperationalIncident[] | null> {
  if (!isSupabaseConfigured) return null;

  try {
    let query = supabase.from('incidents').select('*').order('timestamp', { ascending: false });
    if (status) {
      query = query.eq('status', status.toUpperCase());
    }

    const { data, error } = await query;
    if (error || !data) return null;
    return data;
  } catch (err) {
    console.warn('Failed to fetch incidents from Supabase:', err);
    return null;
  }
}

export async function insertSupabaseIncident(incident: Partial<OperationalIncident>): Promise<boolean> {
  if (!isSupabaseConfigured) return false;

  try {
    const { error } = await supabase.from('incidents').insert([incident]);
    if (error) {
      console.warn('Supabase incident insert error:', error);
      return false;
    }
    return true;
  } catch (err) {
    console.warn('Failed to insert incident to Supabase:', err);
    return false;
  }
}

export async function resolveSupabaseIncident(incidentId: string, resolvedBy: string): Promise<boolean> {
  if (!isSupabaseConfigured) return false;

  try {
    const { error } = await supabase
      .from('incidents')
      .update({
        status: 'RESOLVED',
        resolved_at: new Date().toISOString(),
        resolved_by: resolvedBy,
      })
      .eq('id', incidentId);

    if (error) {
      console.warn('Supabase incident resolve error:', error);
      return false;
    }
    return true;
  } catch (err) {
    console.warn('Failed to resolve incident in Supabase:', err);
    return false;
  }
}
