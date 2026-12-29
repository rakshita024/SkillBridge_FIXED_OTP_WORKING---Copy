import React from 'react';
import { Mic, Volume2, Loader2 } from 'lucide-react';
import { useVoiceAssistant } from '../../context/VoiceAssistantContext';
import { TwoWayVoiceModal } from './TwoWayVoiceModal';

export const FloatingVoiceButton = () => {
  const { isOpen, openVoice, closeVoice, assistantStatus, initialQuery } = useVoiceAssistant();

  const isListening = assistantStatus === 'listening';
  const isSpeaking = assistantStatus === 'speaking';
  const isProcessing = assistantStatus === 'processing';

  return (
    <>
      <button
        type="button"
        onClick={() => openVoice('')}
        aria-label="Open AI Voice Assistant"
        title="SkillBridge Multilingual AI Voice Assistant"
        className={`fixed bottom-20 right-4 md:bottom-6 md:right-6 z-40 w-14 h-14 rounded-full text-white shadow-xl border-2 border-white/80 flex items-center justify-center transition-all hover:scale-105 active:scale-95 focus:outline-none focus:ring-4 focus:ring-blue-300 ${
          isListening
            ? 'bg-red-600 animate-pulse'
            : 'bg-gradient-to-tr from-[#1E3A8A] via-[#1D4ED8] to-[#0EA5E9] hover:from-[#1D4ED8] hover:to-[#0EA5E9]'
        }`}
      >
        {isProcessing ? (
          <Loader2 className="w-6 h-6 animate-spin" />
        ) : isSpeaking ? (
          <Volume2 className="w-6 h-6" />
        ) : (
          <Mic className="w-6 h-6" />
        )}
        <span
          className={`absolute -top-0.5 -right-0.5 w-3.5 h-3.5 rounded-full border-2 border-white ${
            isListening
              ? 'bg-red-400 animate-ping'
              : isSpeaking
              ? 'bg-emerald-400'
              : 'bg-sky-300'
          }`}
        />
      </button>

      <TwoWayVoiceModal
        isOpen={isOpen}
        onClose={closeVoice}
        initialQuery={initialQuery}
      />
    </>
  );
};
