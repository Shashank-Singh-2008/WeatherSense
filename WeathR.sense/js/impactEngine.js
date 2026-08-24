/**
 * WeatherSense AI - Impact & Risk Scoring Engine
 * Computes multi-factor Weather Impact Score (0-100), Flood Risk, Wind Hazard, Heat Stress, and Safety recommendations.
 */

export function calculateWeatherImpact(weatherData) {
  if (!weatherData || !weatherData.weather || !weatherData.weather.current) {
    return getDefaultImpact();
  }

  const current = weatherData.weather.current;
  const hourly = weatherData.weather.hourly || {};
  const aq = weatherData.airQuality?.current || {};

  const temp = current.temperature_2m || 25;
  const rain = current.rain || current.precipitation || 0;
  const wind = current.wind_speed_10m || 10;
  const gusts = current.wind_gusts_10m || wind * 1.4;
  const humidity = current.relative_humidity_2m || 50;
  const aqi = aq.us_aqi || 45;

  // Next 6 hours rain accumulation & probability
  const next6Pops = (hourly.precipitation_probability || []).slice(0, 6);
  const avgPop = next6Pops.length > 0 
    ? next6Pops.reduce((a, b) => a + b, 0) / next6Pops.length 
    : 30;

  const next6Precip = (hourly.precipitation || []).slice(0, 6);
  const sumPrecip = next6Precip.reduce((a, b) => a + (parseFloat(b) || 0), 0);

  // 1. Rain Sub-Score (0-100)
  let rainScore = Math.min(100, Math.round(rain * 15 + avgPop * 0.45 + sumPrecip * 3));
  if (rainScore < 10) rainScore = 12;

  // 2. Flood Risk (0-100)
  let floodScore = Math.min(100, Math.round((sumPrecip * 4.5) + (humidity > 80 ? (humidity - 80) * 1.5 : 0) + (avgPop > 60 ? 30 : 10)));

  // 3. Wind Risk (0-100)
  let windScore = Math.min(100, Math.round((wind * 1.6) + (gusts * 1.1)));

  // 4. Heat / Thermal Stress (0-100)
  let heatScore = 20;
  if (temp > 35) {
    heatScore = Math.min(100, Math.round(50 + (temp - 35) * 6 + (humidity > 60 ? 20 : 0)));
  } else if (temp > 30) {
    heatScore = Math.min(65, Math.round(30 + (temp - 30) * 4));
  } else if (temp < 5) {
    heatScore = Math.min(90, Math.round(40 + (5 - temp) * 5)); // Cold stress
  }

  // 5. AQI Score (0-100)
  let aqiScore = Math.min(100, Math.round((aqi / 300) * 100));

  // Overall Composite Score (0-100)
  const composite = Math.min(100, Math.max(10, Math.round(
    rainScore * 0.40 +
    floodScore * 0.25 +
    windScore * 0.15 +
    heatScore * 0.10 +
    aqiScore * 0.10
  )));

  // Risk Category
  let category = 'Low';
  let categoryClass = 'low';
  let summaryText = 'Favorable weather conditions with minimal operational disruption.';
  let color = '#10b981';

  if (composite >= 80) {
    category = 'Severe Impact';
    categoryClass = 'severe';
    summaryText = 'Severe meteorological conditions. Significant disruption to commute, outdoor safety, and drainage.';
    color = '#e63e3e';
  } else if (composite >= 65) {
    category = 'High Impact';
    categoryClass = 'high';
    summaryText = 'Elevated rainfall and humidity may cause localized waterlogging and traffic slowdowns.';
    color = '#f39a22';
  } else if (composite >= 40) {
    category = 'Moderate Impact';
    categoryClass = 'mod';
    summaryText = 'Noticeable weather activity. Precaution advised for transit and sensitive outdoor plans.';
    color = '#f59e0b';
  }

  // Active Alerts Generator
  const alerts = [];
  if (rainScore >= 65 || sumPrecip > 15) {
    alerts.push({
      id: 'alert-rain',
      title: '⚠️ Heavy Rain Alert',
      regions: `${weatherData.currentLocation?.name || 'Local Area'}, Surrounding Districts`,
      priority: 'High Priority',
      severity: 'high',
      description: 'Persistent rainfall expected over the next 4-6 hours with risk of water accumulation in low-lying roads.'
    });
  }
  if (windScore >= 55 || gusts > 40) {
    alerts.push({
      id: 'alert-wind',
      title: '💨 High Wind Gust Warning',
      regions: `${weatherData.currentLocation?.name || 'Local Region'} Metro Area`,
      priority: 'Moderate Priority',
      severity: 'moderate',
      description: `Gusts up to ${Math.round(gusts)} km/h possible. Secure outdoor signage and exercise caution while driving.`
    });
  }
  if (current.weather_code === 95 || current.weather_code === 96 || current.weather_code === 99) {
    alerts.push({
      id: 'alert-thunder',
      title: '⚡ Thunderstorm & Lightning Alert',
      regions: `${weatherData.currentLocation?.name || 'City'} & Adjacent Zones`,
      priority: 'Severe Priority',
      severity: 'severe',
      description: 'Active convective storm cells. Seek indoor shelter immediately and avoid open metallic structures.'
    });
  }
  if (alerts.length === 0) {
    alerts.push({
      id: 'alert-clear',
      title: '🟢 Normal Atmospheric Advisory',
      regions: 'All Municipal Zones',
      priority: 'Normal',
      severity: 'low',
      description: 'No severe weather warnings in effect. Standard seasonal precautions apply.'
    });
  }

  return {
    score: composite,
    category,
    categoryClass,
    color,
    summaryText,
    breakdown: {
      rain: { score: rainScore, level: getLevelLabel(rainScore), icon: '🌧️', label: 'Rain Impact' },
      flood: { score: floodScore, level: getLevelLabel(floodScore), icon: '🌊', label: 'Flood Risk' },
      wind: { score: windScore, level: getLevelLabel(windScore), icon: '💨', label: 'Wind Hazard' },
      heat: { score: heatScore, level: getLevelLabel(heatScore), icon: '🌡️', label: 'Thermal Stress' },
      aqi: { score: aqiScore, level: getLevelLabel(aqiScore), icon: '🍃', label: 'Air Quality' }
    },
    alerts
  };
}

function getLevelLabel(score) {
  if (score >= 75) return 'Severe';
  if (score >= 60) return 'High';
  if (score >= 35) return 'Moderate';
  return 'Low';
}

function getDefaultImpact(locationName = 'Selected Area') {
  return {
    score: 35,
    category: 'Moderate',
    categoryClass: 'mod',
    color: '#3b82f6',
    summaryText: `Current meteorological telemetry active for ${locationName}. Atmospheric conditions are stable.`,
    breakdown: {
      rain: { score: 30, level: 'Low', icon: '🌧️', label: 'Rain' },
      flood: { score: 25, level: 'Low', icon: '🌊', label: 'Flood Risk' },
      wind: { score: 35, level: 'Moderate', icon: '💨', label: 'Wind' },
      heat: { score: 40, level: 'Moderate', icon: '🌡️', label: 'Heat' },
      aqi: { score: 45, level: 'Moderate', icon: '🍃', label: 'Air Quality' }
    },
    alerts: [
      {
        id: 'alert-1',
        title: '🟢 Normal Atmospheric Conditions',
        regions: `${locationName} Metro & Surrounding Area`,
        priority: 'Standard Advisory',
        severity: 'low',
        description: `Routine seasonal conditions observed across ${locationName}.`
      }
    ]
  };
}
