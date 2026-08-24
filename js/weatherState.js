/**
 * WeatherSense AI - State Store
 * Central reactive state management for active location, weather metrics, unit settings, and events.
 */

import { fetchWeatherData } from './api.js';

class WeatherStore {
  constructor() {
    // Read saved user default location preference, fallback to Lucknow
    let savedLocation = null;
    try {
      const stored = localStorage.getItem('ws_default_location');
      if (stored) savedLocation = JSON.parse(stored);
    } catch (e) {
      console.warn('Failed to parse saved default location:', e);
    }

    this.currentLocation = savedLocation || {
      name: 'Lucknow',
      admin1: 'Uttar Pradesh',
      country: 'India',
      latitude: 26.8467,
      longitude: 80.9462
    };

    this.weatherData = null;
    this.isLoading = false;
    this.error = null;

    // User preferences
    this.units = {
      temp: localStorage.getItem('ws_unit_temp') || 'c', // 'c', 'f', or 'both'
      speed: localStorage.getItem('ws_unit_speed') || 'kmh', // 'kmh' or 'mph'
      pressure: 'hPa',
      precip: 'mm'
    };

    this.theme = localStorage.getItem('ws_theme') || 'light';
    this.emergencyMode = false;
    this.listeners = new Set();
  }

  // Subscribe to state updates
  subscribe(callback) {
    this.listeners.add(callback);
    return () => this.listeners.delete(callback);
  }

  notify(event, payload) {
    this.listeners.forEach(cb => {
      try {
        cb(event, payload, this);
      } catch (err) {
        console.error('Error in store listener:', err);
      }
    });
  }

  // Set Location, persist user preference, & load weather
  async setLocation(loc) {
    this.currentLocation = { ...this.currentLocation, ...loc };
    try {
      localStorage.setItem('ws_default_location', JSON.stringify(this.currentLocation));
    } catch (e) {}
    this.notify('location_changing', this.currentLocation);
    await this.refreshWeather();
  }

  // Explicitly set & save new default location
  async setDefaultLocation(loc) {
    await this.setLocation(loc);
    this.notify('default_location_updated', this.currentLocation);
  }

  // Refresh Weather Data
  async refreshWeather() {
    this.isLoading = true;
    this.notify('weather_loading', true);

    try {
      const data = await fetchWeatherData(
        this.currentLocation.latitude,
        this.currentLocation.longitude
      );
      this.weatherData = data;
      this.isLoading = false;
      this.error = null;
      this.notify('weather_updated', this.weatherData);
    } catch (err) {
      this.isLoading = false;
      this.error = err.message;
      this.notify('weather_error', err.message);
    }
  }

  // Toggle Units
  toggleTempUnit() {
    if (this.units.temp === 'c') this.units.temp = 'f';
    else if (this.units.temp === 'f') this.units.temp = 'both';
    else this.units.temp = 'c';
    localStorage.setItem('ws_unit_temp', this.units.temp);
    this.notify('units_changed', this.units);
  }

  // Convert Temp helper
  formatTemp(celsius) {
    if (celsius === undefined || celsius === null) return '--';
    const c = Math.round(celsius);
    const f = Math.round((celsius * 9) / 5 + 32);
    if (this.units.temp === 'f') {
      return `${f}°F`;
    } else if (this.units.temp === 'both') {
      return `${c}°C / ${f}°F`;
    }
    return `${c}°C`;
  }

  formatTempRaw(celsius) {
    if (celsius === undefined || celsius === null) return '--';
    if (this.units.temp === 'f') {
      return Math.round((celsius * 9) / 5 + 32);
    } else if (this.units.temp === 'both') {
      const c = Math.round(celsius);
      const f = Math.round((celsius * 9) / 5 + 32);
      return `${c}°C / ${f}`;
    }
    return Math.round(celsius);
  }

  formatSpeed(kmh) {
    if (kmh === undefined || kmh === null) return '--';
    if (this.units.speed === 'mph') {
      const mph = Math.round(kmh * 0.621371);
      return `${mph} mph`;
    }
    return `${Math.round(kmh)} km/h`;
  }

  // Toggle Theme
  toggleTheme() {
    this.theme = this.theme === 'light' ? 'dark' : 'light';
    localStorage.setItem('ws_theme', this.theme);
    document.body.classList.toggle('dark-mode', this.theme === 'dark');
    this.notify('theme_changed', this.theme);
  }

  // Toggle Tactical Emergency Mode
  setEmergencyMode(active) {
    this.emergencyMode = !!active;
    this.notify('emergency_mode_changed', this.emergencyMode);
  }
}

export const store = new WeatherStore();
