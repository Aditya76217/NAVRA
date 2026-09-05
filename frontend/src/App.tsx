import React from 'react';
import { BrowserRouter, Routes, Route, Navigate, useParams } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { LanguageProvider } from './context/LanguageContext';

// Layouts & Guards
import PassengerLayout from './components/PassengerLayout';
import OperationsLayout from './components/OperationsLayout';
import OperationsRouteGuard from './components/OperationsRouteGuard';

// Pages
import LandingPage from './pages/LandingPage';
import TrainSearch from './pages/TrainSearch';
import PNREnquiry from './pages/PNREnquiry';
import TrainDetails from './pages/TrainDetails';
import StationBoard from './pages/StationBoard';
import StationDisplay from './pages/StationDisplay';
import PassengerAlerts from './pages/PassengerAlerts';

import OperationsLogin from './pages/OperationsLogin';
import Overview from './pages/Overview';
import PredictionView from './pages/PredictionView';
import ZoneDashboard from './pages/ZoneDashboard';
import DivisionDashboard from './pages/DivisionDashboard';
import CorridorView from './pages/CorridorView';
import ControlRoom from './pages/ControlRoom';
import IncidentLog from './pages/IncidentLog';
import ModelPerformance from './pages/ModelPerformance';
import AccessDenied from './pages/AccessDenied';

function LegacyTrainRedirect() {
  const { trainId } = useParams();
  return <Navigate to={`/train/${trainId}`} replace />;
}

function LegacyDivisionRedirect() {
  const { divisionId } = useParams();
  return <Navigate to={`/operations/division/${divisionId || 'pryj'}`} replace />;
}

function LegacyZoneRedirect() {
  const { zoneId } = useParams();
  return <Navigate to={`/operations/zone/${zoneId || 'ncr'}`} replace />;
}

export default function App() {
  return (
    <BrowserRouter>
      <LanguageProvider>
        <AuthProvider>
          <Routes>
            {/* 1. Public Passenger Portal at Root "/" (Completely Public, Zero Login) */}
            <Route path="/" element={<PassengerLayout />}>
              <Route index element={<TrainSearch />} />
              <Route path="search" element={<TrainSearch />} />
              <Route path="train-search" element={<TrainSearch />} />
              <Route path="trains" element={<TrainSearch />} />
              <Route path="pnr" element={<PNREnquiry />} />
              <Route path="train/:trainId" element={<TrainDetails />} />
              <Route path="stations" element={<StationBoard />} />
              <Route path="station-display" element={<StationDisplay />} />
              <Route path="alerts" element={<Navigate to="/" replace />} />
            </Route>

            {/* Seamless backward compatibility: redirect /passenger/* to root routes */}
            <Route path="/passenger" element={<Navigate to="/" replace />} />
            <Route path="/passenger/search" element={<Navigate to="/search" replace />} />
            <Route path="/passenger/train-search" element={<Navigate to="/train-search" replace />} />
            <Route path="/passenger/trains" element={<Navigate to="/trains" replace />} />
            <Route path="/passenger/pnr" element={<Navigate to="/pnr" replace />} />
            <Route path="/passenger/train/:trainId" element={<LegacyTrainRedirect />} />
            <Route path="/passenger/stations" element={<Navigate to="/stations" replace />} />
            <Route path="/passenger/station-display" element={<Navigate to="/station-display" replace />} />
            <Route path="/passenger/alerts" element={<Navigate to="/" replace />} />

            {/* Portal Selector Gateway (Accessible if needed) */}
            <Route path="/portal" element={<LandingPage />} />
            <Route path="/gateway" element={<LandingPage />} />

            {/* Direct convenience aliases for common operational routes */}
            <Route path="/dashboard" element={<Navigate to="/operations/dashboard" replace />} />
            <Route path="/corridors" element={<Navigate to="/operations/corridor" replace />} />
            <Route path="/corridor" element={<Navigate to="/operations/corridor" replace />} />
            <Route path="/zones" element={<Navigate to="/operations/zone/ncr" replace />} />
            <Route path="/zone/:zoneId" element={<LegacyZoneRedirect />} />
            <Route path="/zone" element={<Navigate to="/operations/zone/ncr" replace />} />
            <Route path="/division/:divisionId" element={<LegacyDivisionRedirect />} />
            <Route path="/division" element={<Navigate to="/operations/division/pryj" replace />} />
            <Route path="/incidents" element={<Navigate to="/operations/incidents" replace />} />
            <Route path="/predictions" element={<Navigate to="/operations/train/12418/predictions" replace />} />
            <Route path="/station-board" element={<Navigate to="/operations/station-board" replace />} />
            <Route path="/control-room" element={<Navigate to="/operations/control-room" replace />} />
            <Route path="/model-performance" element={<Navigate to="/operations/model-performance" replace />} />

            {/* 2. Operations Login Page (First Screen for Operations) */}
            <Route path="/operations/login" element={<OperationsLogin />} />
            <Route path="/operations" element={<Navigate to="/operations/login" replace />} />
            <Route path="/login" element={<Navigate to="/operations/login" replace />} />

            {/* 3. Protected Operations Portal (Login First + Role-Based Access) */}
            <Route
              path="/operations"
              element={
                <OperationsRouteGuard>
                  <OperationsLayout />
                </OperationsRouteGuard>
              }
            >
              <Route path="dashboard" element={<Overview />} />
              <Route path="trains" element={<Overview />} />
              <Route path="train/:trainId" element={<TrainDetails />} />
              <Route path="train/:trainId/predictions" element={<PredictionView />} />
              <Route
                path="zone/:zoneId"
                element={
                  <OperationsRouteGuard checkZone>
                    <ZoneDashboard />
                  </OperationsRouteGuard>
                }
              />
              <Route
                path="division/:divisionId"
                element={
                  <OperationsRouteGuard checkDivision>
                    <DivisionDashboard />
                  </OperationsRouteGuard>
                }
              />
              <Route path="station-board" element={<StationBoard />} />
              <Route path="station-display" element={<StationDisplay />} />
              <Route path="corridor" element={<CorridorView />} />
              <Route path="control-room" element={<ControlRoom />} />
              <Route path="incidents" element={<IncidentLog />} />
              <Route path="model-performance" element={<ModelPerformance />} />
              <Route path="access-denied" element={<AccessDenied />} />
            </Route>

            {/* Fallback */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </AuthProvider>
      </LanguageProvider>
    </BrowserRouter>
  );
}
