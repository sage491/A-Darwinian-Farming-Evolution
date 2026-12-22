import React, { useState } from 'react';
import { FarmerAgent } from '../types/simulation';
import { FarmerDetailModal } from './FarmerDetailModal';

interface FarmerRegistryProps {
  farmers: FarmerAgent[];
}

export const FarmerRegistry: React.FC<FarmerRegistryProps> = ({ farmers }) => {
  const [selectedFarmer, setSelectedFarmer] = useState<FarmerAgent | null>(null);
  const [cropFilter, setCropFilter] = useState<string>('ALL');

  const filteredFarmers = cropFilter === 'ALL'
    ? farmers
    : farmers.filter((f) => f.current_crop === cropFilter);

  const totalLand = farmers.reduce((acc, f) => acc + f.land_area, 0);
  const totalCash = farmers.reduce((acc, f) => acc + f.cash, 0);
  const totalProfit = farmers.reduce((acc, f) => acc + f.profit, 0);

  return (
    <div className="space-y-6">
      {/* Registry Top Bar */}
      <div className="bg-white border border-slate-200 p-5 rounded-xs flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-semibold text-slate-900">Multi-Agent Farmer Roster</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            10 autonomous commercial agents managing 1,000 hectares with heterogeneous land sizes, risk profiles, and historical learning.
          </p>
        </div>

        {/* Filter controls */}
        <div className="flex items-center gap-1.5 p-1 bg-slate-100 rounded-xs">
          {['ALL', 'Wheat', 'Rice', 'Maize'].map((c) => (
            <button
              key={c}
              onClick={() => setCropFilter(c)}
              className={`px-3 py-1 text-xs font-medium rounded-xs transition-colors cursor-pointer ${
                cropFilter === c
                  ? 'bg-white text-slate-900 shadow-xs font-semibold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {c === 'ALL' ? 'All Crops (10)' : c}
            </button>
          ))}
        </div>
      </div>

      {/* Aggregate Basin Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-slate-50 border border-slate-200 p-4 rounded-xs">
          <span className="text-xs text-slate-500 block">Total Cultivated Area</span>
          <span className="text-lg font-semibold text-slate-900 font-mono tabular-nums">{totalLand} ha</span>
          <span className="text-xs text-slate-400 block mt-0.5">100% basin land active</span>
        </div>
        <div className="bg-slate-50 border border-slate-200 p-4 rounded-xs">
          <span className="text-xs text-slate-500 block">Total Agent Liquidity</span>
          <span className="text-lg font-semibold text-slate-900 font-mono tabular-nums">${totalCash.toLocaleString()}</span>
          <span className="text-xs text-slate-400 block mt-0.5">Mean: ${(totalCash / 10).toLocaleString()}/agent</span>
        </div>
        <div className="bg-slate-50 border border-slate-200 p-4 rounded-xs">
          <span className="text-xs text-slate-500 block">Net Annual Harvest Profit</span>
          <span className={`text-lg font-semibold font-mono tabular-nums ${totalProfit >= 0 ? 'text-emerald-700' : 'text-rose-700'}`}>
            ${totalProfit.toLocaleString()}
          </span>
          <span className="text-xs text-slate-400 block mt-0.5">Mean: ${(totalProfit / 10).toLocaleString()}/yr</span>
        </div>
      </div>

      {/* Farmer Cards Grid */}
      {filteredFarmers.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
          {filteredFarmers.map((farmer) => (
            <div
              key={farmer.id}
              onClick={() => setSelectedFarmer(farmer)}
              className="bg-white border border-slate-200 hover:border-emerald-700 transition-all p-4 rounded-xs cursor-pointer shadow-xs hover:shadow-sm group"
            >
              <div className="flex items-start justify-between border-b border-slate-100 pb-2 mb-2.5">
                <div>
                  <span className="text-xs font-mono text-slate-400 block">Agent #{farmer.id}</span>
                  <span className="font-semibold text-slate-900 text-sm group-hover:text-emerald-800 transition-colors">
                    {farmer.name}
                  </span>
                </div>
                <span className="text-xs font-medium text-emerald-800 bg-emerald-50 px-1.5 py-0.5 rounded-xs">
                  {farmer.current_crop}
                </span>
              </div>

              <div className="space-y-1.5 text-xs">
                <div className="flex justify-between text-slate-600">
                  <span>Land Area</span>
                  <span className="font-mono font-medium text-slate-800 tabular-nums">{farmer.land_area} ha</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Cash Reserve</span>
                  <span className="font-mono font-medium text-slate-800 tabular-nums">${farmer.cash.toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Annual Profit</span>
                  <span className={`font-mono font-semibold tabular-nums ${farmer.profit >= 0 ? 'text-emerald-700' : 'text-rose-700'}`}>
                    ${farmer.profit.toLocaleString()}
                  </span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Soil Health</span>
                  <span className="font-mono font-medium text-slate-800 tabular-nums">
                    {(farmer.soil_fertility * 100).toFixed(1)}%
                  </span>
                </div>
              </div>

              <div className="mt-3 pt-2 border-t border-slate-100 flex items-center justify-between text-xs text-slate-400 group-hover:text-emerald-700">
                <span>View Dossier</span>
                <span>→</span>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="bg-white border border-dashed border-slate-300 rounded-xs p-8 text-center text-xs text-slate-500">
          No farmers selected {cropFilter} during the current growing season.
        </div>
      )}

      {/* Comprehensive Table View */}
      <div className="bg-white border border-slate-200 rounded-xs overflow-hidden">
        <div className="px-5 py-3 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
          <h3 className="text-xs font-semibold text-slate-900">Tabular Agent Telemetry</h3>
          <span className="text-xs text-slate-500 font-mono">
            {filteredFarmers.length} {cropFilter === 'ALL' ? 'Autonomous Agents' : `${cropFilter} Agents`}
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-100 text-slate-600">
                <th className="py-2.5 px-4 font-semibold">Agent</th>
                <th className="py-2.5 px-4 font-semibold">Crop</th>
                <th className="py-2.5 px-4 font-semibold text-right">Land (ha)</th>
                <th className="py-2.5 px-4 font-semibold text-right">Yield (t/ha)</th>
                <th className="py-2.5 px-4 font-semibold text-right">Output (t)</th>
                <th className="py-2.5 px-4 font-semibold text-right">Revenue</th>
                <th className="py-2.5 px-4 font-semibold text-right">Costs</th>
                <th className="py-2.5 px-4 font-semibold text-right">Net Profit</th>
                <th className="py-2.5 px-4 font-semibold text-right">Soil SOM</th>
                <th className="py-2.5 px-4 font-semibold text-right">Cash</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredFarmers.length > 0 ? (
                filteredFarmers.map((farmer) => (
                  <tr
                    key={farmer.id}
                    onClick={() => setSelectedFarmer(farmer)}
                    className="hover:bg-slate-50 cursor-pointer transition-colors"
                  >
                    <td className="py-2 px-4 font-medium text-slate-900">
                      {farmer.name} <span className="text-slate-400 font-mono text-xs">#{farmer.id}</span>
                    </td>
                    <td className="py-2 px-4">
                      <span className="font-medium text-slate-700">{farmer.current_crop}</span>
                    </td>
                    <td className="py-2 px-4 text-right font-mono tabular-nums text-slate-700">{farmer.land_area}</td>
                    <td className="py-2 px-4 text-right font-mono tabular-nums text-slate-700">{farmer.yield_per_ha.toFixed(2)}</td>
                    <td className="py-2 px-4 text-right font-mono tabular-nums text-slate-700">{farmer.total_production.toFixed(1)}</td>
                    <td className="py-2 px-4 text-right font-mono tabular-nums text-slate-700">${farmer.revenue.toLocaleString()}</td>
                    <td className="py-2 px-4 text-right font-mono tabular-nums text-slate-700">${farmer.cost.toLocaleString()}</td>
                    <td className={`py-2 px-4 text-right font-mono tabular-nums font-semibold ${farmer.profit >= 0 ? 'text-emerald-700' : 'text-rose-700'}`}>
                      ${farmer.profit.toLocaleString()}
                    </td>
                    <td className="py-2 px-4 text-right font-mono tabular-nums text-slate-700">
                      {(farmer.soil_fertility * 100).toFixed(1)}%
                    </td>
                    <td className="py-2 px-4 text-right font-mono tabular-nums font-medium text-slate-900">
                      ${farmer.cash.toLocaleString()}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={10} className="py-6 px-4 text-center text-slate-500">
                    No agents planted {cropFilter} in this season.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal */}
      {selectedFarmer && (
        <FarmerDetailModal farmer={selectedFarmer} onClose={() => setSelectedFarmer(null)} />
      )}
    </div>
  );
};
