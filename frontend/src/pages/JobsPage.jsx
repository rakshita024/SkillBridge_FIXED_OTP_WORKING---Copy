import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { JobCard } from '../components/cards/JobCard';
import { Search, Mic, MapPin, Filter, Zap, SlidersHorizontal, ArrowUpDown, Briefcase, Wrench, Home as HomeIcon } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';

export const JobsPage = () => {
  const { mode, API_BASE } = useAuth();
  const { t } = useLanguage();
  const [searchParams] = useSearchParams();

  const [query, setQuery] = useState(searchParams.get('q') || '');
  const [categoryFilter, setCategoryFilter] = useState(searchParams.get('category') || '');
  const [areaFilter, setAreaFilter] = useState(searchParams.get('area') || '');
  const [skillFilter, setSkillFilter] = useState(searchParams.get('skill') || '');
  const [sortOption, setSortOption] = useState('skill');
  const [urgentOnly, setUrgentOnly] = useState(false);
  const [womenOnly, setWomenOnly] = useState(false);
  const [workModeFilter, setWorkModeFilter] = useState('');
  const [isListening, setIsListening] = useState(false);

  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const qParam = searchParams.get('q');
    const areaParam = searchParams.get('area');
    const catParam = searchParams.get('category');
    const skillParam = searchParams.get('skill');
    const urgentParam = searchParams.get('urgent');
    const womenParam = searchParams.get('womenOnly');
    if (qParam !== null) setQuery(qParam);
    if (areaParam !== null) setAreaFilter(areaParam);
    if (catParam !== null) setCategoryFilter(catParam);
    if (skillParam !== null) setSkillFilter(skillParam);
    if (urgentParam !== null) setUrgentOnly(urgentParam === 'true');
    if (womenParam !== null) setWomenOnly(womenParam === 'true');
  }, [searchParams]);

  useEffect(() => {
    fetchJobs();
  }, [mode, categoryFilter, query, areaFilter, skillFilter, sortOption, urgentOnly, womenOnly, workModeFilter]);

  const fetchJobs = async () => {
    setLoading(true);
    try {
      let url = `${API_BASE}/jobs?sort=${sortOption}`;
      if (categoryFilter) url += `&category=${categoryFilter}`;
      if (query) url += `&q=${encodeURIComponent(query)}`;
      if (areaFilter) url += `&area=${encodeURIComponent(areaFilter)}`;
      if (skillFilter) url += `&skill=${encodeURIComponent(skillFilter)}`;
      if (urgentOnly) url += `&urgent=true`;
      if (womenOnly) url += `&womenOnly=true`;
      if (workModeFilter) url += `&workMode=${encodeURIComponent(workModeFilter)}`;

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

  const handleVoiceSearch = () => {
    if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
      alert("Voice search is not supported in this browser.");
      return;
    }

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    const recognition = new SpeechRecognition();
    recognition.lang = 'en-IN';
    recognition.continuous = false;

    recognition.onstart = () => setIsListening(true);
    recognition.onend = () => setIsListening(false);
    recognition.onresult = (event) => {
      const transcript = event.results[0][0].transcript;
      setQuery(transcript);
    };

    recognition.start();
  };

  const trades = ['Electrician', 'Plumber', 'Carpenter', 'Mechanic', 'Painter', 'Welder', 'Tailor', 'Technician'];
  const areas = ['Vidyanagar', 'Gokul Road', 'Old Hubli', 'Keshwapur', 'Dharwad', 'Navanagar', 'Unkal'];

  return (
    <div className="w-full max-w-[1600px] mx-auto px-4 md:px-8 py-6 space-y-6 pb-24">
      
      {/* Header & Voice Search */}
      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-heading font-extrabold text-2xl md:text-3xl text-slate-900">
              {t('jobs', 'Jobs Feed & Opportunity Directory')}
            </h2>
            <p className="text-xs md:text-sm text-slate-500">
              {t('ranked_by_skill', 'Ranked by skill match, Trust Score & distance in Hubli-Dharwad')}
            </p>
          </div>

          <span className="font-mono-num text-xs font-bold text-[#1D4ED8] bg-blue-50 border border-blue-200 px-3.5 py-1.5 rounded-full shrink-0">
            {jobs.length} Opportunities Available
          </span>
        </div>

        {/* Search Bar with Voice Input */}
        <div className="relative flex items-center">
          <Search className="w-5 h-5 text-slate-400 absolute left-3.5" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('search_placeholder', 'Search electrician, developer, area...')}
            className="w-full pl-11 pr-14 py-3.5 text-sm bg-white border border-slate-200 rounded-2xl focus:ring-2 focus:ring-[#1D4ED8] focus:outline-none shadow-sm text-slate-900 font-medium"
          />
          <button
            onClick={handleVoiceSearch}
            className={`absolute right-3.5 p-2 rounded-xl transition-all ${
              isListening ? 'bg-red-500 text-white animate-bounce' : 'bg-slate-100 text-slate-600 hover:text-[#1D4ED8]'
            }`}
            title="Voice Search"
          >
            <Mic className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Adaptive Category & Search Filters Bar */}
      <div className="bg-white p-4 md:p-5 rounded-3xl border border-slate-200 shadow-sm space-y-4">
        
        {/* Work Category Pills */}
        <div className="flex items-center justify-between flex-wrap gap-2 pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2 flex-wrap">
            <button
              onClick={() => setCategoryFilter('')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all ${
                categoryFilter === '' ? 'bg-[#1D4ED8] text-white shadow-xs' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              All Categories
            </button>
            <button
              onClick={() => setCategoryFilter('professional')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all ${
                categoryFilter === 'professional' ? 'bg-blue-600 text-white shadow-xs' : 'bg-blue-50 text-blue-800 hover:bg-blue-100'
              }`}
            >
              💼 {t('professional_jobs', 'Professional Jobs')}
            </button>
            <button
              onClick={() => setCategoryFilter('skilled')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all ${
                categoryFilter === 'skilled' ? 'bg-amber-600 text-white shadow-xs' : 'bg-amber-50 text-amber-800 hover:bg-amber-100'
              }`}
            >
              🔧 {t('skilled_works', 'Skilled Works')}
            </button>
            <button
              onClick={() => setCategoryFilter('general')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all ${
                categoryFilter === 'general' ? 'bg-emerald-600 text-white shadow-xs' : 'bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
              }`}
            >
              🏡 {t('general_local_works', 'General / Local Works')}
            </button>
          </div>

          {(categoryFilter || areaFilter || skillFilter || urgentOnly || womenOnly || workModeFilter || query) && (
            <button
              onClick={() => {
                setCategoryFilter('');
                setAreaFilter('');
                setSkillFilter('');
                setUrgentOnly(false);
                setWomenOnly(false);
                setWorkModeFilter('');
                setQuery('');
              }}
              className="text-[#DC2626] text-xs font-bold hover:underline"
            >
              Reset Filters
            </button>
          )}
        </div>

        {/* Multi-Filter Dropdowns & Sorting */}
        <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
          
          <div className="flex items-center gap-2 flex-wrap">
            {/* Area Filter */}
            <select
              value={areaFilter}
              onChange={(e) => setAreaFilter(e.target.value)}
              className="bg-slate-50 border border-slate-200 text-slate-700 font-semibold rounded-xl px-3 py-2 focus:outline-none"
            >
              <option value="">All Areas (Hubli-Dharwad)</option>
              {areas.map(a => <option key={a} value={a}>{a}</option>)}
            </select>

            {/* Skill Filter */}
            <select
              value={skillFilter}
              onChange={(e) => setSkillFilter(e.target.value)}
              className="bg-slate-50 border border-slate-200 text-slate-700 font-semibold rounded-xl px-3 py-2 focus:outline-none"
            >
              <option value="">All Skills</option>
              {trades.map(t => <option key={t} value={t}>{t}</option>)}
            </select>

            {/* Urgent & Women Only Toggles */}
            <button
              onClick={() => setUrgentOnly(!urgentOnly)}
              className={`px-3 py-2 rounded-xl border font-bold transition-all ${
                urgentOnly ? 'bg-amber-100 border-amber-300 text-amber-900' : 'bg-slate-50 border-slate-200 text-slate-600'
              }`}
            >
              ⚡ Urgent Only
            </button>

            <button
              onClick={() => setWomenOnly(!womenOnly)}
              className={`px-3 py-2 rounded-xl border font-bold transition-all ${
                womenOnly ? 'bg-pink-100 border-pink-300 text-pink-900' : 'bg-slate-50 border-slate-200 text-slate-600'
              }`}
            >
              👩 {t('women_only', 'Women Only')}
            </button>
          </div>

          {/* Sorting Dropdown */}
          <div className="flex items-center gap-2">
            <span className="text-slate-500 font-semibold flex items-center gap-1">
              <ArrowUpDown className="w-3.5 h-3.5" />
              <span>Sort by:</span>
            </span>
            <select
              value={sortOption}
              onChange={(e) => setSortOption(e.target.value)}
              className="bg-blue-50 border border-blue-200 text-[#1D4ED8] font-bold rounded-xl px-3 py-2 focus:outline-none"
            >
              <option value="skill">Skill Relevance Match</option>
              <option value="location">Location Distance (Closest)</option>
              <option value="newest">Newest Postings</option>
              <option value="employer">Employer / Company Name</option>
            </select>
          </div>

        </div>

      </div>

      {/* Full Tile Results Feed */}
      {loading ? (
        <div className="text-center py-16 text-slate-400 text-sm">Searching opportunities...</div>
      ) : jobs.length === 0 ? (
        <div className="bg-white rounded-3xl p-12 text-center border border-slate-200 space-y-2">
          <p className="text-slate-800 font-heading font-bold text-lg">No matching jobs found</p>
          <p className="text-slate-500 text-xs">Try selecting another work category or clearing search filters.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {jobs.map(job => (
            <JobCard key={job.id} job={job} />
          ))}
        </div>
      )}

    </div>
  );
};
