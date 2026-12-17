import React from 'react';

export type TabId = 'overview' | 'farmers' | 'crops' | 'cycle';

interface TopBarProps {
  activeTab: TabId;
  onSelectTab: (tab: TabId) => void;
  currentYear: number;
  maxYears: number;
  seed: number;
  isSimulating: boolean;
  onReset: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  activeTab,
  onSelectTab,
  currentYear,
  maxYears,
  seed,
  isSimulating,
  onReset,
}) => {
  return (
    <header className="flex items-center justify-between px-6 py-3.5 border-b border-slate-200 bg-white sticky top-0 z-30 shadow-xs">
      {/* Zone 1: Single text element wordmark */}
      <div className="flex items-center gap-3">
        <a href="#root" className="text-lg font-bold tracking-tight text-slate-900 flex items-center gap-2">
          <span className="w-3 h-3 bg-emerald-700 rounded-xs inline-block"></span>
          AGROECOSYSTEM
        </a>
        <div className="hidden sm:flex items-center gap-2 text-xs text-slate-500 border-l border-slate-200 pl-3 ml-1">
          <span>Phase 1 Model</span>
          <span aria-hidden="true">·</span>
          <span>Seed {seed}</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono tabular-nums">Year {currentYear}/{maxYears}</span>
        </div>
      </div>

      {/* Zone 2: 4 clean text navigation links */}
      <nav className="flex items-center gap-1 sm:gap-6 text-xs sm:text-sm font-medium">
        <button
          onClick={() => onSelectTab('overview')}
          className={`pb-1 transition-colors whitespace-nowrap ${
            activeTab === 'overview'
              ? 'text-emerald-800 border-b-2 border-emerald-800 font-semibold'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Basin Telemetry
        </button>
        <button
          onClick={() => onSelectTab('farmers')}
          className={`pb-1 transition-colors whitespace-nowrap ${
            activeTab === 'farmers'
              ? 'text-emerald-800 border-b-2 border-emerald-800 font-semibold'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Farmer Agents
        </button>
        <button
          onClick={() => onSelectTab('crops')}
          className={`pb-1 transition-colors whitespace-nowrap ${
            activeTab === 'crops'
              ? 'text-emerald-800 border-b-2 border-emerald-800 font-semibold'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Crop Matrix
        </button>
        <button
          onClick={() => onSelectTab('cycle')}
          className={`pb-1 transition-colors whitespace-nowrap ${
            activeTab === 'cycle'
              ? 'text-emerald-800 border-b-2 border-emerald-800 font-semibold'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          15-Step Cycle & Logs
        </button>
      </nav>

      {/* Zone 3: Primary actions */}
      <div className="flex items-center gap-3">
        <button
          onClick={onReset}
          disabled={isSimulating}
          className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 disabled:opacity-50 transition-colors rounded-sm whitespace-nowrap cursor-pointer"
        >
          Reset Model
        </button>
      </div>
    </header>
  );
};
