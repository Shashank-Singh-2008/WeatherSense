import React, { useState, useRef, useEffect } from 'react';
import {
  Sparkles,
  Send,
  Target,
  CircleDot,
  Trash2,
  Sprout,
  Car,
  AlertTriangle,
  Clock,
  FlaskConical,
  Compass,
  CornerDownLeft,
  ChevronRight,
  ShieldCheck
} from 'lucide-react';
import { ChatMessage, LocationInfo } from '../types';
import { MessageBubble } from './MessageBubble';
import { VoiceInput } from './VoiceInput';

interface ChatWindowProps {
  messages: ChatMessage[];
  onSendMessage: (text: string) => void;
  isLoading: boolean;
  currentLocation: LocationInfo;
  language: string;
}

type ChatMode = 'all' | 'agri' | 'travel' | 'disaster' | 'activity' | 'simulator';

export const ChatWindow: React.FC<ChatWindowProps> = ({
  messages,
  onSendMessage,
  isLoading,
  currentLocation,
  language,
}) => {
  const [inputText, setInputText] = useState('');
  const [selectedMode, setSelectedMode] = useState<ChatMode>('all');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isLoading]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim() || isLoading) return;
    onSendMessage(inputText.trim());
    setInputText('');
  };

  const handleVoiceTranscript = (text: string) => {
    setInputText(text);
    inputRef.current?.focus();
  };

  const handleClearChat = () => {
    // Refresh page or trigger clear
    window.location.reload();
  };

  // Mode definitions
  const MODES = [
    { id: 'all' as ChatMode, label: 'All-Round', icon: Sparkles, color: 'text-cyan-400' },
    { id: 'agri' as ChatMode, label: 'Kisan / Agri', icon: Sprout, color: 'text-emerald-400' },
    { id: 'travel' as ChatMode, label: 'Travel & Roads', icon: Car, color: 'text-amber-400' },
    { id: 'disaster' as ChatMode, label: 'Severe Hazards', icon: AlertTriangle, color: 'text-rose-400' },
    { id: 'activity' as ChatMode, label: 'Best Time', icon: Clock, color: 'text-indigo-400' },
    { id: 'simulator' as ChatMode, label: 'What-If Lab', icon: FlaskConical, color: 'text-purple-400' },
  ];

  // Mode-specific curated prompts
  const MODE_PROMPTS: Record<ChatMode, { label: string; query: string; icon: string }[]> = {
    all: [
      { label: 'Today in Hindi', query: `Kal ${currentLocation.name} mein baarish hogi kya?`, icon: '🇮🇳' },
      { label: '7-Day Outlook', query: `Detailed 7-day weather forecast for ${currentLocation.name}`, icon: '📅' },
      { label: 'Historical Trend', query: `How has temperature and rainfall trended over the last 10 years in ${currentLocation.name}?`, icon: '📊' },
      { label: 'Outdoor Plans', query: `Is the weather safe for outdoor events in ${currentLocation.name} this weekend?`, icon: '🎪' },
    ],
    agri: [
      { label: 'Wheat Irrigation', query: `I am a farmer. Should I irrigate my wheat (गेहूं) crop in ${currentLocation.name}?`, icon: '🌾' },
      { label: 'Mustard Spraying', query: `Is today suitable to spray pesticide on mustard (सरसों) in ${currentLocation.name}?`, icon: '🌱' },
      { label: 'Paddy Moisture', query: `Check soil moisture and rainfall forecast for paddy / rice crop in ${currentLocation.name}`, icon: '🌾' },
      { label: 'Potato Frost Caution', query: `Is there any coldwave or frost risk for potato (आलू) crops in ${currentLocation.name}?`, icon: '🥔' },
    ],
    travel: [
      { label: 'Highway Safety', query: `Is it safe to drive on highways around ${currentLocation.name} tomorrow?`, icon: '🚗' },
      { label: 'Waterlogging Risk', query: `Which corridors in ${currentLocation.name} have high flood or waterlogging risk?`, icon: '🌊' },
      { label: 'Commute Window', query: `What is the best hour for road transit between ${currentLocation.name} and neighboring cities?`, icon: '⏱️' },
      { label: 'Fog & Visibility', query: `Check visibility and fog conditions for early morning travel in ${currentLocation.name}`, icon: '🌫️' },
    ],
    disaster: [
      { label: 'IMD / WMO Alerts', query: `Are there any active government severe weather warnings for ${currentLocation.name}?`, icon: '🚨' },
      { label: 'Lightning & Storms', query: `Is there a thunderstorm and lightning hazard in ${currentLocation.name} today?`, icon: '⚡' },
      { label: 'Flash Flood Risk', query: `Assess flash flood probability and drainage strain for ${currentLocation.name}`, icon: '🌊' },
      { label: 'Heat / Cold Wave', query: `Check heat stress or coldwave advisory levels for ${currentLocation.name}`, icon: '🌡️' },
    ],
    activity: [
      { label: 'Morning Running', query: `What is the optimal morning hour for running/jogging in ${currentLocation.name}?`, icon: '🏃' },
      { label: 'Drone Flying', query: `Check wind speed and cloud ceiling for drone flying in ${currentLocation.name}`, icon: '🚁' },
      { label: 'Stargazing Night', query: `Will the sky be clear for stargazing tonight in ${currentLocation.name}?`, icon: '🔭' },
      { label: 'Outdoor Laundry', query: `Is today good for drying clothes outdoors in ${currentLocation.name}?`, icon: '👕' },
    ],
    simulator: [
      { label: 'Rainfall +50% Surge', query: `Simulate scenario: What happens if rainfall increases by 50% in ${currentLocation.name}?`, icon: '🌧️' },
      { label: 'Temperature +4°C Shift', query: `Simulate: If temperature rises by 4°C with high humidity in ${currentLocation.name}, what is the heat stress?`, icon: '🌡️' },
      { label: '3-Hour Cloudburst', query: `Simulate heavy storm lasting 3 continuous hours in ${currentLocation.name} urban corridors`, icon: '⚡' },
      { label: 'Wind Gusts 60 km/h', query: `Simulate 60 km/h wind gusts: check power grid and fallen tree disruption risk in ${currentLocation.name}`, icon: '💨' },
    ],
  };

  const getPlaceholder = () => {
    switch (selectedMode) {
      case 'agri': return `Ask about crop irrigation, sowing, or pesticide timing in ${currentLocation.name}...`;
      case 'travel': return `Ask about highway risk, road fog, or travel safety...`;
      case 'disaster': return `Check severe storm warnings, flash floods, or lightning...`;
      case 'activity': return `Find the best time for sports, running, or outdoor work...`;
      case 'simulator': return `Simulate physical weather shifts (e.g. +50% rain surge)...`;
      default: return `Ask in English, हिन्दी, or Hinglish (e.g. 'Kal baarish hogi kya?')...`;
    }
  };

  return (
    <div className="dark-panel flex h-[620px] sm:h-[660px] flex-col overflow-hidden p-3.5 sm:p-5 justify-between border border-[#1b253b] bg-gradient-to-b from-[#090d16] to-[#070a12] shadow-2xl">
      
      {/* Top Controls & Persona Mode Selector */}
      <div className="border-b border-[#182236] pb-3 space-y-2.5">
        {/* Upper Status Line */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-500/10 border border-indigo-500/30 text-indigo-400">
              <Sparkles className="h-3.5 w-3.5" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <h3 className="text-xs font-bold text-white tracking-wide">WeatherSense AI</h3>
                <span className="text-[9px] bg-emerald-950/80 text-emerald-300 border border-emerald-800/60 px-1.5 py-0.2 rounded-full font-medium flex items-center gap-1">
                  <span className="h-1 w-1 rounded-full bg-emerald-400 animate-pulse"></span> Live Sync
                </span>
              </div>
              <p className="text-[10px] text-slate-400">
                Target: <span className="text-slate-300 font-semibold">{currentLocation.name}, {currentLocation.state || currentLocation.country}</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleClearChat}
              title="Reset Conversation"
              className="p-1.5 rounded-lg bg-[#0e1422] hover:bg-[#182238] border border-[#1b253b] text-slate-400 hover:text-rose-400 transition-colors"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Persona Mode Scrollable Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
          {MODES.map((mode) => {
            const Icon = mode.icon;
            const isActive = selectedMode === mode.id;
            return (
              <button
                key={mode.id}
                onClick={() => setSelectedMode(mode.id)}
                className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium whitespace-nowrap transition-all duration-200 border ${
                  isActive
                    ? 'bg-indigo-600/20 border-indigo-500/60 text-white shadow-sm shadow-indigo-500/10'
                    : 'bg-[#0d121c] border-[#172033] text-slate-400 hover:text-slate-200 hover:bg-[#131a29]'
                }`}
              >
                <Icon className={`h-3 w-3 ${isActive ? mode.color : 'text-slate-400'}`} />
                <span>{mode.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Center Messages / Categorized Welcome Hub */}
      <div className="flex-1 overflow-y-auto py-3 space-y-3.5 pr-1">
        {messages.length === 0 ? (
          <div className="flex h-full flex-col justify-center text-center p-1">
            {/* Header Hero */}
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-600/30 to-cyan-600/30 border border-indigo-500/40 text-cyan-300 shadow-lg shadow-indigo-500/10">
              <Sparkles className="h-6 w-6 animate-pulse" />
            </div>

            <h3 className="text-base sm:text-lg font-extrabold text-white mb-1">
              Ask <span className="shimmer-text">WeatherSense AI</span>
            </h3>
            <p className="text-xs text-slate-400 max-w-sm mx-auto mb-4 leading-relaxed">
              Multi-agent verified intelligence for <strong className="text-slate-200">{currentLocation.name}</strong>. Zero hallucination guaranteed.
            </p>

            {/* Quick Interactive Prompt Cards for Selected Mode */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-left max-w-md mx-auto w-full">
              {MODE_PROMPTS[selectedMode].map((prompt, idx) => (
                <button
                  key={idx}
                  onClick={() => onSendMessage(prompt.query)}
                  className="group relative flex flex-col justify-between p-3 rounded-xl bg-[#0c121e] border border-[#1b253b] hover:border-cyan-500/40 hover:bg-[#121a2c] transition-all duration-200 text-left shadow-sm active:scale-[0.98]"
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-sm">{prompt.icon}</span>
                    <span className="text-[10px] font-bold text-cyan-400 uppercase tracking-wider group-hover:translate-x-0.5 transition-transform flex items-center gap-0.5">
                      {prompt.label} <ChevronRight className="h-2.5 w-2.5" />
                    </span>
                  </div>
                  <p className="text-[11.5px] text-slate-300 group-hover:text-white line-clamp-2 leading-snug">
                    {prompt.query}
                  </p>
                </button>
              ))}
            </div>

            {/* Language indicator pill */}
            <div className="mt-3 flex items-center justify-center gap-2 text-[11px] text-slate-500">
              <span>Supports:</span>
              <span className="text-slate-400 font-medium">English</span> · 
              <span className="text-slate-400 font-medium">हिन्दी (Hindi)</span> · 
              <span className="text-slate-400 font-medium">Hinglish</span>
            </div>
          </div>
        ) : (
          messages.map((msg) => (
            <MessageBubble key={msg.id} message={msg} onSendMessage={onSendMessage} />
          ))
        )}

        {/* Loading Indicator HUD */}
        {isLoading && (
          <div className="flex items-center gap-3 p-3 rounded-2xl bg-[#0d131f] border border-[#1b263b] text-xs text-slate-300 message-enter w-fit shadow-md">
            <div className="flex items-center gap-1">
              <span className="h-2 w-2 rounded-full bg-cyan-400 typing-dot"></span>
              <span className="h-2 w-2 rounded-full bg-indigo-400 typing-dot"></span>
              <span className="h-2 w-2 rounded-full bg-cyan-400 typing-dot"></span>
            </div>
            <span className="text-slate-300 font-medium animate-pulse">
              Dispatching to Meteorological Agents & Verifying Grounding...
            </span>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Bottom Input Area */}
      <div className="pt-2 border-t border-[#182236] space-y-2">
        {/* Quick Suggestion Chips Ribbon above input */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar text-xs">
          <span className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider shrink-0 flex items-center gap-1">
            ⚡ Quick:
          </span>
          {MODE_PROMPTS[selectedMode].slice(0, 3).map((chip, cIdx) => (
            <button
              key={cIdx}
              onClick={() => onSendMessage(chip.query)}
              disabled={isLoading}
              className="px-2 py-0.5 rounded-full bg-[#0c121e] hover:bg-[#162136] border border-[#1a253a] hover:border-cyan-500/40 text-[11px] text-slate-300 hover:text-cyan-300 whitespace-nowrap transition-colors flex items-center gap-1 shadow-sm"
            >
              <span>{chip.icon}</span>
              <span>{chip.label}</span>
            </button>
          ))}
        </div>

        {/* Form Input Bar */}
        <form
          onSubmit={handleSubmit}
          className="relative flex items-center rounded-2xl bg-[#0a0f1a] border border-[#1e2942] focus-within:border-cyan-500/60 px-3.5 py-2.5 transition-all shadow-inner"
        >
          <input
            ref={inputRef}
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder={getPlaceholder()}
            disabled={isLoading}
            className="w-full bg-transparent text-xs sm:text-sm text-slate-100 placeholder:text-slate-500 outline-none pr-20"
          />

          <div className="absolute right-2.5 flex items-center gap-1">
            {/* Voice Microphone Input */}
            <VoiceInput
              onTranscript={handleVoiceTranscript}
              language={language}
              disabled={isLoading}
            />

            {/* Send Button */}
            <button
              type="submit"
              disabled={!inputText.trim() || isLoading}
              title="Send Message (Enter)"
              className={`p-2 rounded-xl transition-all duration-200 flex items-center justify-center ${
                inputText.trim() && !isLoading
                  ? 'bg-gradient-to-r from-cyan-500 to-indigo-600 text-white shadow-md shadow-indigo-600/30 hover:scale-105 active:scale-95'
                  : 'text-slate-600 bg-slate-900/40 cursor-not-allowed'
              }`}
            >
              <Send className="h-3.5 w-3.5" />
            </button>
          </div>
        </form>
      </div>

    </div>
  );
};
