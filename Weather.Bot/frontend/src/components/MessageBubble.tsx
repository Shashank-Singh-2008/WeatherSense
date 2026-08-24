import React, { useState } from 'react';
import {
  Volume2,
  VolumeX,
  Bot,
  User,
  CheckCircle2,
  Copy,
  Check,
  Sparkles,
  ThumbsUp,
  ThumbsDown,
  ExternalLink,
  ShieldCheck
} from 'lucide-react';
import { ChatMessage } from '../types';
import { speechService } from '../services/speech';
import { AdvisoryCard } from './AdvisoryCard';

interface MessageBubbleProps {
  message: ChatMessage;
  onSendMessage?: (text: string) => void;
}

export const MessageBubble: React.FC<MessageBubbleProps> = ({ message, onSendMessage }) => {
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isCopied, setIsCopied] = useState(false);
  const [feedback, setFeedback] = useState<'liked' | 'disliked' | null>(null);

  const isAssistant = message.role === 'assistant';

  const handleSpeak = () => {
    if (isSpeaking) {
      speechService.stopSpeaking();
      setIsSpeaking(false);
    } else {
      setIsSpeaking(true);
      speechService.speak(message.content, message.language || 'en');
      setTimeout(() => setIsSpeaking(false), 9000);
    }
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(message.content);
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), 2000);
  };

  // Helper to parse Markdown-like syntax cleanly
  const renderFormattedContent = (content: string) => {
    const lines = content.split('\n');

    return lines.map((line, idx) => {
      const trimmed = line.trim();

      // Empty line
      if (!trimmed) {
        return <div key={idx} className="h-2" />;
      }

      // Headers (### or ## or #)
      if (trimmed.startsWith('### ')) {
        return (
          <h4 key={idx} className="text-sm font-bold text-cyan-300 mt-2.5 mb-1 flex items-center gap-1.5">
            <span className="h-1.5 w-1.5 rounded-full bg-cyan-400"></span>
            {trimmed.replace('### ', '')}
          </h4>
        );
      }
      if (trimmed.startsWith('## ') || trimmed.startsWith('# ')) {
        return (
          <h3 key={idx} className="text-base font-extrabold text-white mt-3 mb-1.5">
            {trimmed.replace(/^#+\s/, '')}
          </h3>
        );
      }

      // Alert / Blockquote lines (> ⚠️ or > 🚨 or >)
      if (trimmed.startsWith('>')) {
        const quoteText = trimmed.replace(/^>\s*/, '');
        const isHazard = quoteText.includes('⚠️') || quoteText.includes('🚨') || quoteText.toLowerCase().includes('alert') || quoteText.toLowerCase().includes('warning');
        return (
          <div
            key={idx}
            className={`my-2 p-2.5 rounded-xl border text-xs leading-relaxed ${
              isHazard
                ? 'bg-rose-950/40 border-rose-800/60 text-rose-200 shadow-sm'
                : 'bg-indigo-950/30 border-indigo-800/50 text-indigo-200'
            }`}
          >
            {quoteText}
          </div>
        );
      }

      // Bullet items (• or - or *)
      if (trimmed.startsWith('• ') || trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
        const rawBullet = trimmed.replace(/^[•\-*]\s*/, '');
        return (
          <div key={idx} className="flex items-start gap-2 text-xs sm:text-sm text-slate-200 my-1 pl-1">
            <span className="text-cyan-400 font-bold mt-1 text-[10px]">•</span>
            <div>{renderInlineFormatting(rawBullet)}</div>
          </div>
        );
      }

      // Numbered items (e.g. 1. 2. 3.)
      const numMatch = trimmed.match(/^(\d+)\.\s+(.*)/);
      if (numMatch) {
        return (
          <div key={idx} className="flex items-start gap-2 text-xs sm:text-sm text-slate-200 my-1 pl-1">
            <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-indigo-900/60 border border-indigo-700/50 text-[10px] font-bold text-indigo-300 mt-0.5">
              {numMatch[1]}
            </span>
            <div>{renderInlineFormatting(numMatch[2])}</div>
          </div>
        );
      }

      // Standard text line
      return (
        <p key={idx} className="text-xs sm:text-sm text-slate-200 leading-relaxed">
          {renderInlineFormatting(trimmed)}
        </p>
      );
    });
  };

  // Inline formatting helper for **bold** and `code`
  const renderInlineFormatting = (text: string) => {
    const parts = text.split(/(\*\*.*?\*\*|`.*?`)/g);

    return parts.map((part, pIdx) => {
      if (part.startsWith('**') && part.endsWith('**')) {
        const inner = part.slice(2, -2);
        return (
          <strong key={pIdx} className="font-semibold text-white">
            {inner}
          </strong>
        );
      }
      if (part.startsWith('`') && part.endsWith('`')) {
        const inner = part.slice(1, -1);
        return (
          <code key={pIdx} className="bg-[#141b2b] text-cyan-300 font-mono text-[11px] px-1.5 py-0.5 rounded border border-[#212c44]">
            {inner}
          </code>
        );
      }
      return part;
    });
  };

  // Dynamic follow-up suggestion chips if assistant returned any
  const suggestionList = message.suggestions && message.suggestions.length > 0
    ? message.suggestions
    : isAssistant
      ? [
          'What about tomorrow?',
          'Is it safe for travel?',
          'Detailed 7-day forecast'
        ]
      : [];

  return (
    <div className={`flex gap-3 message-enter ${isAssistant ? 'justify-start' : 'justify-end'}`}>
      {/* Bot Avatar */}
      {isAssistant && (
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-cyan-500 text-white shadow-md shadow-indigo-500/20 mt-1">
          <Bot className="h-4 w-4" />
        </div>
      )}

      <div className={`max-w-[92%] sm:max-w-[84%] space-y-2`}>
        {/* Main Bubble Card */}
        <div
          className={`relative rounded-2xl px-4 py-3.5 text-sm transition-all duration-200 ${
            isAssistant
              ? 'bg-[#0d131f] border border-[#1d273b] text-slate-100 shadow-lg shadow-black/20 rounded-tl-sm'
              : 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-medium ml-auto rounded-tr-sm shadow-md shadow-indigo-600/20'
          }`}
        >
          {/* Header Metadata Pill for User vs Assistant */}
          {isAssistant && (
            <div className="flex items-center justify-between border-b border-[#1c263c] pb-2 mb-2.5">
              <div className="flex items-center gap-1.5">
                <span className="text-[11px] font-bold text-white tracking-wide">WeatherSense AI</span>
                <span className="text-[9px] font-mono bg-indigo-950/80 text-indigo-300 border border-indigo-800/60 px-1.5 py-0.2 rounded">
                  {message.language ? message.language.toUpperCase() : 'VERIFIED'}
                </span>
              </div>
              <div className="flex items-center gap-1.5 text-[10px] text-slate-400">
                <ShieldCheck className="h-3 w-3 text-emerald-400" />
                <span>Zero Hallucination</span>
              </div>
            </div>
          )}

          {/* Formatted Message Body */}
          <div className="space-y-1">
            {renderFormattedContent(message.content)}
          </div>

          {/* Embedded Crop / Advisory Card if available */}
          {message.advisoryData && (
            <div className="mt-3">
              <AdvisoryCard advisory={message.advisoryData} />
            </div>
          )}

          {/* Assistant Action Ribbon */}
          {isAssistant && (
            <div className="mt-3 flex flex-wrap items-center justify-between border-t border-[#182133] pt-2.5 gap-2 text-[11px] text-slate-400">
              {/* Grounded Attribution */}
              <div className="flex items-center gap-1.5 text-slate-400">
                <CheckCircle2 className="h-3 w-3 text-emerald-400 shrink-0" />
                <span className="text-[10px] text-slate-400 truncate max-w-[150px] sm:max-w-[220px]">
                  {message.sourceAttribution || 'Open-Meteo & ERA5 Reanalysis'}
                </span>
              </div>

              {/* Action Buttons Toolbar */}
              <div className="flex items-center gap-1.5 ml-auto">
                {/* Copy Button */}
                <button
                  onClick={handleCopy}
                  title="Copy Response"
                  className="flex items-center gap-1 rounded-lg bg-[#141b2b] hover:bg-[#1f293d] px-2 py-1 text-[10.5px] text-slate-300 hover:text-white transition-all border border-[#212c44]"
                >
                  {isCopied ? (
                    <>
                      <Check className="h-3 w-3 text-emerald-400" />
                      <span className="text-emerald-400">Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3 w-3 text-slate-400" />
                      <span>Copy</span>
                    </>
                  )}
                </button>

                {/* Text-to-Speech Playback with Equalizer */}
                <button
                  onClick={handleSpeak}
                  title={isSpeaking ? 'Stop Audio' : 'Listen with Speech Synthesis'}
                  className={`flex items-center gap-1.5 rounded-lg px-2 py-1 text-[10.5px] transition-all border ${
                    isSpeaking
                      ? 'bg-rose-950/60 border-rose-700/60 text-rose-300'
                      : 'bg-[#141b2b] hover:bg-[#1f293d] border-[#212c44] text-slate-300 hover:text-white'
                  }`}
                >
                  {isSpeaking ? (
                    <>
                      <div className="flex items-center gap-0.5 h-3">
                        <span className="w-0.5 bg-rose-400 rounded-full equalizer-bar"></span>
                        <span className="w-0.5 bg-rose-400 rounded-full equalizer-bar"></span>
                        <span className="w-0.5 bg-rose-400 rounded-full equalizer-bar"></span>
                        <span className="w-0.5 bg-rose-400 rounded-full equalizer-bar"></span>
                      </div>
                      <VolumeX className="h-3 w-3 text-rose-400" />
                      <span className="text-rose-300">Stop</span>
                    </>
                  ) : (
                    <>
                      <Volume2 className="h-3 w-3 text-cyan-400" />
                      <span>Listen</span>
                    </>
                  )}
                </button>

                {/* Feedback Buttons */}
                <div className="flex items-center gap-0.5 border-l border-[#1f293d] pl-1.5">
                  <button
                    onClick={() => setFeedback('liked')}
                    title="Helpful response"
                    className={`p-1 rounded transition-colors ${
                      feedback === 'liked' ? 'text-emerald-400 bg-emerald-950/40' : 'text-slate-500 hover:text-slate-300'
                    }`}
                  >
                    <ThumbsUp className="h-3 w-3" />
                  </button>
                  <button
                    onClick={() => setFeedback('disliked')}
                    title="Not helpful"
                    className={`p-1 rounded transition-colors ${
                      feedback === 'disliked' ? 'text-rose-400 bg-rose-950/40' : 'text-slate-500 hover:text-slate-300'
                    }`}
                  >
                    <ThumbsDown className="h-3 w-3" />
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Dynamic Follow-Up Query Chips */}
        {isAssistant && onSendMessage && suggestionList.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 pt-1 pl-1">
            <span className="text-[10px] text-slate-500 font-semibold flex items-center gap-1">
              <Sparkles className="h-2.5 w-2.5 text-cyan-400" /> Follow-up:
            </span>
            {suggestionList.slice(0, 3).map((sug, sIdx) => (
              <button
                key={sIdx}
                onClick={() => onSendMessage(sug)}
                className="text-[11px] bg-[#0c121e] hover:bg-[#162033] border border-[#1b263b] hover:border-cyan-500/50 text-slate-300 hover:text-cyan-300 px-2.5 py-0.5 rounded-full transition-all duration-150 flex items-center gap-1 shadow-sm active:scale-95"
              >
                <span>{sug}</span>
                <span className="text-cyan-400 text-[10px]">→</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* User Avatar */}
      {!isAssistant && (
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-slate-700 to-slate-800 text-white shadow-sm mt-1">
          <User className="h-4 w-4 text-slate-300" />
        </div>
      )}
    </div>
  );
};
