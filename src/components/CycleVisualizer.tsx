import React from 'react';
import { EventLog } from '../types/simulation';

interface CycleVisualizerProps {
  logs: EventLog[];
  currentYear: number;
}

const CYCLE_STEPS = [
  { step: 1, title: 'Generate Weather', desc: 'Realize annual rainfall, temperature anomaly, and climate state.' },
  { step: 2, title: 'Update Environment', desc: 'Compute basin water storage, runoff recharge, and initial stress ratio.' },
  { step: 3, title: 'Farmers Observe Environment', desc: 'Agents perceive recent rainfall patterns, water availability, and market trends.' },
  { step: 4, title: 'Farmers Select Crops', desc: 'Decision policy selects optimal crop (Wheat, Rice, Maize) based on expected margin.' },
  { step: 5, title: 'Allocate Land', desc: 'Commit cultivated acreage across farm plots.' },
  { step: 6, title: 'Calculate Water Usage', desc: 'Sum total irrigation demand vs basin water availability.' },
  { step: 7, title: 'Calculate Crop Yield', desc: 'Evaluate water satisfaction index, heat stress, and soil health coefficients.' },
  { step: 8, title: 'Update Soil', desc: 'Apply crop-specific nutrient extraction and base regeneration dynamics.' },
  { step: 9, title: 'Calculate Production', desc: 'Compute aggregate harvest volume per agent and commodity.' },
  { step: 10, title: 'Calculate Market Supply', desc: 'Aggregate basin-wide production quantities.' },
  { step: 11, title: 'Update Prices', desc: 'Endogenous clearing prices adjust via downward-sloping demand elasticity.' },
  { step: 12, title: 'Calculate Revenue', desc: 'Multiply realized harvest by cleared market prices.' },
  { step: 13, title: 'Calculate Costs', desc: 'Deduct input expenditures and land management overhead.' },
  { step: 14, title: 'Calculate Farmer Profit', desc: 'Compute net margin and update agent liquid cash balances.' },
  { step: 15, title: 'Store Historical State', desc: 'Record longitudinal telemetry snapshot for time-series analysis.' },
];

export const CycleVisualizer: React.FC<CycleVisualizerProps> = ({ logs, currentYear }) => {
  return (
    <div className="space-y-6">
      {/* 15-Step Cycle Section */}
      <div className="bg-white border border-slate-200 p-5 rounded-xs">
        <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-slate-900">15-Step Deterministic Annual Cycle</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Strict sequential execution order executed by the simulation engine on every annual iteration.
            </p>
          </div>
          <span className="text-xs font-mono text-slate-600 bg-slate-100 px-2 py-1 rounded-xs tabular-nums">
            {currentYear === 0 ? 'Baseline (Year 0)' : `Completed: ${currentYear} ${currentYear === 1 ? 'cycle' : 'cycles'}`}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-3">
          {CYCLE_STEPS.map((s) => (
            <div
              key={s.step}
              className="border border-slate-200 p-3 rounded-xs bg-slate-50/70 hover:bg-white hover:border-emerald-700 transition-colors"
            >
              <div className="flex items-center gap-2 mb-1">
                <span className="w-5 h-5 bg-slate-800 text-white rounded-xs text-xs font-mono font-semibold flex items-center justify-center">
                  {s.step}
                </span>
                <h3 className="text-xs font-bold text-slate-900 truncate">{s.title}</h3>
              </div>
              <p className="text-xs text-slate-500 leading-snug">{s.desc}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Chronological Scientific Event Logs */}
      <div className="bg-white border border-slate-200 rounded-xs overflow-hidden">
        <div className="px-5 py-3 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
          <h3 className="text-xs font-semibold text-slate-900">Chronological Event Logs</h3>
          <span className="text-xs text-slate-500 font-mono">
            {logs.length} Recorded Snapshots
          </span>
        </div>

        <div className="divide-y divide-slate-200">
          {logs.slice().reverse().map((log, idx) => (
            <div key={idx} className="p-5 hover:bg-slate-50 transition-colors space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-bold bg-slate-800 text-white px-2 py-0.5 rounded-xs">
                    Year {log.year}
                  </span>
                  <span className="text-sm font-semibold text-slate-900">{log.title}</span>
                  {log.condition && (
                    <span className="text-xs font-medium text-emerald-800 bg-emerald-50 px-1.5 py-0.5 rounded-xs">
                      {log.condition}
                    </span>
                  )}
                </div>
              </div>

              <p className="text-xs text-slate-700 leading-relaxed">{log.summary}</p>

              {log.key_metrics && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50 p-2.5 rounded-xs text-xs border border-slate-100 font-mono">
                  {log.key_metrics.rainfall_mm !== undefined && (
                    <div>
                      <span className="text-slate-400 block font-sans">Rainfall</span>
                      <span className="text-slate-800 font-semibold">{log.key_metrics.rainfall_mm.toFixed(1)} mm</span>
                    </div>
                  )}
                  {log.key_metrics.water_usage_m3 !== undefined && (
                    <div>
                      <span className="text-slate-400 block font-sans">Water Extraction</span>
                      <span className="text-slate-800 font-semibold">{(log.key_metrics.water_usage_m3 / 1000).toFixed(0)}k m³</span>
                    </div>
                  )}
                  {log.key_metrics.total_production_t !== undefined && (
                    <div>
                      <span className="text-slate-400 block font-sans">Total Harvest</span>
                      <span className="text-slate-800 font-semibold">{log.key_metrics.total_production_t.toLocaleString()} t</span>
                    </div>
                  )}
                  {log.key_metrics.avg_profit_usd !== undefined && (
                    <div>
                      <span className="text-slate-400 block font-sans">Mean Profit</span>
                      <span className={`font-semibold ${log.key_metrics.avg_profit_usd >= 0 ? 'text-emerald-700' : 'text-rose-700'}`}>
                        ${log.key_metrics.avg_profit_usd.toLocaleString()}
                      </span>
                    </div>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
