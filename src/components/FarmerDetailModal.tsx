import React, { useEffect } from 'react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { FarmerAgent } from '../types/simulation';

interface FarmerDetailModalProps {
  farmer: FarmerAgent | null;
  onClose: () => void;
}

export const FarmerDetailModal: React.FC<FarmerDetailModalProps> = ({ farmer, onClose }) => {
  useEffect(() => {
    if (!farmer) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [farmer, onClose]);

  if (!farmer) return null;

  // Build longitudinal trajectory from historical arrays
  const trajectoryData = (farmer.historical_profits || []).map((profit, idx) => ({
    year: `Yr ${idx + 1}`,
    yearNum: idx + 1,
    profit: Math.round(profit),
    crop: farmer.historical_crops?.[idx] || farmer.current_crop,
  }));

  const totalCumulativeProfit = (farmer.historical_profits || []).reduce((acc, p) => acc + p, 0);

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-white border border-slate-300 w-full max-w-3xl rounded-xs shadow-xl max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
          <div>
            <div className="text-xs text-slate-500 font-medium">Agent #{farmer.id} Dossier</div>
            <h2 className="text-lg font-bold text-slate-900">{farmer.name}</h2>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-700 p-1 text-lg font-mono cursor-pointer"
          >
            ✕
          </button>
        </div>

        {/* Content Body */}
        <div className="p-6 space-y-6">
          {/* Agent Parameters Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 bg-slate-50 p-4 border border-slate-200 rounded-xs text-xs">
            <div>
              <span className="text-slate-500 block">Land Area</span>
              <span className="font-semibold text-slate-900 text-sm font-mono tabular-nums">
                {farmer.land_area} ha
              </span>
            </div>
            <div>
              <span className="text-slate-500 block">Cash Reserves</span>
              <span className="font-semibold text-slate-900 text-sm font-mono tabular-nums">
                ${farmer.cash.toLocaleString()}
              </span>
            </div>
            <div>
              <span className="text-slate-500 block">Risk Tolerance</span>
              <span className="font-semibold text-slate-900 text-sm font-mono tabular-nums">
                {(farmer.risk_tolerance * 100).toFixed(0)}%
              </span>
            </div>
            <div>
              <span className="text-slate-500 block">Experience Level</span>
              <span className="font-semibold text-slate-900 text-sm font-mono tabular-nums">
                {farmer.experience} yrs
              </span>
            </div>
          </div>

          {/* Current Season Performance */}
          <div>
            <h3 className="text-xs font-semibold text-slate-900 mb-2">Current Harvest Metrics</h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div className="border border-slate-200 p-3 rounded-xs">
                <span className="text-slate-500 block">Active Crop</span>
                <span className="font-semibold text-slate-900 text-sm">{farmer.current_crop}</span>
                <span className="text-slate-400 text-xs block mt-0.5">{farmer.crop_area} ha planted</span>
              </div>
              <div className="border border-slate-200 p-3 rounded-xs">
                <span className="text-slate-500 block">Yield Realized</span>
                <span className="font-semibold text-slate-900 text-sm font-mono tabular-nums">
                  {farmer.yield_per_ha.toFixed(2)} t/ha
                </span>
                <span className="text-slate-400 text-xs block mt-0.5">{farmer.total_production.toFixed(1)} t total</span>
              </div>
              <div className="border border-slate-200 p-3 rounded-xs">
                <span className="text-slate-500 block">Net Profit</span>
                <span className={`font-semibold text-sm font-mono tabular-nums ${farmer.profit >= 0 ? 'text-emerald-700' : 'text-rose-700'}`}>
                  ${farmer.profit.toLocaleString()}
                </span>
                <span className="text-slate-400 text-xs block mt-0.5">Rev: ${farmer.revenue.toLocaleString()}</span>
              </div>
              <div className="border border-slate-200 p-3 rounded-xs">
                <span className="text-slate-500 block">Soil Health & Water</span>
                <span className="font-semibold text-slate-900 text-sm font-mono tabular-nums">
                  {(farmer.soil_fertility * 100).toFixed(1)}%
                </span>
                <span className="text-slate-400 text-xs block mt-0.5">
                  Water Sat: {(farmer.water_satisfaction * 100).toFixed(0)}%
                </span>
              </div>
            </div>
          </div>

          {/* Longitudinal Trajectory Chart */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-xs font-semibold text-slate-900">Historical Profit Trajectory</h3>
              <span className="text-xs text-slate-500 font-mono tabular-nums">
                Cumulative Profit: ${totalCumulativeProfit.toLocaleString()}
              </span>
            </div>

            {trajectoryData.length > 0 ? (
              <div className="h-52 w-full border border-slate-200 p-3 bg-white rounded-xs">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={trajectoryData} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                    <XAxis dataKey="year" tick={{ fontSize: 11, fill: '#64748b' }} />
                    <YAxis tick={{ fontSize: 11, fill: '#64748b' }} />
                    <Tooltip
                      contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', color: '#fff', fontSize: '12px' }}
                      formatter={(val: any, name: any, item: any) => [`$${val.toLocaleString()} (${item.payload.crop})`, 'Net Profit']}
                    />
                    <Line
                      type="monotone"
                      dataKey="profit"
                      stroke="#059669"
                      strokeWidth={2}
                      dot={{ r: 4, fill: '#059669' }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="h-32 flex items-center justify-center text-xs text-slate-400 bg-slate-50 border border-dashed border-slate-200">
                Advance simulation years to record multi-year trajectory for this agent
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-3 border-t border-slate-200 bg-slate-50 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-xs hover:bg-slate-100 cursor-pointer"
          >
            Close Dossier
          </button>
        </div>
      </div>
    </div>
  );
};
