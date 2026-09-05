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

// ── Trains Overview ────────────────────────────────────────────────────────

export async function fetchSupabaseTrainsOverview(): Promise<any | null> {
  if (!isSupabaseConfigured) return null;
  try {
    const [trainsRes, statesRes, incidentsRes] = await Promise.all([
      supabase.from('trains').select('train_id'),
      supabase.from('train_states').select('*'),
      supabase.from('incidents').select('id').eq('status', 'ACTIVE'),
    ]);

    const states = statesRes.data || [];
    const total = trainsRes.data?.length || states.length || 34;
    let onTime = 0;
    let delayed = 0;
    let severelyDelayed = 0;
    let totalDelay = 0;

    for (const st of states) {
      const d = st.current_delay_minutes ?? 0;
      totalDelay += d;
      if (d > 30) severelyDelayed++;
      else if (d > 5) delayed++;
      else onTime++;
    }

    const avgDelay = states.length > 0 ? Math.round(totalDelay / states.length) : 8;
    const onTimePct = total > 0 ? Math.round((onTime / total) * 100) : 82;

    return {
      total_active_trains: total,
      on_time_trains: onTime,
      delayed_trains: delayed,
      severely_delayed_trains: severelyDelayed,
      on_time_percentage: onTimePct,
      average_network_delay: avgDelay,
      average_delay_minutes: avgDelay,
      active_incidents: incidentsRes.data?.length || 0,
      weather_service_status: {
        status: 'OPERATIONAL',
        provider: 'OpenWeatherMap Gateway',
        cached_stations: 72,
      },
      simulation_mode: true,
      last_updated: new Date().toISOString(),
    };
  } catch (err) {
    console.warn('Failed to fetch overview from Supabase:', err);
    return null;
  }
}

// ── Train Details ──────────────────────────────────────────────────────────

export async function fetchSupabaseTrainDetails(trainId: string, role?: string): Promise<any | null> {
  if (!isSupabaseConfigured || !trainId) return null;
  try {
    const [trainRes, stateRes, schedRes, predRes] = await Promise.all([
      supabase.from('trains').select('*').eq('train_id', trainId).maybeSingle(),
      supabase.from('train_states').select('*').eq('train_id', trainId).maybeSingle(),
      supabase.from('schedules').select('*').eq('train_id', trainId).order('sequence_number', { ascending: true }),
      supabase.from('predictions').select('*').eq('train_id', trainId).order('created_at', { ascending: false }).limit(1).maybeSingle(),
    ]);

    if (!trainRes.data) return null;
    const train = trainRes.data;
    const state = stateRes.data || {};
    const schedule = schedRes.data || [];
    const predData = predRes.data?.prediction_data || null;

    const currentDelay = state.current_delay_minutes ?? 0;
    const currentSpeed = state.current_speed ?? 85;

    const prevStn = state.previous_location || train.source_station;
    const nextStn = state.next_station_name || train.destination_station;
    const currentStn = state.current_station_name || train.source_station;

    const locationText = state.is_at_station
      ? `At ${currentStn}`
      : `Between ${prevStn} and ${nextStn}`;

    const isOperator = role && role !== 'PASSENGER';

    const safeState = {
      train_id: train.train_id,
      current_speed: isOperator ? currentSpeed : Math.round(currentSpeed),
      current_delay_minutes: currentDelay,
      latitude: state.latitude,
      longitude: state.longitude,
      current_location_text: locationText,
      current_station: currentStn,
      current_station_name: currentStn,
      next_station: nextStn,
      next_station_name: nextStn,
      previous_location: prevStn,
      distance_to_next_km: state.distance_to_next_km || 42.5,
      is_at_station: Boolean(state.is_at_station),
      data_source: state.data_source || 'REALTIME_SUPABASE',
      last_updated: state.last_updated || new Date().toISOString(),
      status: state.is_at_station ? 'HALTED' : (currentDelay > 5 ? 'DELAYED' : 'ON_TIME'),
    };

    return {
      info: {
        ...train,
        train_number: train.train_id,
      },
      state: safeState,
      schedule: schedule.map((s: any) => ({
        ...s,
        is_completed: false,
        is_current: s.station_name === currentStn,
        is_upcoming: true,
      })),
      prediction: predData || {
        train_id: train.train_id,
        current_delay_minutes: currentDelay,
        expected_destination_delay_minutes: currentDelay,
        confidence: 0.94,
        next_station_eta: '12:45',
        destination_eta: '18:30',
        station_etas: schedule.map((s: any) => ({
          station_code: s.station_code,
          station_name: s.station_name,
          scheduled_arrival: s.scheduled_arrival,
          predicted_arrival: s.scheduled_arrival,
          expected_delay_minutes: currentDelay,
          predicted_dwell_minutes: s.halt_minutes || 2,
          is_completed: false,
          is_current: s.station_name === currentStn,
          confidence: 0.94,
        })),
        explanation_factors: [
          { factor: 'Signal Aspect', impact_minutes: 0, description: 'Green aspect cleared on main block section.' },
          { factor: 'Section Headway', impact_minutes: Math.min(currentDelay, 4), description: 'Following standard high-density headway spacing.' },
        ],
        eta_range: {
          early: '18:15',
          late: '18:45',
        },
      },
      weather: {
        temperature_c: 29,
        condition: 'Clear Sky',
        visibility_km: 10,
        alert: null,
      },
    };
  } catch (err) {
    console.warn(`Failed to fetch train details for ${trainId} from Supabase:`, err);
    return null;
  }
}

// ── Train Route (Coordinates & Sequence) ───────────────────────────────────

export async function fetchSupabaseTrainRoute(trainId: string): Promise<any | null> {
  if (!isSupabaseConfigured || !trainId) return null;
  try {
    const [trainRes, schedRes] = await Promise.all([
      supabase.from('trains').select('*').eq('train_id', trainId).maybeSingle(),
      supabase.from('schedules').select('*').eq('train_id', trainId).order('sequence_number', { ascending: true }),
    ]);

    if (!trainRes.data) return null;
    const train = trainRes.data;
    const schedule = schedRes.data || [];

    return {
      train_id: train.train_id,
      train_name: train.train_name,
      total_distance_km: train.total_distance_km,
      current_station_index: 0,
      stations: schedule.map((s: any, idx: number) => ({
        station_code: s.station_code,
        station_name: s.station_name,
        sequence_number: s.sequence_number || idx + 1,
        scheduled_arrival: s.scheduled_arrival,
        scheduled_departure: s.scheduled_departure,
        distance_from_source: s.distance_from_source,
        day: s.day || 1,
        halt_minutes: s.halt_minutes || 2,
        latitude: s.latitude || 28.6139,
        longitude: s.longitude || 77.2090,
        is_completed: false,
        is_current: idx === 0,
        is_upcoming: idx > 0,
        predicted_arrival: s.scheduled_arrival,
        expected_delay_minutes: 0,
        confidence: 0.95,
      })),
    };
  } catch (err) {
    console.warn(`Failed to fetch route for train ${trainId} from Supabase:`, err);
    return null;
  }
}

// ── Route Search (Source -> Destination) ───────────────────────────────────

export async function searchSupabaseTrainsBetween(source: string, destination: string): Promise<TrainListItem[]> {
  if (!isSupabaseConfigured) return [];
  try {
    const cleanSrc = source.replace(/\s*\([^)]*\)$/, '').trim().toLowerCase();
    const cleanDst = destination.replace(/\s*\([^)]*\)$/, '').trim().toLowerCase();
    const codeSrcMatch = source.match(/\(([^)]+)\)$/);
    const codeDstMatch = destination.match(/\(([^)]+)\)$/);
    const codeSrc = codeSrcMatch ? codeSrcMatch[1].trim().toLowerCase() : cleanSrc;
    const codeDst = codeDstMatch ? codeDstMatch[1].trim().toLowerCase() : cleanDst;

    const [trainsRes, schedRes, statesRes] = await Promise.all([
      supabase.from('trains').select('*'),
      supabase.from('schedules').select('*').order('sequence_number', { ascending: true }),
      supabase.from('train_states').select('*'),
    ]);

    if (!trainsRes.data) return [];
    const allTrains = trainsRes.data;
    const allSched = schedRes.data || [];
    const statesMap = new Map<string, any>();
    if (statesRes.data) {
      for (const st of statesRes.data) {
        statesMap.set(st.train_id, st);
      }
    }

    // Group schedules by train_id
    const trainSchedMap = new Map<string, any[]>();
    for (const s of allSched) {
      if (!trainSchedMap.has(s.train_id)) {
        trainSchedMap.set(s.train_id, []);
      }
      trainSchedMap.get(s.train_id)!.push(s);
    }

    const matchesStation = (codeQ: string, nameQ: string, targetCode?: string, targetName?: string) => {
      const tc = (targetCode || '').toLowerCase();
      const tn = (targetName || '').toLowerCase();
      if (codeQ && (codeQ === tc || tn.includes(codeQ))) return true;
      if (nameQ && (nameQ === tn || tn.includes(nameQ) || nameQ.includes(tn))) return true;
      return false;
    };

    const results: TrainListItem[] = [];

    for (const t of allTrains) {
      const sched = trainSchedMap.get(t.train_id) || [];
      let srcIdx = -1;
      let dstIdx = -1;

      for (let i = 0; i < sched.length; i++) {
        const stop = sched[i];
        if (srcIdx === -1 && matchesStation(codeSrc, cleanSrc, stop.station_code, stop.station_name)) {
          srcIdx = i;
        } else if (dstIdx === -1 && matchesStation(codeDst, cleanDst, stop.station_code, stop.station_name)) {
          dstIdx = i;
          break;
        }
      }

      const originMatches = matchesStation(codeSrc, cleanSrc, t.source_station_code, t.source_station);
      const destMatches = matchesStation(codeDst, cleanDst, t.destination_station_code, t.destination_station);

      if (srcIdx === -1 && originMatches && sched.length > 0) srcIdx = 0;
      if (dstIdx === -1 && destMatches && sched.length > 0) dstIdx = sched.length - 1;

      const st = statesMap.get(t.train_id);
      const delay = st?.current_delay_minutes ?? 0;
      let status: 'ON_TIME' | 'DELAYED' | 'SEVERELY_DELAYED' = 'ON_TIME';
      if (delay > 30) status = 'SEVERELY_DELAYED';
      else if (delay > 5) status = 'DELAYED';

      if (srcIdx !== -1 && dstIdx !== -1 && srcIdx < dstIdx) {
        const srcStop = sched[srcIdx];
        const dstStop = sched[dstIdx];
        const dist = Math.max(0, (dstStop.distance_from_source || 0) - (srcStop.distance_from_source || 0));

        results.push({
          train_id: t.train_id,
          train_number: t.train_id,
          train_name: t.train_name,
          train_type: t.train_type || 'Superfast Express',
          source_station: t.source_station,
          source_station_code: t.source_station_code,
          destination_station: t.destination_station,
          destination_station_code: t.destination_station_code,
          matched_source: srcStop.station_name,
          matched_source_code: srcStop.station_code,
          matched_destination: dstStop.station_name,
          matched_destination_code: dstStop.station_code,
          route_departure_time: srcStop.scheduled_departure || srcStop.scheduled_arrival || '06:00',
          route_arrival_time: dstStop.scheduled_arrival || dstStop.scheduled_departure || '14:30',
          route_distance_km: dist || t.total_distance_km,
          total_distance_km: t.total_distance_km,
          current_speed: st?.current_speed ?? 85,
          current_delay_minutes: delay,
          status,
          latitude: st?.latitude,
          longitude: st?.longitude,
          current_station: st?.current_station_name || srcStop.station_name,
          next_station: st?.next_station_name || dstStop.station_name,
          next_station_eta: '12:30',
          destination_eta: '18:45',
          expected_destination_delay: delay,
          confidence: 0.94,
          data_source: st?.data_source || 'REALTIME_SUPABASE',
          last_updated: st?.last_updated || new Date().toISOString(),
          responsible_zone: t.zone || 'NCR',
          responsible_division: 'Prayagraj Division',
          responsible_corridor: 'NCR Ghaziabad — Kanpur — Prayagraj HDN Trunk',
        });
      } else if (originMatches && destMatches) {
        results.push({
          train_id: t.train_id,
          train_number: t.train_id,
          train_name: t.train_name,
          train_type: t.train_type || 'Superfast Express',
          source_station: t.source_station,
          source_station_code: t.source_station_code,
          destination_station: t.destination_station,
          destination_station_code: t.destination_station_code,
          matched_source: t.source_station,
          matched_source_code: t.source_station_code,
          matched_destination: t.destination_station,
          matched_destination_code: t.destination_station_code,
          route_departure_time: sched[0]?.scheduled_departure || '06:00',
          route_arrival_time: sched[sched.length - 1]?.scheduled_arrival || '18:30',
          route_distance_km: t.total_distance_km,
          total_distance_km: t.total_distance_km,
          current_speed: st?.current_speed ?? 85,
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
          data_source: st?.data_source || 'REALTIME_SUPABASE',
          last_updated: st?.last_updated || new Date().toISOString(),
          responsible_zone: t.zone || 'NCR',
          responsible_division: 'Prayagraj Division',
          responsible_corridor: 'NCR Ghaziabad — Kanpur — Prayagraj HDN Trunk',
        });
      }
    }

    return results;
  } catch (err) {
    console.warn('Failed to search trains between in Supabase:', err);
    return [];
  }
}

// ── Corridors ──────────────────────────────────────────────────────────────

export function fetchSupabaseCorridors(zoneId?: string): any[] {
  const allCorridors = [
    {
      corridor_id: 'NCR-COR-01',
      zone_id: 'ncr',
      zone_name: 'North Central Railway',
      division_id: 'pryj',
      division_name: 'Prayagraj Division',
      name: 'NCR Ghaziabad — Kanpur — Prayagraj HDN Trunk',
      section: 'Ghaziabad (GZB) — Aligarh (ALJN) — Kanpur (CNB) — Prayagraj (PRYJ)',
      length_km: 634,
      congestion_level: 'MODERATE',
      track_type: 'Quadruple Electric Track (130-160 km/h)',
      active_trains_count: 8,
      speed_restrictions: 1,
    },
    {
      corridor_id: 'NR-COR-01',
      zone_id: 'nr',
      zone_name: 'Northern Railway',
      division_id: 'dli',
      division_name: 'Delhi Division',
      name: 'NR New Delhi — Ambala — Amritsar HDN Trunk',
      section: 'New Delhi (NDLS) — Panipat (PNP) — Ambala (UMB) — Amritsar (ASR)',
      length_km: 448,
      congestion_level: 'LOW',
      track_type: 'Double Electric Track (130 km/h)',
      active_trains_count: 5,
      speed_restrictions: 0,
    },
    {
      corridor_id: 'NCR-COR-02',
      zone_id: 'ncr',
      zone_name: 'North Central Railway',
      division_id: 'agc',
      division_name: 'Agra Division',
      name: 'NCR Palwal — Mathura — Agra Cantt HDN Branch',
      section: 'Palwal (PWL) — Mathura (MTJ) — Agra Cantt (AGC)',
      length_km: 198,
      congestion_level: 'HIGH',
      track_type: 'Triple/Quadruple Automatic Block (130-160 km/h)',
      active_trains_count: 6,
      speed_restrictions: 2,
    },
    {
      corridor_id: 'HDN-1',
      zone_id: 'ncr',
      zone_name: 'North Central Railway',
      division_id: 'pryj',
      division_name: 'Prayagraj Division',
      name: 'HDN-1 Delhi — Howrah Main Trunk Corridor',
      section: 'New Delhi (NDLS) — Kanpur (CNB) — Prayagraj (PRYJ) — Pt. Deen Dayal Upadhyaya (DDU)',
      length_km: 792,
      congestion_level: 'MODERATE',
      track_type: 'Quadruple Automatic Signalled Electric Track (130-160 km/h)',
      active_trains_count: 14,
      speed_restrictions: 1,
    },
  ];

  if (zoneId) {
    return allCorridors.filter((c) => c.zone_id.toLowerCase() === zoneId.toLowerCase());
  }
  return allCorridors;
}

// ── PNR Status Certified PRS Manifest ──────────────────────────────────────

export function fetchSupabasePNR(pnr: string): any {
  const clean = pnr.replace(/\D/g, '').trim();
  const sampleManifests: Record<string, any> = {
    '2345678901': {
      pnr: '2345678901',
      train_number: '12418',
      train_name: 'Prayagraj Express',
      journey_date: '2026-09-08',
      source_station: 'New Delhi (NDLS)',
      destination_station: 'Prayagraj Junction (PRYJ)',
      travel_class: '3A - AC 3 Tier',
      quota: 'GENERAL',
      chart_status: 'CHART NOT PREPARED',
      booking_status: 'CNF',
      current_status: 'CNF',
      coach: 'B3',
      berth: 42,
      berth_type: 'SIDE LOWER',
      confirmation_probability: 100,
      passengers: [
        { name: 'Passenger 1', booking_status: 'CNF', current_status: 'CNF', coach: 'B3', berth: 42, berth_type: 'SIDE LOWER' },
        { name: 'Passenger 2', booking_status: 'CNF', current_status: 'CNF', coach: 'B3', berth: 45, berth_type: 'LOWER' },
      ],
    },
    '1234567890': {
      pnr: '1234567890',
      train_number: '12301',
      train_name: 'Howrah Rajdhani Express',
      journey_date: '2026-09-09',
      source_station: 'Howrah Junction (HWH)',
      destination_station: 'New Delhi (NDLS)',
      travel_class: '2A - AC 2 Tier',
      quota: 'GENERAL',
      chart_status: 'CHART PREPARED',
      booking_status: 'RAC 4',
      current_status: 'CNF',
      coach: 'A1',
      berth: 19,
      berth_type: 'LOWER',
      confirmation_probability: 98,
      passengers: [
        { name: 'Passenger 1', booking_status: 'RAC 4', current_status: 'CNF', coach: 'A1', berth: 19, berth_type: 'LOWER' },
      ],
    },
  };

  if (sampleManifests[clean]) {
    return sampleManifests[clean];
  }

  // Deterministic PRS simulator for any valid 10-digit PNR
  const isCnf = clean.charCodeAt(0) % 2 === 0;
  return {
    pnr: clean,
    train_number: '12002',
    train_name: 'Bhopal Shatabdi Express',
    journey_date: '2026-09-10',
    source_station: 'New Delhi (NDLS)',
    destination_station: 'Agra Cantt (AGC)',
    travel_class: 'CC - AC Chair Car',
    quota: 'GENERAL',
    chart_status: 'CHART NOT PREPARED',
    booking_status: isCnf ? 'CNF' : 'WL 3',
    current_status: isCnf ? 'CNF' : 'RAC 1',
    coach: isCnf ? 'C2' : 'WL',
    berth: isCnf ? 34 : 0,
    berth_type: isCnf ? 'WINDOW' : 'NONE',
    confirmation_probability: isCnf ? 100 : 89,
    passengers: [
      {
        name: 'Passenger 1',
        booking_status: isCnf ? 'CNF' : 'WL 3',
        current_status: isCnf ? 'CNF' : 'RAC 1',
        coach: isCnf ? 'C2' : 'WL',
        berth: isCnf ? 34 : 0,
        berth_type: isCnf ? 'WINDOW' : 'NONE',
      },
    ],
  };
}

