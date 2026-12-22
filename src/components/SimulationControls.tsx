import React, { useEffect, useState } from 'react';

interface SimulationControlsProps {
  currentYear: number;
  maxYears: number;
  seed: number;
  isSimulating: boolean;
  onStep: () => void;
  onRunHorizon: () => void;
  onReset: (newSeed: number) => void;
  autoPlay: boolean;
  onToggleAutoPlay: () => void;
}

export const SimulationControls: React.FC<SimulationControlsProps> = ({
  currentYear,
  maxYears,
  seed,
  isSimulating,
  onStep,
  onRunHorizon,
  onReset,
  autoPlay,
  onToggleAutoPlay,
}) => {
  const [customSeed, setCustomSeed] = useState<number>(seed);
  const [showSeedDialog, setShowSeedDialog] = useState<boolean>(false);
  const isFinished = currentYear >= maxYears;

  useEffect(() => {
    setCustomSeed(seed);
  }, [seed]);

  const handleApplySeed = (e: React.FormEvent) => {
    e.preventDefault();
    onReset(customSeed);
    setShowSeedDialog(false);
  };

  return (
    <div className="bg-white border-b border-slate-200 px-6 py-3 flex flex-wrap items-center justify-between gap-4">
      {/* Left: Execution Controls */}
      <div className="flex items-center gap-2">
        <button
          onClick={onStep}
          disabled={isSimulating || isFinished}
          className="px-4 py-2 text-xs font-semibold text-white bg-emerald-800 hover:bg-emerald-900 disabled:bg-slate-300 disabled:cursor-not-allowed transition-colors rounded-xs shadow-xs flex items-center gap-1.5 cursor-pointer"
        >
          <span>{isFinished ? 'Horizon Complete' : 'Step 1 Year'}</span>
          {!isFinished && (
            <span className="font-mono text-emerald-200 text-xs">({currentYear + 1})</span>
          )}
        </button>

        <button
          onClick={onRunHorizon}
          disabled={isSimulating || isFinished}
          className="px-4 py-2 text-xs font-medium text-slate-800 bg-slate-100 hover:bg-slate-200 disabled:opacity-40 disabled:cursor-not-allowed transition-colors rounded-xs cursor-pointer"
        >
          Run Full 10 Years
        </button>

        <button
          onClick={onToggleAutoPlay}
          disabled={isFinished}
          className={`px-3 py-2 text-xs font-medium rounded-xs transition-colors cursor-pointer ${
            autoPlay
              ? 'bg-amber-100 text-amber-900 border border-amber-300'
              : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
          }`}
        >
          {autoPlay ? 'Pause Auto-Play' : 'Auto-Play'}
        </button>
      </div>

      {/* Middle: Timeline track */}
      <div className="hidden md:flex items-center gap-3">
        <span className="text-xs text-slate-500 font-medium whitespace-nowrap">Horizon</span>
        <div className="flex items-center gap-1">
          {Array.from({ length: maxYears + 1 }).map((_, y) => (
            <div
              key={y}
              className={`w-6 h-6 flex items-center justify-center text-xs font-mono rounded-xs transition-all ${
                y === currentYear
                  ? 'bg-emerald-800 text-white font-bold ring-2 ring-emerald-600'
                  : y < currentYear
                  ? 'bg-emerald-100 text-emerald-900 font-medium'
                  : 'bg-slate-100 text-slate-400'
              }`}
            >
              {y}
            </div>
          ))}
        </div>
      </div>

      {/* Right: Seed & Configuration */}
      <div className="flex items-center gap-2">
        <div className="text-xs text-slate-600 flex items-center gap-1.5">
          <span>Seed:</span>
          <span className="font-mono font-semibold text-slate-800 bg-slate-100 px-1.5 py-0.5 rounded-xs">
            {seed}
          </span>
        </div>

        <button
          onClick={() => setShowSeedDialog(!showSeedDialog)}
          className="text-xs text-slate-600 hover:text-slate-900 underline transition-colors cursor-pointer"
        >
          Change Seed
        </button>

        {showSeedDialog && (
          <form onSubmit={handleApplySeed} className="flex items-center gap-1.5 ml-2">
            <input
              type="number"
              value={customSeed}
              onChange={(e) => setCustomSeed(parseInt(e.target.value) || 0)}
              className="w-20 px-2 py-1 text-xs border border-slate-300 rounded-xs font-mono"
              placeholder="Seed #"
            />
            <button
              type="submit"
              className="px-2.5 py-1 text-xs font-medium text-white bg-slate-800 rounded-xs hover:bg-slate-900 cursor-pointer"
            >
              Apply
            </button>
            <button
              type="button"
              onClick={() => setShowSeedDialog(false)}
              className="px-2 py-1 text-xs text-slate-500 hover:text-slate-700 cursor-pointer"
            >
              Cancel
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
