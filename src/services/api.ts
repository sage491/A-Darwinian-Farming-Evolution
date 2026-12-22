import { SimulationState, FarmerAgent, HistoryPoint, CropDefinition } from '../types/simulation';
import { DeterministicSimulationEngine, CROPS } from './simulationEngine';

const API_BASE = '/api/simulation';
const fallbackEngine = new DeterministicSimulationEngine(42);

// Cache whether the optional Python FastAPI backend is reachable so calls never stall on timeouts.
let backendStatus: 'unknown' | 'online' | 'offline' = 'unknown';

async function tryFetchJson<T>(path: string, init?: RequestInit, timeoutMs: number = 1200): Promise<T | null> {
  if (backendStatus === 'offline') {
    return null;
  }

  try {
    const res = await fetch(`${API_BASE}${path}`, {
      ...init,
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (!res.ok) {
      if (backendStatus === 'unknown') backendStatus = 'offline';
      return null;
    }
    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) {
      if (backendStatus === 'unknown') backendStatus = 'offline';
      return null;
    }
    const data = (await res.json()) as T;
    backendStatus = 'online';
    return data;
  } catch {
    if (backendStatus === 'unknown') backendStatus = 'offline';
    return null;
  }
}

export async function fetchSimulationState(): Promise<SimulationState> {
  const remote = await tryFetchJson<SimulationState>('/state', undefined, 800);
  return remote ?? fallbackEngine.getState();
}

export async function runSimulation(years: number = 1): Promise<SimulationState> {
  const remote = await tryFetchJson<SimulationState>(
    '/run',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ years }),
    },
    1500
  );
  return remote ?? fallbackEngine.run(years);
}

export async function resetSimulation(seed: number = 42): Promise<SimulationState> {
  const remote = await tryFetchJson<SimulationState>(
    '/reset',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ seed }),
    },
    1500
  );
  return remote ?? fallbackEngine.reset(seed);
}

export async function fetchFarmers(): Promise<FarmerAgent[]> {
  const remote = await tryFetchJson<FarmerAgent[]>('/farmers', undefined, 800);
  return remote ?? fallbackEngine.getState().farmers;
}

export async function fetchHistory(): Promise<HistoryPoint[]> {
  const remote = await tryFetchJson<HistoryPoint[]>('/history', undefined, 800);
  return remote ?? fallbackEngine.getState().history;
}

export async function fetchCrops(): Promise<Record<string, CropDefinition>> {
  const remote = await tryFetchJson<Record<string, CropDefinition>>('/crops', undefined, 800);
  return remote ?? CROPS;
}
