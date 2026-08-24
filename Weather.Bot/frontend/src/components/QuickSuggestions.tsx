import React from 'react';
import { Sparkles } from 'lucide-react';

interface QuickSuggestionsProps {
  onSelectSuggestion: (query: string) => void;
  currentLocationName: string;
}

export const QuickSuggestions: React.FC<QuickSuggestionsProps> = ({
  onSelectSuggestion,
  currentLocationName,
}) => {
  const SAMPLE_QUERIES = [
    `What is the weather in ${currentLocationName} right now?`,
    'Will it rain tomorrow?',
    `Kal ${currentLocationName} mein baarish hogi?`,
    `कल ${currentLocationName} में बारिश होगी?`,
    'Will it rain in Mumbai tomorrow and should I plan an outdoor event?',
    'Are there any severe weather alerts for my location?',
    'Compare the temperature in Delhi and Mumbai today.',
    `Has rainfall changed in the last 10 years in ${currentLocationName}?`,
    'I am a farmer. Should I irrigate my wheat crop if heavy rain is expected tomorrow?',
    'Tell me a joke.'
  ];

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-400">
        <Sparkles className="h-3.5 w-3.5 text-amber-400" />
        <span>Try SIH Demo Queries:</span>
      </div>
      <div className="flex flex-wrap gap-1.5">
        {SAMPLE_QUERIES.map((q, idx) => (
          <button
            key={idx}
            onClick={() => onSelectSuggestion(q)}
            className="rounded-lg border border-slate-800 bg-slate-900/60 px-2.5 py-1 text-left text-xs text-slate-300 transition-all hover:border-cyan-500/40 hover:bg-slate-800 hover:text-cyan-300"
          >
            {q}
          </button>
        ))}
      </div>
    </div>
  );
};
