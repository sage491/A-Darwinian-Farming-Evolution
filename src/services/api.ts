import { SimulationState, FarmerAgent, HistoryPoint, CropDefinition } from '../types/simulation';
import { DeterministicSimulationEngine, CROPS } from './simulationEngine';

const API_BASE = '/api/simulation';
const fallbackEngine = new DeterministicSimulationEngine(42);

export async function fetchSimulationState(): Promise<SimulationState> {
  try {
    const res = await fetch(`${API_BASE}/state`, { signal: AbortSignal.timeout(1500) });
    if (res.ok) {
      return await res.json();
    }
  } catch {
    // Graceful fallback to client deterministic engine
  }
  return fallbackEngine.getState();
}

export async function runSimulation(years: number = 1): Promise<SimulationState> {
  try {
    const res = await fetch(`${API_BASE}/run`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ years }),
      signal: AbortSignal.timeout(2000),
    });
    if (res.ok) {
      return await res.json();
    }
  } catch {
    // Graceful fallback
  }
  return fallbackEngine.run(years);
}

export async function resetSimulation(seed: number = 42): Promise<SimulationState> {
  try {
    const res = await fetch(`${API_BASE}/reset`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ seed }),
      signal: AbortSignal.timeout(2000),
    });
    if (res.ok) {
      return await res.json();
    }
  } catch {
    // Graceful fallback
  }
  return fallbackEngine.reset(seed);
}

export async function fetchFarmers(): Promise<FarmerAgent[]> {
  try {
    const res = await fetch(`${API_BASE}/farmers`, { signal: AbortSignal.timeout(1500) });
    if (res.ok) return await res.json();
  } catch {
    // Graceful fallback
  }
  return fallbackEngine.getState().farmers;
}

export async function fetchHistory(): Promise<HistoryPoint[]> {
  try {
    const res = await fetch(`${API_BASE}/history`, { signal: AbortSignal.timeout(1500) });
    if (res.ok) return await res.json();
  } catch {
    // Graceful fallback
  }
  return fallbackEngine.getState().history;
}

export async function fetchCrops(): Promise<Record<string, CropDefinition>> {
  try {
    const res = await fetch(`${API_BASE}/crops`, { signal: AbortSignal.timeout(1500) });
    if (res.ok) return await res.json();
  } catch {
    // Graceful fallback
  }
  return CROPS;
}
