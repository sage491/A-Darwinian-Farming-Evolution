import React from 'react';
import {
  LineChart,
  Line,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';
import { SimulationState } from '../types/simulation';

interface SystemOverviewProps {
  state: SimulationState;
}

export const SystemOverview: React.FC<SystemOverviewProps> = ({ state }) => {
  const { history, current_year, environment, market, aggregate_statistics } = state;

  // Prepare chart data series from history
  const chartData = history.map((h) => ({
    year: `Yr ${h.year}`,
    yearNum: h.year,
    waterStorageK: Math.round(h.water_storage_m3 / 1000),
    waterUsageK: Math.round(h.water_usage_m3 / 1000),
    waterStress: parseFloat(h.water_stress_ratio.toFixed(2)),
    soilFertilityPct: parseFloat((h.soil_fertility * 100).toFixed(1)),
    rainfallMm: Math.round(h.rainfall_mm),
    tempC: parseFloat(h.temp_c.toFixed(1)),
    totalProd: Math.round(h.total_production),
    avgProfit: Math.round(h.average_farmer_profit),
    priceWheat: Math.round(h.market_prices?.Wheat || 220),
    priceRice: Math.round(h.market_prices?.Rice || 340),
    priceMaize: Math.round(h.market_prices?.Maize || 190),
    wheatSupply: Math.round(h.market_supplies?.Wheat || 0),
    riceSupply: Math.round(h.market_supplies?.Rice || 0),
    maizeSupply: Math.round(h.market_supplies?.Maize || 0),
  }));

  const hasHistory = chartData.length > 0;

  return (
    <div className="space-y-6">
      {/* Top Banner: Basin Landscape & Climate Status */}
      <div className="bg-slate-900 text-white rounded-xs p-6 border border-slate-800 relative overflow-hidden">
        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-3 gap-6 items-center">
          <div className="lg:col-span-2 space-y-2">
            <div className="flex items-center gap-2 text-xs text-emerald-400 font-medium tracking-wide">
              <span>AGROECOSYSTEM REGIONAL BASIN</span>
              <span aria-hidden="true">·</span>
              <span>1,000 HECTARES</span>
              <span aria-hidden="true">·</span>
              <span>10 COMMERCIAL AGENTS</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-semibold tracking-tight text-white">
              Basin Groundwater, Agronomic & Market Equilibrium
            </h2>
            <p className="text-sm text-slate-300 max-w-2xl leading-relaxed">
              Deterministic annual simulation of agroecological feedback loops: climate variability drives water extraction, affecting regional aquifer drawdown, soil nutrient balances, farmer economic solvency, and multi-crop market clearing prices.
            </p>
          </div>

          <div className="bg-slate-800/80 border border-slate-700 p-4 rounded-xs text-xs space-y-2.5">
            <div className="font-semibold text-slate-200 border-b border-slate-700 pb-1.5 flex justify-between">
              <span>Climate Station Telemetry</span>
              <span className="font-mono text-emerald-400">Year {current_year}</span>
            </div>
            <div className="grid grid-cols-2 gap-3 pt-1">
              <div>
                <span className="text-slate-400 block">Annual Rainfall</span>
                <span className="text-sm font-semibold font-mono tabular-nums text-white">
                  {environment.rainfall.toFixed(1)} mm
                </span>
                <span className="text-xs text-slate-400 block mt-0.5">
                  ({environment.rainfall_anomaly_pct >= 0 ? '+' : ''}{environment.rainfall_anomaly_pct.toFixed(1)}% anomaly)
                </span>
              </div>
              <div>
                <span className="text-slate-400 block">Mean Temperature</span>
                <span className="text-sm font-semibold font-mono tabular-nums text-white">
                  {environment.temperature.toFixed(1)} °C
                </span>
                <span className="text-xs text-slate-400 block mt-0.5">
                  ({environment.temperature_anomaly >= 0 ? '+' : ''}{environment.temperature_anomaly.toFixed(1)}°C anomaly)
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 4 Multi-Metric Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Chart 1: Basin Hydrology & Water Stress */}
        <div className="bg-white border border-slate-200 p-5 rounded-xs">
          <div className="flex items-center justify-between mb-3 border-b border-slate-100 pb-2">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">1. Regional Groundwater & Hydrology</h3>
              <p className="text-xs text-slate-500">Aquifer storage volume (k m³) and water stress ratio</p>
            </div>
            <span className="text-xs font-mono text-slate-500 tabular-nums">
              Storage: {Math.round(environment.water_storage_m3 / 1000)}k m³
            </span>
          </div>

          {hasHistory ? (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis dataKey="year" tick={{ fontSize: 11, fill: '#64748b' }} />
                  <YAxis yAxisId="left" tick={{ fontSize: 11, fill: '#64748b' }} />
                  <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 11, fill: '#64748b' }} domain={[0, 'auto']} />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', color: '#fff', fontSize: '12px' }}
                    itemStyle={{ color: '#e2e8f0' }}
                  />
                  <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '8px' }} />
                  <Area
                    yAxisId="left"
                    type="monotone"
                    dataKey="waterStorageK"
                    name="Water Storage (k m³)"
                    stroke="#0284c7"
                    fill="#e0f2fe"
                  />
                  <Line
                    yAxisId="right"
                    type="monotone"
                    dataKey="waterStress"
                    name="Stress Ratio"
                    stroke="#dc2626"
                    strokeWidth={2}
                    dot={{ r: 3 }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="h-64 flex items-center justify-center text-xs text-slate-400 bg-slate-50 border border-dashed border-slate-200">
              Advance simulation by at least 1 year to generate hydrological time series
            </div>
          )}
        </div>

        {/* Chart 2: Soil Health & Ecological Integrity */}
        <div className="bg-white border border-slate-200 p-5 rounded-xs">
          <div className="flex items-center justify-between mb-3 border-b border-slate-100 pb-2">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">2. Soil Organic Health Index</h3>
              <p className="text-xs text-slate-500">Mean basin soil fertility & nutrient retention</p>
            </div>
            <span className="text-xs font-mono text-slate-500 tabular-nums">
              Current: {(aggregate_statistics.average_soil_fertility * 100).toFixed(1)}%
            </span>
          </div>

          {hasHistory ? (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis dataKey="year" tick={{ fontSize: 11, fill: '#64748b' }} />
                  <YAxis domain={[50, 100]} tick={{ fontSize: 11, fill: '#64748b' }} unit="%" />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', color: '#fff', fontSize: '12px' }}
                    itemStyle={{ color: '#e2e8f0' }}
                  />
                  <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '8px' }} />
                  <Line
                    type="monotone"
                    dataKey="soilFertilityPct"
                    name="Soil Health (%)"
                    stroke="#059669"
                    strokeWidth={2.5}
                    dot={{ r: 4, fill: '#059669' }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="h-64 flex items-center justify-center text-xs text-slate-400 bg-slate-50 border border-dashed border-slate-200">
              Soil dynamic curves will plot as simulation years advance
            </div>
          )}
        </div>

        {/* Chart 3: Farmer Economics & Average Profit */}
        <div className="bg-white border border-slate-200 p-5 rounded-xs">
          <div className="flex items-center justify-between mb-3 border-b border-slate-100 pb-2">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">3. Farmer Economic Performance</h3>
              <p className="text-xs text-slate-500">Mean annual net profit across all 10 agents</p>
            </div>
            <span className="text-xs font-mono text-slate-500 tabular-nums">
              Avg: ${aggregate_statistics.average_farmer_profit.toLocaleString()}
            </span>
          </div>

          {hasHistory ? (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis dataKey="year" tick={{ fontSize: 11, fill: '#64748b' }} />
                  <YAxis tick={{ fontSize: 11, fill: '#64748b' }} />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', color: '#fff', fontSize: '12px' }}
                    formatter={(value: any) => [`$${Number(value).toLocaleString()}`, 'Mean Profit']}
                  />
                  <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '8px' }} />
                  <Bar dataKey="avgProfit" name="Mean Net Profit ($/farmer)" fill="#047857" radius={[2, 2, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="h-64 flex items-center justify-center text-xs text-slate-400 bg-slate-50 border border-dashed border-slate-200">
              Economic distributions will populate after Year 1 harvest
            </div>
          )}
        </div>

        {/* Chart 4: Market Clearing Prices */}
        <div className="bg-white border border-slate-200 p-5 rounded-xs">
          <div className="flex items-center justify-between mb-3 border-b border-slate-100 pb-2">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">4. Commodity Market Prices</h3>
              <p className="text-xs text-slate-500">Endogenous clearing prices ($/tonne) based on supply elasticity</p>
            </div>
            <div className="flex items-center gap-2 text-xs font-mono">
              <span className="text-amber-700">W: ${Math.round(market.prices?.Wheat || 220)}</span>
              <span className="text-emerald-700">R: ${Math.round(market.prices?.Rice || 340)}</span>
              <span className="text-yellow-700">M: ${Math.round(market.prices?.Maize || 190)}</span>
            </div>
          </div>

          {hasHistory ? (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis dataKey="year" tick={{ fontSize: 11, fill: '#64748b' }} />
                  <YAxis tick={{ fontSize: 11, fill: '#64748b' }} domain={['auto', 'auto']} unit="$" />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', color: '#fff', fontSize: '12px' }}
                    formatter={(value: any) => [`$${value}/t`, '']}
                  />
                  <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '8px' }} />
                  <Line type="monotone" dataKey="priceWheat" name="Wheat ($/t)" stroke="#d97706" strokeWidth={2} dot={{ r: 3 }} />
                  <Line type="monotone" dataKey="priceRice" name="Rice ($/t)" stroke="#059669" strokeWidth={2} dot={{ r: 3 }} />
                  <Line type="monotone" dataKey="priceMaize" name="Maize ($/t)" stroke="#ca8a04" strokeWidth={2} dot={{ r: 3 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="h-64 flex items-center justify-center text-xs text-slate-400 bg-slate-50 border border-dashed border-slate-200">
              Commodity market pricing trends will plot as crop volumes clear
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
