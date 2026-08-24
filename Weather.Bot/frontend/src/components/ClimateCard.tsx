import React from 'react';
import { TrendingUp } from 'lucide-react';
import { ClimateTrendResponse } from '../types';

interface ClimateCardProps {
  climate: ClimateTrendResponse | null;
  loading: boolean;
}

export const ClimateCard: React.FC<ClimateCardProps> = ({ climate, loading }) => {
  if (loading) {
    return (
      <div className="dark-panel p-5 animate-pulse space-y-3">
        <div className="h-4 w-32 rounded bg-slate-800"></div>
        <div className="h-16 rounded bg-slate-800"></div>
      </div>
    );
  }

  if (!climate) return null;

  return (
    <div className="dark-panel p-5 space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-[#161d2d] pb-3">
        <div className="flex items-center gap-2">
          <TrendingUp className="h-4 w-4 text-emerald-400" />
          <div>
            <h3 className="text-sm font-bold text-white tracking-tight">10-Year Climate Analysis</h3>
            <p className="text-[10px] text-slate-500">
              ERA5 Reanalysis ({climate.start_year} – {climate.end_year})
            </p>
          </div>
        </div>
        <span className="rounded-full bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 text-[10px] font-bold text-emerald-400">
          {climate.temperature_trend_per_decade >= 0 ? '+' : ''}
          {climate.temperature_trend_per_decade}°C / dec
        </span>
      </div>

      {/* Summary */}
      <div className="rounded-xl bg-[#0c101a] p-3 border border-[#161d2d] text-xs text-slate-300 leading-relaxed">
        {climate.trend_summary}
      </div>

      {/* Yearly Temperature Grid */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-[11px] font-medium text-slate-400">
          <span>Yearly Mean Temperatures</span>
          <span>Baseline: {climate.historical_avg_temperature}°C</span>
        </div>

        <div className="grid grid-cols-5 gap-1.5 sm:grid-cols-10">
          {climate.yearly_data.map((stat) => {
            const isWarm = (stat.anomaly_temp || 0) >= 0;
            return (
              <div
                key={stat.year}
                className="flex flex-col items-center justify-center rounded-lg bg-[#0e1320] p-1.5 border border-[#182133] text-center"
              >
                <span className="text-[9px] text-slate-500">{stat.year}</span>
                <span className="text-xs font-bold text-white my-0.5">{stat.mean_temperature}°</span>
                <span className={`text-[8px] font-semibold ${isWarm ? 'text-rose-400' : 'text-sky-400'}`}>
                  {isWarm ? '+' : ''}{stat.anomaly_temp || 0}°
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
