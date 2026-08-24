import React from 'react';
import { Cloud, RefreshCw, Languages } from 'lucide-react';
import { LocationInfo } from '../types';

interface NavbarProps {
  currentLocation: LocationInfo;
  onOpenLocationModal: () => void;
  language: string;
  onToggleLanguage: () => void;
  onRefresh: () => void;
  isRefreshing: boolean;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentLocation,
  onOpenLocationModal,
  language,
  onToggleLanguage,
  onRefresh,
  isRefreshing,
}) => {
  return (
    <header className="w-full bg-[#07090e] border-b border-[#161d2d] py-3.5 px-4 sm:px-6">
      <div className="mx-auto max-w-7xl flex flex-wrap items-center justify-between gap-3">
        {/* Left Side: Brand Logo + Badge */}
        <div className="flex items-center gap-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-tr from-sky-400 to-blue-600 text-white shadow-sm shadow-blue-500/20">
            <Cloud className="h-4 w-4 fill-white" />
          </div>
          <div className="flex items-center gap-2">
            <span className="text-base font-bold text-white tracking-tight">WeatherSense AI</span>
            <span className="rounded-full border border-[#222c42] bg-[#161c2b] px-2.5 py-0.5 text-[11px] font-medium text-slate-400">
              AI Assistant
            </span>
          </div>
        </div>

        {/* Right Side: Location Pill, Language Switcher, Refresh */}
        <div className="flex items-center gap-2.5 sm:gap-3">
          {/* Location Selector Pill */}
          <button
            onClick={onOpenLocationModal}
            className="dark-pill-btn flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs text-slate-200"
          >
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse-subtle"></span>
            <span className="font-medium max-w-[150px] truncate sm:max-w-[220px]">
              {currentLocation.name}{currentLocation.state ? `, ${currentLocation.state}` : ''}
            </span>
          </button>

          {/* Language Toggle Pill */}
          <button
            onClick={onToggleLanguage}
            title="Toggle Language (English / Hindi / Hinglish)"
            className="dark-pill-btn flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium text-slate-300"
          >
            <Languages className="h-3.5 w-3.5 text-slate-400" />
            <span className="uppercase">{language}</span>
          </button>

          {/* Refresh Button */}
          <button
            onClick={onRefresh}
            disabled={isRefreshing}
            title="Refresh Live Weather Data"
            className="dark-pill-btn flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium text-slate-300 disabled:opacity-50"
          >
            <RefreshCw className={`h-3 w-3 text-slate-400 ${isRefreshing ? 'animate-spin text-sky-400' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>
    </header>
  );
};
