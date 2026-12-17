import React from 'react';
import { CropDefinition } from '../types/simulation';

interface CropMatrixProps {
  crops: Record<string, CropDefinition>;
  currentPrices?: Record<string, number>;
}

export const CropMatrix: React.FC<CropMatrixProps> = ({ crops, currentPrices = {} }) => {
  const cropList = Object.values(crops);

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 p-5 rounded-xs">
        <h2 className="text-base font-semibold text-slate-900">Agronomic Crop Matrix & Ecological Profiles</h2>
        <p className="text-xs text-slate-500 mt-0.5 max-w-3xl">
          Deterministic physiological constants governing crop growth response functions, water evapotranspiration demand, thermal tolerance curves, input expenditure, and soil nutrient extraction.
        </p>
      </div>

      {/* Crop Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {cropList.map((crop) => {
          const marketPrice = currentPrices[crop.name] || crop.base_price;
          const grossRevenuePerHa = crop.base_yield * marketPrice;
          const netMarginPerHa = grossRevenuePerHa - crop.base_cost;

          return (
            <div key={crop.name} className="bg-white border border-slate-200 p-5 rounded-xs space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div>
                  <h3 className="text-base font-bold text-slate-900">{crop.name}</h3>
                  <span className="text-xs text-slate-500">Cereal Commodity</span>
                </div>
                <div className="text-right">
                  <span className="text-xs text-slate-400 block">Current Price</span>
                  <span className="text-sm font-semibold font-mono text-emerald-800 tabular-nums">
                    ${marketPrice.toFixed(0)}/t
                  </span>
                </div>
              </div>

              {/* Core Agronomic Specs */}
              <div className="space-y-2 text-xs">
                <div className="flex justify-between py-1 border-b border-slate-50">
                  <span className="text-slate-500">Base Potential Yield</span>
                  <span className="font-mono font-semibold text-slate-800 tabular-nums">{crop.base_yield} t/ha</span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-50">
                  <span className="text-slate-500">Water Requirement</span>
                  <span className="font-mono font-semibold text-slate-800 tabular-nums">{crop.water_requirement.toLocaleString()} m³/ha</span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-50">
                  <span className="text-slate-500">Thermal Envelope</span>
                  <span className="font-mono text-slate-800 tabular-nums">
                    {crop.min_temp}°C – {crop.optimal_temp}°C – {crop.max_temp}°C
                  </span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-50">
                  <span className="text-slate-500">Production Input Cost</span>
                  <span className="font-mono text-slate-800 tabular-nums">${crop.base_cost}/ha</span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-50">
                  <span className="text-slate-500">Drought Sensitivity</span>
                  <span className="font-mono font-medium text-amber-800 tabular-nums">{crop.drought_tolerance}</span>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-slate-500">Soil Depletion Impact</span>
                  <span className="font-mono text-slate-800 tabular-nums">{(crop.soil_depletion * 100).toFixed(1)}%/yr</span>
                </div>
              </div>

              {/* Economic potential */}
              <div className="bg-slate-50 p-3 rounded-xs border border-slate-100 text-xs">
                <div className="flex justify-between text-slate-600">
                  <span>Nominal Gross Margin</span>
                  <span className="font-mono font-semibold text-slate-900 tabular-nums">
                    ${netMarginPerHa.toFixed(0)}/ha
                  </span>
                </div>
                <div className="flex justify-between text-slate-500 mt-1">
                  <span>Gross Revenue</span>
                  <span className="font-mono tabular-nums">${grossRevenuePerHa.toFixed(0)}/ha</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Comparative Specification Table */}
      <div className="bg-white border border-slate-200 rounded-xs overflow-hidden">
        <div className="px-5 py-3 border-b border-slate-200 bg-slate-50">
          <h3 className="text-xs font-semibold text-slate-900">Crop Parameter Comparative Analysis</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-100 text-slate-600">
                <th className="py-2.5 px-4 font-semibold">Crop</th>
                <th className="py-2.5 px-4 font-semibold text-right">Base Yield</th>
                <th className="py-2.5 px-4 font-semibold text-right">Water Demand</th>
                <th className="py-2.5 px-4 font-semibold text-right">Optimum Temp</th>
                <th className="py-2.5 px-4 font-semibold text-right">Input Cost</th>
                <th className="py-2.5 px-4 font-semibold text-right">Base Price</th>
                <th className="py-2.5 px-4 font-semibold text-right">Drought Factor</th>
                <th className="py-2.5 px-4 font-semibold text-right">Soil Depletion</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {cropList.map((crop) => (
                <tr key={crop.name} className="hover:bg-slate-50">
                  <td className="py-2 px-4 font-semibold text-slate-900">{crop.name}</td>
                  <td className="py-2 px-4 text-right font-mono tabular-nums text-slate-700">{crop.base_yield} t/ha</td>
                  <td className="py-2 px-4 text-right font-mono tabular-nums text-slate-700">{crop.water_requirement.toLocaleString()} m³/ha</td>
                  <td className="py-2 px-4 text-right font-mono tabular-nums text-slate-700">{crop.optimal_temp} °C</td>
                  <td className="py-2 px-4 text-right font-mono tabular-nums text-slate-700">${crop.base_cost} /ha</td>
                  <td className="py-2 px-4 text-right font-mono tabular-nums text-slate-700">${crop.base_price} /t</td>
                  <td className="py-2 px-4 text-right font-mono tabular-nums text-amber-800">{crop.drought_tolerance}</td>
                  <td className="py-2 px-4 text-right font-mono tabular-nums text-slate-700">{(crop.soil_depletion * 100).toFixed(1)}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
