import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { ModeSwitcher } from '../common/ModeSwitcher';
import { Home, Rss, Briefcase, GraduationCap, MessageSquare, User, UserCheck, Search } from 'lucide-react';
import { Link, NavLink, useNavigate } from 'react-router-dom';

export const LinkedInHeader = () => {
  const { user, mode } = useAuth();
  const { lang, changeLanguage } = useLanguage();
  const navigate = useNavigate();

  const [searchQuery, setSearchQuery] = useState('');

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/jobs?q=${encodeURIComponent(searchQuery)}`);
    }
  };

  return (
    <header className="bg-[#1E3A8A] text-white sticky top-0 z-40 shadow-md border-b border-blue-900">
      <div className="max-w-6xl mx-auto px-4 py-2 flex items-center justify-between gap-3">
        
        {/* Brand & Global Search */}
        <div className="flex items-center gap-3">
          <Link to="/" className="flex items-center gap-2 flex-shrink-0 group">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-[#0EA5E9] to-[#1D4ED8] text-white flex items-center justify-center font-heading font-extrabold text-lg shadow-md group-hover:scale-105 transition-transform">
              SB
            </div>
            <div className="hidden lg:block">
              <h1 className="font-heading font-bold text-base tracking-tight text-white leading-tight flex items-center gap-1">
                SkillBridge
                <span className="text-[9px] bg-blue-500/30 text-sky-200 font-bold px-1.5 py-0.2 rounded border border-sky-300/30 font-mono-num">
                  2.0 Hubli
                </span>
              </h1>
              <p className="text-[9px] text-blue-200 font-medium">Bridge skills to opportunities</p>
            </div>
          </Link>

          {/* LinkedIn-style Search Bar */}
          <form onSubmit={handleSearchSubmit} className="relative hidden md:flex items-center">
            <Search className="w-4 h-4 text-blue-300 absolute left-3" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search skills, jobs, companies..."
              className="bg-blue-950/60 border border-blue-800/80 text-white placeholder-blue-300/70 text-xs rounded-xl pl-9 pr-4 py-1.5 w-60 focus:outline-none focus:ring-2 focus:ring-[#0EA5E9]"
            />
          </form>
        </div>

        {/* Navigation Items (LinkedIn Desktop Style) */}
        <nav className="hidden md:flex items-center gap-1 lg:gap-2">
          <NavLink to="/" className={({ isActive }) => `flex flex-col items-center px-2.5 py-1 rounded-lg text-xs font-semibold font-heading transition-colors ${isActive ? 'text-white border-b-2 border-[#0EA5E9]' : 'text-blue-200 hover:text-white'}`}>
            <Home className="w-4 h-4 mb-0.5" />
            <span>Home</span>
          </NavLink>

          <NavLink to="/jobs" className={({ isActive }) => `flex flex-col items-center px-2.5 py-1 rounded-lg text-xs font-semibold font-heading transition-colors ${isActive ? 'text-white border-b-2 border-[#0EA5E9]' : 'text-blue-200 hover:text-white'}`}>
            <Briefcase className="w-4 h-4 mb-0.5" />
            <span>Jobs</span>
          </NavLink>

          <NavLink to="/applications" className={({ isActive }) => `flex flex-col items-center px-2.5 py-1 rounded-lg text-xs font-semibold font-heading transition-colors ${isActive ? 'text-white border-b-2 border-[#0EA5E9]' : 'text-blue-200 hover:text-white'}`}>
            <Rss className="w-4 h-4 mb-0.5" />
            <span>Pipeline</span>
          </NavLink>

          <NavLink to="/messages" className={({ isActive }) => `flex flex-col items-center px-2.5 py-1 rounded-lg text-xs font-semibold font-heading transition-colors ${isActive ? 'text-white border-b-2 border-[#0EA5E9]' : 'text-blue-200 hover:text-white'}`}>
            <MessageSquare className="w-4 h-4 mb-0.5" />
            <span>Messaging</span>
          </NavLink>

          <NavLink to="/learn" className={({ isActive }) => `flex flex-col items-center px-2.5 py-1 rounded-lg text-xs font-semibold font-heading transition-colors ${isActive ? 'text-white border-b-2 border-[#0EA5E9]' : 'text-blue-200 hover:text-white'}`}>
            <GraduationCap className="w-4 h-4 mb-0.5" />
            <span>Learn</span>
          </NavLink>

          <NavLink to="/profile" className={({ isActive }) => `flex flex-col items-center px-2.5 py-1 rounded-lg text-xs font-semibold font-heading transition-colors ${isActive ? 'text-white border-b-2 border-[#0EA5E9]' : 'text-blue-200 hover:text-white'}`}>
            <User className="w-4 h-4 mb-0.5" />
            <span>Me</span>
          </NavLink>
        </nav>

        {/* Right Action Controls */}
        <div className="flex items-center gap-2">
          
          {/* Mode Switcher */}
          <ModeSwitcher />

          {/* Language Selector */}
          <select
            value={lang}
            onChange={(e) => changeLanguage(e.target.value)}
            className="bg-blue-950/80 border border-blue-800 text-white text-xs font-semibold rounded-lg px-2 py-1.5 focus:outline-none focus:ring-2 focus:ring-[#0EA5E9]"
          >
            <option value="en">EN</option>
            <option value="hi">हिंदी</option>
            <option value="kn">ಕನ್ನಡ</option>
          </select>

          {/* Account indicator — links to profile when logged in */}
          {user && (
            <Link
              to="/profile"
              className="bg-blue-900/80 hover:bg-blue-800 border border-blue-700 text-white text-xs font-semibold px-2.5 py-1.5 rounded-lg flex items-center gap-1"
            >
              <UserCheck className="w-3.5 h-3.5 text-sky-300" />
              <span className="hidden sm:inline">{user.name.split(' ')[0]}</span>
            </Link>
          )}
        </div>

      </div>
    </header>
  );
};
