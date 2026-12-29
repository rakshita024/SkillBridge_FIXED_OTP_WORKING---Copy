import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { PhoneCall, MessageCircle, Send, Image, Mic, UserCheck, ShieldCheck, CheckCheck } from 'lucide-react';
import { DEFAULT_AVATAR } from '../utils/placeholders';

export const MessagesPage = () => {
  const { user, token, API_BASE } = useAuth();
  const { socket } = useSocket();

  const [conversations, setConversations] = useState([]);
  const [activeConv, setActiveConv] = useState(null);
  const [messages, setMessages] = useState([]);
  const [inputText, setInputText] = useState('');
  const [loading, setLoading] = useState(true);

  const messagesEndRef = useRef(null);

  useEffect(() => {
    fetchConversations();
  }, [user]);

  useEffect(() => {
    if (activeConv) {
      fetchMessages(activeConv.id);
      if (socket) {
        socket.emit('join_conversation', activeConv.id);
      }
    }
  }, [activeConv]);

  useEffect(() => {
    if (socket) {
      socket.on('new_message', (newMsg) => {
        if (activeConv && newMsg.conversationId === activeConv.id) {
          setMessages(prev => [...prev, newMsg]);
        }
      });
    }
  }, [socket, activeConv]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const fetchConversations = async () => {
    if (!token) return;
    try {
      const res = await fetch(`${API_BASE}/conversations`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setConversations(data);
        if (data.length > 0 && !activeConv) {
          setActiveConv(data[0]);
        }
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const fetchMessages = async (convId) => {
    try {
      const res = await fetch(`${API_BASE}/conversations/${convId}/messages`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        const msgs = await res.json();
        setMessages(msgs);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleSendMessage = (e) => {
    e.preventDefault();
    if (!inputText.trim() || !activeConv || !socket) return;

    const payload = {
      conversationId: activeConv.id,
      fromId: user.id,
      toId: activeConv.otherUser?.id,
      text: inputText,
      mediaUrl: ''
    };

    socket.emit('send_message', payload);
    setInputText('');
  };

  const other = activeConv?.otherUser;

  return (
    <div className="max-w-5xl mx-auto px-4 py-6 pb-20">
      
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden grid grid-cols-1 md:grid-cols-3 h-[600px]">
        
        {/* Left: Conversation List */}
        <div className="border-r border-slate-200 flex flex-col h-full bg-slate-50/50">
          <div className="p-4 border-b border-slate-200 bg-white">
            <h2 className="font-heading font-extrabold text-lg text-slate-900">Connections & Messages</h2>
            <p className="text-[11px] text-slate-500">Real-time Socket.io chat threads</p>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
            {loading ? (
              <div className="p-4 text-center text-xs text-slate-400">Loading chats...</div>
            ) : conversations.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-500">No active conversations yet.</div>
            ) : (
              conversations.map(conv => {
                const isActive = activeConv?.id === conv.id;
                const oUser = conv.otherUser;
                return (
                  <button
                    key={conv.id}
                    onClick={() => setActiveConv(conv)}
                    className={`w-full p-3.5 text-left flex items-center gap-3 transition-colors ${
                      isActive ? 'bg-blue-50/80 border-l-4 border-[#1D4ED8]' : 'hover:bg-slate-100/60'
                    }`}
                  >
                    <img
                      src={oUser?.profilePhotoUrl || DEFAULT_AVATAR}
                      alt={oUser?.name}
                      className="w-10 h-10 rounded-full object-cover border border-slate-200 flex-shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <span className="font-heading font-bold text-xs text-slate-900 truncate">{oUser?.name}</span>
                        <span className="text-[10px] text-slate-400 font-mono-num">
                          {conv.lastMsg ? new Date(conv.lastMsg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 truncate mt-0.5">
                        {conv.lastMsg ? conv.lastMsg.text : 'Tap to open chat thread'}
                      </p>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Right: Message Thread & Direct Call Header */}
        <div className="md:col-span-2 flex flex-col h-full bg-white">
          {activeConv && other ? (
            <>
              {/* Thread Header */}
              <div className="p-3.5 border-b border-slate-200 flex items-center justify-between bg-slate-50">
                <div className="flex items-center gap-3">
                  <img
                    src={other.profilePhotoUrl || DEFAULT_AVATAR}
                    alt={other.name}
                    className="w-9 h-9 rounded-full object-cover border border-slate-200"
                  />
                  <div>
                    <h3 className="font-heading font-bold text-sm text-slate-900">{other.name}</h3>
                    <p className="text-[10px] text-slate-500 capitalize">{other.preferredMode} Mode Contact</p>
                  </div>
                </div>

                {/* Direct Call & WhatsApp Buttons */}
                <div className="flex items-center gap-2">
                  <a
                    href={`tel:${other.phone || '9876543210'}`}
                    className="bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200 px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1"
                  >
                    <PhoneCall className="w-3.5 h-3.5" />
                    <span>Call</span>
                  </a>

                  <a
                    href={`https://wa.me/91${other.phone || '9876543210'}`}
                    target="_blank"
                    rel="noreferrer"
                    className="bg-green-500 hover:bg-green-600 text-white px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1 shadow-sm"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    <span>WhatsApp</span>
                  </a>
                </div>
              </div>

              {/* Messages Body */}
              <div className="flex-1 p-4 overflow-y-auto space-y-3 bg-slate-50/30">
                {messages.map(msg => {
                  const isMine = msg.fromId === user?.id;
                  return (
                    <div
                      key={msg.id}
                      className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
                    >
                      <div className={`max-w-xs md:max-w-md p-3 rounded-2xl text-xs leading-relaxed shadow-sm ${
                        isMine
                          ? 'bg-[#1D4ED8] text-white rounded-br-none'
                          : 'bg-white text-slate-800 border border-slate-200 rounded-bl-none'
                      }`}>
                        <p>{msg.text}</p>
                        <div className={`text-[9px] mt-1 text-right font-mono-num ${isMine ? 'text-blue-200' : 'text-slate-400'}`}>
                          {new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </div>
                      </div>
                    </div>
                  );
                })}
                <div ref={messagesEndRef} />
              </div>

              {/* Message Input Box */}
              <form onSubmit={handleSendMessage} className="p-3 border-t border-slate-200 bg-white flex items-center gap-2">
                <input
                  type="text"
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  placeholder="Type real-time message..."
                  className="flex-1 p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:ring-2 focus:ring-[#1D4ED8] focus:outline-none"
                />
                <button
                  type="submit"
                  className="bg-[#1D4ED8] hover:bg-blue-800 text-white p-2.5 rounded-xl shadow-sm transition-all"
                >
                  <Send className="w-4 h-4" />
                </button>
              </form>
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center text-slate-400 text-xs">
              Select a conversation to start chatting.
            </div>
          )}
        </div>

      </div>
    </div>
  );
};
