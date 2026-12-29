import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { Send, Bot, Sparkles, ArrowLeft, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';

const WELCOME_MSG = {
  id: 'bot-welcome',
  from: 'bot',
  text: "Namaste! I am BridgeBot, your AI Assistant for SkillBridge Hubli-Dharwad. How can I help you today?"
};

export const ChatbotPage = () => {
  const { API_BASE, token } = useAuth();
  const [messages, setMessages] = useState([WELCOME_MSG]);
  const [inputText, setInputText] = useState('');
  const [loading, setLoading] = useState(false);
  const scrollRef = useRef(null);

  const suggestedQuestions = [
    "Show my Skill Passport.",
    "Is my electrician skill verified?",
    "What is my credibility score?",
    "What jobs have I completed?",
    "Show my work proof.",
    "ನನ್ನ ಕೌಶಲ್ಯ ಪಾಸ್‌ಪೋರ್ಟ್ ತೋರಿಸಿ",
    "मेरा स्किल पासपोर्ट दिखाएं",
    "How is my Credibility Score calculated?"
  ];

  // Load any saved conversation for a signed-in user
  useEffect(() => {
    if (!token) return;
    (async () => {
      try {
        const res = await fetch(`${API_BASE}/chatbot/history`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (res.ok) {
          const turns = await res.json();
          if (turns.length) {
            const restored = turns.flatMap(t => ([
              { id: t.id + '-u', from: 'user', text: t.userText },
              { id: t.id + '-b', from: 'bot', text: t.botText }
            ]));
            setMessages([WELCOME_MSG, ...restored]);
          }
        }
      } catch (e) {
        console.error('Failed to load chat history:', e);
      }
    })();
  }, [token]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, loading]);

  const handleSend = async (queryText) => {
    const q = queryText || inputText;
    if (!q.trim()) return;

    const userMsg = { id: 'usr-' + Date.now(), from: 'user', text: q };
    const historyForApi = messages.filter(m => m.id !== WELCOME_MSG.id);
    setMessages(prev => [...prev, userMsg]);
    if (!queryText) setInputText('');

    setLoading(true);

    try {
      const res = await fetch(`${API_BASE}/chatbot`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        body: JSON.stringify({ message: q, history: historyForApi })
      });
      if (res.ok) {
        const data = await res.json();
        const botMsg = { id: 'bot-' + Date.now(), from: 'bot', text: data.reply };
        setMessages(prev => [...prev, botMsg]);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleClear = async () => {
    setMessages([WELCOME_MSG]);
    if (token) {
      try {
        await fetch(`${API_BASE}/chatbot/history`, {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${token}` }
        });
      } catch (e) {
        console.error('Failed to clear chat history:', e);
      }
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 py-6 space-y-4 pb-20">
      
      <div className="flex items-center justify-between">
        <Link to="/" className="inline-flex items-center gap-1 text-xs font-bold text-slate-500 hover:text-[#1D4ED8]">
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Home</span>
        </Link>
        <button
          onClick={handleClear}
          className="inline-flex items-center gap-1 text-xs font-bold text-slate-400 hover:text-red-500"
        >
          <Trash2 className="w-3.5 h-3.5" />
          <span>Clear chat</span>
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden flex flex-col h-[580px]">
        
        {/* Header */}
        <div className="p-4 bg-gradient-to-r from-[#1E3A8A] to-[#1D4ED8] text-white flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-white/10 backdrop-blur-md flex items-center justify-center font-heading font-extrabold text-sm border border-white/20">
            <Bot className="w-6 h-6 text-sky-300" />
          </div>
          <div className="flex-1">
            <h2 className="font-heading font-bold text-base flex items-center gap-1.5">
              BridgeBot AI Support
              <Sparkles className="w-4 h-4 text-amber-300" />
            </h2>
            <p className="text-xs text-blue-100">Free built-in guide for Hubli-Dharwad platform users</p>
          </div>
        </div>

        {/* Suggested Quick Questions */}
        <div className="p-3 bg-slate-50 border-b border-slate-200 flex gap-2 overflow-x-auto text-[11px]">
          {suggestedQuestions.map((sq, idx) => (
            <button
              key={idx}
              onClick={() => handleSend(sq)}
              className="bg-white border border-slate-200 text-slate-700 font-medium px-3 py-1 rounded-full whitespace-nowrap hover:border-blue-300 hover:text-[#1D4ED8] transition-all flex-shrink-0"
            >
              {sq}
            </button>
          ))}
        </div>

        {/* Chat Messages Thread */}
        <div ref={scrollRef} className="flex-1 p-4 overflow-y-auto space-y-3 bg-slate-50/40">
          {messages.map(msg => (
            <div key={msg.id} className={`flex ${msg.from === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div className={`max-w-md p-3.5 rounded-2xl text-xs leading-relaxed ${
                msg.from === 'user'
                  ? 'bg-[#1D4ED8] text-white rounded-br-none'
                  : 'bg-white border border-slate-200 text-slate-800 rounded-bl-none shadow-sm'
              }`}>
                {msg.text}
              </div>
            </div>
          ))}
          {loading && (
            <div className="text-slate-400 text-xs italic">BridgeBot is thinking...</div>
          )}
        </div>

        {/* Input */}
        <form onSubmit={(e) => { e.preventDefault(); handleSend(); }} className="p-3 border-t border-slate-200 bg-white flex gap-2">
          <input
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder="Ask BridgeBot about Trust Scores, Modes, Jobs, Verification..."
            className="flex-1 p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-[#1D4ED8] focus:outline-none"
          />
          <button type="submit" className="bg-[#1D4ED8] text-white px-4 py-2.5 rounded-xl font-bold text-xs flex items-center gap-1">
            <Send className="w-4 h-4" />
          </button>
        </form>

      </div>
    </div>
  );
};
