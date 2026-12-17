import React from 'react';
import { SimulationState } from '../types/simulation';

interface ExecutiveMetricsProps {
  state: SimulationState | null;
}

export const ExecutiveMetrics: React.FC<ExecutiveMetricsProps> = ({ state }) => {
  if (!state) {
    return (
      <div className="grid grid-cols-2 md:grid-cols-6 gap-4 p-4 bg-slate-50 border-b border-slate-200 animate-pulse">
        {[...Array(6)].map((_, i) => (
          <div key={i} className="h-14 bg-slate-200 rounded-sm"></div>
        ))}
      </div>
    );
  }

  const { current_year, max_years, environment, aggregate_statistics, market } = state;
  const waterStorageM3 = environment.water_storage_m3;
  const waterStress = environment.water_stress_ratio;
  const avgProfit = aggregate_statistics.average_farmer_profit;
  const soilFertility = aggregate_statistics.average_soil_fertility * 100;
  const totalProd = aggregate_statistics.total_production;
  const weatherCond = environment.weather_condition || 'Normal';

  return (
    <div className="bg-slate-50 border-b border-slate-200 px-6 py-4">
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-6">
        {/* Metric 1: Year Horizon */}
        <div>
          <div className="text-xs text-slate-500 font-medium tracking-tight">Horizon Progress</div>
          <div className="mt-1 flex items-baseline gap-1.5">
            <span className="text-xl font-semibold text-slate-900 font-mono tabular-nums">
              Year {current_year}
            </span>
            <span className="text-xs text-slate-500">/ {max_years}</span>
          </div>
          <div className="text-xs text-slate-500 mt-0.5">
            Climate: <span className="font-medium text-slate-700">{weatherCond}</span>
          </div>
        </div>

        {/* Metric 2: Mean Farmer Net Profit */}
        <div>
          <div className="text-xs text-slate-500 font-medium tracking-tight">Mean Farmer Profit</div>
          <div className="mt-1 flex items-baseline gap-1">
            <span className={`text-xl font-semibold font-mono tabular-nums ${avgProfit >= 0 ? 'text-slate-900' : 'text-rose-700'}`}>
              ${avgProfit.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}
            </span>
            <span className="text-xs text-slate-500">/yr</span>
          </div>
          <div className="text-xs text-slate-500 mt-0.5">
            Across 10 active agents
          </div>
        </div>

        {/* Metric 3: Soil Organic Health */}
        <div>
          <div className="text-xs text-slate-500 font-medium tracking-tight">Soil Health Index</div>
          <div className="mt-1 flex items-baseline gap-1">
            <span className="text-xl font-semibold text-slate-900 font-mono tabular-nums">
              {soilFertility.toFixed(1)}%
            </span>
            <span className="text-xs text-slate-500">SOM</span>
          </div>
          <div className="text-xs text-slate-500 mt-0.5">
            1,000 ha basin land
          </div>
        </div>

        {/* Metric 4: Aquifer & Basin Water Storage */}
        <div>
          <div className="text-xs text-slate-500 font-medium tracking-tight">Basin Water Storage</div>
          <div className="mt-1 flex items-baseline gap-1">
            <span className="text-xl font-semibold text-slate-900 font-mono tabular-nums">
              {(waterStorageM3 / 1000).toFixed(0)}k
            </span>
            <span className="text-xs text-slate-500">m³</span>
          </div>
          <div className="text-xs text-slate-500 mt-0.5">
            Extraction: {(environment.water_usage_m3 / 1000).toFixed(0)}k m³
          </div>
        </div>

        {/* Metric 5: Water Stress Ratio */}
        <div>
          <div className="text-xs text-slate-500 font-medium tracking-tight">Hydrological Stress</div>
          <div className="mt-1 flex items-baseline gap-1">
            <span className={`text-xl font-semibold font-mono tabular-nums ${
              waterStress > 0.8 ? 'text-amber-800' : 'text-slate-900'
            }`}>
              {waterStress.toFixed(2)}
            </span>
            <span className="text-xs text-slate-500">demand/supply</span>
          </div>
          <div className="text-xs text-slate-500 mt-0.5">
            {waterStress > 1.0 ? 'Deficit condition' : 'Sustainable recharge'}
          </div>
        </div>

        {/* Metric 6: Aggregate Production */}
        <div>
          <div className="text-xs text-slate-500 font-medium tracking-tight">Total Harvest Output</div>
          <div className="mt-1 flex items-baseline gap-1">
            <span className="text-xl font-semibold text-slate-900 font-mono tabular-nums">
              {totalProd.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}
            </span>
            <span className="text-xs text-slate-500">tonnes</span>
          </div>
          <div className="text-xs text-slate-500 mt-0.5">
            Wheat, Rice & Maize
          </div>
        </div>
      </div>
    </div>
  );
};
