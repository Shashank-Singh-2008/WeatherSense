import React, { useState } from 'react';
import { Cloud, CloudSun, CloudRain, Sun, ChevronRight, ChevronDown } from 'lucide-react';
import { ForecastResponse } from '../types';

interface ForecastCardProps {
  forecast: ForecastResponse | null;
  loading: boolean;
}

export const ForecastCard: React.FC<ForecastCardProps> = ({ forecast, loading }) => {
  const [showAllDays, setShowAllDays] = useState(false);

  if (loading) {
    return (
      <div className="dark-panel p-4 animate-pulse space-y-3">
        <div className="h-4 w-full rounded bg-slate-800"></div>
        <div className="h-4 w-full rounded bg-slate-800"></div>
      </div>
    );
  }

  if (!forecast || !forecast.daily || forecast.daily.length === 0) {
    return null;
  }

  const { daily } = forecast;
  const displayedDays = showAllDays ? daily.slice(0, 7) : daily.slice(0, 2);

  const getDayIcon = (code: number, prob: number) => {
    if (prob > 50 || (code >= 51 && code <= 67)) {
      return <CloudRain className="h-4 w-4 text-sky-400" />;
    }
    if (code === 0 || code === 1) {
      return <Sun className="h-4 w-4 text-amber-400" />;
    }
    if (code === 2 || code === 3) {
      return <CloudSun className="h-4 w-4 text-slate-300" />;
    }
    return <Cloud className="h-4 w-4 text-slate-400" />;
  };

  return (
    <div className="dark-panel p-4 space-y-2.5">
      {displayedDays.map((day, idx) => {
        const label = idx === 0 ? 'Today' : idx === 1 ? 'Tomorrow' : day.day_name?.slice(0, 3) || day.date;
        return (
          <div
            key={day.date}
            className="flex items-center justify-between py-1 text-xs"
          >
            <span className="font-medium text-slate-200 min-w-[70px]">{label}</span>
            
            <div className="flex items-center justify-center">
              {getDayIcon(day.weather_code, day.precipitation_probability_max)}
            </div>

            <div className="flex items-center gap-1.5 text-right font-medium min-w-[65px] justify-end">
              <span className="font-bold text-white">{Math.round(day.temperature_max)}°</span>
              <span className="text-slate-500">/ {Math.round(day.temperature_min)}°</span>
            </div>
          </div>
        );
      })}

      {daily.length > 2 && (
        <button
          onClick={() => setShowAllDays(!showAllDays)}
          className="w-full pt-1 text-[11px] text-[#64748b] hover:text-slate-300 transition-colors flex items-center justify-center gap-1 font-medium"
        >
          <span>{showAllDays ? 'Show Less' : 'View 7-Day Forecast'}</span>
          {showAllDays ? <ChevronDown className="h-3 w-3" /> : <ChevronRight className="h-3 w-3" />}
        </button>
      )}
    </div>
  );
};
