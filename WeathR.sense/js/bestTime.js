/**
 * WeatherSense AI - Best Time Finder Engine
 * Evaluates hour-by-hour atmospheric suitability for specific outdoor sports, logistics, and recreation.
 */

import { store } from './weatherState.js';

export const ACTIVITIES = {
  running: {
    name: 'Running / Jogging',
    icon: '🏃',
    idealTemp: [16, 24],
    maxWind: 25,
    maxPop: 20,
    requiresDaylight: false
  },
  cycling: {
    name: 'Cycling / Commute',
    icon: '🚴',
    idealTemp: [18, 28],
    maxWind: 20,
    maxPop: 25,
    requiresDaylight: false
  },
  outdoor_event: {
    name: 'Outdoor Event / Gathering',
    icon: '🎪',
    idealTemp: [20, 29],
    maxWind: 18,
    maxPop: 15,
    requiresDaylight: true
  },
  drone: {
    name: 'Drone Flying / Photography',
    icon: '🚁',
    idealTemp: [10, 35],
    maxWind: 15,
    maxPop: 5,
    requiresDaylight: true
  },
  stargazing: {
    name: 'Stargazing / Astronomy',
    icon: '🔭',
    idealTemp: [12, 30],
    maxWind: 30,
    maxPop: 10,
    requiresNight: true
  },
  construction: {
    name: 'Construction & Painting',
    icon: '🏗️',
    idealTemp: [18, 32],
    maxWind: 22,
    maxPop: 10,
    requiresDaylight: true
  },
  drying: {
    name: 'Laundry / Clothes Drying',
    icon: '👕',
    idealTemp: [22, 38],
    maxWind: 35,
    maxPop: 15,
    requiresDaylight: true
  }
};

export function analyzeBestTimes(activityKey = 'running') {
  const activity = ACTIVITIES[activityKey] || ACTIVITIES.running;
  const weatherData = store.weatherData;
  const hourly = weatherData?.weather?.hourly;

  if (!hourly || !hourly.time) {
    return {
      activity,
      slots: []
    };
  }

  const slots = [];
  const hoursCount = Math.min(24, hourly.time.length);

  for (let i = 0; i < hoursCount; i++) {
    const timeStr = hourly.time[i];
    const date = new Date(timeStr);
    const hour = date.getHours();
    const temp = hourly.temperature_2m[i] || 25;
    const pop = hourly.precipitation_probability[i] || 0;
    const wind = hourly.wind_speed_10m[i] || 10;
    const isDay = hour >= 6 && hour <= 19;

    let score = 100;

    // Rain penalty
    if (pop > activity.maxPop) {
      score -= (pop - activity.maxPop) * 1.5;
    }

    // Wind penalty
    if (wind > activity.maxWind) {
      score -= (wind - activity.maxWind) * 2.5;
    }

    // Temp penalty
    if (temp < activity.idealTemp[0]) {
      score -= (activity.idealTemp[0] - temp) * 4;
    } else if (temp > activity.idealTemp[1]) {
      score -= (temp - activity.idealTemp[1]) * 4;
    }

    // Day/Night suitability
    if (activity.requiresDaylight && !isDay) {
      score -= 50;
    }
    if (activity.requiresNight && isDay) {
      score = 0;
    }

    score = Math.max(0, Math.min(100, Math.round(score)));

    let status = 'ideal';
    let statusLabel = 'Ideal';
    if (score < 45) {
      status = 'poor';
      statusLabel = 'Poor';
    } else if (score < 75) {
      status = 'fair';
      statusLabel = 'Fair';
    }

    const timeLabel = hour === 0 ? '12 AM' : (hour === 12 ? '12 PM' : (hour > 12 ? `${hour - 12} PM` : `${hour} AM`));

    slots.push({
      hour,
      timeLabel,
      temp: Math.round(temp),
      pop,
      wind: Math.round(wind),
      score,
      status,
      statusLabel
    });
  }

  // Find top best window
  const idealSlots = slots.filter(s => s.status === 'ideal');
  const bestWindow = idealSlots.length > 0 
    ? `${idealSlots[0].timeLabel} – ${idealSlots[idealSlots.length - 1].timeLabel}`
    : 'Early Morning (6:00 AM – 8:00 AM)';

  return {
    activity,
    bestWindow,
    slots
  };
}
