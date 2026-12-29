import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { useVoiceAssistant } from '../context/VoiceAssistantContext';
import { useNavigate, Link } from 'react-router-dom';
import { Search, Briefcase, Award, User, ShieldCheck, MessageSquare, Bell, Mic, HelpCircle, Sparkles, Volume2, ArrowRight } from 'lucide-react';

export const EasyWorkerDashboard = () => {
  const { user, toggleMode, mode } = useAuth();
  const { lang, changeLanguage, t } = useLanguage();
  const navigate = useNavigate();

  const { openVoice } = useVoiceAssistant();

  // Helper for text-to-speech read-aloud instruction
  const speakTile = (textEn, textHi, textKn) => {
    if (!('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const textToSpeak = lang === 'kn' ? textKn : lang === 'hi' ? textHi : textEn;
    const utterance = new SpeechSynthesisUtterance(textToSpeak);
    utterance.lang = lang === 'kn' ? 'kn-IN' : lang === 'hi' ? 'hi-IN' : 'en-IN';
    utterance.rate = 0.9;
    window.speechSynthesis.speak(utterance);
  };

  const openVoiceWithQuery = (query) => {
    openVoice(query);
  };

  // 9 Tiles Configuration
  const tiles = [
    {
      id: 'find_work',
      titleEn: '1. FIND WORK',
      titleHi: '1. काम ढूंढो',
      titleKn: '1. ಕೆಲಸ ಹುಡುಕಿ',
      subEn: 'Look for jobs near your location',
      subHi: 'अपने पास की नौकरियां देखें',
      subKn: 'ನಿಮ್ಮ ಹತ್ತಿರದ ಕೆಲಸಗಳನ್ನು ನೋಡಿ',
      icon: Search,
      bg: 'bg-gradient-to-br from-blue-600 to-indigo-700 text-white shadow-blue-500/20',
      action: () => navigate('/jobs')
    },
    {
      id: 'my_work',
      titleEn: '2. MY WORK / APPLICATIONS',
      titleHi: '2. मेरे आवेदन',
      titleKn: '2. ನನ್ನ ಅರ್ಜಿಗಳು',
      subEn: 'Check jobs you applied for',
      subHi: 'अपनी भेजी गई नौकरियां देखें',
      subKn: 'ನೀವು ಸಲ್ಲಿಸಿದ ಅರ್ಜಿಗಳ ವಿವರ',
      icon: Briefcase,
      bg: 'bg-gradient-to-br from-emerald-600 to-teal-700 text-white shadow-emerald-500/20',
      action: () => navigate('/applications')
    },
    {
      id: 'my_skills',
      titleEn: '3. MY SKILLS',
      titleHi: '3. मेरे कौशल',
      titleKn: '3. ನನ್ನ ಕೌಶಲ್ಯಗಳು',
      subEn: 'View & add trade skills',
      subHi: 'अपने काम के कौशल जोड़ें',
      subKn: 'ನಿಮ್ಮ ವೃತ್ತಿ ಕೌಶಲ್ಯಗಳನ್ನು ಸೇರಿಸಿ',
      icon: Award,
      bg: 'bg-gradient-to-br from-purple-600 to-violet-700 text-white shadow-purple-500/20',
      action: () => navigate('/profile?tab=skills')
    },
    {
      id: 'my_profile',
      titleEn: '4. MY PROFILE',
      titleHi: '4. मेरा प्रोफाइल',
      titleKn: '4. ನನ್ನ ಪ್ರೊಫೈಲ್',
      subEn: 'Your photo, phone & address',
      subHi: 'आपकी फोटो और जानकारी',
      subKn: 'ನಿಮ್ಮ ಫೋಟೋ ಮತ್ತು ವಿವರಗಳು',
      icon: User,
      bg: 'bg-gradient-to-br from-sky-600 to-cyan-700 text-white shadow-sky-500/20',
      action: () => navigate('/profile')
    },
    {
      id: 'my_credibility',
      titleEn: '5. MY CREDIBILITY',
      titleHi: '5. मेरी साख (पासपोर्ट)',
      titleKn: '5. ನನ್ನ ವಿಶ್ವಾಸಾರ್ಹತೆ',
      subEn: 'Skill Passport & Trust badges',
      subHi: 'आपकी रेटिंग और पासपोर्ट प्रमाण',
      subKn: 'ವಿಶ್ವಾಸಾರ್ಹತೆ ಸ್ಕೋರ್ ಹಾಗೂ ಬ್ಯಾಡ್ಜ್‌ಗಳು',
      icon: ShieldCheck,
      bg: 'bg-gradient-to-br from-amber-600 to-orange-700 text-white shadow-amber-500/20',
      action: () => navigate('/profile?tab=passport')
    },
    {
      id: 'messages',
      titleEn: '6. MESSAGES',
      titleHi: '6. संदेश',
      titleKn: '6. ಸಂದೇಶಗಳು',
      subEn: 'Chat with job givers',
      subHi: 'मालिकों से बात करें',
      subKn: 'ಕೆಲಸ ಕೊಡುವವರೊಂದಿಗೆ ಮಾತನಾಡಿ',
      icon: MessageSquare,
      bg: 'bg-gradient-to-br from-teal-600 to-emerald-800 text-white shadow-teal-500/20',
      action: () => navigate('/messages')
    },
    {
      id: 'notifications',
      titleEn: '7. NOTIFICATIONS',
      titleHi: '7. सूचनाएं',
      titleKn: '7. ಸೂಚನೆಗಳು',
      subEn: 'Updates on your applications',
      subHi: 'काम के नए मैसेज पढ़ें',
      subKn: 'ಹೊಸ ಸುದ್ದಿ ಮತ್ತು ನವೀಕರಣಗಳು',
      icon: Bell,
      bg: 'bg-gradient-to-br from-indigo-600 to-blue-800 text-white shadow-indigo-500/20',
      action: () => openVoiceWithQuery('Read my notifications')
    },
    {
      id: 'voice_assistant',
      titleEn: '8. VOICE ASSISTANT',
      titleHi: '8. आवाज सहायक',
      titleKn: '8. ಧ್ವನಿ ಸಹಾಯಕ',
      subEn: 'Speak in Kannada, Hindi, or English',
      subHi: 'बोलकर काम ढूंढो और प्रोफाइल बनाओ',
      subKn: 'ಮಾತನಾಡಿ ಕೆಲಸ ಹುಡುಕಿ',
      icon: Mic,
      bg: 'bg-gradient-to-br from-rose-600 to-pink-700 text-white shadow-rose-500/20',
      action: () => openVoiceWithQuery('')
    },
    {
      id: 'help',
      titleEn: '9. HELP',
      titleHi: '9. सहायता',
      titleKn: '9. ಸಹಾಯ',
      subEn: 'Ask AI assistant for support',
      subHi: 'मदद लें या सवाल पूछें',
      subKn: 'ನೆರವು ಅಥವಾ ಪ್ರಶ್ನೆ ಕೇಳಿ',
      icon: HelpCircle,
      bg: 'bg-gradient-to-br from-slate-700 to-slate-900 text-white shadow-slate-500/20',
      action: () => navigate('/chatbot')
    }
  ];

  return (
    <div className="min-h-screen bg-slate-100 pb-24">
      
      {/* Top Banner with Large Language & Mode Toggle */}
      <div className="bg-gradient-to-r from-blue-900 via-indigo-900 to-slate-900 text-white p-4 sm:p-6 shadow-md">
        <div className="max-w-5xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="bg-amber-400 text-slate-950 font-bold text-xs px-2.5 py-0.5 rounded-full uppercase tracking-wider font-mono">
                Easy Worker Mode
              </span>
              <span className="text-xs text-blue-200">Simplified Dashboard</span>
            </div>
            <h1 className="font-heading font-extrabold text-2xl sm:text-3xl text-white mt-1">
              {lang === 'kn' ? `ನಮಸ್ಕಾರ, ${user?.name?.split(' ')[0] || 'ಗೆಳೆಯ'}!` : lang === 'hi' ? `नमस्ते, ${user?.name?.split(' ')[0] || 'साथी'}!` : `Welcome, ${user?.name?.split(' ')[0] || 'Worker'}!`}
            </h1>
            <p className="text-sm text-blue-100 font-medium">
              {lang === 'kn' ? 'ಸುಲಭವಾಗಿ ಕೆಲಸ ಹುಡುಕಿ ಮತ್ತು ಅರ್ಜಿಯನ್ನು ಸಲ್ಲಿಸಿ' : lang === 'hi' ? 'आसानी से काम ढूंढें और अपनी साख बढ़ाएं' : 'Find work easily & manage your profile with large buttons or voice.'}
            </p>
          </div>

          {/* Controls: Mode Toggle & Language Toggle */}
          <div className="flex flex-wrap items-center gap-2">
            
            {/* Language Selection Buttons */}
            <div className="bg-white/10 p-1 rounded-2xl border border-white/20 flex gap-1">
              <button
                onClick={() => changeLanguage('en')}
                className={`px-3 py-1.5 rounded-xl font-bold text-xs ${lang === 'en' ? 'bg-amber-400 text-slate-950 shadow-sm' : 'text-white hover:bg-white/10'}`}
              >
                EN
              </button>
              <button
                onClick={() => changeLanguage('hi')}
                className={`px-3 py-1.5 rounded-xl font-bold text-xs ${lang === 'hi' ? 'bg-amber-400 text-slate-950 shadow-sm' : 'text-white hover:bg-white/10'}`}
              >
                हिंदी
              </button>
              <button
                onClick={() => changeLanguage('kn')}
                className={`px-3 py-1.5 rounded-xl font-bold text-xs ${lang === 'kn' ? 'bg-amber-400 text-slate-950 shadow-sm' : 'text-white hover:bg-white/10'}`}
              >
                ಕನ್ನಡ
              </button>
            </div>

            {/* Switch to Normal Mode */}
            <button
              onClick={() => toggleMode('informal')}
              className="bg-white text-blue-900 font-extrabold text-xs px-3.5 py-2 rounded-2xl hover:bg-amber-400 hover:text-slate-950 transition-colors shadow-sm flex items-center gap-1.5"
            >
              <span>Normal Mode</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Voice Assistant Banner Bar */}
      <div className="max-w-5xl mx-auto px-4 mt-4">
        <div
          onClick={() => openVoiceWithQuery('')}
          className="bg-gradient-to-r from-amber-500 via-orange-500 to-amber-600 text-white rounded-3xl p-4 sm:p-5 shadow-lg cursor-pointer hover:scale-[1.01] transition-all border border-amber-300 flex items-center justify-between gap-4"
        >
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-white text-amber-600 flex items-center justify-center shadow-inner shrink-0">
              <Mic className="w-7 h-7 animate-bounce" />
            </div>
            <div>
              <h3 className="font-heading font-extrabold text-base sm:text-lg text-white flex items-center gap-2">
                {lang === 'kn' ? 'ಧ್ವನಿ ಸಹಾಯದಿಂದ ಕೆಲಸ ಹುಡುಕಿ' : lang === 'hi' ? 'बोलकर काम ढूंढें (आवाज सहायक)' : 'Voice Assistant • Speak to Find Work'}
                <Sparkles className="w-5 h-5 text-amber-200" />
              </h3>
              <p className="text-xs text-amber-100 font-medium">
                {lang === 'kn' ? 'ಕನ್ನಡ, ಹಿಂದಿ ಮತ್ತು ಇಂಗ್ಲಿಷ್‌ನಲ್ಲಿ ಮಾತನಾಡಿ' : lang === 'hi' ? 'हिंदी, कन्नड़ या इंग्लिश में बोलें' : 'Speak naturally in Kannada, Hindi, or English to search & apply for jobs'}
              </p>
            </div>
          </div>

          <span className="hidden sm:inline-block bg-white text-slate-950 font-bold text-xs px-4 py-2.5 rounded-2xl shadow-sm">
            Start Voice
          </span>
        </div>
      </div>

      {/* 9 Large Tile Buttons Grid */}
      <div className="max-w-5xl mx-auto px-4 mt-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-2 gap-4">
          {tiles.map((tile, idx) => {
            const Icon = tile.icon;
            const title = lang === 'kn' ? tile.titleKn : lang === 'hi' ? tile.titleHi : tile.titleEn;
            const sub = lang === 'kn' ? tile.subKn : lang === 'hi' ? tile.subHi : tile.subEn;

            return (
              <div
                key={tile.id}
                className={`${tile.bg} ${idx === tiles.length - 1 && tiles.length % 2 === 1 ? 'sm:col-span-2' : ''} rounded-3xl p-5 sm:p-6 shadow-md transition-all hover:scale-[1.02] flex flex-col justify-between min-h-[140px] relative group overflow-hidden`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-2xl bg-white/20 backdrop-blur-md border border-white/30 flex items-center justify-center shrink-0">
                      <Icon className="w-7 h-7 text-white" />
                    </div>
                    <div>
                      <h2 className="font-heading font-extrabold text-lg sm:text-xl text-white tracking-tight leading-tight">
                        {title}
                      </h2>
                      <p className="text-xs text-white/90 font-medium mt-1">
                        {sub}
                      </p>
                    </div>
                  </div>

                  {/* Read Aloud Button on Tile */}
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      speakTile(tile.titleEn + '. ' + tile.subEn, tile.titleHi + '. ' + tile.subHi, tile.titleKn + '. ' + tile.subKn);
                    }}
                    className="w-9 h-9 rounded-xl bg-white/10 hover:bg-white/30 border border-white/20 flex items-center justify-center text-white shrink-0 transition-all"
                    title="Read Aloud"
                  >
                    <Volume2 className="w-4.5 h-4.5" />
                  </button>
                </div>

                <div className="mt-4 pt-3 border-t border-white/20 flex items-center justify-between">
                  <span className="text-xs font-bold text-white/80 group-hover:text-white flex items-center gap-1">
                    Tap to open
                  </span>
                  <button
                    onClick={tile.action}
                    className="bg-white text-slate-950 font-bold text-xs px-4 py-2 rounded-xl shadow-sm hover:bg-amber-300 transition-colors"
                  >
                    OPEN <ArrowRight className="w-3.5 h-3.5 inline ml-1" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

    </div>
  );
};
