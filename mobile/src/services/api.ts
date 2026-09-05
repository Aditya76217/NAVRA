/**
 * NAVRA Mobile — Centralized API Service
 * Consumes the exact same central prediction state as the web frontend.
 */

const API_BASE_URL = 'http://localhost:8000';

export async function fetchTrains(query?: string) {
  const url = query ? `${API_BASE_URL}/api/trains?query=${encodeURIComponent(query)}` : `${API_BASE_URL}/api/trains`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

export async function fetchTrainDetails(trainId: string) {
  const res = await fetch(`${API_BASE_URL}/api/train/${trainId}`);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

export async function fetchTrainETA(trainId: string) {
  const res = await fetch(`${API_BASE_URL}/api/train/${trainId}/eta`);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

export async function fetchTrainPredictions(trainId: string) {
  const res = await fetch(`${API_BASE_URL}/api/train/${trainId}/predictions`);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}
