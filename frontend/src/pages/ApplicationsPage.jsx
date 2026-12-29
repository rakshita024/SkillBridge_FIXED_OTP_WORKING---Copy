import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { VerifiedRibbon } from '../components/common/VerifiedRibbon';
import { TrustScoreGauge } from '../components/common/TrustScoreGauge';
import { CheckCircle2, Clock, Calendar, MessageSquare, UserCheck, XCircle, ChevronRight, FileText, Sparkles, MessageCircle, Star } from 'lucide-react';
import { Link } from 'react-router-dom';
import { DEFAULT_AVATAR } from '../utils/placeholders';

export const ApplicationsPage = () => {
  const { user, token, API_BASE } = useAuth();
  const { t } = useLanguage();
  const [seekerApps, setSeekerApps] = useState([]);
  const [employerApps, setEmployerApps] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState(user?.role === 'employer' ? 'employer' : 'seeker');

  const [selectedApp, setSelectedApp] = useState(null);
  const [interviewDate, setInterviewDate] = useState('');

  // Rating Modal state
  const [ratingWorkerApp, setRatingWorkerApp] = useState(null);
  const [ratingScore, setRatingScore] = useState(5);
  const [ratingComment, setRatingComment] = useState('');
  const [submittingRating, setSubmittingRating] = useState(false);

  useEffect(() => {
    fetchApplications();
  }, [user]);

  const fetchApplications = async () => {
    if (!token) return;
    setLoading(true);
    try {
      // Seeker apps
      const resSeeker = await fetch(`${API_BASE}/applications/seeker`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (resSeeker.ok) {
        const data = await resSeeker.json();
        setSeekerApps(data);
      }

      // Employer apps
      const resEmp = await fetch(`${API_BASE}/applications/employer`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (resEmp.ok) {
        const dataEmp = await resEmp.json();
        setEmployerApps(dataEmp);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateStage = async (appId, newStage, dateVal = '') => {
    try {
      const res = await fetch(`${API_BASE}/applications/${appId}/stage`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ status: newStage, interviewDate: dateVal })
      });

      if (res.ok) {
        setSelectedApp(null);
        fetchApplications();

        // Prompt employer to rate worker if stage updated to Hired
        if (newStage === 'Hired') {
          const appObj = employerApps.find(a => a.id === appId);
          if (appObj) {
            setRatingWorkerApp(appObj);
          }
        }
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleSubmitWorkerRating = async (e) => {
    e.preventDefault();
    if (!ratingWorkerApp || !token) return;
    setSubmittingRating(true);

    try {
      const res = await fetch(`${API_BASE}/ratings`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          toId: ratingWorkerApp.seekerId,
          jobId: ratingWorkerApp.jobId,
          score: ratingScore,
          comment: ratingComment
        })
      });

      if (res.ok) {
        alert("Worker rating & feedback submitted successfully!");
        setRatingWorkerApp(null);
        setRatingComment('');
        fetchApplications();
      } else {
        const err = await res.json();
        alert(err.error || "Failed to submit review");
      }
    } catch (err) {
      console.error(err);
    } finally {
      setSubmittingRating(false);
    }
  };

  const kanbanColumns = [
    { title: t('applied', 'Applied'), statusKey: 'Applied', color: 'border-slate-300 bg-slate-50 text-slate-700' },
    { title: t('shortlist', 'Shortlisted'), statusKey: 'Shortlisted', color: 'border-indigo-300 bg-indigo-50 text-[#1E3A8A]' },
    { title: t('interview_scheduled', 'Interview Scheduled'), statusKey: 'Interview Scheduled', color: 'border-blue-300 bg-blue-50 text-[#1D4ED8]' },
    { title: t('hired', 'Hired / Completed'), statusKey: 'Hired', color: 'border-emerald-300 bg-emerald-50 text-[#16A34A]' }
  ];

  return (
    <div className="w-full max-w-[1600px] mx-auto px-4 md:px-8 py-6 space-y-6 pb-24">
      
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <h2 className="font-heading font-extrabold text-2xl md:text-3xl text-slate-900">{t('my_applications', 'Application Pipeline & Track')}</h2>
          <p className="text-xs md:text-sm text-slate-500">Track job application stages, interviews, and ratings in real time</p>
        </div>

        {/* Tab switcher */}
        <div className="bg-slate-100 p-1.5 rounded-2xl border border-slate-200 inline-flex text-xs font-heading font-bold">
          <button
            onClick={() => setActiveTab('seeker')}
            className={`px-4 py-2 rounded-xl transition-all ${
              activeTab === 'seeker' ? 'bg-white text-[#1D4ED8] shadow-sm' : 'text-slate-600'
            }`}
          >
            {t('my_applications', 'My Applications')} ({seekerApps.length})
          </button>
          <button
            onClick={() => setActiveTab('employer')}
            className={`px-4 py-2 rounded-xl transition-all ${
              activeTab === 'employer' ? 'bg-white text-[#1D4ED8] shadow-sm' : 'text-slate-600'
            }`}
          >
            {t('received_candidates', 'Received Candidates')} ({employerApps.length})
          </button>
        </div>
      </div>

      {loading ? (
        <div className="text-center py-16 text-slate-400 text-sm">Loading applications...</div>
      ) : activeTab === 'seeker' ? (
        
        /* Seeker Status View */
        <div className="space-y-4 max-w-4xl mx-auto">
          {seekerApps.length === 0 ? (
            <div className="bg-white rounded-3xl p-12 text-center border border-slate-200 space-y-2">
              <p className="text-slate-800 font-heading font-bold text-base">You haven't submitted any job applications yet.</p>
              <p className="text-slate-500 text-xs">Explore open opportunities on the Jobs Feed and apply with one tap.</p>
            </div>
          ) : (
            seekerApps.map(app => (
              <div key={app.id} className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4 shadow-xs">
                <div className="flex items-start justify-between gap-3 flex-wrap">
                  <div>
                    <h3 className="font-heading font-bold text-base md:text-lg text-slate-900">{app.job?.title}</h3>
                    <p className="text-xs text-slate-500 mt-0.5">{app.employerName} • {app.job?.area || 'Hubballi'}</p>
                  </div>

                  {/* Stage Badge */}
                  <span className={`px-3.5 py-1 rounded-full text-xs font-bold font-heading ${
                    app.status === 'Hired' ? 'bg-emerald-100 text-emerald-800 border border-emerald-200' :
                    app.status === 'Interview Scheduled' ? 'bg-blue-100 text-blue-800 border border-blue-200' :
                    app.status === 'Shortlisted' ? 'bg-indigo-100 text-indigo-800 border border-indigo-200' :
                    app.status === 'Rejected' ? 'bg-red-100 text-red-800 border border-red-200' :
                    'bg-slate-100 text-slate-700'
                  }`}>
                    {app.status}
                  </span>
                </div>

                {/* Progress Stepper Bar */}
                <div className="flex items-center justify-between text-xs font-medium pt-3 border-t border-slate-100">
                  {['Applied', 'Shortlisted', 'Interview Scheduled', 'Hired'].map((stg, i) => {
                    const isPassed = app.status === stg || (app.status === 'Hired' && i < 4) || (app.status === 'Interview Scheduled' && i <= 2);
                    return (
                      <div key={stg} className="flex items-center gap-1.5">
                        <div className={`w-3.5 h-3.5 rounded-full ${isPassed ? 'bg-[#1D4ED8]' : 'bg-slate-200'}`} />
                        <span className={isPassed ? 'text-[#1D4ED8] font-bold' : 'text-slate-400'}>{stg}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))
          )}
        </div>
      ) : (
        
        /* Employer Visual Kanban Pipeline Board (4 Columns) */
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
            {kanbanColumns.map(col => {
              const colApps = employerApps.filter(a => (a.status || 'Applied') === col.statusKey);
              return (
                <div key={col.statusKey} className="bg-slate-50/90 rounded-3xl border border-slate-200 p-4 space-y-4 min-h-[460px]">
                  {/* Column Header */}
                  <div className={`p-3 rounded-2xl border font-heading font-bold text-xs flex items-center justify-between shadow-xs ${col.color}`}>
                    <span>{col.title}</span>
                    <span className="font-mono-num px-2.5 py-0.5 bg-white/90 rounded-full text-xs">
                      {colApps.length}
                    </span>
                  </div>

                  {/* Cards in Column */}
                  <div className="space-y-3">
                    {colApps.length === 0 ? (
                      <div className="text-center py-12 text-slate-400 text-xs border border-dashed border-slate-200 rounded-2xl">
                        No candidate cards in this stage
                      </div>
                    ) : (
                      colApps.map(app => {
                        const seeker = app.seeker;
                        const whatsappPhone = seeker?.phone || '919876543210';
                        const whatsappUrl = `https://wa.me/${whatsappPhone.replace(/[^0-9]/g, '')}?text=${encodeURIComponent(`Hi ${seeker?.name}, regarding your application for "${app.job?.title}" on SkillBridge...`)}`;

                        return (
                          <div key={app.id} className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3 shadow-xs hover:shadow-md transition-all">
                            <div className="flex items-center gap-3">
                              <img
                                src={seeker?.profilePhotoUrl || DEFAULT_AVATAR}
                                alt={seeker?.name}
                                className="w-10 h-10 rounded-full object-cover border border-slate-200 shrink-0"
                              />
                              <div className="truncate">
                                <h4 className="font-heading font-bold text-xs text-slate-900 truncate">{seeker?.name}</h4>
                                <div className="text-[11px] text-[#1D4ED8] font-medium truncate">{app.job?.title}</div>
                              </div>
                            </div>

                            {app.message && (
                              <p className="text-[11px] text-slate-600 bg-slate-50 p-2.5 rounded-xl border border-slate-100 italic line-clamp-2">
                                "{app.message}"
                              </p>
                            )}

                            {/* Actions & WhatsApp Outreach */}
                            <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-1 flex-wrap text-[11px]">
                              <a
                                href={whatsappUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-2.5 py-1.5 rounded-lg flex items-center gap-1 shadow-xs"
                              >
                                <MessageCircle className="w-3.5 h-3.5" />
                                <span>WhatsApp</span>
                              </a>

                              <div className="flex items-center gap-1 flex-wrap">
                                {col.statusKey !== 'Shortlisted' && (
                                  <button
                                    onClick={() => handleUpdateStage(app.id, 'Shortlisted')}
                                    className="bg-indigo-50 text-[#1E3A8A] font-bold px-2 py-1 rounded-md border border-indigo-200"
                                  >
                                    Shortlist
                                  </button>
                                )}
                                {col.statusKey !== 'Interview Scheduled' && (
                                  <button
                                    onClick={() => setSelectedApp(app)}
                                    className="bg-blue-50 text-[#1D4ED8] font-bold px-2 py-1 rounded-md border border-blue-200"
                                  >
                                    Interview
                                  </button>
                                )}
                                {col.statusKey !== 'Hired' && (
                                  <button
                                    onClick={() => handleUpdateStage(app.id, 'Hired')}
                                    className="bg-emerald-600 text-white font-bold px-2.5 py-1 rounded-md shadow-xs"
                                  >
                                    Hire & Rate
                                  </button>
                                )}
                              </div>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Schedule Interview Modal */}
      {selectedApp && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl">
            <h3 className="font-heading font-bold text-lg text-slate-900">Schedule Candidate Interview</h3>
            <p className="text-xs text-slate-500">Pick date and time for candidate interview.</p>

            <input
              type="datetime-local"
              value={interviewDate}
              onChange={(e) => setInterviewDate(e.target.value)}
              className="w-full p-3 border border-slate-200 rounded-xl text-xs font-mono-num"
            />

            <div className="flex justify-end gap-2 pt-2">
              <button onClick={() => setSelectedApp(null)} className="px-4 py-2 text-xs font-semibold text-slate-500">Cancel</button>
              <button
                onClick={() => handleUpdateStage(selectedApp.id, 'Interview Scheduled', interviewDate)}
                className="bg-[#1D4ED8] text-white text-xs font-bold px-5 py-2.5 rounded-xl shadow-sm"
              >
                Confirm Interview
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Rating Worker Modal on Completion */}
      {ratingWorkerApp && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <form onSubmit={handleSubmitWorkerRating} className="bg-white rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl">
            <h3 className="font-heading font-bold text-lg text-slate-900 flex items-center gap-2">
              <Star className="w-5 h-5 fill-amber-400 text-amber-500" />
              <span>Rate Worker Performance</span>
            </h3>

            <p className="text-xs text-slate-500">
              You marked <strong>{ratingWorkerApp.seeker?.name}</strong> as Hired/Completed for "{ratingWorkerApp.job?.title}". Please leave your rating & review.
            </p>

            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">Rating (1 to 5 Stars)</label>
              <select
                value={ratingScore}
                onChange={(e) => setRatingScore(Number(e.target.value))}
                className="w-full p-3 border border-slate-200 rounded-xl text-sm font-bold focus:ring-2 focus:ring-[#1D4ED8]"
              >
                <option value={5}>⭐⭐⭐⭐⭐ 5 Stars - Excellent Work</option>
                <option value={4}>⭐⭐⭐⭐ 4 Stars - Very Good</option>
                <option value={3}>⭐⭐⭐ 3 Stars - Average</option>
                <option value={2}>⭐⭐ 2 Stars - Below Average</option>
                <option value={1}>⭐ 1 Star - Poor Work</option>
              </select>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">Review Feedback</label>
              <textarea
                required
                value={ratingComment}
                onChange={(e) => setRatingComment(e.target.value)}
                placeholder="Describe work quality, punctuality, and behavior..."
                className="w-full h-28 p-3 border border-slate-200 rounded-xl text-xs text-slate-900 focus:ring-2 focus:ring-[#1D4ED8]"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setRatingWorkerApp(null)} className="px-4 py-2 text-xs font-semibold text-slate-500">Skip</button>
              <button type="submit" disabled={submittingRating} className="bg-[#1D4ED8] text-white text-xs font-bold px-5 py-2.5 rounded-xl shadow-sm">
                {submittingRating ? 'Submitting...' : 'Submit Worker Review'}
              </button>
            </div>
          </form>
        </div>
      )}

    </div>
  );
};
