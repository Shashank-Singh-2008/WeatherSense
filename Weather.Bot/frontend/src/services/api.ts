import {
  WeatherResponse,
  ForecastResponse,
  AlertsResponse,
  ClimateTrendResponse,
  LocationInfo,
  ChatResponse
} from '../types';

const API_BASE = '/api';

export async function sendChatMessage(params: {
  message: string;
  conversation_id?: string;
  location_name?: string;
  latitude?: number;
  longitude?: number;
  preferred_language?: string;
}): Promise<ChatResponse> {
  const res = await fetch(`${API_BASE}/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.detail || `Failed to process message: ${res.statusText}`);
  }
  return res.json();
}

export async function fetchCurrentWeather(params: {
  city?: string;
  lat?: number;
  lon?: number;
}): Promise<WeatherResponse> {
  const url = new URL(`${window.location.origin}${API_BASE}/weather/current`);
  if (params.city) url.searchParams.set('city', params.city);
  if (params.lat !== undefined) url.searchParams.set('lat', params.lat.toString());
  if (params.lon !== undefined) url.searchParams.set('lon', params.lon.toString());

  const res = await fetch(url.toString());
  if (!res.ok) throw new Error('Failed to fetch current weather.');
  return res.json();
}

export async function fetchForecast(params: {
  city?: string;
  lat?: number;
  lon?: number;
  days?: number;
}): Promise<ForecastResponse> {
  const url = new URL(`${window.location.origin}${API_BASE}/weather/forecast`);
  if (params.city) url.searchParams.set('city', params.city);
  if (params.lat !== undefined) url.searchParams.set('lat', params.lat.toString());
  if (params.lon !== undefined) url.searchParams.set('lon', params.lon.toString());
  if (params.days) url.searchParams.set('days', params.days.toString());

  const res = await fetch(url.toString());
  if (!res.ok) throw new Error('Failed to fetch forecast.');
  return res.json();
}

export async function fetchAlerts(params: {
  city?: string;
  lat?: number;
  lon?: number;
}): Promise<AlertsResponse> {
  const url = new URL(`${window.location.origin}${API_BASE}/alerts`);
  if (params.city) url.searchParams.set('city', params.city);
  if (params.lat !== undefined) url.searchParams.set('lat', params.lat.toString());
  if (params.lon !== undefined) url.searchParams.set('lon', params.lon.toString());

  const res = await fetch(url.toString());
  if (!res.ok) throw new Error('Failed to fetch alerts.');
  return res.json();
}

export async function fetchClimateTrend(params: {
  city?: string;
  lat?: number;
  lon?: number;
  period_years?: number;
}): Promise<ClimateTrendResponse> {
  const url = new URL(`${window.location.origin}${API_BASE}/climate/trend`);
  if (params.city) url.searchParams.set('city', params.city);
  if (params.lat !== undefined) url.searchParams.set('lat', params.lat.toString());
  if (params.lon !== undefined) url.searchParams.set('lon', params.lon.toString());
  if (params.period_years) url.searchParams.set('period_years', params.period_years.toString());

  const res = await fetch(url.toString());
  if (!res.ok) throw new Error('Failed to fetch climate trend.');
  return res.json();
}

export async function searchLocations(query: string): Promise<LocationInfo[]> {
  if (!query || query.length < 2) return [];
  const url = new URL(`${window.location.origin}${API_BASE}/location/search`);
  url.searchParams.set('q', query);

  const res = await fetch(url.toString());
  if (!res.ok) return [];
  const data = await res.json();
  return data.results || [];
}
