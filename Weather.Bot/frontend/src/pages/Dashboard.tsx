import React, { useState, useEffect } from 'react';
import {
  WeatherResponse,
  ForecastResponse,
  AlertsResponse,
  ClimateTrendResponse,
  LocationInfo,
  ChatMessage
} from '../types';
import {
  fetchCurrentWeather,
  fetchForecast,
  fetchAlerts,
  sendChatMessage
} from '../services/api';
import { Navbar } from '../components/Navbar';
import { LocationSelector } from '../components/LocationSelector';
import { WeatherCard } from '../components/WeatherCard';
import { ForecastCard } from '../components/ForecastCard';
import { AlertCard } from '../components/AlertCard';
import { ClimateCard } from '../components/ClimateCard';
import { ChatWindow } from '../components/ChatWindow';

export const Dashboard: React.FC = () => {
  // Default to Lucknow, UP
  const [currentLocation, setCurrentLocation] = useState<LocationInfo>({
    name: 'Lucknow',
    latitude: 26.8467,
    longitude: 80.9462,
    state: 'Uttar Pradesh',
    country: 'India',
  });

  const [language, setLanguage] = useState<string>('en');
  const [isLocationModalOpen, setIsLocationModalOpen] = useState<boolean>(false);
  const [conversationId, setConversationId] = useState<string | undefined>(undefined);

  // Meteorological Data States
  const [weatherData, setWeatherData] = useState<WeatherResponse | null>(null);
  const [forecastData, setForecastData] = useState<ForecastResponse | null>(null);
  const [alertsData, setAlertsData] = useState<AlertsResponse | null>(null);
  const [climateData, setClimateData] = useState<ClimateTrendResponse | null>(null);

  // Loading States
  const [isWeatherLoading, setIsWeatherLoading] = useState<boolean>(true);
  const [isForecastLoading, setIsForecastLoading] = useState<boolean>(true);
  const [isClimateLoading, setIsClimateLoading] = useState<boolean>(false);
  const [isChatLoading, setIsChatLoading] = useState<boolean>(false);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);

  // Chat Messages
  const [messages, setMessages] = useState<ChatMessage[]>([]);

  // Load meteorological dashboard data for current location
  const loadDashboardData = async (loc: LocationInfo) => {
    setIsWeatherLoading(true);
    setIsForecastLoading(true);
    try {
      const [w, f, a] = await Promise.all([
        fetchCurrentWeather({ lat: loc.latitude, lon: loc.longitude, city: loc.name }),
        fetchForecast({ lat: loc.latitude, lon: loc.longitude, city: loc.name, days: 7 }),
        fetchAlerts({ lat: loc.latitude, lon: loc.longitude, city: loc.name }),
      ]);
      setWeatherData(w);
      setForecastData(f);
      setAlertsData(a);
    } catch (err) {
      console.error('Error loading meteorological data:', err);
    } finally {
      setIsWeatherLoading(false);
      setIsForecastLoading(false);
    }
  };

  useEffect(() => {
    loadDashboardData(currentLocation);
  }, [currentLocation]);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await loadDashboardData(currentLocation);
    setIsRefreshing(false);
  };

  const handleToggleLanguage = () => {
    const langs = ['en', 'hi', 'hinglish'];
    const nextIdx = (langs.indexOf(language) + 1) % langs.length;
    setLanguage(langs[nextIdx]);
  };

  const handleSendMessage = async (text: string) => {
    const userMsg: ChatMessage = {
      id: `msg-${Date.now()}`,
      role: 'user',
      content: text,
      timestamp: new Date().toISOString(),
      language: language,
    };
    setMessages((prev) => [...prev, userMsg]);
    setIsChatLoading(true);

    try {
      const response = await sendChatMessage({
        message: text,
        conversation_id: conversationId,
        location_name: currentLocation.name,
        latitude: currentLocation.latitude,
        longitude: currentLocation.longitude,
        preferred_language: language,
      });

      if (response.conversation_id) {
        setConversationId(response.conversation_id);
      }

      // Dynamically update panels when new agent payloads arrive
      if (response.weather_data) {
        setWeatherData(response.weather_data);
      }
      if (response.forecast_data) {
        setForecastData(response.forecast_data);
      }
      if (response.alerts_data) {
        setAlertsData(response.alerts_data);
      }
      if (response.climate_data) {
        setClimateData(response.climate_data);
      }

      const assistantMsg: ChatMessage = {
        id: `msg-resp-${Date.now()}`,
        role: 'assistant',
        content: response.response,
        timestamp: new Date().toISOString(),
        language: response.detected_language,
        weatherData: response.weather_data,
        forecastData: response.forecast_data,
        alertsData: response.alerts_data,
        climateData: response.climate_data,
        advisoryData: response.advisory_data,
        sourceAttribution: response.source_attribution,
        suggestions: response.suggestions,
      };

      setMessages((prev) => [...prev, assistantMsg]);
    } catch (err: any) {
      const errorMsg: ChatMessage = {
        id: `msg-err-${Date.now()}`,
        role: 'assistant',
        content: `⚠️ I couldn't retrieve the latest meteorological data right now. Please try again shortly. (${err.message || 'Network issue'})`,
        timestamp: new Date().toISOString(),
        language: 'en',
      };
      setMessages((prev) => [...prev, errorMsg]);
    } finally {
      setIsChatLoading(false);
    }
  };

  const handleSelectLocation = (loc: LocationInfo) => {
    setCurrentLocation(loc);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#07090e] text-slate-100 antialiased selection:bg-sky-500 selection:text-white">
      {/* Top Navbar */}
      <Navbar
        currentLocation={currentLocation}
        onOpenLocationModal={() => setIsLocationModalOpen(true)}
        language={language}
        onToggleLanguage={handleToggleLanguage}
        onRefresh={handleRefresh}
        isRefreshing={isRefreshing}
      />

      {/* Main Container */}
      <main className="flex-1 mx-auto w-full max-w-7xl px-4 py-5 sm:px-6 space-y-4">
        {/* Active Severe Weather Warning Banner (if triggered) */}
        {alertsData && alertsData.active_alerts.length > 0 && (
          <AlertCard alerts={alertsData} />
        )}

        {/* 2-Column Responsive Layout Matching Image */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5 items-start">
          {/* Left Column: Conversational AI Chat Window (8 cols on desktop) */}
          <div className="lg:col-span-8 space-y-4">
            <ChatWindow
              messages={messages}
              onSendMessage={handleSendMessage}
              isLoading={isChatLoading}
              currentLocation={currentLocation}
              language={language}
            />
          </div>

          {/* Right Column: Live Meteorological Overview & Mini Forecast (4 cols on desktop) */}
          <div className="lg:col-span-4 space-y-4">
            {/* Live Weather Overview Card */}
            <WeatherCard weather={weatherData} loading={isWeatherLoading} />

            {/* Mini Forecast Card */}
            <ForecastCard forecast={forecastData} loading={isForecastLoading} />

            {/* Climate Analysis Card (Displays when requested via query) */}
            {climateData && (
              <ClimateCard climate={climateData} loading={isClimateLoading} />
            )}
          </div>
        </div>
      </main>

      {/* Location Selector Modal */}
      <LocationSelector
        isOpen={isLocationModalOpen}
        onClose={() => setIsLocationModalOpen(false)}
        onSelectLocation={handleSelectLocation}
        currentLocation={currentLocation}
      />
    </div>
  );
};
