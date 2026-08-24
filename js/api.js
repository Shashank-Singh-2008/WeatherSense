/**
 * WeatherSense AI - API Engine
 * Handles real-time Open-Meteo weather API calls, Geocoding, Air Quality, and offline simulation fallback.
 */

const API_ENDPOINTS = {
  FORECAST: 'https://api.open-meteo.com/v1/forecast',
  AIR_QUALITY: 'https://air-quality-api.open-meteo.com/v1/air-quality',
  GEOCODING: 'https://geocoding-api.open-meteo.com/v1/search'
};

// Weather WMO condition code mappings
export const WMO_CODES = {
  0: { label: 'Clear Sky', icon: '☀️', condition: 'clear' },
  1: { label: 'Mainly Clear', icon: '🌤️', condition: 'mainly-clear' },
  2: { label: 'Partly Cloudy', icon: '⛅', condition: 'partly-cloudy' },
  3: { label: 'Overcast', icon: '☁️', condition: 'overcast' },
  45: { label: 'Foggy', icon: '🌫️', condition: 'fog' },
  48: { label: 'Depositing Rime Fog', icon: '🌫️', condition: 'fog' },
  51: { label: 'Light Drizzle', icon: '🌦️', condition: 'drizzle' },
  53: { label: 'Moderate Drizzle', icon: '🌦️', condition: 'drizzle' },
  55: { label: 'Dense Drizzle', icon: '🌧️', condition: 'rain' },
  61: { label: 'Slight Rain', icon: '🌧️', condition: 'light-rain' },
  63: { label: 'Moderate Rain', icon: '🌧️', condition: 'rain' },
  65: { label: 'Heavy Rain', icon: '🌧️', condition: 'heavy-rain' },
  71: { label: 'Slight Snow', icon: '🌨️', condition: 'snow' },
  73: { label: 'Moderate Snow', icon: '🌨️', condition: 'snow' },
  75: { label: 'Heavy Snow', icon: '❄️', condition: 'snow' },
  80: { label: 'Slight Rain Showers', icon: '🌦️', condition: 'showers' },
  81: { label: 'Moderate Rain Showers', icon: '🌧️', condition: 'showers' },
  82: { label: 'Violent Rain Showers', icon: '⛈️', condition: 'heavy-rain' },
  95: { label: 'Thunderstorm', icon: '⛈️', condition: 'thunderstorm' },
  96: { label: 'Thunderstorm with Slight Hail', icon: '⛈️', condition: 'thunderstorm' },
  99: { label: 'Severe Thunderstorm with Heavy Hail', icon: '⛈️', condition: 'thunderstorm' }
};

export function getWMOInfo(code) {
  return WMO_CODES[code] || { label: 'Partly Cloudy', icon: '⛅', condition: 'partly-cloudy' };
}

// Comprehensive offline lookup registry for instant, reliable fallback
const KNOWN_CITIES = [
  { name: 'Lucknow', admin1: 'Uttar Pradesh', country: 'India', latitude: 26.8467, longitude: 80.9462 },
  { name: 'Kanpur', admin1: 'Uttar Pradesh', country: 'India', latitude: 26.4499, longitude: 80.3319 },
  { name: 'Ayodhya', admin1: 'Uttar Pradesh', country: 'India', latitude: 26.7922, longitude: 82.1998 },
  { name: 'Varanasi', admin1: 'Uttar Pradesh', country: 'India', latitude: 25.3176, longitude: 82.9739 },
  { name: 'Prayagraj', admin1: 'Uttar Pradesh', country: 'India', latitude: 25.4358, longitude: 81.8463 },
  { name: 'Agra', admin1: 'Uttar Pradesh', country: 'India', latitude: 27.1767, longitude: 78.0081 },
  { name: 'Noida', admin1: 'Uttar Pradesh', country: 'India', latitude: 28.5355, longitude: 77.3910 },
  { name: 'Greater Noida', admin1: 'Uttar Pradesh', country: 'India', latitude: 28.4744, longitude: 77.5040 },
  { name: 'Ghaziabad', admin1: 'Uttar Pradesh', country: 'India', latitude: 28.6692, longitude: 77.4538 },
  { name: 'Gorakhpur', admin1: 'Uttar Pradesh', country: 'India', latitude: 26.7606, longitude: 83.3732 },
  { name: 'Bareilly', admin1: 'Uttar Pradesh', country: 'India', latitude: 28.3670, longitude: 79.4304 },
  { name: 'Meerut', admin1: 'Uttar Pradesh', country: 'India', latitude: 28.9845, longitude: 77.7064 },
  { name: 'Mathura', admin1: 'Uttar Pradesh', country: 'India', latitude: 27.4924, longitude: 77.6737 },
  { name: 'Jhansi', admin1: 'Uttar Pradesh', country: 'India', latitude: 25.4484, longitude: 78.5685 },
  { name: 'Delhi', admin1: 'Delhi', country: 'India', latitude: 28.6139, longitude: 77.2090 },
  { name: 'Gurugram', admin1: 'Haryana', country: 'India', latitude: 28.4595, longitude: 77.0266 },
  { name: 'Jaipur', admin1: 'Rajasthan', country: 'India', latitude: 26.9124, longitude: 75.7873 },
  { name: 'Mumbai', admin1: 'Maharashtra', country: 'India', latitude: 19.0760, longitude: 72.8777 },
  { name: 'Pune', admin1: 'Maharashtra', country: 'India', latitude: 18.5204, longitude: 73.8567 },
  { name: 'Nagpur', admin1: 'Maharashtra', country: 'India', latitude: 21.1458, longitude: 79.0882 },
  { name: 'Bengaluru', admin1: 'Karnataka', country: 'India', latitude: 12.9716, longitude: 77.5946 },
  { name: 'Chennai', admin1: 'Tamil Nadu', country: 'India', latitude: 13.0827, longitude: 80.2707 },
  { name: 'Hyderabad', admin1: 'Telangana', country: 'India', latitude: 17.3850, longitude: 78.4867 },
  { name: 'Kolkata', admin1: 'West Bengal', country: 'India', latitude: 22.5726, longitude: 88.3639 },
  { name: 'Ahmedabad', admin1: 'Gujarat', country: 'India', latitude: 23.0225, longitude: 72.5714 },
  { name: 'Surat', admin1: 'Gujarat', country: 'India', latitude: 21.1702, longitude: 72.8311 },
  { name: 'Chandigarh', admin1: 'Chandigarh', country: 'India', latitude: 30.7333, longitude: 76.7794 },
  { name: 'Dehradun', admin1: 'Uttarakhand', country: 'India', latitude: 30.3165, longitude: 78.0322 },
  { name: 'Shimla', admin1: 'Himachal Pradesh', country: 'India', latitude: 31.1048, longitude: 77.1734 },
  { name: 'Patna', admin1: 'Bihar', country: 'India', latitude: 25.5941, longitude: 85.1376 },
  { name: 'Bhopal', admin1: 'Madhya Pradesh', country: 'India', latitude: 23.2599, longitude: 77.4126 },
  { name: 'Indore', admin1: 'Madhya Pradesh', country: 'India', latitude: 22.7196, longitude: 75.8577 },
  { name: 'Kochi', admin1: 'Kerala', country: 'India', latitude: 9.9312, longitude: 76.2673 },
  { name: 'London', admin1: 'England', country: 'United Kingdom', latitude: 51.5074, longitude: -0.1278 },
  { name: 'New York', admin1: 'New York', country: 'United States', latitude: 40.7128, longitude: -74.0060 },
  { name: 'San Francisco', admin1: 'California', country: 'United States', latitude: 37.7749, longitude: -122.4194 },
  { name: 'Paris', admin1: 'Île-de-France', country: 'France', latitude: 48.8566, longitude: 2.3522 },
  { name: 'Tokyo', admin1: 'Tokyo', country: 'Japan', latitude: 35.6762, longitude: 139.6503 },
  { name: 'Dubai', admin1: 'Dubai', country: 'United Arab Emirates', latitude: 25.2048, longitude: 55.2708 },
  { name: 'Singapore', admin1: 'Central Region', country: 'Singapore', latitude: 1.3521, longitude: 103.8198 }
];

/**
 * Search locations with Open-Meteo Geocoding, OSM Nominatim fallback, and curated database
 */
export async function searchLocations(query) {
  if (!query || query.trim().length < 2) return [];
  const cleanQ = query.trim().toLowerCase();

  // 1. Try Open-Meteo Geocoding API
  try {
    const url = `${API_ENDPOINTS.GEOCODING}?name=${encodeURIComponent(query.trim())}&count=8&language=en&format=json`;
    const res = await fetch(url);
    if (res.ok) {
      const data = await res.json();
      if (data.results && data.results.length > 0) {
        return data.results;
      }
    }
  } catch (err) {
    console.warn('Open-Meteo Geocoding API error:', err);
  }

  // 2. Try OpenStreetMap Nominatim Geocoding API
  try {
    const nomUrl = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(query.trim())}&format=json&limit=5&addressdetails=1`;
    const nomRes = await fetch(nomUrl, { headers: { 'User-Agent': 'WeatherSense-App/1.0' } });
    if (nomRes.ok) {
      const nomData = await nomRes.json();
      if (nomData && nomData.length > 0) {
        return nomData.map(item => ({
          name: item.name || item.display_name.split(',')[0].trim(),
          admin1: item.address?.state || item.address?.region || '',
          country: item.address?.country || '',
          latitude: parseFloat(item.lat),
          longitude: parseFloat(item.lon)
        }));
      }
    }
  } catch (err) {
    console.warn('Nominatim Geocoding error:', err);
  }

  // 3. Fallback to Known Cities Registry
  const matched = KNOWN_CITIES.filter(c => 
    c.name.toLowerCase().includes(cleanQ) || 
    (c.admin1 && c.admin1.toLowerCase().includes(cleanQ))
  );

  if (matched.length > 0) return matched;

  // Default coordinate if completely unknown
  return [{
    name: query.trim(),
    admin1: '',
    country: '',
    latitude: 26.8467,
    longitude: 80.9462
  }];
}

/**
 * Fetch Comprehensive Real-Time Weather Data
 */
export async function fetchWeatherData(lat, lon, timezone = 'auto') {
  try {
    const params = new URLSearchParams({
      latitude: lat,
      longitude: lon,
      current: 'temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,rain,weather_code,surface_pressure,wind_speed_10m,wind_direction_10m,wind_gusts_10m',
      hourly: 'temperature_2m,relative_humidity_2m,apparent_temperature,precipitation_probability,precipitation,weather_code,wind_speed_10m,surface_pressure,visibility,uv_index',
      daily: 'weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max,wind_speed_10m_max,uv_index_max,sunrise,sunset',
      timezone: timezone,
      forecast_days: 14
    });

    const res = await fetch(`${API_ENDPOINTS.FORECAST}?${params.toString()}`);
    if (!res.ok) throw new Error(`Weather API returned ${res.status}`);
    const weather = await res.json();

    // Fetch Air Quality in parallel if possible
    let airQuality = null;
    try {
      const aqParams = new URLSearchParams({
        latitude: lat,
        longitude: lon,
        current: 'pm10,pm2_5,carbon_monoxide,nitrogen_dioxide,sulphur_dioxide,ozone,european_aqi,us_aqi',
        timezone: timezone
      });
      const aqRes = await fetch(`${API_ENDPOINTS.AIR_QUALITY}?${aqParams.toString()}`);
      if (aqRes.ok) {
        airQuality = await aqRes.json();
      }
    } catch (e) {
      console.warn('Air quality fetch failed:', e);
    }

    return {
      weather,
      airQuality,
      isLive: true,
      timestamp: new Date().toISOString()
    };
  } catch (error) {
    console.warn('Using simulated weather fallback for lat/lon:', lat, lon, error);
    return getSimulatedWeatherData(lat, lon);
  }
}

/**
 * High-fidelity fallback simulated data for reliable offline / error-proof experience
 */
export function getSimulatedWeatherData(lat = 26.8467, lon = 80.9462) {
  const now = new Date();
  const currentHour = now.getHours();

  // Generate 24-hour forecast
  const hourlyTimes = [];
  const hourlyTemps = [];
  const hourlyPops = [];
  const hourlyPrecip = [];
  const hourlyCodes = [];
  const hourlyWinds = [];

  for (let i = 0; i < 24; i++) {
    const d = new Date(now.getTime() + i * 3600 * 1000);
    hourlyTimes.push(d.toISOString());
    const temp = Math.round(26 + Math.sin((i + currentHour) / 3.8) * 4);
    hourlyTemps.push(temp);
    const pop = Math.round(Math.max(10, Math.min(95, 60 + Math.sin(i / 2) * 30)));
    hourlyPops.push(pop);
    hourlyPrecip.push(pop > 50 ? (pop / 20).toFixed(1) : 0);
    hourlyCodes.push(pop > 60 ? 63 : (pop > 40 ? 51 : 2));
    hourlyWinds.push(Math.round(14 + Math.random() * 8));
  }

  // Generate 14-day daily forecast
  const dailyTimes = [];
  const dailyMax = [];
  const dailyMin = [];
  const dailyCodes = [];
  const dailyPrecip = [];
  const dailyPop = [];

  for (let i = 0; i < 14; i++) {
    const d = new Date(now.getTime() + i * 86400 * 1000);
    dailyTimes.push(d.toISOString().split('T')[0]);
    dailyMax.push(Math.round(29 + Math.sin(i) * 3));
    dailyMin.push(Math.round(22 + Math.sin(i) * 2));
    dailyCodes.push(i % 3 === 0 ? 63 : (i % 2 === 0 ? 2 : 1));
    dailyPrecip.push(i % 3 === 0 ? 18.5 : 2.0);
    dailyPop.push(i % 3 === 0 ? 80 : 30);
  }

  return {
    isLive: false,
    timestamp: now.toISOString(),
    weather: {
      current: {
        temperature_2m: 26.4,
        relative_humidity_2m: 89,
        apparent_temperature: 28.2,
        precipitation: 2.8,
        rain: 2.8,
        weather_code: 63, // Moderate rain
        surface_pressure: 1008.2,
        wind_speed_10m: 18.4,
        wind_direction_10m: 120,
        wind_gusts_10m: 28.5
      },
      hourly: {
        time: hourlyTimes,
        temperature_2m: hourlyTemps,
        precipitation_probability: hourlyPops,
        precipitation: hourlyPrecip,
        weather_code: hourlyCodes,
        wind_speed_10m: hourlyWinds,
        visibility: hourlyTimes.map(() => 6000),
        uv_index: hourlyTimes.map((_, idx) => (idx > 6 && idx < 18 ? 5.2 : 0))
      },
      daily: {
        time: dailyTimes,
        weather_code: dailyCodes,
        temperature_2m_max: dailyMax,
        temperature_2m_min: dailyMin,
        precipitation_sum: dailyPrecip,
        precipitation_probability_max: dailyPop,
        wind_speed_10m_max: dailyTimes.map(() => 22),
        uv_index_max: dailyTimes.map(() => 7.8),
        sunrise: dailyTimes.map(t => `${t}T05:42:00`),
        sunset: dailyTimes.map(t => `${t}T18:54:00`)
      }
    },
    airQuality: {
      current: {
        us_aqi: 64,
        pm2_5: 18.4,
        pm10: 42.1,
        nitrogen_dioxide: 22.3,
        ozone: 38.0
      }
    }
  };
}
