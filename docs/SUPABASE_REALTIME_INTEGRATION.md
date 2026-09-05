# NAVRA — Supabase & Realtime Integration Guide

This document describes the complete integration between the NAVRA platform (FastAPI backend + React Vite frontend) and the 7 Supabase PostgreSQL tables, including end-to-end Realtime streaming and telemetry pipelines.

---

## 1. Supabase Tables Overview

| Table Name | Primary Purpose | Columns / Primary Key | Realtime Status | UI Features Using It |
| :--- | :--- | :--- | :---: | :--- |
| **`trains`** | Single source of truth for Indian Railways train metadata (numbers, types, terminals, routes). | `train_id` (PK), `train_name`, `train_type`, `source_station`, `source_station_code`, `destination_station`, `destination_station_code`, `total_distance_km`, `zone` | **ENABLED via Publication** | [`TrainSearch.tsx`](file:///e:/Rail/frontend/src/pages/TrainSearch.tsx), [`Overview.tsx`](file:///e:/Rail/frontend/src/pages/Overview.tsx), [`TrainDetails.tsx`](file:///e:/Rail/frontend/src/pages/TrainDetails.tsx) |
| **`stations`** | Railway stations master directory with geographic coordinates. | `station_code` (PK), `station_name`, `state`, `zone`, `latitude`, `longitude` | **ENABLED via Publication** | Route autocomplete in [`TrainSearch.tsx`](file:///e:/Rail/frontend/src/pages/TrainSearch.tsx), [`StationDisplay.tsx`](file:///e:/Rail/frontend/src/pages/StationDisplay.tsx), [`StationBoard.tsx`](file:///e:/Rail/frontend/src/pages/StationBoard.tsx) |
| **`schedules`** | Sequential timetable stops and scheduled arrival/departure halts. | `id` (PK), `train_id`, `station_code`, `station_name`, `sequence_number`, `scheduled_arrival`, `scheduled_departure`, `distance_from_source`, `day`, `halt_minutes` | **Disabled** (Optional Realtime) | Timetable display in [`TrainDetails.tsx`](file:///e:/Rail/frontend/src/pages/TrainDetails.tsx), [`PassengerTrainView.tsx`](file:///e:/Rail/frontend/src/components/PassengerTrainView.tsx) |
| **`train_states`** | Real-time dynamic train state: speed, delays, current and next stations, and progress. | `train_id` (PK), `latitude`, `longitude`, `current_speed`, `current_delay_minutes`, `current_station_code`, `current_station_name`, `next_station_code`, `next_station_name`, `current_section_progress`, `is_at_station`, `data_source`, `last_updated` | **ENABLED** | Live train status cards in [`Overview.tsx`](file:///e:/Rail/frontend/src/pages/Overview.tsx), [`TrainDetails.tsx`](file:///e:/Rail/frontend/src/pages/TrainDetails.tsx), [`ControlRoom.tsx`](file:///e:/Rail/frontend/src/pages/ControlRoom.tsx) |
| **`train_locations`** | High-frequency GPS and RTIS telemetry streaming (lat, lon, speed, compass heading). | `id` (PK), `train_id`, `latitude`, `longitude`, `speed`, `heading`, `nearest_section`, `data_source`, `is_anomaly`, `timestamp`, `created_at` | **ENABLED via Publication** | Live train pin & compass heading in [`NetworkMap.tsx`](file:///e:/Rail/frontend/src/components/NetworkMap.tsx), [`GPSLiveTrackerCard.tsx`](file:///e:/Rail/frontend/src/components/GPSLiveTrackerCard.tsx) |
| **`predictions`** | Dynamic Machine Learning ETA forecast states and confidence scores. | `id` (PK), `train_id`, `prediction_data` (JSONB), `confidence`, `created_at` | **ENABLED via Publication** | Dynamic ETA countdown and halt predictions in [`TrainDetails.tsx`](file:///e:/Rail/frontend/src/pages/TrainDetails.tsx), [`PredictionView.tsx`](file:///e:/Rail/frontend/src/pages/PredictionView.tsx) |
| **`incidents`** | Operational dispatch incidents, cautionary speed restrictions (PSR), and passenger advisories. | `id` (PK), `timestamp`, `type`, `severity`, `corridor_id`, `station_code`, `section`, `title`, `description`, `affected_trains` (JSONB), `status`, `logged_by`, `impact_eta_min`, `resolved_at`, `resolved_by` | **ENABLED** | Real-time alerts in [`IncidentLog.tsx`](file:///e:/Rail/frontend/src/pages/IncidentLog.tsx), [`NotificationCenter.tsx`](file:///e:/Rail/frontend/src/components/NotificationCenter.tsx), [`PassengerAlerts.tsx`](file:///e:/Rail/frontend/src/pages/PassengerAlerts.tsx) |

---

## 2. End-to-End Realtime Architecture

```
                       ┌────────────────────────────┐
                       │     SIMULATION / GPS       │
                       └─────────────┬──────────────┘
                                     │
                        (tick / simulation_update)
                                     │
                                     ▼
                       ┌────────────────────────────┐
                       │    FastAPI Backend Sync    │
                       │    (supabase_sync.py)      │
                       └───────┬─────────────┬──────┘
                               │             │
                    Upsert     │             │ Insert Telemetry
                               ▼             ▼
                     ┌──────────────┐   ┌─────────────────┐
                     │ train_states │   │ train_locations │
                     └──────┬───────┘   └────────┬────────┘
                            │                    │
                            └──────────┬─────────┘
                                       │
                                       ▼
                       ┌────────────────────────────┐
                       │   Supabase Postgres WAL    │
                       │    (supabase_realtime)     │
                       └──────────────┬─────────────┘
                                      │ WebSocket Event
                                      ▼
                       ┌────────────────────────────┐
                       │   Frontend Subscriptions   │
                       │  (useSupabaseRealtime.ts)  │
                       └──────────────┬─────────────┘
                                      │ State Mutation
                                      ▼
                      ┌───────────────────────────────┐
                      │ • Overview.tsx (Instant State)│
                      │ • NetworkMap.tsx (Live Pins)  │
                      │ • NotificationCenter (Alerts) │
                      │ • TrainDetails.tsx (GPS & ETA)│
                      └───────────────────────────────┘
```

---

## 3. Realtime Subscription Lifecycle

All subscriptions in NAVRA use the custom hooks defined in [`frontend/src/hooks/useSupabaseRealtime.ts`](file:///e:/Rail/frontend/src/hooks/useSupabaseRealtime.ts).

### Hook 1: `useIncidentsRealtime(onEvent)`
* **Event Filter**: `event: '*'` on table `incidents`
* **Handled Actions**:
  - `INSERT`: Appends new incident to the top of the feed and increments notification bell count.
  - `UPDATE`: Updates status (e.g., marks resolved) in place.
  - `DELETE`: Removes incident from lists.
* **Cleanup**: Invokes `supabase.removeChannel(channel)` on component unmount.

### Hook 2: `useTrainStatesRealtime(onEvent, trainIdFilter?)`
* **Event Filter**: `event: '*'` on table `train_states` (optionally filtered by `train_id=eq.<id>`)
* **Handled Actions**:
  - Updates delay minutes, train operational status (`ON_TIME`, `DELAYED`, `SEVERELY_DELAYED`), speed, and current station across [`Overview.tsx`](file:///e:/Rail/frontend/src/pages/Overview.tsx) and [`TrainDetails.tsx`](file:///e:/Rail/frontend/src/pages/TrainDetails.tsx) instantly without page refresh.

### Hook 3: `useTrainLocationsRealtime(onEvent, trainIdFilter?)`
* **Event Filter**: `event: 'INSERT'` on table `train_locations`
* **Handled Actions**:
  - Receives live GPS coordinates (`latitude`, `longitude`), speed, and heading angle.
  - Moves train markers on [`NetworkMap.tsx`](file:///e:/Rail/frontend/src/components/NetworkMap.tsx) and updates [`GPSLiveTrackerCard.tsx`](file:///e:/Rail/frontend/src/components/GPSLiveTrackerCard.tsx).

### Hook 4: `usePredictionsRealtime(onEvent, trainIdFilter?)`
* **Event Filter**: `event: '*'` on table `predictions`
* **Handled Actions**:
  - Receives updated ML ETA forecast JSON payload and refreshes station stoppage predictions.

---

## 4. Enabling Realtime in Supabase SQL Editor

To ensure full publication on all dynamic tables, run the following statement in your **Supabase Dashboard > SQL Editor**:

```sql
-- Enable Realtime publications on all tables
ALTER PUBLICATION supabase_realtime ADD TABLE public.train_locations;
ALTER PUBLICATION supabase_realtime ADD TABLE public.predictions;
ALTER PUBLICATION supabase_realtime ADD TABLE public.schedules;
ALTER PUBLICATION supabase_realtime ADD TABLE public.trains;
ALTER PUBLICATION supabase_realtime ADD TABLE public.stations;

-- Grant permissive public access for live telemetry and predictions
CREATE POLICY "Public All Predictions" ON public.predictions FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Public All Locations" ON public.train_locations FOR ALL USING (true) WITH CHECK (true);
```

---

## 5. Offline & Graceful Degradation Handling

1. **Supabase Client Verification**: `isSupabaseConfigured` checks for valid URL and anon key before attempting any connection.
2. **Dual-Tier Query Fallback**: [`supabaseDataService.ts`](file:///e:/Rail/frontend/src/services/supabaseDataService.ts) attempts Supabase first. If the network or table query fails, it seamlessly falls back to the FastAPI `/api/*` endpoints.
3. **Channel Cleanup**: Every hook automatically removes its channel when the user navigates away, preventing duplicate connections and browser memory leaks.
