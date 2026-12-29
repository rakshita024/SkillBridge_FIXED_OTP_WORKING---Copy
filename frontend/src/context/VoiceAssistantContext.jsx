import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import { useAuth } from './AuthContext';

const VoiceAssistantContext = createContext();

const INITIAL_MESSAGES = [
  {
    id: 'welcome',
    from: 'bot',
    text: 'Namaste! I am your SkillBridge Multilingual AI Voice Assistant. Speak in English, Kannada, Hindi, Kanglish, or Hinglish to search jobs, apply, check application status, view notifications, browse courses, or check your Trust Score.'
  }
];

export const VoiceAssistantProvider = ({ children }) => {
  const { API_BASE } = useAuth();

  const [isOpen, setIsOpen] = useState(false);
  const [initialQuery, setInitialQuery] = useState('');
  const [messages, setMessages] = useState(INITIAL_MESSAGES);
  const [conversationContext, setConversationContext] = useState({});
  const [pendingAction, setPendingAction] = useState(null);
  const [detectedLang, setDetectedLang] = useState('en');
  const [languageLabel, setLanguageLabel] = useState('English');
  const [jobs, setJobs] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [lessons, setLessons] = useState([]);
  const [trustScoreDetails, setTrustScoreDetails] = useState(null);
  const [assistantStatus, setAssistantStatus] = useState('idle'); // idle | listening | processing | speaking | completed | error
  const [aiMode, setAiMode] = useState('local');

  useEffect(() => {
    let active = true;
    fetch(`${API_BASE}/voice/status`)
      .then(r => (r.ok ? r.json() : null))
      .then(data => {
        if (active && data && data.aiMode) setAiMode(data.aiMode);
      })
      .catch(() => {});
    return () => { active = false; };
  }, [API_BASE]);

  const openVoice = useCallback((query = '') => {
    setInitialQuery(query || '');
    setIsOpen(true);
  }, []);

  const closeVoice = useCallback(() => {
    setIsOpen(false);
    setInitialQuery('');
  }, []);

  const clearInitialQuery = useCallback(() => {
    setInitialQuery('');
  }, []);

  const resetConversation = useCallback(() => {
    setMessages(INITIAL_MESSAGES);
    setConversationContext({});
    setPendingAction(null);
    setJobs([]);
    setNotifications([]);
    setLessons([]);
    setTrustScoreDetails(null);
    setAssistantStatus('idle');
  }, []);

  return (
    <VoiceAssistantContext.Provider
      value={{
        isOpen,
        openVoice,
        closeVoice,
        initialQuery,
        clearInitialQuery,
        messages,
        setMessages,
        conversationContext,
        setConversationContext,
        pendingAction,
        setPendingAction,
        detectedLang,
        setDetectedLang,
        languageLabel,
        setLanguageLabel,
        jobs,
        setJobs,
        notifications,
        setNotifications,
        lessons,
        setLessons,
        trustScoreDetails,
        setTrustScoreDetails,
        assistantStatus,
        setAssistantStatus,
        aiMode,
        resetConversation
      }}
    >
      {children}
    </VoiceAssistantContext.Provider>
  );
};

export const useVoiceAssistant = () => useContext(VoiceAssistantContext);
