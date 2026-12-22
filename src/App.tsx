import React, { useEffect, useState, useRef } from 'react';
import { SimulationState, CropDefinition } from './types/simulation';
import {
  fetchSimulationState,
  runSimulation,
  resetSimulation,
  fetchCrops,
} from './services/api';
import { TopBar, TabId } from './components/TopBar';
import { ExecutiveMetrics } from './components/ExecutiveMetrics';
import { SimulationControls } from './components/SimulationControls';
import { SystemOverview } from './components/SystemOverview';
import { FarmerRegistry } from './components/FarmerRegistry';
import { CropMatrix } from './components/CropMatrix';
import { CycleVisualizer } from './components/CycleVisualizer';

export default function App() {
  const [state, setState] = useState<SimulationState | null>(null);
  const [crops, setCrops] = useState<Record<string, CropDefinition>>({});
  const [activeTab, setActiveTab] = useState<TabId>('overview');
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isSimulating, setIsSimulating] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [autoPlay, setAutoPlay] = useState<boolean>(false);
  const autoPlayRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Initial load
  useEffect(() => {
    async function init() {
      try {
        setIsLoading(true);
        setError(null);
        const [stateRes, cropsRes] = await Promise.all([
          fetchSimulationState(),
          fetchCrops().catch(() => ({})),
        ]);
        setState(stateRes);
        setCrops(cropsRes);
      } catch (err: any) {
        setError(err.message || 'Failed to initialize simulation engine.');
      } finally {
        setIsLoading(false);
      }
    }
    init();
  }, []);

  // Step 1 Year handler
  const handleStep = async () => {
    if (isSimulating || !state || state.current_year >= state.max_years) return;
    try {
      setIsSimulating(true);
      setError(null);
      const nextState = await runSimulation(1);
      setState(nextState);
    } catch (err: any) {
      setError(err.message || 'Simulation step failed.');
      setAutoPlay(false);
    } finally {
      setIsSimulating(false);
    }
  };

  // Run full horizon handler
  const handleRunHorizon = async () => {
    if (isSimulating || !state || state.current_year >= state.max_years) return;
    try {
      setIsSimulating(true);
      setError(null);
      const remainingYears = state.max_years - state.current_year;
      const finalState = await runSimulation(remainingYears);
      setState(finalState);
    } catch (err: any) {
      setError(err.message || 'Simulation run failed.');
    } finally {
      setIsSimulating(false);
      setAutoPlay(false);
    }
  };

  // Reset handler
  const handleReset = async (seed: number = 42) => {
    try {
      setIsSimulating(true);
      setError(null);
      setAutoPlay(false);
      const resetState = await resetSimulation(seed);
      setState(resetState);
    } catch (err: any) {
      setError(err.message || 'Reset failed.');
    } finally {
      setIsSimulating(false);
    }
  };

  // Auto-play interval effect
  useEffect(() => {
    if (!autoPlay) {
      if (autoPlayRef.current) {
        clearInterval(autoPlayRef.current);
        autoPlayRef.current = null;
      }
      return;
    }

    if (state && state.current_year >= state.max_years) {
      setAutoPlay(false);
      return;
    }

    autoPlayRef.current = setInterval(() => {
      if (state && state.current_year < state.max_years && !isSimulating) {
        handleStep();
      }
    }, 1000);

    return () => {
      if (autoPlayRef.current) {
        clearInterval(autoPlayRef.current);
        autoPlayRef.current = null;
      }
    };
  }, [autoPlay, state, isSimulating]);

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900 font-sans flex flex-col">
      {/* Top Bar */}
      <TopBar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        currentYear={state?.current_year || 0}
        maxYears={state?.max_years || 10}
        seed={state?.seed || 42}
        isSimulating={isSimulating}
        onReset={() => handleReset(state?.seed || 42)}
      />

      {/* Executive Metrics Bar */}
      <ExecutiveMetrics state={state} />

      {/* Simulation Control Deck */}
      {state && (
        <SimulationControls
          currentYear={state.current_year}
          maxYears={state.max_years}
          seed={state.seed}
          isSimulating={isSimulating}
          onStep={handleStep}
          onRunHorizon={handleRunHorizon}
          onReset={handleReset}
          autoPlay={autoPlay}
          onToggleAutoPlay={() => setAutoPlay(!autoPlay)}
        />
      )}

      {/* Error alert if any */}
      {error && (
        <div className="mx-6 mt-4 p-3 bg-rose-50 border border-rose-200 text-rose-800 text-xs rounded-xs flex items-center justify-between">
          <span>{error}</span>
          <button
            onClick={() => setError(null)}
            className="text-rose-600 hover:text-rose-900 font-bold ml-4 cursor-pointer"
          >
            ✕
          </button>
        </div>
      )}

      {/* Main Content Arena */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-6 space-y-6">
        {isLoading ? (
          <div className="h-96 flex flex-col items-center justify-center space-y-3 bg-white border border-slate-200 rounded-xs">
            <div className="w-8 h-8 border-2 border-emerald-800 border-t-transparent rounded-full animate-spin"></div>
            <p className="text-xs font-medium text-slate-600">Initializing AGROECOSYSTEM Simulation Engine...</p>
          </div>
        ) : state ? (
          <>
            {activeTab === 'overview' && <SystemOverview state={state} />}
            {activeTab === 'farmers' && <FarmerRegistry farmers={state.farmers} />}
            {activeTab === 'crops' && (
              <CropMatrix crops={crops} currentPrices={state.market.prices} />
            )}
            {activeTab === 'cycle' && (
              <CycleVisualizer logs={state.event_logs} currentYear={state.current_year} />
            )}
          </>
        ) : null}
      </main>

      {/* Clean Footer */}
      <footer className="border-t border-slate-200 bg-white py-4 px-6 text-xs text-slate-500 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span>AGROECOSYSTEM Phase 1 Prototype</span>
          <span aria-hidden="true">·</span>
          <span>Deterministic Research Simulation</span>
          <span aria-hidden="true">·</span>
          <span>10 Agents / 1,000 ha Basin</span>
        </div>
        <div>
          <span>10-Year Planning Horizon · Seed Repetition Guaranteed</span>
        </div>
      </footer>
    </div>
  );
}
