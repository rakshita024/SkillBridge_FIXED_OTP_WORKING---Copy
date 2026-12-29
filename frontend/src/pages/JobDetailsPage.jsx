import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { VerifiedRibbon } from '../components/common/VerifiedRibbon';
import { CandidateCard } from '../components/cards/CandidateCard';
import { LocationMapModal } from '../components/common/LocationMapModal';
import { MapPin, Building2, Zap, AlertTriangle, Send, CheckCircle2, Sparkles, ArrowLeft, Map, Navigation, ShieldCheck } from 'lucide-react';

export const JobDetailsPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, token, API_BASE } = useAuth();
  const { t } = useLanguage();

  const [job, setJob] = useState(null);
  const [candidates, setCandidates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [applyModalOpen, setApplyModalOpen] = useState(false);
  const [applyMessage, setApplyMessage] = useState('');
  const [applied, setApplied] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [mapModalOpen, setMapModalOpen] = useState(false);

  useEffect(() => {
    fetchJobDetails();
  }, [id]);

  const fetchJobDetails = async () => {
    const activeToken = token || localStorage.getItem('skillbridge_token');
    try {
      const res = await fetch(`${API_BASE}/jobs/${id}`, {
        headers: activeToken ? { Authorization: `Bearer ${activeToken}` } : {}
      });
      if (res.ok) {
        const data = await res.json();
        setJob(data);

        if (user && (user.id === data.employerId || user.role === 'admin')) {
          fetchSmartMatches(data.id, activeToken);
        }
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const fetchSmartMatches = async (jobId, authToken) => {
    try {
      const res = await fetch(`${API_BASE}/jobs/${jobId}/matches`, {
        headers: { Authorization: `Bearer ${authToken}` }
      });
      if (res.ok) {
        const matchData = await res.json();
        setCandidates(matchData);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleApply = async () => {
    const activeToken = token || localStorage.getItem('skillbridge_token');
    if (!activeToken) {
      alert("Please log in to submit your job application.");
      navigate('/auth');
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch(`${API_BASE}/jobs/${id}/apply`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${activeToken}`
        },
        body: JSON.stringify({ message: applyMessage })
      });

      if (res.ok) {
        setApplied(true);
        setApplyModalOpen(false);
      } else {
        const err = await res.json();
        alert(err.error || 'Failed to submit application');
      }
    } catch (e) {
      console.error(e);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <div className="max-w-4xl mx-auto py-16 text-center text-slate-400 text-sm">Loading job details...</div>;
  }

  if (!job) {
    return <div className="max-w-4xl mx-auto py-16 text-center text-slate-600 font-bold">Job not found.</div>;
  }

  const isEmployerOwner = user && (user.id === job.employerId || user.role === 'admin');
  const category = job.category || job.jobCategory || (job.jobType === 'professional' ? 'professional' : 'skilled');
  const isInformal = category !== 'professional';

  return (
    <div className="w-full max-w-[1600px] mx-auto px-4 md:px-8 py-6 space-y-6 pb-24">
      
      <Link to="/jobs" className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-[#1D4ED8] transition-colors">
        <ArrowLeft className="w-4 h-4" />
        <span>{t('back_to_jobs', 'Back to Jobs Feed')}</span>
      </Link>

      {/* Main Job Detail Card Container */}
      <div className="bg-white rounded-3xl border border-slate-200 p-6 md:p-8 space-y-6 shadow-sm">
        
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-6 border-b border-slate-100 pb-6">
          <div className="space-y-2">
            <div className="flex items-center gap-2 flex-wrap">
              {category === 'professional' ? (
                <span className="bg-blue-100 text-[#1D4ED8] font-bold text-xs px-3 py-1 rounded-md border border-blue-200">
                  {t('professional_jobs', 'Professional Job')}
                </span>
              ) : category === 'general' ? (
                <span className="bg-emerald-100 text-[#16A34A] font-bold text-xs px-3 py-1 rounded-md border border-emerald-200">
                  {t('general_local_works', 'General / Local Work')}
                </span>
              ) : (
                <span className="bg-amber-100 text-amber-800 font-bold text-xs px-3 py-1 rounded-md border border-amber-200">
                  {t('skilled_works', 'Skilled Work')}
                </span>
              )}

              {job.urgent && (
                <span className="bg-red-100 text-red-700 text-xs font-bold px-3 py-1 rounded-full flex items-center gap-1">
                  <Zap className="w-3.5 h-3.5 fill-red-500 text-red-500" />
                  <span>{t('urgent_listing', 'URGENT LISTING')}</span>
                </span>
              )}
              {job.womenOnly && (
                <span className="bg-pink-100 text-pink-700 text-xs font-bold px-3 py-1 rounded-full">
                  {t('women_only', 'Women Only')}
                </span>
              )}
            </div>

            <h1 className="font-heading font-extrabold text-2xl md:text-3xl text-slate-900 leading-snug">{job.title}</h1>

            <div className="flex items-center gap-3 text-sm text-slate-600 flex-wrap">
              <Link to={`/company/${job.employerId}`} className="font-semibold text-slate-800 hover:underline flex items-center gap-1.5">
                <Building2 className="w-4 h-4 text-slate-400" />
                <span>{job.employerName}</span>
              </Link>
              {job.employerVerified && <VerifiedRibbon size="sm" text="Approved Employer" />}
            </div>
          </div>

          {/* Salary / CTC Card */}
          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 text-right min-w-[200px] shrink-0">
            <div className="text-xs text-slate-500 font-medium">
              {isInformal ? t('offered_daily_wage', 'Offered Daily Wage') : t('offered_ctc_range', 'Offered CTC Range')}
            </div>
            <div className="font-mono-num font-bold text-2xl text-[#1D4ED8]">
              {isInformal ? `₹${job.salaryMin} - ₹${job.salaryMax}` : (job.ctcMin && job.ctcMax ? `₹${(job.ctcMin/100000).toFixed(1)}L - ₹${(job.ctcMax/100000).toFixed(1)}L` : `₹${job.salaryMin || 25000}/mo`)}
            </div>
            <div className="text-xs text-slate-500 font-mono-num mt-1">
              {job.distanceKm} km {t('from_your_location', 'from your location')}
            </div>
          </div>
        </div>

        {/* Wage Benchmark Alert */}
        {isInformal && job.medianWageInfo && (
          <div className={`p-4 rounded-2xl border flex items-center justify-between text-xs md:text-sm ${
            job.medianWageInfo.belowTypical
              ? 'bg-amber-50 border-amber-200 text-amber-900'
              : 'bg-emerald-50 border-emerald-200 text-emerald-900'
          }`}>
            <div className="flex items-center gap-2.5">
              <AlertTriangle className={`w-5 h-5 ${job.medianWageInfo.belowTypical ? 'text-amber-600' : 'text-emerald-600'}`} />
              <div>
                <span className="font-bold font-heading">{t('wage_benchmark', 'Hubli Wage Benchmark')}: </span>
                <span>{t('median_wage_for', 'Median wage for')} {job.skill || 'this skill'} in {job.area} is <strong className="font-mono-num font-bold">₹{job.medianWageInfo.median}/day</strong>.</span>
              </div>
            </div>
          </div>
        )}

        {/* Job Details & Location Box */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 bg-slate-50 p-4 rounded-2xl text-xs md:text-sm">
          <div className="space-y-1">
            <div className="text-slate-400 font-medium">{t('location', 'Location')}</div>
            <div className="font-semibold text-slate-900 flex items-center gap-1.5">
              <MapPin className="w-4 h-4 text-[#1D4ED8]" />
              <span>{job.area}</span>
            </div>
            <button
              onClick={() => setMapModalOpen(true)}
              className="mt-1.5 bg-blue-100 hover:bg-blue-200 text-[#1D4ED8] font-bold text-xs px-2.5 py-1 rounded-lg border border-blue-300 flex items-center gap-1"
            >
              <Map className="w-3.5 h-3.5" />
              <span>{t('view_map', 'View Location on Map')}</span>
            </button>
          </div>

          <div className="space-y-1">
            <div className="text-slate-400 font-medium">{t('experience', 'Experience')}</div>
            <div className="font-semibold text-slate-900">{job.experienceRequired || 1}+ {t('years', 'Years')}</div>
          </div>

          <div className="space-y-1">
            <div className="text-slate-400 font-medium">{t('qualification', 'Qualification')}</div>
            <div className="font-semibold text-slate-900">{job.qualificationRequired || 'Any'}</div>
          </div>

          <div className="space-y-1">
            <div className="text-slate-400 font-medium">{t('work_mode', 'Work Mode')}</div>
            <div className="font-semibold text-slate-900">{job.workMode || 'Onsite'}</div>
          </div>
        </div>

        {/* Job Description */}
        <div className="space-y-3 pt-2">
          <h3 className="font-heading font-bold text-base md:text-lg text-slate-900">{t('description_scope', 'Description & Scope')}</h3>
          <p className="text-sm md:text-base text-slate-700 leading-relaxed whitespace-pre-line">{job.description}</p>
        </div>

        {/* Application Trigger & Direct WhatsApp Outreach */}
        {!isEmployerOwner && (
          <div className="pt-6 border-t border-slate-100 flex items-center justify-between gap-4 flex-wrap">
            {applied ? (
              <div className="bg-emerald-50 text-emerald-700 border border-emerald-200 px-5 py-3 rounded-2xl font-heading font-bold text-sm flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                <span>Application & Profile Submitted Successfully!</span>
              </div>
            ) : user && (user.role === 'employer' || user.role === 'admin') ? (
              <div className="bg-slate-100 border border-slate-200 text-slate-700 font-heading font-semibold text-xs md:text-sm px-5 py-3.5 rounded-2xl flex items-center gap-2">
                <span>🔒 Employer / Admin View Mode (Job Applications reserved for Job Seekers)</span>
              </div>
            ) : (
              <div className="flex items-center gap-3 flex-wrap">
                <button
                  onClick={() => {
                    if (!user) {
                      navigate('/auth');
                    } else {
                      setApplyModalOpen(true);
                    }
                  }}
                  className="bg-[#1D4ED8] hover:bg-blue-800 text-white font-heading font-bold text-sm px-7 py-3.5 rounded-2xl shadow-md transition-all flex items-center gap-2"
                >
                  <Send className="w-4.5 h-4.5" />
                  <span>{isInformal ? t('one_tap_apply', 'One-Tap Skill Apply') : t('apply_with_resume', 'Apply with AI Resume')}</span>
                </button>

                <a
                  href={`https://wa.me/${(job.employerPhone || '919876543210').replace(/[^0-9]/g, '')}?text=${encodeURIComponent(`Hi! I am interested in your job posting "${job.title}" on SkillBridge.`)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="bg-emerald-600 hover:bg-emerald-700 text-white font-heading font-bold text-sm px-6 py-3.5 rounded-2xl shadow-md transition-all flex items-center gap-2"
                >
                  <Sparkles className="w-4.5 h-4.5" />
                  <span>{t('direct_whatsapp_chat', 'Direct WhatsApp Chat')}</span>
                </a>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Employer Smart Candidates Matching Section */}
      {isEmployerOwner && (
        <div className="bg-white rounded-3xl border border-slate-200 p-6 md:p-8 space-y-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-heading font-bold text-xl text-slate-900 flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-[#1D4ED8]" />
                <span>{t('smart_ai_candidates', 'Smart AI Candidate Recommendations')}</span>
              </h3>
              <p className="text-xs text-slate-500">{t('ranked_by_skill', 'Ranked by skill match, Trust Score & distance')}</p>
            </div>
            <span className="font-mono-num text-xs font-bold text-[#16A34A] bg-emerald-50 border border-emerald-200 px-3 py-1.5 rounded-full">
              Top Matches
            </span>
          </div>

          <div className="space-y-3">
            {candidates.length === 0 ? (
              <p className="text-xs text-slate-500 py-6">No matching candidate profiles found right now.</p>
            ) : (
              candidates.map((match, idx) => (
                <CandidateCard
                  key={idx}
                  candidate={match.candidate}
                  matchScore={match.matchScore}
                  distanceKm={match.distanceKm}
                />
              ))
            )}
          </div>
        </div>
      )}

      {/* Location Map Modal */}
      <LocationMapModal
        isOpen={mapModalOpen}
        onClose={() => setMapModalOpen(false)}
        location={job.area}
        companyName={job.employerName}
        lat={job.lat}
        lng={job.lng}
        address={job.companyAddress || job.area}
      />

      {/* Apply Modal */}
      {applyModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl">
            <h3 className="font-heading font-bold text-lg text-slate-900">
              Apply for {job.title}
            </h3>

            <p className="text-xs text-slate-500">
              Your profile, Trust Score ({user?.trustScore ?? 0}), and skills will be submitted to {job.employerName}.
            </p>

            <textarea
              value={applyMessage}
              onChange={(e) => setApplyMessage(e.target.value)}
              placeholder="Add an optional message or note for the employer..."
              className="w-full h-28 p-3 border border-slate-200 rounded-2xl text-xs text-slate-900 focus:ring-2 focus:ring-[#1D4ED8] focus:outline-none"
            />

            <div className="flex items-center justify-end gap-2">
              <button
                onClick={() => setApplyModalOpen(false)}
                className="px-4 py-2 text-xs font-semibold text-slate-600"
              >
                Cancel
              </button>
              <button
                onClick={handleApply}
                disabled={submitting}
                className="bg-[#1D4ED8] hover:bg-blue-800 text-white font-heading font-bold text-xs px-5 py-2.5 rounded-xl shadow-sm"
              >
                {submitting ? 'Submitting...' : 'Confirm Application'}
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
