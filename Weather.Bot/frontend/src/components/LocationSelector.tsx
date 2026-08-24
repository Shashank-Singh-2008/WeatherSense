import React, { useState } from 'react';
import { Search, MapPin, Navigation, X, Check } from 'lucide-react';
import { LocationInfo } from '../types';
import { searchLocations } from '../services/api';

interface LocationSelectorProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectLocation: (loc: LocationInfo) => void;
  currentLocation: LocationInfo;
}

export const LocationSelector: React.FC<LocationSelectorProps> = ({
  isOpen,
  onClose,
  onSelectLocation,
  currentLocation,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [results, setResults] = useState<LocationInfo[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [geoLoading, setGeoLoading] = useState(false);
  const [geoError, setGeoError] = useState<string | null>(null);

  const POPULAR_INDIAN_CITIES: LocationInfo[] = [
    { name: 'Lucknow', latitude: 26.8467, longitude: 80.9462, state: 'Uttar Pradesh', country: 'India' },
    { name: 'Delhi', latitude: 28.6139, longitude: 77.2090, state: 'Delhi', country: 'India' },
    { name: 'Mumbai', latitude: 19.0760, longitude: 72.8777, state: 'Maharashtra', country: 'India' },
    { name: 'Bengaluru', latitude: 12.9716, longitude: 77.5946, state: 'Karnataka', country: 'India' },
    { name: 'Kanpur', latitude: 26.4499, longitude: 80.3319, state: 'Uttar Pradesh', country: 'India' },
    { name: 'Varanasi', latitude: 25.3176, longitude: 82.9739, state: 'Uttar Pradesh', country: 'India' },
    { name: 'Kolkata', latitude: 22.5726, longitude: 88.3639, state: 'West Bengal', country: 'India' },
    { name: 'Chennai', latitude: 13.0827, longitude: 80.2707, state: 'Tamil Nadu', country: 'India' },
    { name: 'Hyderabad', latitude: 17.3850, longitude: 78.4867, state: 'Telangana', country: 'India' },
    { name: 'Jaipur', latitude: 26.9124, longitude: 75.7873, state: 'Rajasthan', country: 'India' },
  ];

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    setIsSearching(true);
    try {
      const data = await searchLocations(searchQuery.trim());
      setResults(data);
    } catch (err) {
      console.error(err);
    } finally {
      setIsSearching(false);
    }
  };

  const handleUseCurrentLocation = () => {
    if (!navigator.geolocation) {
      setGeoError('Geolocation is not supported by your browser.');
      return;
    }
    setGeoLoading(true);
    setGeoError(null);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setGeoLoading(false);
        const autoLoc: LocationInfo = {
          name: 'My Current Location',
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          country: 'India',
        };
        onSelectLocation(autoLoc);
        onClose();
      },
      (error) => {
        setGeoLoading(false);
        setGeoError(
          error.code === 1
            ? 'Location access denied. Please search your city manually.'
            : 'Unable to retrieve location coordinates.'
        );
      },
      { timeout: 10000 }
    );
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md overflow-hidden rounded-2xl bg-[#0a0e17] border border-[#1e273a] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#161d2d] px-5 py-4">
          <div className="flex items-center gap-2">
            <MapPin className="h-4 w-4 text-sky-400" />
            <h3 className="text-base font-bold text-white">Select Location</h3>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-[#161c2b] hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {/* GPS Geolocation Button */}
          <button
            onClick={handleUseCurrentLocation}
            disabled={geoLoading}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#0e1320] border border-[#1e273a] hover:border-sky-500/40 px-4 py-2.5 text-xs font-semibold text-sky-300 transition-all disabled:opacity-50"
          >
            <Navigation className={`h-3.5 w-3.5 ${geoLoading ? 'animate-spin' : ''}`} />
            {geoLoading ? 'Detecting coordinates...' : 'Use My Exact Geolocation (GPS)'}
          </button>
          {geoError && (
            <p className="text-[11px] text-rose-400 text-center font-medium">{geoError}</p>
          )}

          {/* Search Input Form */}
          <form onSubmit={handleSearch} className="relative">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search any city (e.g. Lucknow, Tokyo)..."
              className="w-full rounded-xl bg-[#0c101a] border border-[#1e273a] py-2.5 pl-9 pr-16 text-xs text-slate-200 placeholder:text-slate-500 outline-none focus:border-sky-500/60"
            />
            <Search className="absolute left-3 top-3 h-3.5 w-3.5 text-slate-500" />
            <button
              type="submit"
              disabled={isSearching}
              className="absolute right-1.5 top-1.5 rounded-lg bg-sky-600 px-3 py-1 text-xs font-semibold text-white hover:bg-sky-500 disabled:opacity-50"
            >
              {isSearching ? '...' : 'Search'}
            </button>
          </form>

          {/* Search Results List */}
          {results.length > 0 && (
            <div className="space-y-1">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Search Results</p>
              <div className="max-h-36 overflow-y-auto space-y-1 pr-1">
                {results.map((loc, idx) => (
                  <button
                    key={`${loc.name}-${idx}`}
                    onClick={() => {
                      onSelectLocation(loc);
                      onClose();
                    }}
                    className="flex w-full items-center justify-between rounded-lg bg-[#0e1320] border border-[#161d2d] px-3 py-2 text-left text-xs hover:border-slate-700 transition-all"
                  >
                    <div>
                      <span className="font-medium text-white">{loc.name}</span>
                      <span className="ml-2 text-[10px] text-slate-400">
                        {loc.state ? `${loc.state}, ` : ''}{loc.country}
                      </span>
                    </div>
                    {currentLocation.name === loc.name && <Check className="h-3.5 w-3.5 text-sky-400" />}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Popular Cities Preset Grid */}
          <div className="space-y-2">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Popular Hubs</p>
            <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
              {POPULAR_INDIAN_CITIES.map((city) => (
                <button
                  key={city.name}
                  onClick={() => {
                    onSelectLocation(city);
                    onClose();
                  }}
                  className={`rounded-lg px-2.5 py-1.5 text-xs font-medium text-left transition-all ${
                    currentLocation.name.toLowerCase() === city.name.toLowerCase()
                      ? 'border border-sky-500 bg-sky-500/10 text-sky-300 font-semibold'
                      : 'border border-[#182133] bg-[#0c101a] text-slate-300 hover:border-slate-700 hover:text-white'
                  }`}
                >
                  {city.name}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
