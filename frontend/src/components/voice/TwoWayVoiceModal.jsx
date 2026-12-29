import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { useSocket } from '../../context/SocketContext';
import { useVoiceAssistant } from '../../context/VoiceAssistantContext';
import { useNavigate } from 'react-router-dom';
import {
  Mic, MicOff, Volume2, VolumeX, Sparkles, CheckCircle, AlertTriangle,
  Briefcase, MapPin, ArrowRight, X, RefreshCw, Bot, Send, RotateCcw,
  ShieldCheck, GraduationCap, Bell
} from 'lucide-react';

function getLangBadgeText(detectedLang, languageLabel) {
  if (detectedLang === 'kn') return 'KN ಕನ್ನಡ';
  if (detectedLang === 'kanglish') return 'KN+EN Kanglish';
  if (detectedLang === 'hi') return 'HI हिंदी';
  if (detectedLang === 'hinglish') return 'HI+EN Hinglish';
  return languageLabel || 'EN English';
}

function getStatusBadge(status) {
  switch (status) {
    case 'listening':
      return { text: 'Listening...', className: 'bg-red-100 text-red-700 border-red-200' };
    case 'processing':
      return { text: 'Processing...', className: 'bg-blue-100 text-blue-700 border-blue-200' };
    case 'speaking':
      return { text: 'Speaking...', className: 'bg-emerald-100 text-emerald-700 border-emerald-200' };
    case 'awaiting_confirmation':
      return { text: 'Waiting for Confirmation', className: 'bg-amber-50 text-amber-800 border-amber-300' };
    case 'completed':
      return { text: 'Task Completed', className: 'bg-emerald-50 text-emerald-700 border-emerald-200' };
    case 'error':
      return { text: 'Error', className: 'bg-red-50 text-red-700 border-red-200' };
    default:
      return { text: 'Ready', className: 'bg-slate-100 text-slate-600 border-slate-200' };
  }
}

export const TwoWayVoiceModal = ({ isOpen, onClose, initialQuery = '' }) => {
  const { API_BASE, token, refreshProfile, toggleMode, logout } = useAuth();
  const { lang } = useLanguage();
  const { socket } = useSocket();
  const navigate = useNavigate();

  const {
    clearInitialQuery,
    messages, setMessages,
    conversationContext, setConversationContext,
    pendingAction, setPendingAction,
    detectedLang, setDetectedLang,
    languageLabel, setLanguageLabel,
    jobs, setJobs,
    notifications, setNotifications,
    lessons, setLessons,
    trustScoreDetails, setTrustScoreDetails,
    assistantStatus, setAssistantStatus,
    aiMode,
    resetConversation
  } = useVoiceAssistant();

  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [speechSupported, setSpeechSupported] = useState(true);

  const recognitionRef = useRef(null);
  const transcriptRef = useRef('');
  const shouldAutoSendRef = useRef(false);
  const chatBottomRef = useRef(null);
  const handleVoiceCommandRef = useRef(null);
  const pendingActionRef = useRef(pendingAction);
  const conversationContextRef = useRef(conversationContext);
  const tokenRef = useRef(token);

  useEffect(() => {
    transcriptRef.current = transcript;
  }, [transcript]);

  useEffect(() => {
    pendingActionRef.current = pendingAction;
  }, [pendingAction]);

  useEffect(() => {
    conversationContextRef.current = conversationContext;
  }, [conversationContext]);

  useEffect(() => {
    tokenRef.current = token;
  }, [token]);

  useEffect(() => {
    if (isOpen && initialQuery) {
      const q = initialQuery;
      clearInitialQuery();
      if (handleVoiceCommandRef.current) {
        handleVoiceCommandRef.current(q);
      }
    }
  }, [isOpen, initialQuery]);

  useEffect(() => {
    if (chatBottomRef.current) {
      chatBottomRef.current.scrollTop = chatBottomRef.current.scrollHeight;
    }
  }, [messages, loading, jobs, notifications, lessons, trustScoreDetails]);

  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setSpeechSupported(false);
      return;
    }
    setSpeechSupported(true);

    const recognition = new SpeechRecognition();
    recognition.continuous = false;
    recognition.interimResults = true;
    // Use selected UI language as STT hint; backend auto-detects EN / KN / HI / Kanglish / Hinglish from actual text
    recognition.lang = lang === 'hi' ? 'hi-IN' : lang === 'kn' ? 'kn-IN' : 'en-IN';

    recognition.onstart = () => {
      setIsListening(true);
      setAssistantStatus('listening');
      setErrorMsg('');
      shouldAutoSendRef.current = true;
    };

    recognition.onresult = (event) => {
      let currentTranscript = '';
      for (let i = 0; i < event.results.length; i++) {
        currentTranscript += event.results[i][0].transcript;
      }
      setTranscript(currentTranscript);
      transcriptRef.current = currentTranscript;
    };

    recognition.onerror = (event) => {
      setIsListening(false);
      shouldAutoSendRef.current = false;
      if (event.error === 'not-allowed' || event.error === 'permission-denied') {
        const permMsg = 'Microphone permission denied. Please allow microphone access or type your command below.';
        setErrorMsg(permMsg);
        setAssistantStatus('error');
      } else if (event.error === 'no-speech') {
        setAssistantStatus('idle');
      } else {
        setErrorMsg("I didn't catch that. Please tap the microphone and try again, or type your message.");
        setAssistantStatus('error');
      }
    };

    recognition.onend = () => {
      setIsListening(false);
      if (shouldAutoSendRef.current && transcriptRef.current.trim()) {
        shouldAutoSendRef.current = false;
        const spokenText = transcriptRef.current.trim();
        if (handleVoiceCommandRef.current) {
          handleVoiceCommandRef.current(spokenText);
        }
      } else {
        setAssistantStatus(prev => (prev === 'listening' ? 'idle' : prev));
      }
    };

    recognitionRef.current = recognition;

    return () => {
      try { recognition.abort(); } catch (_) {}
    };
  }, [lang]);

  const startListening = () => {
    if (!recognitionRef.current) {
      setErrorMsg('Voice input is not supported in this browser. Please type your command below.');
      setAssistantStatus('error');
      return;
    }
    try {
      stopSpeech();
      setErrorMsg('');
      setTranscript('');
      transcriptRef.current = '';
      recognitionRef.current.start();
    } catch (_) {
      setErrorMsg('Microphone is already active. Please try again.');
    }
  };

  const stopListening = () => {
    shouldAutoSendRef.current = false;
    if (recognitionRef.current) {
      try { recognitionRef.current.stop(); } catch (_) {}
    }
    setIsListening(false);
    setAssistantStatus('idle');
  };

  const speakBack = (text, languageCode, ttsLangOverride, finalStatus = 'idle') => {
    if (!('speechSynthesis' in window) || !text) {
      setAssistantStatus(finalStatus);
      return;
    }
    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(text);
    const targetLang =
      ttsLangOverride ||
      (languageCode === 'hi' ? 'hi-IN' : languageCode === 'kn' ? 'kn-IN' : 'en-IN');
    utterance.lang = targetLang;
    utterance.rate = 0.95;

    const voices = window.speechSynthesis.getVoices();
    const prefix = targetLang.split('-')[0];
    const matchingVoice = voices.find(v => v.lang === targetLang) || voices.find(v => v.lang.startsWith(prefix));
    if (matchingVoice) utterance.voice = matchingVoice;

    utterance.onstart = () => {
      setIsSpeaking(true);
      setAssistantStatus('speaking');
    };
    utterance.onend = () => {
      setIsSpeaking(false);
      setAssistantStatus(finalStatus);
    };
    utterance.onerror = () => {
      setIsSpeaking(false);
      setAssistantStatus(finalStatus);
    };

    window.speechSynthesis.speak(utterance);
  };

  const stopSpeech = () => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
    setAssistantStatus(prev => (prev === 'speaking' ? 'idle' : prev));
  };

  const executeRealAction = async (actionSpec, langCode, ttsLangCode) => {
    if (!actionSpec) return;

    if (actionSpec.kind === 'logout') {
      logout();
      const msg = actionSpec.successText || 'You have been logged out safely.';
      setMessages(prev => [...prev, { id: 'bot-ok-' + Date.now(), from: 'bot', text: msg }]);
      speakBack(msg, langCode, ttsLangCode, 'completed');
      if (actionSpec.navigationUrl) navigate(actionSpec.navigationUrl);
      return;
    }

    if (actionSpec.kind === 'socket_message') {
      if (!socket) {
        const err = 'Messaging connection is not ready. Please try again in a moment.';
        setErrorMsg(err);
        setMessages(prev => [...prev, { id: 'bot-err-' + Date.now(), from: 'bot', text: err }]);
        setAssistantStatus('error');
        speakBack(err, langCode, ttsLangCode, 'error');
        return;
      }
      socket.emit('send_message', actionSpec.payload);
      const msg = actionSpec.successText || 'Message sent.';
      setMessages(prev => [...prev, { id: 'bot-ok-' + Date.now(), from: 'bot', text: msg }]);
      setAssistantStatus('completed');
      speakBack(actionSpec.spokenSuccess || msg, langCode, ttsLangCode, 'completed');
      if (actionSpec.navigationUrl) {
        setTimeout(() => navigate(actionSpec.navigationUrl), 600);
      }
      return;
    }

    if (actionSpec.kind === 'http') {
      const activeToken = tokenRef.current || localStorage.getItem('skillbridge_token') || '';
      const apiRes = await fetch(`${API_BASE}${actionSpec.path}`, {
        method: actionSpec.method || 'GET',
        headers: {
          ...(actionSpec.body ? { 'Content-Type': 'application/json' } : {}),
          ...(activeToken ? { Authorization: `Bearer ${activeToken}` } : {})
        },
        ...(actionSpec.body ? { body: JSON.stringify(actionSpec.body) } : {})
      });

      let apiData = {};
      try {
        apiData = await apiRes.json();
      } catch (_) {}

      if (!apiRes.ok) {
        const errMsg = apiData.error || `Action failed (status ${apiRes.status}). Please try again.`;
        setErrorMsg(errMsg);
        setMessages(prev => [...prev, { id: 'bot-err-' + Date.now(), from: 'bot', text: errMsg }]);
        setAssistantStatus('error');
        speakBack(errMsg, langCode, ttsLangCode, 'error');
        return;
      }

      if (actionSpec.switchMode && toggleMode) {
        toggleMode(actionSpec.switchMode);
      }
      if (actionSpec.refreshUser && refreshProfile) {
        refreshProfile();
      }

      const okMsg = actionSpec.successText || apiData.message || 'Done successfully.';
      setMessages(prev => [...prev, { id: 'bot-ok-' + Date.now(), from: 'bot', text: okMsg }]);
      setAssistantStatus('completed');
      speakBack(actionSpec.spokenSuccess || okMsg, langCode, ttsLangCode, 'completed');

      if (actionSpec.navigationUrl) {
        setTimeout(() => navigate(actionSpec.navigationUrl), 700);
      }
    }
  };

  const handleVoiceCommand = async (queryText) => {
    const textToSend = (queryText ?? transcript).trim();
    if (!textToSend) return;

    setMessages(prev => [...prev, { id: 'usr-' + Date.now(), from: 'user', text: textToSend }]);
    setLoading(true);
    setAssistantStatus('processing');
    setErrorMsg('');
    stopSpeech();
    setTranscript('');
    transcriptRef.current = '';

    try {
      const activeToken = tokenRef.current || localStorage.getItem('skillbridge_token') || '';
      const livePending = pendingActionRef.current;
      const liveContext = conversationContextRef.current || {};

      const res = await fetch(`${API_BASE}/voice/process`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(activeToken ? { Authorization: `Bearer ${activeToken}` } : {})
        },
        body: JSON.stringify({
          transcript: textToSend,
          pendingContext: livePending,
          conversationContext: liveContext,
          currentPath: typeof window !== 'undefined' ? window.location.pathname : ''
        })
      });

      const data = await res.json();
      if (!res.ok) {
        const denyMsg = data.displayText || data.textResponse || data.error || 'Failed to process command.';
        setMessages(prev => [...prev, { id: 'bot-' + Date.now(), from: 'bot', text: denyMsg }]);
        setDetectedLang(data.detectedLang || 'en');
        setLanguageLabel(data.languageLabel || 'English');
        setErrorMsg(denyMsg);
        setAssistantStatus('error');
        if (data.spokenResponse) speakBack(data.spokenResponse, data.detectedLang || 'en', data.ttsLang);
        return;
      }

      setDetectedLang(data.detectedLang || 'en');
      setLanguageLabel(data.languageLabel || 'English');
      const replyTxt = data.displayText || data.spokenResponse || '';
      setMessages(prev => [...prev, { id: 'bot-' + Date.now(), from: 'bot', text: replyTxt }]);

      // Preserve or clear pending confirmation (update ref immediately for rapid follow-ups)
      const nextPending = data.pendingAction ?? data.pendingContext ?? null;
      pendingActionRef.current = nextPending;
      setPendingAction(nextPending);

      if (data.conversationContext) {
        conversationContextRef.current = data.conversationContext;
        setConversationContext(data.conversationContext);
      }

      // Clear/set contextual result panels
      if (Array.isArray(data.jobs)) {
        setJobs(data.jobs);
      } else if (data.action === 'trust_score_checked' || data.action === 'courses_found' || data.action === 'read_notifications') {
        setJobs([]);
      }

      if (Array.isArray(data.notifications)) {
        setNotifications(data.notifications);
      } else if (data.action !== 'read_notifications') {
        setNotifications([]);
      }

      if (Array.isArray(data.lessons)) {
        setLessons(data.lessons);
      } else if (data.action !== 'courses_found') {
        setLessons([]);
      }

      if (data.trustScoreDetails) {
        setTrustScoreDetails(data.trustScoreDetails);
      } else if (data.action !== 'trust_score_checked') {
        setTrustScoreDetails(null);
      }

      if (data.switchMode && toggleMode) {
        toggleMode(data.switchMode);
      }

      // If backend validated & returned a real existing API/Socket/Auth action, execute it now!
      if (data.action === 'execute_api' && data.executeAction) {
        await executeRealAction(data.executeAction, data.detectedLang || 'en', data.ttsLang);
        return;
      }

      if (data.action === 'profile_updated' && refreshProfile) {
        refreshProfile();
      }

      if (data.navigationUrl) {
        setTimeout(() => {
          navigate(data.navigationUrl);
        }, 700);
      }

      // Pick an HONEST final status: NEVER mark "Task Completed" when asking for confirmation,
      // reporting already_applied / job_not_found, or hitting auth/permission errors!
      const isConfirmAction = String(data.action || '').startsWith('confirm_');
      const isErrorLike = ['auth_required', 'forbidden', 'error', 'job_not_found', 'already_applied'].includes(data.action);
      const isTrueCompletion = ['jobs_found', 'courses_found', 'trust_score_checked', 'read_notifications', 'view_applications', 'view_profile', 'skill_passport', 'explained_job', 'navigate', 'view_messages', 'view_my_jobs', 'view_admin_stats', 'register_guide'].includes(data.action);
      const nextStatus = isConfirmAction
        ? 'awaiting_confirmation'
        : isErrorLike
        ? (data.action === 'already_applied' ? 'idle' : 'error')
        : isTrueCompletion
        ? 'completed'
        : 'idle';

      if (data.spokenResponse) {
        speakBack(data.spokenResponse, data.detectedLang || 'en', data.ttsLang, nextStatus);
      } else {
        setAssistantStatus(nextStatus);
      }
    } catch (err) {
      console.error('Voice processing error:', err);
      const errMsg = "I couldn't reach the SkillBridge server. Please check if the backend is running and try again.";
      setErrorMsg(errMsg);
      setMessages(prev => [...prev, { id: 'bot-err-' + Date.now(), from: 'bot', text: errMsg }]);
      setAssistantStatus('error');
    } finally {
      setLoading(false);
    }
  };

  // Always keep ref pointing to latest handleVoiceCommand so SpeechRecognition callbacks never use stale state
  handleVoiceCommandRef.current = handleVoiceCommand;

  const handleConfirmAction = (confirm) => {
    const confirmText = confirm
      ? (detectedLang === 'kn' || detectedLang === 'kanglish' ? 'ಹೌದು' : detectedLang === 'hi' || detectedLang === 'hinglish' ? 'हाँ' : 'Yes')
      : (detectedLang === 'kn' || detectedLang === 'kanglish' ? 'ಇಲ್ಲ' : detectedLang === 'hi' || detectedLang === 'hinglish' ? 'नहीं' : 'No');
    handleVoiceCommand(confirmText);
  };

  if (!isOpen) return null;

  const statusMeta = getStatusBadge(assistantStatus);
  const pendingTitle = pendingAction?.jobTitle || pendingAction?.data?.jobTitle || '';
  const pendingCompany = pendingAction?.companyName || pendingAction?.data?.companyName || '';

  return (
    <div className="fixed inset-0 bg-slate-900/70 backdrop-blur-sm z-50 flex items-center justify-center p-3 sm:p-4">
      <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl max-w-xl w-full max-h-[90vh] flex flex-col overflow-hidden">

        {/* Header */}
        <div className="p-4 bg-gradient-to-r from-[#1E3A8A] via-[#1D4ED8] to-[#0EA5E9] text-white flex items-center justify-between shadow-md">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-white/15 backdrop-blur-md flex items-center justify-center border border-white/25 shrink-0">
              <Bot className="w-6 h-6 text-white" />
            </div>
            <div className="min-w-0">
              <h3 className="font-heading font-bold text-sm sm:text-base flex items-center gap-1.5 text-white truncate">
                <span>SkillBridge AI Voice Assistant</span>
                <Sparkles className="w-4 h-4 text-amber-300 shrink-0" />
              </h3>
              <p className="text-[11px] text-blue-100 font-medium truncate">
                EN • ಕನ್ನಡ • हिंदी • Kanglish • Hinglish • Mode: {aiMode === 'local' ? 'Built-in NLP' : aiMode.toUpperCase()}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <span className="hidden sm:inline-flex bg-white/15 text-white border border-white/25 px-2.5 py-1 rounded-full text-[10px] font-mono font-bold items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-300" />
              {getLangBadgeText(detectedLang, languageLabel)}
            </span>
            <button
              type="button"
              onClick={resetConversation}
              title="Reset conversation"
              className="p-1.5 rounded-full text-white/80 hover:text-white hover:bg-white/15 transition-colors"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => { stopListening(); stopSpeech(); onClose(); }}
              title="Close"
              className="p-1.5 rounded-full text-white/80 hover:text-white hover:bg-white/15 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Status Bar */}
        <div className="px-4 py-2 bg-white border-b border-slate-200 flex items-center justify-between text-[11px]">
          <span className={`px-2.5 py-0.5 rounded-full border font-bold inline-flex items-center gap-1.5 ${statusMeta.className}`}>
            {assistantStatus === 'processing' && <RefreshCw className="w-3 h-3 animate-spin" />}
            {assistantStatus === 'listening' && <span className="w-2 h-2 rounded-full bg-red-600 animate-ping" />}
            {assistantStatus === 'speaking' && <Volume2 className="w-3 h-3" />}
            <span>{statusMeta.text}</span>
          </span>

          <div className="flex items-center gap-2">
            {isListening && (
              <button
                type="button"
                onClick={stopListening}
                className="text-red-600 font-bold hover:underline flex items-center gap-1"
              >
                <MicOff className="w-3.5 h-3.5" /> Stop Listening
              </button>
            )}
            {isSpeaking && (
              <button
                type="button"
                onClick={stopSpeech}
                className="text-amber-700 font-bold hover:underline flex items-center gap-1"
              >
                <VolumeX className="w-3.5 h-3.5" /> Stop Audio
              </button>
            )}
          </div>
        </div>

        {/* Scrollable Content */}
        <div ref={chatBottomRef} className="p-4 overflow-y-auto flex-1 space-y-3.5 bg-slate-50">

          {/* Conversation History */}
          <div className="space-y-2.5">
            {messages.map((m) => (
              <div key={m.id} className={`flex ${m.from === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed shadow-xs ${
                  m.from === 'user'
                    ? 'bg-[#1D4ED8] text-white rounded-br-sm'
                    : 'bg-white border border-slate-200 text-slate-800 rounded-bl-sm'
                }`}>
                  {m.text}
                </div>
              </div>
            ))}
            {loading && (
              <div className="flex items-center gap-2 text-xs text-slate-500 italic">
                <RefreshCw className="w-3.5 h-3.5 animate-spin text-[#1D4ED8]" />
                <span>Understanding language &amp; performing task...</span>
              </div>
            )}
          </div>

          {/* Live Transcript Banner */}
          {(transcript || isListening) && (
            <div className="bg-blue-50/90 rounded-2xl p-3 border border-blue-200 text-xs flex items-center gap-2.5">
              <div className="w-2.5 h-2.5 rounded-full bg-red-600 animate-ping shrink-0" />
              <div className="flex-1 min-w-0">
                <span className="font-bold text-blue-900 block text-[10px] uppercase">You said</span>
                <p className="text-blue-950 font-medium italic truncate">"{transcript || 'Listening...'}"</p>
              </div>
            </div>
          )}

          {/* Confirmation Card */}
          {pendingAction && (
            <div className="bg-amber-50 rounded-2xl p-4 border border-amber-300 shadow-sm space-y-3">
              <div className="flex items-center gap-2 text-amber-900 font-bold text-xs">
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                <span>Confirmation Required</span>
              </div>
              <p className="text-xs text-amber-950 font-medium">
                {pendingAction.type === 'profile_save'
                  ? `Save Profile: ${pendingAction.primarySkill || 'Skill'} (${pendingAction.expYears ?? 0} yrs experience)`
                  : pendingAction.type === 'profile_phone_update'
                  ? `Update phone number to ${pendingAction.phone}?`
                  : pendingAction.type === 'job_create'
                  ? `Post job "${pendingAction.jobData?.title}" in ${pendingAction.jobData?.area}?`
                  : pendingAction.type === 'job_delete'
                  ? `Permanently delete job "${pendingTitle}"?`
                  : pendingAction.type === 'job_boost'
                  ? `Boost job "${pendingTitle}" to the top of the feed?`
                  : pendingAction.type === 'mark_notifications_read'
                  ? 'Mark all your notifications as read?'
                  : pendingAction.type === 'send_message'
                  ? `Send message to ${pendingAction.recipientName || 'recipient'}: "${pendingAction.text}"?`
                  : pendingAction.type === 'logout'
                  ? 'Log out of your SkillBridge account?'
                  : `Submit application for "${pendingTitle}"${pendingCompany ? ` at ${pendingCompany}` : ''}?`}
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => handleConfirmAction(true)}
                  className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2 px-3 rounded-xl text-xs shadow-sm flex items-center justify-center gap-1.5"
                >
                  <CheckCircle className="w-4 h-4" />
                  <span>{detectedLang === 'kn' || detectedLang === 'kanglish' ? 'ಹೌದು (Yes)' : detectedLang === 'hi' || detectedLang === 'hinglish' ? 'हाँ (Yes)' : 'Yes, Confirm'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleConfirmAction(false)}
                  className="flex-1 bg-slate-200 hover:bg-slate-300 text-slate-700 font-bold py-2 px-3 rounded-xl text-xs flex items-center justify-center gap-1.5"
                >
                  <X className="w-4 h-4" />
                  <span>Cancel</span>
                </button>
              </div>
            </div>
          )}

          {/* Trust Score 3-Factor Card */}
          {trustScoreDetails && (
            <div className="bg-white rounded-2xl p-4 border border-blue-200 shadow-sm space-y-2.5 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-heading font-bold text-slate-900 flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-[#1D4ED8]" />
                  Trust Score ({trustScoreDetails.level})
                </span>
                <span className="font-mono-num font-extrabold text-base text-[#1D4ED8]">
                  {trustScoreDetails.score} / 100
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="bg-blue-50 rounded-xl p-2 border border-blue-100">
                  <div className="text-[10px] text-slate-600 font-semibold">Profile Verify</div>
                  <div className="font-mono-num font-bold text-blue-700">
                    {trustScoreDetails.breakdown?.profileVerification?.score ?? 0}/30
                  </div>
                </div>
                <div className="bg-emerald-50 rounded-xl p-2 border border-emerald-100">
                  <div className="text-[10px] text-slate-600 font-semibold">Work Perf.</div>
                  <div className="font-mono-num font-bold text-emerald-700">
                    {trustScoreDetails.breakdown?.workPerformance?.score ?? 0}/40
                  </div>
                </div>
                <div className="bg-amber-50 rounded-xl p-2 border border-amber-100">
                  <div className="text-[10px] text-slate-600 font-semibold">Employer FB</div>
                  <div className="font-mono-num font-bold text-amber-700">
                    {trustScoreDetails.breakdown?.employerFeedback?.score ?? 0}/30
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Jobs Cards */}
          {jobs.length > 0 && (
            <div className="space-y-2">
              <h4 className="font-heading font-bold text-xs text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                <Briefcase className="w-3.5 h-3.5 text-[#1D4ED8]" />
                <span>Matching Jobs ({jobs.length})</span>
              </h4>
              <div className="space-y-2">
                {jobs.slice(0, 5).map((job) => (
                  <div key={job.id} className="bg-white rounded-2xl p-3 border border-slate-200 shadow-xs space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h5 className="font-heading font-bold text-xs sm:text-sm text-slate-900">{job.title}</h5>
                        <p className="text-[11px] text-slate-500">{job.employerName || job.companyName || 'Verified Employer'} • {job.area || 'Hubli-Dharwad'}</p>
                      </div>
                      <span className="bg-emerald-50 text-emerald-700 font-mono-num font-bold text-[11px] px-2 py-0.5 rounded-lg border border-emerald-200 shrink-0">
                        {job.jobType === 'professional' && job.ctcMin ? `₹${(job.ctcMin / 100000).toFixed(1)}L` : `₹${job.salaryMax || job.salaryMin || 0}`}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 text-[11px] text-slate-600">
                      <MapPin className="w-3 h-3 text-slate-400" />
                      <span>{job.area || job.location || 'Hubli-Dharwad'}</span>
                    </div>
                    <div className="flex items-center gap-2 pt-1 border-t border-slate-100">
                      <button
                        type="button"
                        onClick={() => handleVoiceCommand(`Open job ${job.id}`)}
                        className="flex-1 bg-blue-50 hover:bg-blue-100 text-[#1D4ED8] font-bold text-[11px] py-1.5 px-2.5 rounded-xl border border-blue-200"
                      >
                        Open Details
                      </button>
                      <button
                        type="button"
                        onClick={() => handleVoiceCommand(`Apply for job ${job.id}`)}
                        className="flex-1 bg-[#1D4ED8] hover:bg-blue-800 text-white font-bold text-[11px] py-1.5 px-2.5 rounded-xl flex items-center justify-center gap-1"
                      >
                        Apply <ArrowRight className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Learning Courses Cards */}
          {lessons.length > 0 && (
            <div className="space-y-2">
              <h4 className="font-heading font-bold text-xs text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                <GraduationCap className="w-3.5 h-3.5 text-[#1D4ED8]" />
                <span>Courses ({lessons.length})</span>
              </h4>
              <div className="space-y-1.5">
                {lessons.map((l) => (
                  <div key={l.id} className="bg-white p-3 rounded-xl border border-slate-200 text-xs">
                    <div className="font-bold text-slate-900">{l.title}</div>
                    <div className="text-[11px] text-slate-500">{l.skill}</div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Notifications List */}
          {notifications.length > 0 && (
            <div className="space-y-1.5">
              <h4 className="font-heading font-bold text-xs text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                <Bell className="w-3.5 h-3.5 text-[#1D4ED8]" />
                <span>Notifications ({notifications.length})</span>
              </h4>
              {notifications.map((n) => (
                <div key={n.id} className="bg-white p-2.5 rounded-xl border border-slate-200 text-xs text-slate-700">
                  {n.type === 'new_application'
                    ? `${n.payload?.applicantName || 'Candidate'} applied for ${n.payload?.jobTitle || 'your job'}`
                    : n.type === 'application_status'
                    ? `${n.payload?.jobTitle || 'Job'}: ${n.payload?.status}`
                    : n.payload?.message || n.payload?.jobTitle || n.type}
                </div>
              ))}
            </div>
          )}

          {/* Error Notice */}
          {errorMsg && (
            <div className="bg-red-50 text-red-700 rounded-2xl p-3 border border-red-200 text-xs font-semibold flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {!speechSupported && (
            <div className="bg-amber-50 text-amber-800 rounded-xl p-2.5 border border-amber-200 text-[11px]">
              Speech recognition is unavailable in this browser. You can still type any command in English, Kannada, Hindi, Kanglish, or Hinglish below.
            </div>
          )}
        </div>

        {/* Footer Controls */}
        <div className="p-3.5 bg-white border-t border-slate-200 space-y-2.5">
          <div className="flex gap-1.5 overflow-x-auto pb-1 text-[11px]">
            <button
              type="button"
              onClick={() => handleVoiceCommand('Show me Data Entry jobs')}
              className="bg-slate-100 hover:bg-blue-50 hover:text-[#1D4ED8] text-slate-700 font-semibold px-2.5 py-1 rounded-full border border-slate-200 shrink-0"
            >
              Data Entry jobs
            </button>
            <button
              type="button"
              onClick={() => handleVoiceCommand('Hubli alli data entry jobs huduku')}
              className="bg-slate-100 hover:bg-blue-50 hover:text-[#1D4ED8] text-slate-700 font-semibold px-2.5 py-1 rounded-full border border-slate-200 shrink-0"
            >
              Hubli alli jobs
            </button>
            <button
              type="button"
              onClick={() => handleVoiceCommand('Mujhe electrician jobs dikhao')}
              className="bg-slate-100 hover:bg-blue-50 hover:text-[#1D4ED8] text-slate-700 font-semibold px-2.5 py-1 rounded-full border border-slate-200 shrink-0"
            >
              Mujhe jobs dikhao
            </button>
            <button
              type="button"
              onClick={() => handleVoiceCommand('What is my Trust Score?')}
              className="bg-slate-100 hover:bg-blue-50 hover:text-[#1D4ED8] text-slate-700 font-semibold px-2.5 py-1 rounded-full border border-slate-200 shrink-0"
            >
              My Trust Score
            </button>
            <button
              type="button"
              onClick={() => handleVoiceCommand('Tell me my application status')}
              className="bg-slate-100 hover:bg-blue-50 hover:text-[#1D4ED8] text-slate-700 font-semibold px-2.5 py-1 rounded-full border border-slate-200 shrink-0"
            >
              Application status
            </button>
            <button
              type="button"
              onClick={() => handleVoiceCommand('Open my Skill Passport')}
              className="bg-slate-100 hover:bg-blue-50 hover:text-[#1D4ED8] text-slate-700 font-semibold px-2.5 py-1 rounded-full border border-slate-200 shrink-0"
            >
              Skill Passport
            </button>
            <button
              type="button"
              onClick={() => handleVoiceCommand('Open messages')}
              className="bg-slate-100 hover:bg-blue-50 hover:text-[#1D4ED8] text-slate-700 font-semibold px-2.5 py-1 rounded-full border border-slate-200 shrink-0"
            >
              Messages
            </button>
            <button
              type="button"
              onClick={() => handleVoiceCommand('Turn on Available Now')}
              className="bg-slate-100 hover:bg-blue-50 hover:text-[#1D4ED8] text-slate-700 font-semibold px-2.5 py-1 rounded-full border border-slate-200 shrink-0"
            >
              Available Now
            </button>
            <button
              type="button"
              onClick={() => handleVoiceCommand('Read my notifications')}
              className="bg-slate-100 hover:bg-blue-50 hover:text-[#1D4ED8] text-slate-700 font-semibold px-2.5 py-1 rounded-full border border-slate-200 shrink-0"
            >
              Notifications
            </button>
          </div>

          <div className="flex items-center gap-2">
            <input
              type="text"
              value={transcript}
              onChange={(e) => setTranscript(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleVoiceCommand()}
              placeholder="Speak or type in EN, ಕನ್ನಡ, हिंदी, Kanglish, Hinglish..."
              className="flex-1 bg-slate-50 border border-slate-200 rounded-2xl px-3.5 py-2.5 text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
            />

            <button
              type="button"
              onClick={isListening ? stopListening : startListening}
              className={`p-3 rounded-2xl font-bold text-white shadow-md transition-all flex items-center justify-center shrink-0 ${
                isListening
                  ? 'bg-red-600 animate-pulse ring-4 ring-red-200'
                  : 'bg-[#1D4ED8] hover:bg-blue-800'
              }`}
              title={isListening ? 'Stop Listening' : 'Start Listening'}
            >
              {isListening ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
            </button>

            <button
              type="button"
              onClick={() => handleVoiceCommand()}
              disabled={loading || !transcript.trim()}
              className="bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white font-bold px-3.5 py-3 rounded-2xl text-xs shadow-sm flex items-center gap-1 shrink-0"
              title="Send"
            >
              <Send className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
