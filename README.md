# NAVRA — Navigation, Analysis, Visibility, Routing & Automation
### *Intelligent Navigation & Control System for Indian Railways*

[![SIH 2026](https://img.shields.io/badge/SIH%202026-Problem%20Statement%2026028-orange.svg)](https://www.sih.gov.in/)
[![Theme](https://img.shields.io/badge/Theme-Smart%20Automation-blue.svg)]()
[![Organization](https://img.shields.io/badge/Organization-Ministry%20of%20Railways-red.svg)]()
[![Live Demo](https://img.shields.io/badge/Live%20Demo-navra--self.vercel.app-brightgreen.svg)](https://navra-self.vercel.app)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.110+-009688.svg?logo=fastapi)](https://fastapi.tiangolo.com)
[![React 18](https://img.shields.io/badge/React-18-61DAFB.svg?logo=react)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.0+-3178C6.svg?logo=typescript)](https://www.typescriptlang.org/)
[![Supabase](https://img.shields.io/badge/Database-Supabase%20PostgreSQL-3ECF8E.svg?logo=supabase)](https://supabase.com/)
[![ML](https://img.shields.io/badge/ML%20Engine-XGBoost%20%7C%20LightGBM-success.svg)]()
[![Docker](https://img.shields.io/badge/Container-Docker%20Compose-2496ED.svg?logo=docker)](https://www.docker.com/)

---

## 1. Executive Summary

**NAVRA** (**N**avigation, **A**nalysis, **V**isibility, **R**outing & **A**utomation) is a next-generation **Intelligent Navigation & Control System** engineered specifically for Indian Railways coaching train operations.

Traditional railway tracking systems rely on static timetables offset by current delay, leading to unreliable passenger predictions and reactive operational control. **NAVRA transforms train monitoring from static tracking into proactive, multi-factor dynamic intelligence.**

```
       HISTORICAL RUNNING (PAST)          CURRENT TELEMETRY (NOW)             DYNAMIC INTELLIGENCE (FUTURE)
  ┌─────────────────────────────────┐   ┌───────────────────────────┐   ┌─────────────────────────────────────┐
  │ • Sectional run times           │   │ • GPS coordinates & speed │   │ • Dynamic Multi-Station ETA         │
  │ • Station dwell patterns        │ + │ • Current signal aspects  │ = │ • Section-by-Section Delay Forecast │
  │ • Corridor congestion history   │   │ • Live weather impact     │   │ • Confidence & Variance Interval    │
  │ • Speed restriction records     │   │ • Inter-train spacing     │   │ • Factor Attribution (Why Delayed?) │
  └─────────────────────────────────┘   └───────────────────────────┘   └─────────────────────────────────────┘
```

### The NAVRA Core Pillars
* **Navigation** — Real-time train tracking, multi-corridor transit monitoring, and GPS GIS spatial mapping.
* **Analysis** — Continuous operational telemetry analytics, explainable factor attribution, and ML confidence scoring.
* **Visibility** — Unified, single-source-of-truth live views for passengers, station digital boards (PIDS), and division controllers.
* **Routing** — Station-by-station schedule timelines, dynamic platform allocation, and corridor management.
* **Automation** — Automated dual-language audio station announcements (Hindi & English), ripple delay propagation, and What-If congestion simulation.

---

## 2. Core AI/ML Architecture & Mathematical Formulation

NAVRA departs from naive linear estimation ($\text{Arrival} = \text{Scheduled} + \text{Current Delay}$) by formulating arrival prediction as an integrated section-by-section dynamic inference problem across remaining trip segments.

### Multi-Stage Ensemble Pipeline

```
                                  LIVE SENSOR / TELEMETRY DATA
                     [ GPS Speed, Current Delay, Signal Aspect, Weather, Occupancy ]
                                                  │
                                                  ▼
                                       FEATURE ENGINEERING PIPELINE
                         [ Time-of-Day, Distance Remaining, Section Congestion ]
                                                  │
                ┌─────────────────────────────────┼─────────────────────────────────┐
                ▼                                 ▼                                 ▼
      TRAVEL-TIME MODEL                   DWELL-TIME MODEL                  CONGESTION MODEL
    [ XGBoost / LightGBM ]                  [ XGBoost ]                       [ LightGBM ]
Predicts section transit time        Predicts station halt duration    Predicts ripple traffic delay
                │                                 │                                 │
                └─────────────────────────────────┼─────────────────────────────────┘
                                                  ▼
                                      DELAY PROPAGATION ENGINE
                              [ Network bottleneck ripple calculation ]
                                                  ▼
                                           ETA CORE ENGINE
                        Calculates multi-station ETA, ± bounds & factor breakdown
                                                  ▼
                                      CENTRAL PLATFORM (FASTAPI)
                                                  ▼
                    ┌─────────────────────────────┼─────────────────────────────┐
                    ▼                             ▼                             ▼
            PASSENGER PORTAL               STATION PIDS DISPLAY            OPERATIONS PORTAL
```

### Models & Performance Targets

| Model Component | Framework | Target Variable | Primary Engineered Features |
|---|---|---|---|
| **Sectional Travel Time** | XGBoost / LightGBM | `actual_travel_time_min` | Section distance, historical average transit, current speed, entry delay, signal aspect, speed restrictions, weather precip |
| **Station Dwell Duration** | XGBoost Regressor | `actual_dwell_time_min` | Scheduled halt time, station junction category, passenger load class, entry delay (recovery behavior), time-of-day |
| **Congestion Delay Impact**| LightGBM Regressor| `actual_congestion_delay_min`| Corridor occupancy ratio, preceding train headway, signal waiting minutes, conflicting route crossings |

### Mathematical Formulation
For a train currently located at section index $k$ on a journey with stations $S_{k+1}, \dots, S_N$:

$$\text{ETA}(S_m) = T_{\text{current}} + \sum_{i=k}^{m-1} \hat{t}_{\text{travel}}(i, i+1) + \sum_{j=k+1}^{m-1} \hat{t}_{\text{dwell}}(j) + \sum_{i=k}^{m-1} \hat{\delta}_{\text{congestion}}(i)$$

Where:
* $\hat{t}_{\text{travel}}(i, i+1)$ is the ML-inferred sectional transit duration between successive stations.
* $\hat{t}_{\text{dwell}}(j)$ is the predicted dwell time at intermediate station $j$, accounting for catch-up/recovery patterns when delayed.
* $\hat{\delta}_{\text{congestion}}(i)$ is the propagated delay from downstream section occupancy and signal red/caution aspects.
* **Confidence Interval:** Bounds $[\text{ETA} - \sigma, \text{ETA} + \sigma]$ calculated via prediction residual variance and telemetry freshness.

---

## 3. High-Resilience Dual-Mode Architecture

To guarantee mission-critical 99.99% availability during field deployment, NAVRA features a **Dual-Mode Resilient Architecture**:

```
                       ┌───────────────────────────────────────────┐
                       │           Vite React Frontend             │
                       │     (Web / Mobile / Station PIDS)         │
                       └─────────────────────┬─────────────────────┘
                                             │
                       ┌─────────────────────┴─────────────────────┐
                       ▼                                           ▼
             PRIMARY REQUEST PATH                         ZERO-DOWNTIME FALLBACK
         ┌───────────────────────────┐                 ┌───────────────────────────┐
         │     Python FastAPI        │                 │  Direct Supabase Client   │
         │   Microservice Layer      │                 │  (PostgreSQL + PostgREST) │
         └─────────────┬─────────────┘                 └─────────────┬─────────────┘
                       │                                             │
                       └─────────────────────┬───────────────────────┘
                                             ▼
                               ┌───────────────────────────┐
                               │    Supabase PostgreSQL    │
                               │   7 Operational Tables    │
                               └───────────────────────────┘
```

1. **Primary Mode (FastAPI Microservice):** Full ML inference, dynamic delay recalculation, and live simulation endpoints.
2. **Resilient Direct-Client Mode (`supabaseDataService`):** If the backend server is temporarily sleeping, deploying, or restarting, the frontend automatically falls back to direct, secure PostgreSQL queries via the Supabase client with Row-Level Security (RLS). **Zero visual disruption for passengers.**

---

## 4. Key Modules & Feature Highlights

### 1. Passenger Portal (`/`)
* **Instant Train Search & Status:** Real-time search by train number or name with instant autocomplete.
* **Station-to-Station Route Finder:** Direct source-to-destination search with intermediate station schedules.
* **Live Geographical GIS Tracker:** Real-time train location plotted on an interactive Leaflet railway map with speed gauges and distance counters.
* **Station-by-Station Journey Timeline:** Visual timeline showing completed, current, and upcoming stops with dynamic platform numbers, scheduled vs predicted arrival times, and delay indicators.
* **Automated Station Audio Announcements:** Real-time synthesized Hindi and English audio announcements with realistic station chimes (e.g., *"May I have your attention please... Train 12418 Prayagraj Express arriving at platform number 1"*).

### 2. Station Digital Display / PIDS Board (`/station-display`)
* High-visibility, high-contrast digital board replicating physical station platforms.
* Live dynamic countdowns, departure/arrival schedules, platform badges, and sanitized delay statuses.

### 3. Operations & Control Room (`/operations/*`)
* **Executive Login Experience:** Clean authentication portal exposing high-level access profiles:
  * **NCR Zone Controller** (North Central Railway)
  * **NR Zone Controller** (Northern Railway)
  * **Railway Board Admin** (National Operations)
* **Division-Level Switching:** Seamless navigation across key operating divisions (Prayagraj `PRYJ`, Agra `AGC`, Jhansi `JHS`, Delhi `DLI`).
* **Corridor Health & Fleet Monitoring:** Active monitoring of critical corridors (`NCR-COR-01`, `NCR-COR-02`, `NCR-COR-03`) with train density and average corridor speed.
* **What-If Congestion Simulator:** Operator tool to simulate track blockages, speed restrictions, and weather disruptions, instantly forecasting downstream ripple delays.

---

## 5. Technology Stack

```
Frontend               Backend & ML                 Database & Infra             DevOps & Tooling
─────────────────      ────────────────────────     ────────────────────────     ─────────────────
• React 18             • Python 3.11 / 3.14         • Supabase PostgreSQL        • Docker Compose
• TypeScript 5.0+      • FastAPI & Uvicorn          • Row-Level Security (RLS)   • Vercel (Production)
• Vite 8               • XGBoost & LightGBM         • PostgREST                  • Pytest
• TailwindCSS          • Scikit-learn, Pandas       • Real-time Subscriptions    • Git / GitHub Actions
• Leaflet / React-GIS  • Pydantic V2 & SQLAlchemy   • OpenWeatherMap API         • ESLint / Prettier
• Lucide React Icons   • Web Speech API Synthesis
```

---

## 6. Supabase Database Schema (7 Operational Tables)

NAVRA's single-source-of-truth relational data layer is backed by PostgreSQL on Supabase:

```
                                      ┌──────────────┐
                                      │   STATIONS   │
                                      └──────┬───────┘
                                             │
                       ┌─────────────────────┼─────────────────────┐
                       │                     │                     │
                       ▼                     ▼                     ▼
                 ┌───────────┐         ┌───────────┐         ┌───────────┐
                 │  TRAINS   │◄───────►│ SCHEDULES │         │ INCIDENTS │
                 └─────┬─────┘         └───────────┘         └───────────┘
                       │
         ┌─────────────┼─────────────┐
         ▼             ▼             ▼
  ┌─────────────┐┌───────────┐┌──────────────┐
  │ TRAIN_STATES││PREDICTIONS││TRAIN_LOCATIONS│
  └─────────────┘└───────────┘└──────────────┘
```

1. `trains` — Master catalog of trains (train number, name, type, source/destination stations, operational zone).
2. `train_states` — Real-time telemetry (current speed, delay minutes, signal aspect, status, current & next station).
3. `stations` — Station master directory (station code, name, zone, division, latitude, longitude, platform count).
4. `schedules` — Timetable records (train ID, station code, sequence, scheduled arrival/departure, platform number).
5. `incidents` — Live operational incidents (blockages, speed restrictions, track maintenance, severity).
6. `predictions` — ML ETA outputs (predicted arrival, confidence score, delay variance, factor attribution).
7. `train_locations` — Spatial coordinates for GIS mapping (latitude, longitude, bearing, speed, timestamp).

---

## 7. Directory Structure

```
Rail/
├── backend/
│   ├── app/
│   │   ├── api/                 # REST Endpoints (trains, eta, weather, models, simulation)
│   │   ├── core/                # Configuration, auth, security & JWT utilities
│   │   ├── database/            # Supabase & SQLAlchemy session setup
│   │   ├── models/              # Pydantic & ORM schemas
│   │   ├── prediction/          # Core ML ETA engine, dwell & travel models
│   │   └── services/            # Operational data providers & services
│   ├── Dockerfile
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── components/          # Reusable UI components (GIS Map, Timeline, Audio, PIDS)
│   │   ├── pages/               # Route pages (Overview, TrainDetails, StationBoard, ControlRoom)
│   │   ├── services/            # API client & Supabase direct-fallback service
│   │   └── types/               # TypeScript interfaces & types
│   ├── package.json
│   ├── vite.config.ts
│   └── vercel.json
├── ml/
│   ├── data_acquisition/        # Datasets & historical running audits
│   └── training/                # XGBoost & LightGBM train pipelines
├── tests/
│   ├── backend/                 # API & ETA unit tests
│   ├── ml/                      # Model training & baseline evaluation tests
│   └── test_security_hardening.py # RBAC & security tests
├── docker-compose.yml
├── vercel.json
└── README.md
```

---

## 8. Quickstart & Installation

### Option A: Run with Docker Compose (Fastest)

Clone the repository and spin up all services with one command:
```bash
git clone https://github.com/Aditya76217/NAVRA.git
cd NAVRA
docker-compose up --build
```
* **Passenger Portal:** `http://localhost:5173`
* **FastAPI Swagger Docs:** `http://localhost:8000/docs`
* **Station Digital Board:** `http://localhost:5173/station-display`
* **Operations Control Room:** `http://localhost:5173/operations/login`

---

### Option B: Local Manual Setup

#### 1. Backend & ML Pipeline
```bash
# Navigate to backend and install requirements
cd backend
pip install -r requirements.txt

# Run ML model training pipeline
python -m ml.training.train_pipeline

# Start the FastAPI server
uvicorn app.main:app --app-dir . --host 0.0.0.0 --port 8000 --reload
```

#### 2. Frontend Development Server
```bash
# Open a new terminal and navigate to frontend
cd frontend
npm install
npm run dev
```
The application will be available at `http://localhost:5173`.

---

## 9. Testing & Quality Verification

NAVRA includes an automated test suite covering unit functionality, ML performance baselines, security boundaries, and RBAC authentication.

```bash
# Run backend pytest suite (38+ tests)
python -m pytest tests/ -v

# Run frontend TypeScript type-checking and production build
cd frontend
npm run build
```

---

## 10. Environment Variables

Create `.env` files in `backend/` and `frontend/` (sample files provided in `.env.example`):

### Frontend (`frontend/.env`)
```bash
# FastAPI Backend URL (optional; fallback to Supabase if unreachable)
VITE_API_BASE_URL=https://navra-backend.onrender.com

# Supabase Public Anonymous Configuration
VITE_SUPABASE_URL=https://vhhclwnugvdcodfvptxc.supabase.co
VITE_SUPABASE_ANON_KEY=your-supabase-anon-key
```

### Backend (`backend/.env`)
```bash
ENVIRONMENT=production
DEBUG=false
SECRET_KEY=your-secure-jwt-secret-key

SUPABASE_URL=https://vhhclwnugvdcodfvptxc.supabase.co
SUPABASE_KEY=your-supabase-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-supabase-service-role-key

CORS_ORIGINS=https://navra-self.vercel.app,http://localhost:5173
OPENWEATHER_API_KEY=your-openweathermap-api-key
```

---

## 11. Production Deployment

* **Frontend (Vercel):** Continuous deployment configured via `vercel.json`. Live at **[https://navra-self.vercel.app](https://navra-self.vercel.app)**.
* **Backend (Render / Railway / AWS):** High-performance ASGI service launched with `uvicorn app.main:app --host 0.0.0.0 --port $PORT --workers 4`.

---

## 12. Smart India Hackathon (SIH 2026) Problem Statement Compliance

| PS 26028 Requirement | NAVRA Implementation | Status |
|---|---|:---:|
| **Multi-Station Dynamic ETA** | Section-by-section dynamic inference via XGBoost + LightGBM | **Compliant** |
| **Real-Time Telemetry Input** | Live speed, GPS position, signal aspect, and weather telemetry | **Compliant** |
| **Delay Propagation Engine** | Ripple effect forecasting downstream through occupied corridors | **Compliant** |
| **Confidence & Variance Bounds** | Dynamic $[\text{ETA} \pm \sigma]$ calculated per station stop | **Compliant** |
| **Factor Attribution Explanation** | Quantitative breakdown of delay drivers (weather, signal, speed) | **Compliant** |
| **Multi-Client Unified State** | Synchronized single-source-of-truth across Web, PIDS & Operations | **Compliant** |
| **Audio Announcement Assist** | Dual-language (Hindi + English) automated platform announcements | **Compliant** |
| **Safety Scope Adherence** | Advisory forecasting only; zero intervention in safety interlocking | **Compliant** |

---

## 13. License & Acknowledgements

Developed for **Smart India Hackathon 2026** under **Problem Statement ID: 26028** (*Ministry of Railways*).  
Licensed under the [MIT License](LICENSE).
