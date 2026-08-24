export interface LocationInfo {
  name: string;
  latitude: number;
  longitude: number;
  country?: string;
  state?: string;
  country_code?: string;
  timezone?: string;
  elevation?: number;
}

export interface CurrentConditions {
  temperature: number;
  feels_like?: number;
  humidity: number;
  wind_speed: number;
  wind_direction?: number;
  wind_gusts?: number;
  pressure?: number;
  uv_index?: number;
  visibility?: number;
  cloud_cover?: number;
  precipitation?: number;
  condition: string;
  weather_code: number;
  is_day?: boolean;
  observed_at?: string;
}

export interface AirQualityInfo {
  aqi?: number;
  pm2_5?: number;
  pm10?: number;
  co?: number;
  no2?: number;
  so2?: number;
  ozone?: number;
  category?: string;
}

export interface WeatherResponse {
  location: LocationInfo;
  current: CurrentConditions;
  air_quality?: AirQualityInfo;
  source: string;
  retrieved_at: string;
  cached?: boolean;
}

export interface HourlyForecastPoint {
  time: string;
  temperature: number;
  feels_like?: number;
  precipitation_probability: number;
  precipitation: number;
  humidity: number;
  wind_speed: number;
  condition: string;
  weather_code: number;
  uv_index?: number;
}

export interface DailyForecastPoint {
  date: string;
  day_name?: string;
  temperature_max: number;
  temperature_min: number;
  precipitation_probability_max: number;
  precipitation_sum: number;
  condition: string;
  weather_code: number;
  uv_index_max?: number;
  wind_speed_max?: number;
  sunrise?: string;
  sunset?: string;
}

export interface ForecastResponse {
  location: LocationInfo;
  hourly: HourlyForecastPoint[];
  daily: DailyForecastPoint[];
  source: string;
  retrieved_at: string;
  cached?: boolean;
}

export type AlertSeverity = 'NORMAL' | 'ADVISORY' | 'WATCH' | 'WARNING' | 'SEVERE';
export type AlertType =
  | 'HEATWAVE'
  | 'COLDWAVE'
  | 'HEAVY_RAINFALL'
  | 'THUNDERSTORM'
  | 'CYCLONE'
  | 'HIGH_WIND'
  | 'FLOOD_RISK'
  | 'AIR_POLLUTION'
  | 'GENERAL';

export interface WeatherAlert {
  id: string;
  event: string;
  alert_type: AlertType;
  severity: AlertSeverity;
  is_official: boolean;
  source: string;
  headline: string;
  description: string;
  instruction?: string;
  start_time?: string;
  end_time?: string;
  affected_area?: string;
}

export interface AlertsResponse {
  location: LocationInfo;
  active_alerts: WeatherAlert[];
  has_severe_warnings: boolean;
  source: string;
  retrieved_at: string;
}

export interface YearlyStat {
  year: number;
  mean_temp_max: number;
  mean_temp_min: number;
  mean_temperature: number;
  total_precipitation: number;
  anomaly_temp?: number;
  anomaly_precip?: number;
}

export interface MonthlyStat {
  month: number;
  month_name: string;
  mean_temperature: number;
  total_precipitation: number;
}

export interface ClimateTrendResponse {
  location: LocationInfo;
  start_year: number;
  end_year: number;
  period_years: number;
  metric: string;
  temperature_trend_per_decade: number;
  precipitation_trend_per_decade: number;
  historical_avg_temperature: number;
  historical_avg_precipitation_yearly: number;
  trend_summary: string;
  yearly_data: YearlyStat[];
  monthly_climatology: MonthlyStat[];
  source: string;
  analyzed_at: string;
}

export interface AdvisoryData {
  category: string;
  crop_name?: string;
  activity?: string;
  advisory_text: string;
  recommendation: string;
  risk_level: string;
  disclaimer: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  language?: string;
  weatherData?: WeatherResponse;
  forecastData?: ForecastResponse;
  alertsData?: AlertsResponse;
  climateData?: ClimateTrendResponse;
  advisoryData?: AdvisoryData;
  sourceAttribution?: string;
  suggestions?: string[];
}

export interface ChatResponse {
  conversation_id: string;
  response: string;
  detected_language: string;
  intents: string[];
  entities: Record<string, any>;
  weather_data?: WeatherResponse;
  forecast_data?: ForecastResponse;
  alerts_data?: AlertsResponse;
  climate_data?: ClimateTrendResponse;
  advisory_data?: AdvisoryData;
  source_attribution: string;
  retrieved_at: string;
  suggestions: string[];
}
