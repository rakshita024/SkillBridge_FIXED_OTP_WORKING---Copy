import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { JobCard } from '../components/cards/JobCard';
import { LeftProfileCard } from '../components/layout/LeftProfileCard';
import { VerifiedRibbon } from '../components/common/VerifiedRibbon';
import { TrustScoreGauge } from '../components/common/TrustScoreGauge';
import {
  Search, Zap, CheckCircle2, MapPin, Sparkles, Clock, MessageSquare,
  ArrowRight, Briefcase, Wrench, Home as HomeIcon, Filter, Layers
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';

import { EasyWorkerDashboard } from './EasyWorkerDashboard';

export const HomePage = () => {
  const { user, mode, API_BASE, token } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();

  if (mode === 'easy') {
    return <EasyWorkerDashboard />;
  }

  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [isAvailable, setIsAvailable] = useState(Boolean(user?.availableUntil && new Date(user.availableUntil) > new Date()));

  useEffect(() => {
    fetchJobs();
  }, [mode, selectedCategory]);

  const fetchJobs = async () => {
    setLoading(true);
    try {
      let url = `${API_BASE}/jobs`;
      if (selectedCategory !== 'all') {
        url += `?category=${selectedCategory}`;
      }
      const res = await fetch(url);
      if (res.ok) {
        const data = await res.json();
        setJobs(data);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleToggleAvailable = async () => {
    const nextState = !isAvailable;
    setIsAvailable(nextState);
    try {
      await fetch(`${API_BASE}/users/available-now`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ available: nextState })
      });
    } catch (e) {
      console.error(e);
    }
  };

  const isInformal = mode === 'informal';
  const urgentJobs = jobs.filter(j => j.urgent);

  return (
    <div className="w-full max-w-[1600px] mx-auto px-4 md:px-8 py-6 space-y-6 pb-24">
      
      {/* Full-Screen Dashboard Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        
        {/* Left Sidebar Profile / Dashboard Quick Card */}
        {user && (
          <div className="hidden lg:block lg:col-span-1">
            <LeftProfileCard onOpenReferral={() => navigate('/profile')} />
          </div>
        )}

        {/* Main Content Dashboard */}
        <div className={`space-y-6 ${user ? 'lg:col-span-3' : 'lg:col-span-4'}`}>
          
          {/* Mode-Adaptive Hero Card */}
          <div className={`rounded-3xl p-6 md:p-8 text-white shadow-xl relative overflow-hidden transition-all ${
            isInformal
              ? 'bg-gradient-to-br from-[#0EA5E9] via-[#1D4ED8] to-[#1E3A8A]'
              : 'bg-gradient-to-br from-[#1E3A8A] via-[#1D4ED8] to-[#0F172A]'
          }`}>
            <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
              <div className="space-y-3 max-w-2xl">
                <div className="inline-flex items-center gap-1.5 bg-white/10 backdrop-blur-md px-3.5 py-1 rounded-full text-xs font-semibold text-sky-100 border border-white/20">
                  <Sparkles className="w-4 h-4 text-amber-300" />
                  <span>{t('pilot_city', 'Pilot City: Hubli-Dharwad • Trust-Driven Platform')}</span>
                </div>

                <h2 className="font-heading font-extrabold text-2xl md:text-3xl lg:text-4xl leading-tight text-white">
                  {isInformal
                    ? t('informal_hero_title', 'Prove your skills with work proof & get hired nearby!')
                    : t('professional_hero_title', 'Connect your resume & credentials directly to top employers!')}
                </h2>

                <p className="text-sm md:text-base text-blue-100 leading-relaxed">
                  {isInformal
                    ? t('informal_hero_desc', 'Upload photo/video proof, earn verified ITI badges, and get daily/monthly jobs across Vidyanagar & Gokul Road.')
                    : t('professional_hero_desc', 'Apply with verified degree certificates, track multi-stage interviews, and explore CTC offers.')}
                </p>

                {/* Available Now Toggle */}
                {user?.role === 'seeker' && (
                  <div className="pt-2">
                    <button
                      onClick={handleToggleAvailable}
                      className={`px-5 py-3 rounded-2xl font-heading font-bold text-xs md:text-sm flex items-center gap-2.5 transition-all shadow-md ${
                        isAvailable
                          ? 'bg-emerald-500 text-white animate-pulse'
                          : 'bg-white/20 hover:bg-white/30 text-white border border-white/30'
                      }`}
                    >
                      <span className={`w-3 h-3 rounded-full ${isAvailable ? 'bg-white' : 'bg-emerald-400'}`} />
                      <span>{isAvailable ? t('available_now', 'AVAILABLE NOW (Active 4 hrs top search)') : t('available_now', 'Set "Available Now" Status')}</span>
                    </button>
                  </div>
                )}
              </div>

              {/* Quick Profile Trust Score Gauge Card */}
              {user && (
                <div className="bg-white/10 backdrop-blur-md border border-white/20 rounded-2xl p-5 flex flex-col items-center justify-center text-center shrink-0 min-w-[180px]">
                  <div className="text-xs text-blue-200 font-medium mb-1">{t('your_trust_score', 'Your Trust Score')}</div>
                  <div className="font-mono-num text-4xl font-extrabold text-white mb-2">
                    {user?.trustScore ?? 0}
                  </div>
                  {user?.trustScoreLevel && (
                    <div className="text-[11px] text-blue-100 font-semibold mb-1.5">{user.trustScoreLevel}</div>
                  )}
                  <VerifiedRibbon size="sm" text={user?.verifiedEmployer ? t('verified_employer', 'Verified Employer') : t('verified', 'Verified Seeker')} />
                </div>
              )}
            </div>
          </div>

          {/* 3 Main Work Categories Tile Selector */}
          <div className="space-y-3">
            <h3 className="font-heading font-bold text-lg text-slate-900 flex items-center gap-2">
              <Layers className="w-5 h-5 text-[#1D4ED8]" />
              <span>Explore Work Categories</span>
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              
              {/* Category 1: Professional Jobs */}
              <div
                onClick={() => setSelectedCategory(selectedCategory === 'professional' ? 'all' : 'professional')}
                className={`cursor-pointer rounded-2xl p-5 border transition-all flex flex-col justify-between space-y-3 shadow-xs hover:shadow-md ${
                  selectedCategory === 'professional'
                    ? 'bg-blue-600 text-white border-blue-700 ring-2 ring-blue-400'
                    : 'bg-white text-slate-900 border-slate-200 hover:border-blue-300'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className={`p-3 rounded-xl ${selectedCategory === 'professional' ? 'bg-white/20 text-white' : 'bg-blue-50 text-[#1D4ED8]'}`}>
                    <Briefcase className="w-6 h-6" />
                  </div>
                  <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${selectedCategory === 'professional' ? 'bg-white/20 text-white' : 'bg-blue-50 text-[#1D4ED8]'}`}>
                    Admin Verified
                  </span>
                </div>
                <div>
                  <h4 className="font-heading font-bold text-base">{t('professional_jobs', 'Professional Jobs')}</h4>
                  <p className={`text-xs mt-1 ${selectedCategory === 'professional' ? 'text-blue-100' : 'text-slate-500'}`}>
                    Software Developer, Accountant, Teacher, Engineer, Office Staff, Data Entry
                  </p>
                </div>
              </div>

              {/* Category 2: Skilled Works */}
              <div
                onClick={() => setSelectedCategory(selectedCategory === 'skilled' ? 'all' : 'skilled')}
                className={`cursor-pointer rounded-2xl p-5 border transition-all flex flex-col justify-between space-y-3 shadow-xs hover:shadow-md ${
                  selectedCategory === 'skilled'
                    ? 'bg-amber-600 text-white border-amber-700 ring-2 ring-amber-400'
                    : 'bg-white text-slate-900 border-slate-200 hover:border-amber-300'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className={`p-3 rounded-xl ${selectedCategory === 'skilled' ? 'bg-white/20 text-white' : 'bg-amber-50 text-amber-600'}`}>
                    <Wrench className="w-6 h-6" />
                  </div>
                  <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${selectedCategory === 'skilled' ? 'bg-white/20 text-white' : 'bg-amber-50 text-amber-700'}`}>
                    Skilled Trade
                  </span>
                </div>
                <div>
                  <h4 className="font-heading font-bold text-base">{t('skilled_works', 'Skilled Works')}</h4>
                  <p className={`text-xs mt-1 ${selectedCategory === 'skilled' ? 'text-amber-100' : 'text-slate-500'}`}>
                    Plumber, Electrician, Carpenter, Mechanic, Painter, Welder, Tailor
                  </p>
                </div>
              </div>

              {/* Category 3: General / Local Works */}
              <div
                onClick={() => setSelectedCategory(selectedCategory === 'general' ? 'all' : 'general')}
                className={`cursor-pointer rounded-2xl p-5 border transition-all flex flex-col justify-between space-y-3 shadow-xs hover:shadow-md ${
                  selectedCategory === 'general'
                    ? 'bg-emerald-600 text-white border-emerald-700 ring-2 ring-emerald-400'
                    : 'bg-white text-slate-900 border-slate-200 hover:border-emerald-300'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className={`p-3 rounded-xl ${selectedCategory === 'general' ? 'bg-white/20 text-white' : 'bg-emerald-50 text-[#16A34A]'}`}>
                    <HomeIcon className="w-6 h-6" />
                  </div>
                  <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${selectedCategory === 'general' ? 'bg-white/20 text-white' : 'bg-emerald-50 text-[#16A34A]'}`}>
                    Local Daily
                  </span>
                </div>
                <div>
                  <h4 className="font-heading font-bold text-base">{t('general_local_works', 'General / Local Works')}</h4>
                  <p className={`text-xs mt-1 ${selectedCategory === 'general' ? 'text-emerald-100' : 'text-slate-500'}`}>
                    House cleaning, Gardening, Delivery/helper, Agricultural work, Assistance
                  </p>
                </div>
              </div>

            </div>
          </div>

          {/* Urgent Jobs Section */}
          {urgentJobs.length > 0 && (
            <div className="bg-amber-50 border-2 border-amber-300 rounded-3xl p-5">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2 text-amber-900 font-heading font-bold text-base md:text-lg">
                  <Zap className="w-5 h-5 fill-amber-500 text-amber-600" />
                  <span>{t('urgent_broadcasts', 'Urgent Broadcasts ("Need It Now")')}</span>
                </div>
                <span className="text-xs font-mono-num text-amber-800 bg-amber-200/80 px-3 py-1 rounded-full font-bold">
                  {urgentJobs.length} {t('urgent_jobs', 'Urgent Listings')}
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {urgentJobs.map(job => (
                  <JobCard key={job.id} job={job} />
                ))}
              </div>
            </div>
          )}

          {/* Full Search Bar */}
          <div className="bg-white rounded-2xl p-3 border border-slate-200 shadow-sm flex items-center gap-3">
            <Search className="w-5 h-5 text-slate-400 ml-2 shrink-0" />
            <input
              type="text"
              placeholder={t('search_placeholder', 'Search electrician, developer, area...')}
              className="w-full text-sm font-medium bg-transparent border-none focus:outline-none text-slate-900 placeholder:text-slate-400"
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  navigate(`/jobs?q=${encodeURIComponent(e.target.value)}`);
                }
              }}
            />
            <button
              onClick={() => navigate('/jobs')}
              className="bg-[#1D4ED8] hover:bg-blue-800 text-white font-heading font-bold text-xs px-5 py-3 rounded-xl transition-colors shrink-0 shadow-xs"
            >
              {t('explore_all', 'Explore All')}
            </button>
          </div>

          {/* AI Skill Recommendation Feed Section */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-heading font-bold text-xl text-slate-900 flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-[#1D4ED8]" />
                  <span>{t('jobs_picked_for_you', 'Jobs Picked For You')}</span>
                </h3>
                <p className="text-xs text-slate-500">
                  {user?.primarySkill
                    ? `Primarily matching your primary skill "${user.primarySkill}" in ${user.area || 'Hubballi'}`
                    : 'Smart matched based on your skills & location'}
                </p>
              </div>
              <Link to="/jobs" className="text-xs font-bold text-[#1D4ED8] hover:underline flex items-center gap-1">
                <span>View Feed</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            {loading ? (
              <div className="text-center py-12 text-slate-400 text-sm">Loading jobs...</div>
            ) : jobs.length === 0 ? (
              <div className="bg-white rounded-2xl p-10 text-center border border-slate-200">
                <p className="text-slate-500 text-sm">No listings available for the selected category right now.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {jobs.slice(0, 9).map(job => (
                  <JobCard key={job.id} job={job} />
                ))}
              </div>
            )}
          </div>

          {/* BridgeBot AI Floating Assistant Trigger Banner */}
          <div className="bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200 rounded-3xl p-5 flex items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-[#1D4ED8] text-white flex items-center justify-center font-heading font-extrabold text-base shadow-md">
                BB
              </div>
              <div>
                <h4 className="font-heading font-bold text-slate-900 text-base">{t('need_help_bot', 'Need help? Ask BridgeBot AI')}</h4>
                <p className="text-xs text-slate-600">Instant answers on Trust Scores, Verification & Jobs</p>
              </div>
            </div>
            <Link
              to="/chatbot"
              className="bg-[#1D4ED8] hover:bg-blue-800 text-white text-xs font-bold px-4 py-2.5 rounded-xl flex items-center gap-1.5 shrink-0 shadow-sm"
            >
              <MessageSquare className="w-4 h-4" />
              <span>{t('chat_ai', 'Chat AI')}</span>
            </Link>
          </div>

        </div>

      </div>

    </div>
  );
};
