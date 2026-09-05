/**
 * NAVRA — Supabase Realtime Subscription Hooks
 * 
 * Provides clean, memory-leak free React hooks to subscribe to PostgreSQL changes
 * on incidents, train_states, train_locations, and predictions.
 */

import { useEffect, useRef } from 'react';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import type { RealtimeChannel, RealtimePostgresChangesPayload } from '@supabase/supabase-js';

export interface RealtimeIncidentPayload {
  eventType: 'INSERT' | 'UPDATE' | 'DELETE';
  new: any;
  old: any;
}

export interface RealtimeTrainStatePayload {
  eventType: 'INSERT' | 'UPDATE' | 'DELETE';
  new: any;
  old: any;
}

export interface RealtimeTrainLocationPayload {
  eventType: 'INSERT';
  new: any;
}

export interface RealtimePredictionPayload {
  eventType: 'INSERT' | 'UPDATE';
  new: any;
}

/**
 * Realtime hook for operational incidents & cautionary alerts.
 */
export function useIncidentsRealtime(
  onEvent: (payload: RealtimeIncidentPayload) => void,
  enabled = true
) {
  const callbackRef = useRef(onEvent);
  callbackRef.current = onEvent;

  useEffect(() => {
    if (!isSupabaseConfigured || !enabled) return;

    const channelName = `realtime:incidents:${Date.now()}`;
    const channel: RealtimeChannel = supabase
      .channel(channelName)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'incidents' },
        (payload: RealtimePostgresChangesPayload<any>) => {
          callbackRef.current({
            eventType: payload.eventType as 'INSERT' | 'UPDATE' | 'DELETE',
            new: payload.new,
            old: payload.old,
          });
        }
      )
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') {
          // Channel is live
        }
      });

    return () => {
      supabase.removeChannel(channel);
    };
  }, [enabled]);
}

/**
 * Realtime hook for dynamic train states (delay, speed, current station).
 */
export function useTrainStatesRealtime(
  onEvent: (payload: RealtimeTrainStatePayload) => void,
  trainIdFilter?: string,
  enabled = true
) {
  const callbackRef = useRef(onEvent);
  callbackRef.current = onEvent;

  useEffect(() => {
    if (!isSupabaseConfigured || !enabled) return;

    const channelName = `realtime:train_states:${trainIdFilter || 'all'}:${Date.now()}`;
    const filterConfig: any = {
      event: '*',
      schema: 'public',
      table: 'train_states',
    };
    if (trainIdFilter) {
      filterConfig.filter = `train_id=eq.${trainIdFilter}`;
    }

    const channel: RealtimeChannel = supabase
      .channel(channelName)
      .on(
        'postgres_changes',
        filterConfig,
        (payload: RealtimePostgresChangesPayload<any>) => {
          callbackRef.current({
            eventType: payload.eventType as 'INSERT' | 'UPDATE' | 'DELETE',
            new: payload.new,
            old: payload.old,
          });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [trainIdFilter, enabled]);
}

/**
 * Realtime hook for high-frequency GPS / RTIS train locations.
 */
export function useTrainLocationsRealtime(
  onEvent: (location: any) => void,
  trainIdFilter?: string,
  enabled = true
) {
  const callbackRef = useRef(onEvent);
  callbackRef.current = onEvent;

  useEffect(() => {
    if (!isSupabaseConfigured || !enabled) return;

    const channelName = `realtime:train_locations:${trainIdFilter || 'all'}:${Date.now()}`;
    const filterConfig: any = {
      event: 'INSERT',
      schema: 'public',
      table: 'train_locations',
    };
    if (trainIdFilter) {
      filterConfig.filter = `train_id=eq.${trainIdFilter}`;
    }

    const channel: RealtimeChannel = supabase
      .channel(channelName)
      .on(
        'postgres_changes',
        filterConfig,
        (payload: RealtimePostgresChangesPayload<any>) => {
          if (payload.new) {
            callbackRef.current(payload.new);
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [trainIdFilter, enabled]);
}

/**
 * Realtime hook for ML ETA predictions.
 */
export function usePredictionsRealtime(
  onEvent: (predictionData: any) => void,
  trainIdFilter?: string,
  enabled = true
) {
  const callbackRef = useRef(onEvent);
  callbackRef.current = onEvent;

  useEffect(() => {
    if (!isSupabaseConfigured || !enabled) return;

    const channelName = `realtime:predictions:${trainIdFilter || 'all'}:${Date.now()}`;
    const filterConfig: any = {
      event: '*',
      schema: 'public',
      table: 'predictions',
    };
    if (trainIdFilter) {
      filterConfig.filter = `train_id=eq.${trainIdFilter}`;
    }

    const channel: RealtimeChannel = supabase
      .channel(channelName)
      .on(
        'postgres_changes',
        filterConfig,
        (payload: RealtimePostgresChangesPayload<any>) => {
          if (payload.new && payload.new.prediction_data) {
            callbackRef.current(payload.new.prediction_data);
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [trainIdFilter, enabled]);
}

/**
 * Realtime hook for trains master directory changes.
 */
export function useTrainsRealtime(
  onEvent: (payload: { eventType: 'INSERT' | 'UPDATE' | 'DELETE'; new: any; old: any }) => void,
  enabled = true
) {
  const callbackRef = useRef(onEvent);
  callbackRef.current = onEvent;

  useEffect(() => {
    if (!isSupabaseConfigured || !enabled) return;

    const channelName = `realtime:trains:${Date.now()}`;
    const channel: RealtimeChannel = supabase
      .channel(channelName)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'trains' },
        (payload: RealtimePostgresChangesPayload<any>) => {
          callbackRef.current({
            eventType: payload.eventType as 'INSERT' | 'UPDATE' | 'DELETE',
            new: payload.new,
            old: payload.old,
          });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [enabled]);
}

/**
 * Realtime hook for stations directory changes.
 */
export function useStationsRealtime(
  onEvent: (payload: { eventType: 'INSERT' | 'UPDATE' | 'DELETE'; new: any; old: any }) => void,
  enabled = true
) {
  const callbackRef = useRef(onEvent);
  callbackRef.current = onEvent;

  useEffect(() => {
    if (!isSupabaseConfigured || !enabled) return;

    const channelName = `realtime:stations:${Date.now()}`;
    const channel: RealtimeChannel = supabase
      .channel(channelName)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'stations' },
        (payload: RealtimePostgresChangesPayload<any>) => {
          callbackRef.current({
            eventType: payload.eventType as 'INSERT' | 'UPDATE' | 'DELETE',
            new: payload.new,
            old: payload.old,
          });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [enabled]);
}

