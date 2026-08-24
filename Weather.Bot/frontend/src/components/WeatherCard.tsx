import React from 'react';
import {
  Droplets,
  Wind,
  Gauge,
  Sun,
  CloudSun,
  Cloud,
  CloudRain,
  CloudLightning,
  Snowflake,
  CircleDot
} from 'lucide-react';
import { WeatherResponse } from '../types';

interface WeatherCardProps {
  weather: WeatherResponse | null;
  loading: boolean;
}

export const WeatherCard: React.FC<WeatherCardProps> = ({ weather, loading }) => {
  if (loading) {
    return (
      <div className="dark-panel p-5 animate-pulse space-y-4">
        <div className="h-4 w-28 rounded bg-slate-800"></div>
        <div className="h-6 w-36 rounded bg-slate-800"></div>
        <div className="h-10 w-24 rounded bg-slate-800"></div>
        <div className="grid grid-cols-2 gap-2.5">
          <div className="h-10 rounded-xl bg-slate-800"></div>
          <div className="h-10 rounded-xl bg-slate-800"></div>
          <div className="h-10 rounded-xl bg-slate-800"></div>
          <div className="h-10 rounded-xl bg-slate-800"></div>
        </div>
      </div>
    );
  }

  if (!weather || !weather.current) {
    return (
      <div className="dark-panel p-5 text-center text-xs text-slate-400">
        Current meteorological data unavailable.
      </div>
    );
  }

  const { current, location, air_quality } = weather;

  // Short state string e.g. "Lucknow, UP"
  const locationDisplay = `${location.name}${location.state ? `, ${location.state.length > 15 ? location.state.slice(0, 12) + '...' : location.state}` : ''}`;

  const getWeatherIcon = (code: number, condition: string) => {
    if (code === 0 || code === 1) return <Sun className="h-10 w-10 text-amber-400" />;
    if (code === 2 || code === 3) return <CloudSun className="h-10 w-10 text-slate-300" />;
    if (code >= 51 && code <= 67) return <CloudRain className="h-10 w-10 text-sky-400" />;
    if (code >= 95) return <CloudLightning className="h-10 w-10 text-amber-400" />;
    if (code >= 71 && code <= 86) return <Snowflake className="h-10 w-10 text-cyan-200" />;
    return <Cloud className="h-10 w-10 text-slate-400" />;
  };

  const getUvDisplay = (uv: number = 0) => {
    if (uv <= 2) return `${uv} Low`;
    if (uv <= 5) return `${uv} Mod`;
    if (uv <= 7) return `${uv} High`;
    return `${uv} Extreme`;
  };

  return (
    <div className="dark-panel p-5 space-y-4">
      {/* Header */}
      <div>
        <p className="text-[11px] font-semibold tracking-wider text-[#64748b] uppercase">
          CURRENT CONDITIONS
        </p>
        <h2 className="text-lg font-bold text-white tracking-tight mt-0.5">
          {locationDisplay}
        </h2>
      </div>

      {/* Main Temperature & Weather Icon */}
      <div className="flex items-center justify-between">
        <div>
          <div className="text-4xl font-extrabold tracking-tight text-white sm:text-5xl">
            {Math.round(current.temperature)}°C
          </div>
          <p className="text-xs font-medium text-slate-400 mt-1 capitalize">
            {current.condition}
          </p>
        </div>
        <div className="flex items-center justify-center p-2">
          {getWeatherIcon(current.weather_code, current.condition)}
        </div>
      </div>

      {/* 2x2 Grid of Metrics */}
      <div className="grid grid-cols-2 gap-2.5">
        {/* Humidity */}
        <div className="dark-pill px-3 py-2 flex items-center justify-between">
          <div className="flex items-center gap-1.5 text-xs text-slate-400">
            <Droplets className="h-3.5 w-3.5 text-slate-400" />
            <span>Humidity</span>
          </div>
          <span className="text-xs font-bold text-white">{current.humidity}%</span>
        </div>

        {/* Wind */}
        <div className="dark-pill px-3 py-2 flex items-center justify-between">
          <div className="flex items-center gap-1.5 text-xs text-slate-400">
            <Wind className="h-3.5 w-3.5 text-slate-400" />
            <span>Wind</span>
          </div>
          <span className="text-xs font-bold text-white">{current.wind_speed} km/h</span>
        </div>

        {/* Pressure */}
        <div className="dark-pill px-3 py-2 flex items-center justify-between">
          <div className="flex items-center gap-1.5 text-xs text-slate-400">
            <Gauge className="h-3.5 w-3.5 text-slate-400" />
            <span>Pressure</span>
          </div>
          <span className="text-xs font-bold text-white">
            {current.pressure ? Math.round(current.pressure) : 1013} hPa
          </span>
        </div>

        {/* UV Index */}
        <div className="dark-pill px-3 py-2 flex items-center justify-between">
          <div className="flex items-center gap-1.5 text-xs text-slate-400">
            <Sun className="h-3.5 w-3.5 text-slate-400" />
            <span>UV Index</span>
          </div>
          <span className="text-xs font-bold text-amber-400">
            {getUvDisplay(current.uv_index || 0)}
          </span>
        </div>
      </div>

      {/* Bottom PM2.5 & Air Quality */}
      <div className="flex items-center justify-between pt-1 text-xs">
        <span className="text-slate-400">
          PM2.5: {air_quality?.pm2_5 ? `${air_quality.pm2_5} µg/m³` : '25.3 µg/m³'}
        </span>
        <div className="flex items-center gap-1.5 font-medium text-emerald-400">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-400"></span>
          <span>{air_quality?.category || 'Good'}</span>
        </div>
      </div>
    </div>
  );
};
