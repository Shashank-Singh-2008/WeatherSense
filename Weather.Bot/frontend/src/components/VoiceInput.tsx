import React, { useState } from 'react';
import { Mic, MicOff, Radio } from 'lucide-react';
import { speechService } from '../services/speech';

interface VoiceInputProps {
  onTranscript: (text: string) => void;
  language: string;
  disabled?: boolean;
}

export const VoiceInput: React.FC<VoiceInputProps> = ({
  onTranscript,
  language,
  disabled,
}) => {
  const [isListening, setIsListening] = useState(false);
  const isSupported = speechService.isSupported();

  const toggleListening = () => {
    if (isListening) {
      speechService.stopListening();
      setIsListening(false);
    } else {
      const speechLang = language === 'hi' || language === 'hinglish' ? 'hi-IN' : 'en-IN';
      setIsListening(true);

      speechService.startListening(
        speechLang,
        (text, isFinal) => {
          onTranscript(text);
          if (isFinal) {
            setIsListening(false);
          }
        },
        (err) => {
          console.error('Speech error:', err);
          setIsListening(false);
        },
        () => {
          setIsListening(false);
        }
      );
    }
  };

  if (!isSupported) return null;

  return (
    <div className="relative flex items-center">
      {isListening && (
        <span className="absolute -left-20 text-[10px] font-semibold text-rose-400 animate-pulse bg-rose-950/70 border border-rose-800/60 px-2 py-0.5 rounded-full pointer-events-none whitespace-nowrap shadow-sm">
          ● Listening...
        </span>
      )}
      <button
        type="button"
        id="voice-mic-btn"
        onClick={toggleListening}
        disabled={disabled}
        title={isListening ? 'Listening (Click to Stop)...' : `Voice Input (${language.toUpperCase()})`}
        className={`p-2 rounded-xl transition-all duration-200 flex items-center justify-center relative ${
          isListening
            ? 'text-white bg-rose-600 voice-listening-ring shadow-lg shadow-rose-600/30'
            : 'text-slate-400 hover:text-cyan-300 hover:bg-slate-800/60 active:scale-95'
        }`}
      >
        {isListening ? (
          <MicOff className="h-4 w-4 animate-bounce" />
        ) : (
          <Mic className="h-4 w-4" />
        )}
      </button>
    </div>
  );
};
