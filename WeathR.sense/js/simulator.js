/**
 * WeatherSense AI - What-If Scenario Simulator Engine
 * Dynamic meteorological physics calculations for rainfall, temperature, wind, and cascading socio-economic impacts.
 */

import { store } from './weatherState.js';

export class WeatherSimulator {
  constructor() {
    this.currentScenario = 'Increase Rainfall by 50%';
    this.customParams = {
      rainMultiplier: 1.5,
      tempShift: 0,
      windMultiplier: 1.0,
      durationHours: 3
    };
  }

  setScenario(scenarioName) {
    this.currentScenario = scenarioName;
    if (scenarioName.includes('Rainfall by 50%')) {
      this.customParams = { rainMultiplier: 1.5, tempShift: 0, windMultiplier: 1.0, durationHours: 2 };
    } else if (scenarioName.includes('Temperature by 4°C')) {
      this.customParams = { rainMultiplier: 1.0, tempShift: 4, windMultiplier: 1.0, durationHours: 6 };
    } else if (scenarioName.includes('Wind Speed by 30%')) {
      this.customParams = { rainMultiplier: 1.0, tempShift: 0, windMultiplier: 1.3, durationHours: 4 };
    } else if (scenarioName.includes('Heavy Rain for 3 Hours')) {
      this.customParams = { rainMultiplier: 2.2, tempShift: -1, windMultiplier: 1.2, durationHours: 3 };
    } else if (scenarioName.includes('Flash Flood')) {
      this.customParams = { rainMultiplier: 3.0, tempShift: -2, windMultiplier: 1.8, durationHours: 5 };
    } else if (scenarioName.includes('Heatwave')) {
      this.customParams = { rainMultiplier: 0.2, tempShift: 8, windMultiplier: 0.8, durationHours: 12 };
    }

    return this.runSimulation();
  }

  runSimulation() {
    const weatherData = store.weatherData;
    const baseRain = weatherData?.weather?.current?.precipitation || 2.5;
    const baseTemp = weatherData?.weather?.current?.temperature_2m || 26;
    const baseWind = weatherData?.weather?.current?.wind_speed_10m || 16;
    const baseHumidity = weatherData?.weather?.current?.relative_humidity_2m || 80;

    const simRain = baseRain * this.customParams.rainMultiplier;
    const simTemp = baseTemp + this.customParams.tempShift;
    const simWind = baseWind * this.customParams.windMultiplier;
    const duration = this.customParams.durationHours;

    // Total accumulated water volume index
    const totalAccumulation = (simRain * duration).toFixed(1);

    // Calculated risk indices
    let floodRisk = Math.min(99, Math.round(simRain * 12 * (duration / 2) + (baseHumidity > 75 ? 20 : 5)));
    let trafficDelayMins = Math.min(120, Math.round(floodRisk * 0.85 + (simWind > 30 ? 20 : 0)));
    let powerGridRisk = Math.min(95, Math.round(simWind * 1.5 + (simRain > 15 ? 30 : 0)));
    let outdoorSafety = Math.max(5, Math.round(100 - (floodRisk * 0.5 + Math.abs(simTemp - 24) * 4 + simWind * 1.2)));

    let textExplanation = '';
    let flowNodes = [];

    if (this.customParams.rainMultiplier >= 1.5 || duration >= 3) {
      textExplanation = `Simulation: Higher rainfall accumulation (~${totalAccumulation}mm over ${duration}h) raises flood risk to ${floodRisk}%, causing an estimated +${trafficDelayMins} min traffic delays in urban lowlands.`;
      flowNodes = [
        { label: `Rainfall +${Math.round((this.customParams.rainMultiplier - 1) * 100)}%`, icon: '🌧️' },
        { label: `Flood Risk ${floodRisk}%`, icon: '🌊' },
        { label: `+${trafficDelayMins}m Traffic Delay`, icon: '🚗' },
        { label: `Activity Risk High`, icon: '⚠️' }
      ];
    } else if (this.customParams.tempShift >= 3) {
      textExplanation = `Simulation: Temperature rising to ${Math.round(simTemp)}°C with high humidity increases heat stress index and reduces continuous outdoor labor safety by ${100 - outdoorSafety}%.`;
      flowNodes = [
        { label: `Temp +${this.customParams.tempShift}°C`, icon: '🌡️' },
        { label: 'Heat Index Spike', icon: '☀️' },
        { label: 'Hydration Alert', icon: '💧' },
        { label: 'Outdoor Caution', icon: '🏃' }
      ];
    } else if (this.customParams.windMultiplier > 1.2) {
      textExplanation = `Simulation: Wind speeds reaching ${Math.round(simWind)} km/h elevate structural and fallen-tree risks to ${powerGridRisk}%, impacting two-wheeler stability.`;
      flowNodes = [
        { label: `Wind +${Math.round((this.customParams.windMultiplier - 1) * 100)}%`, icon: '💨' },
        { label: 'Tree / Signage Hazard', icon: '🌳' },
        { label: `Grid Risk ${powerGridRisk}%`, icon: '⚡' },
        { label: 'Travel Caution', icon: '🛵' }
      ];
    } else {
      textExplanation = 'Simulation: Conditions remain near baseline with localized micro-climate fluctuations.';
      flowNodes = [
        { label: 'Baseline', icon: '⚖️' },
        { label: 'Stable Runoff', icon: '💧' },
        { label: 'Normal Transit', icon: '🚗' },
        { label: 'Safe Activity', icon: '🟢' }
      ];
    }

    return {
      simRain: simRain.toFixed(1),
      simTemp: simTemp.toFixed(1),
      simWind: simWind.toFixed(1),
      totalAccumulation,
      floodRisk,
      trafficDelayMins,
      powerGridRisk,
      outdoorSafety,
      textExplanation,
      flowNodes
    };
  }
}
