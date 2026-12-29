import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { ModeSwitcher } from './ModeSwitcher';
import { Bell, UserCheck, Layers, LogOut, LayoutDashboard, Briefcase, ChevronDown, Check, Building2, PlusCircle } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';

export const Navbar = () => {
  const { user, logout, mode, token, API_BASE } = useAuth();
  const { lang, changeLanguage, t } = useLanguage();
  const navigate = useNavigate();
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  
  // Notifications state (Module 21)
  const [notifMenuOpen, setNotifMenuOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    if (token) {
      fetchNotifications();
      // Automatic background polling every 15 seconds
      const interval = setInterval(fetchNotifications, 15000);
      return () => clearInterval(interval);
    }
  }, [token]);

  const fetchNotifications = async () => {
    if (!token) return;
    try {
      const res = await fetch(`${API_BASE}/notifications`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setNotifications(data.notifications || []);
        setUnreadCount(data.unreadCount || 0);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await fetch(`${API_BASE}/notifications/read-all`, {
        method: 'PUT',
        headers: { Authorization: `Bearer ${token}` }
      });
      setUnreadCount(0);
      setNotifications(notifications.map(n => ({ ...n, read: true })));
    } catch (e) {
      console.error(e);
    }
  };

  const handleNotificationClick = async (notif) => {
    setNotifMenuOpen(false);

    // Mark single notification read
    if (!notif.read) {
      try {
        await fetch(`${API_BASE}/notifications/${notif.id}/read`, {
          method: 'PUT',
          headers: { Authorization: `Bearer ${token}` }
        });
        fetchNotifications();
      } catch (e) {
        console.error(e);
      }
    }

    // Direct redirection
    if (notif.payload?.jobId && user?.role === 'employer') {
      navigate(`/employer/dashboard?jobId=${notif.payload.jobId}`);
    } else if (notif.payload?.jobId || notif.type === 'application_status') {
      navigate('/applications');
    }
  };

  return (
    <header className="bg-white border-b border-slate-200 sticky top-0 z-40 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 py-2.5 flex items-center justify-between gap-2">
        
        {/* Brand logo & tagline */}
        <Link to="/" className="flex items-center gap-2 group">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-[#1E3A8A] via-[#1D4ED8] to-[#0EA5E9] text-white flex items-center justify-center font-heading font-extrabold text-lg shadow-md group-hover:scale-105 transition-transform">
            SB
          </div>
          <div className="hidden sm:block">
            <h1 className="font-heading font-bold text-base tracking-tight text-[#0F172A] leading-tight flex items-center gap-1">
              SkillBridge
              <span className="text-[10px] bg-blue-50 text-[#1D4ED8] font-bold px-1.5 py-0.2 rounded border border-blue-200 font-mono-num">
                Hubli-Dharwad
              </span>
            </h1>
            <p className="text-[10px] text-slate-500 font-medium">{t('tagline', 'Bridge skills to opportunities')}</p>
          </div>
        </Link>

        {/* Mode Switcher */}
        <ModeSwitcher />

        {/* Action Controls */}
        <div className="flex items-center gap-2">

          {/* Quick link to Employer Dashboard if logged in as Employer */}
          {user && (user.role === 'employer' || user.role === 'admin') && (
            <Link
              to="/employer/dashboard"
              className="hidden md:flex bg-blue-50 hover:bg-blue-100 text-[#1D4ED8] font-heading font-bold text-xs px-3 py-1.5 rounded-xl border border-blue-200 items-center gap-1.5 transition-colors"
            >
              <Building2 className="w-3.5 h-3.5" />
              <span>{t('employer_dashboard', 'Employer Dashboard')}</span>
            </Link>
          )}
          
          {/* Notification Bell Dropdown (Module 21) */}
          <div className="relative">
            <button
              onClick={() => setNotifMenuOpen(!notifMenuOpen)}
              className="bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 p-2 rounded-xl text-xs font-semibold relative transition-colors"
              title="Notifications"
            >
              <Bell className="w-4.5 h-4.5 text-slate-700" />
              {unreadCount > 0 && (
                <span className="absolute -top-1.5 -right-1.5 bg-red-600 text-white font-mono-num text-[10px] font-extrabold px-1.5 py-0.5 rounded-full flex items-center justify-center min-w-[18px] shadow-sm animate-pulse">
                  {unreadCount}
                </span>
              )}
            </button>

            {notifMenuOpen && (
              <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white border border-slate-200 rounded-3xl shadow-2xl z-50 p-4 text-xs space-y-3">
                <div className="font-heading font-bold text-slate-900 pb-2 border-b border-slate-100 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Bell className="w-4 h-4 text-[#1D4ED8]" />
                    <span className="text-sm">{t('notifications', 'Notifications')}</span>
                    {unreadCount > 0 && (
                      <span className="bg-red-100 text-red-700 text-[10px] font-mono-num font-bold px-2 py-0.5 rounded-full">
                        {unreadCount} unread
                      </span>
                    )}
                  </div>

                  {unreadCount > 0 && (
                    <button
                      onClick={handleMarkAllRead}
                      className="text-[11px] text-[#1D4ED8] hover:underline font-bold"
                    >
                      {t('mark_all_read', 'Mark All Read')}
                    </button>
                  )}
                </div>

                <div className="max-h-72 overflow-y-auto space-y-2.5 pr-1">
                  {notifications.length === 0 ? (
                    <p className="text-center py-6 text-slate-400 text-xs">{t('no_notifications', 'No notifications yet.')}</p>
                  ) : (
                    notifications.map((n) => (
                      <div
                        key={n.id}
                        onClick={() => handleNotificationClick(n)}
                        className={`p-3 rounded-2xl border transition-all cursor-pointer space-y-1 ${
                          !n.read ? 'bg-blue-50/60 border-blue-200' : 'bg-slate-50 border-slate-100 hover:bg-slate-100'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-heading font-bold text-slate-900 text-xs flex items-center gap-1.5">
                            {!n.read && <span className="w-2 h-2 rounded-full bg-[#1D4ED8] shrink-0" />}
                            {n.type === 'new_application' ? '📄 New Applicant Received' :
                             n.type === 'application_status' ? '📋 Application Status Update' :
                             n.type === 'urgent_job' ? '⚡ Urgent Job Alert' : '🔔 Notification'}
                          </span>
                          <span className="text-[10px] text-slate-400 font-mono-num">
                            {new Date(n.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </div>

                        <p className="text-[11px] text-slate-700 leading-snug">
                          {n.type === 'new_application'
                            ? `🔔 ${n.payload?.applicantName || 'A candidate'} applied for your "${n.payload?.jobTitle || 'job'}" position.`
                            : n.type === 'application_status'
                            ? `Your application for "${n.payload?.jobTitle}" was updated to ${n.payload?.status}.`
                            : n.payload?.jobTitle ? `${n.payload.jobTitle} in ${n.payload.area}` : 'System Notification'}
                        </p>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Language Selector Dropdown */}
          <div className="relative">
            <select
              value={lang}
              onChange={(e) => changeLanguage(e.target.value)}
              className="bg-slate-50 border border-slate-200 text-slate-700 text-xs font-semibold rounded-xl px-2.5 py-1.5 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
            >
              <option value="en">EN</option>
              <option value="hi">हिंदी</option>
              <option value="kn">ಕನ್ನಡ</option>
            </select>
          </div>

          {/* Login / Register Link — only when logged out */}
          {!user && (
            <Link
              to="/auth"
              className="bg-[#1D4ED8] hover:bg-blue-800 text-white font-heading font-bold text-xs px-3.5 py-2 rounded-xl shadow-sm transition-all flex items-center gap-1"
            >
              <UserCheck className="w-4 h-4" />
              <span className="hidden sm:inline">{t('login_register', 'Login / Register')}</span>
            </Link>
          )}

          {/* Account Menu */}
          {user && (
            <div className="relative">
              <button
                onClick={() => setAccountMenuOpen(!accountMenuOpen)}
                className="bg-blue-50 hover:bg-blue-100 border border-blue-200 text-[#1D4ED8] text-xs font-semibold pl-1 pr-2.5 py-1.5 rounded-xl flex items-center gap-1.5"
              >
                {user?.profilePhotoUrl ? (
                  <img src={`${user.profilePhotoUrl.startsWith('http') ? '' : API_BASE.replace('/api', '')}${user.profilePhotoUrl}`} alt="" className="w-6 h-6 rounded-full object-cover border border-blue-200" />
                ) : (
                  <UserCheck className="w-4 h-4 ml-1" />
                )}
                <span className="hidden lg:inline max-w-[110px] truncate">{user.name.split(' ')[0]}</span>
                <ChevronDown className="w-3.5 h-3.5" />
              </button>

              {accountMenuOpen && (
                <div className="absolute right-0 mt-2 w-64 bg-white border border-slate-200 rounded-2xl shadow-xl z-50 p-2 text-xs">

                  <div className="px-3 py-2 border-b border-slate-100 mb-1">
                    <div className="font-heading font-bold text-slate-800 truncate">{(user?.name || 'SkillBridge Member')}</div>
                    <div className="text-[10px] text-slate-400 truncate">{user?.headline || (user?.role === 'employer' ? 'Employer' : user?.role === 'admin' ? 'Administrator' : 'SkillBridge Member')}</div>
                  </div>

                  {user?.role === 'employer' ? (
                    <>
                      <Link
                        to="/employer/dashboard"
                        onClick={() => setAccountMenuOpen(false)}
                        className="w-full text-left px-3 py-2 rounded-xl hover:bg-blue-50 flex items-center gap-2 text-[#1D4ED8] font-bold"
                      >
                        <Building2 className="w-4 h-4 text-[#1D4ED8]" />
                        <span>My Dashboard (Employer)</span>
                      </Link>
                      <Link
                        to="/post-job"
                        onClick={() => setAccountMenuOpen(false)}
                        className="w-full text-left px-3 py-2 rounded-xl hover:bg-slate-50 flex items-center gap-2 text-slate-700 font-semibold"
                      >
                        <PlusCircle className="w-4 h-4 text-emerald-600" />
                        <span>Post a Job</span>
                      </Link>
                    </>
                  ) : user?.role === 'admin' ? (
                    <>
                      <Link
                        to="/admin"
                        onClick={() => setAccountMenuOpen(false)}
                        className="w-full text-left px-3 py-2 rounded-xl hover:bg-blue-50 flex items-center gap-2 text-[#1D4ED8] font-bold"
                      >
                        <Layers className="w-4 h-4 text-[#1D4ED8]" />
                        <span>Admin Dashboard</span>
                      </Link>
                      <Link
                        to="/employer/dashboard"
                        onClick={() => setAccountMenuOpen(false)}
                        className="w-full text-left px-3 py-2 rounded-xl hover:bg-slate-50 flex items-center gap-2 text-slate-700 font-semibold"
                      >
                        <Building2 className="w-4 h-4 text-slate-600" />
                        <span>Employer Dashboard View</span>
                      </Link>
                    </>
                  ) : (
                    <>
                      <Link
                        to="/"
                        onClick={() => setAccountMenuOpen(false)}
                        className="w-full text-left px-3 py-2 rounded-xl hover:bg-blue-50 flex items-center gap-2 text-[#1D4ED8] font-bold"
                      >
                        <LayoutDashboard className="w-4 h-4 text-[#1D4ED8]" />
                        <span>My Dashboard / Job Feed</span>
                      </Link>
                      <Link
                        to="/applications"
                        onClick={() => setAccountMenuOpen(false)}
                        className="w-full text-left px-3 py-2 rounded-xl hover:bg-slate-50 flex items-center gap-2 text-slate-700 font-semibold"
                      >
                        <Briefcase className="w-4 h-4 text-slate-600" />
                        <span>My Applications Pipeline</span>
                      </Link>
                    </>
                  )}

                  <Link
                    to="/profile"
                    onClick={() => setAccountMenuOpen(false)}
                    className="w-full text-left px-3 py-2 rounded-xl hover:bg-slate-50 flex items-center gap-2 text-slate-700 font-semibold"
                  >
                    <UserCheck className="w-4 h-4 text-slate-600" />
                    <span>My Profile</span>
                  </Link>

                  <button
                    onClick={() => {
                      setAccountMenuOpen(false);
                      logout();
                      navigate('/auth');
                    }}
                    className="w-full text-left px-3 py-2 rounded-xl hover:bg-red-50 flex items-center gap-2 text-red-600 font-bold mt-1"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>Logout</span>
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
