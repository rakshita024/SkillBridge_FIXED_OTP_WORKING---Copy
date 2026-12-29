import React, { useState } from 'react';
import { 
  ShieldCheck, CheckCircle2, AlertTriangle, Star, Award, 
  Briefcase, Image as ImageIcon, Video, FileCheck, UserCheck, 
  HelpCircle, ChevronRight, X, UserX, PhoneCall, ShieldAlert, Sparkles, Clock, MapPin
} from 'lucide-react';
import { DEFAULT_AVATAR } from '../../utils/placeholders';

export const SkillPassportCard = ({ passport, onUpdate, isOwnProfile = false, token, API_BASE }) => {
  const [showCredibilityModal, setShowCredibilityModal] = useState(false);
  const [showEvidenceModal, setShowEvidenceModal] = useState(false);
  const [showSafetyModal, setShowSafetyModal] = useState(false);
  const [evidenceTab, setEvidenceTab] = useState('all');

  if (!passport) {
    return (
      <div className="bg-white p-6 rounded-2xl border border-slate-200 text-center shadow-xs">
        <p className="text-slate-500 text-sm">Loading Skill Passport evidence...</p>
      </div>
    );
  }

  const {
    user = {},
    claimedSkills = [],
    verifiedSkills = [],
    skillsDetail = [],
    workEvidence = [],
    verifiedWorkHistory = [],
    employerFeedback = [],
    overallEmployerRating = null,
    skillEndorsements = [],
    credibilityScore = 0,
    credibilityStatusText = '',
    credibilityBreakdown = {},
    credibilityTips = [],
    assistedMode = null,
    aiExplanation = ''
  } = passport;

  const totalVerifiedJobs = verifiedWorkHistory.length;

  // Level Badge Render helper
  const getLevelBadge = (level) => {
    switch (level) {
      case 4:
        return (
          <span className="inline-flex items-center gap-1 bg-purple-100 text-purple-800 text-[11px] font-bold px-2 py-0.5 rounded-full border border-purple-200">
            <Award className="w-3 h-3 text-purple-600" /> Level 4 — Work Verified
          </span>
        );
      case 3:
        return (
          <span className="inline-flex items-center gap-1 bg-emerald-100 text-emerald-800 text-[11px] font-bold px-2 py-0.5 rounded-full border border-emerald-200">
            <CheckCircle2 className="w-3 h-3 text-emerald-600" /> Level 3 — Field Verified
          </span>
        );
      case 2:
        return (
          <span className="inline-flex items-center gap-1 bg-blue-100 text-blue-800 text-[11px] font-bold px-2 py-0.5 rounded-full border border-blue-200">
            <FileCheck className="w-3 h-3 text-blue-600" /> Level 2 — Assessment Verified
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 bg-slate-100 text-slate-700 text-[11px] font-medium px-2 py-0.5 rounded-full border border-slate-200">
            <Clock className="w-3 h-3 text-slate-400" /> Level 1 — Self Declared
          </span>
        );
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden text-slate-900">
      {/* PASSPORT HEADER */}
      <div className="bg-gradient-to-r from-slate-900 via-blue-950 to-slate-900 text-white p-5 sm:p-6 relative">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <img
              src={user.profilePhotoUrl || DEFAULT_AVATAR}
              alt={user.name}
              className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl object-cover border-2 border-white/20 shadow-md shrink-0"
            />
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-xl sm:text-2xl font-bold font-heading text-white">{user.name}</h2>
                {user.identityVerified ? (
                  <span className="bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-xs font-semibold px-2.5 py-0.5 rounded-full flex items-center gap-1">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" /> Identity Verified
                  </span>
                ) : (
                  <span className="bg-amber-500/20 text-amber-300 border border-amber-500/30 text-xs font-semibold px-2.5 py-0.5 rounded-full flex items-center gap-1">
                    <AlertTriangle className="w-3.5 h-3.5 text-amber-400" /> Identity Unverified
                  </span>
                )}
              </div>

              <p className="text-blue-200 text-sm font-medium mt-0.5">
                {user.primarySkill || user.professionalTitle || 'Skilled Professional'} • {user.experienceYears || 0} Yrs Experience
              </p>

              <div className="flex items-center gap-3 text-xs text-slate-300 mt-2 flex-wrap">
                {user.location && (
                  <span className="flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-blue-400" /> {user.location}
                  </span>
                )}
                {user.phoneVerified ? (
                  <span className="text-emerald-400 flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Phone Verified
                  </span>
                ) : (
                  <span className="text-slate-400">Phone Not Verified</span>
                )}
              </div>
            </div>
          </div>

          {/* CREDIBILITY SCORE GAUGE */}
          <div className="bg-white/10 backdrop-blur-md rounded-xl p-3 sm:p-4 border border-white/15 flex items-center gap-3 shrink-0 self-stretch sm:self-auto justify-between sm:justify-start">
            <div>
              <div className="flex items-center gap-1 text-slate-300 text-xs font-medium">
                <span>SkillBridge Credibility</span>
                <button
                  onClick={() => setShowCredibilityModal(true)}
                  className="text-blue-300 hover:text-white transition-colors"
                  title="How is this calculated?"
                >
                  <HelpCircle className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="text-2xl font-black text-white font-mono-num flex items-baseline gap-1 mt-0.5">
                <span>{credibilityScore}</span>
                <span className="text-xs text-slate-400 font-normal">/ 100</span>
              </div>
              <p className="text-[10px] text-emerald-300 font-semibold mt-0.5">Evidence-based score</p>
            </div>
            <button
              onClick={() => setShowCredibilityModal(true)}
              className="bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold px-3 py-2 rounded-lg transition-colors shadow-xs"
            >
              Breakdown
            </button>
          </div>
        </div>

        {/* ASSISTED MODE HELPER BADGE */}
        {assistedMode?.enabled && (
          <div className="mt-4 bg-indigo-900/60 border border-indigo-400/30 rounded-xl p-2.5 flex items-center justify-between text-xs text-indigo-100">
            <div className="flex items-center gap-2">
              <UserCheck className="w-4 h-4 text-indigo-300" />
              <span>
                <strong>Assisted Mode Active:</strong> Managed by {assistedMode.helperName} ({assistedMode.helperRelationship})
              </span>
            </div>
            <span className="bg-indigo-500/20 text-indigo-200 px-2 py-0.5 rounded text-[10px]">Restricted Permissions</span>
          </div>
        )}
      </div>

      {/* AI FACTUAL SUMMARY CARD (Part 17) */}
      {aiExplanation && (
        <div className="p-4 bg-blue-50/70 border-b border-blue-100 flex items-start gap-3">
          <Sparkles className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
          <div className="text-xs sm:text-sm text-slate-700 leading-relaxed">
            <strong className="text-blue-900 block font-heading mb-0.5">AI Evidence Explanation</strong>
            {aiExplanation}
          </div>
        </div>
      )}

      {/* PASSPORT BODY CONTENT */}
      <div className="p-5 sm:p-6 space-y-6">

        {/* 1. SKILLS & VERIFICATION LEVELS (Part 3) */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-heading font-bold text-base text-slate-900 flex items-center gap-2">
              <Award className="w-5 h-5 text-blue-600" /> Verified Skills & Verification Levels
            </h3>
            <span className="text-xs text-slate-500">Levels 1 to 4</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {skillsDetail.length > 0 ? (
              skillsDetail.map((sk, idx) => (
                <div key={idx} className="bg-slate-50 border border-slate-200 rounded-xl p-3 flex flex-col justify-between gap-2">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="font-bold text-sm text-slate-900">{sk.name}</h4>
                      {getLevelBadge(sk.level)}
                    </div>
                    <p className="text-xs text-slate-500 mt-1">
                      Status: <span className="font-semibold text-slate-700">{sk.isVerified ? 'VERIFIED' : 'CLAIMED (Pending Verification)'}</span>
                    </p>
                  </div>

                  {/* Practical Assessment details if any */}
                  {sk.assessmentScore !== undefined && (
                    <div className="bg-white p-2 rounded-lg border border-slate-100 text-xs">
                      <div className="flex justify-between text-slate-600 mb-1">
                        <span>Practical Assessment:</span>
                        <span className="font-bold text-emerald-600 font-mono-num">{sk.assessmentScore}%</span>
                      </div>
                      <div className="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden">
                        <div
                          className="bg-emerald-500 h-1.5 rounded-full"
                          style={{ width: `${sk.assessmentScore}%` }}
                        />
                      </div>
                    </div>
                  )}

                  {/* Field Verification note if any */}
                  {sk.fieldVerification && (
                    <div className="text-[11px] bg-emerald-50 text-emerald-800 p-2 rounded-lg border border-emerald-100">
                      <strong>Field Verified by:</strong> {sk.fieldVerification.verifierName || 'Authorized Verifier'}
                      {sk.fieldVerification.verifiedAt && ` on ${new Date(sk.fieldVerification.verifiedAt).toLocaleDateString()}`}
                    </div>
                  )}
                </div>
              ))
            ) : (
              <p className="text-xs text-slate-500 italic">No skills specified yet.</p>
            )}
          </div>
        </div>

        {/* 2. PROOF OF SKILL / WORK EVIDENCE (Part 2 & 5) */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-heading font-bold text-base text-slate-900 flex items-center gap-2">
              <ImageIcon className="w-5 h-5 text-blue-600" /> Proof of Skill & Work Evidence
            </h3>
            {isOwnProfile && (
              <button
                onClick={() => setShowEvidenceModal(true)}
                className="bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold px-3 py-1.5 rounded-lg transition-colors flex items-center gap-1"
              >
                + Upload Evidence
              </button>
            )}
          </div>

          {workEvidence.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {workEvidence.map((item, idx) => (
                <div key={idx} className="bg-slate-50 border border-slate-200 rounded-xl overflow-hidden flex flex-col justify-between">
                  {item.mediaUrls && item.mediaUrls[0] ? (
                    <img
                      src={item.mediaUrls[0]}
                      alt={item.title}
                      className="w-full h-32 object-cover bg-slate-200"
                    />
                  ) : (
                    <div className="w-full h-32 bg-slate-200 flex items-center justify-center text-slate-400">
                      <ImageIcon className="w-8 h-8" />
                    </div>
                  )}
                  <div className="p-3">
                    <div className="flex items-center justify-between gap-1 mb-1">
                      <span className="text-[10px] font-bold text-blue-600 uppercase tracking-wide">
                        {item.category || 'General Work'}
                      </span>
                      {item.isVerified ? (
                        <span className="bg-emerald-100 text-emerald-800 text-[10px] font-bold px-1.5 py-0.5 rounded flex items-center gap-0.5">
                          <CheckCircle2 className="w-3 h-3 text-emerald-600" /> Verified Evidence
                        </span>
                      ) : (
                        <span className="bg-amber-100 text-amber-800 text-[10px] font-bold px-1.5 py-0.5 rounded flex items-center gap-0.5">
                          <Clock className="w-3 h-3 text-amber-600" /> Pending Admin Check
                        </span>
                      )}
                    </div>
                    <h4 className="font-bold text-xs text-slate-900 line-clamp-1">{item.title}</h4>
                    <p className="text-[11px] text-slate-500 line-clamp-2 mt-0.5">{item.description}</p>
                    {item.clientReference && (
                      <p className="text-[10px] text-slate-400 mt-1 italic">Ref: {item.clientReference}</p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="bg-slate-50 border border-dashed border-slate-300 rounded-xl p-4 text-center">
              <p className="text-xs text-slate-500">No work evidence uploaded yet.</p>
              {isOwnProfile && (
                <button
                  onClick={() => setShowEvidenceModal(true)}
                  className="mt-2 text-xs font-bold text-blue-600 hover:text-blue-800"
                >
                  Upload your first work photo or video evidence
                </button>
              )}
            </div>
          )}
        </div>

        {/* 3. VERIFIED WORK HISTORY (Part 6) */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-heading font-bold text-base text-slate-900 flex items-center gap-2">
              <Briefcase className="w-5 h-5 text-blue-600" /> Verified SkillBridge Work History
            </h3>
            <span className="bg-blue-50 text-blue-700 text-xs font-bold px-2.5 py-1 rounded-full border border-blue-200">
              {totalVerifiedJobs} Verified {totalVerifiedJobs === 1 ? 'Job' : 'Jobs'} Completed
            </span>
          </div>

          {verifiedWorkHistory.length > 0 ? (
            <div className="space-y-2">
              {verifiedWorkHistory.map((job, idx) => (
                <div key={idx} className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h4 className="font-bold text-sm text-slate-900">{job.jobTitle || 'Completed SkillBridge Project'}</h4>
                      <span className="bg-emerald-100 text-emerald-800 text-[10px] font-bold px-2 py-0.5 rounded-full border border-emerald-200 flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3 text-emerald-600" /> Confirmed Completed
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-1">
                      Employer: <span className="font-medium text-slate-700">{job.employerName || 'SkillBridge Employer'}</span> • Category: <span className="font-medium text-slate-700">{job.skill || 'General'}</span>
                    </p>
                  </div>
                  {job.completedAt && (
                    <span className="text-xs text-slate-400 font-mono-num shrink-0">
                      {new Date(job.completedAt).toLocaleDateString()}
                    </span>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 text-center">
              <p className="text-xs text-slate-600 font-medium">NEW WORKER — No SkillBridge completed jobs yet</p>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Completed jobs will automatically appear here after employer confirmation.
              </p>
            </div>
          )}
        </div>

        {/* 4. VERIFIED EMPLOYER PERFORMANCE RATINGS (Part 7, 8, 9) */}
        <div>
          <h3 className="font-heading font-bold text-base text-slate-900 mb-3 flex items-center gap-2">
            <Star className="w-5 h-5 text-amber-500 fill-amber-500" /> Verified Employer Performance Ratings
          </h3>

          {overallEmployerRating ? (
            <div className="bg-amber-50/60 border border-amber-200 rounded-2xl p-4 sm:p-5">
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                <div className="bg-white p-3 rounded-xl border border-amber-100 shadow-xs text-center">
                  <span className="text-xs font-semibold text-slate-500 block">Work Quality</span>
                  <span className="text-xl font-bold text-amber-600 font-mono-num">{overallEmployerRating.workQuality} / 5</span>
                </div>
                <div className="bg-white p-3 rounded-xl border border-amber-100 shadow-xs text-center">
                  <span className="text-xs font-semibold text-slate-500 block">Skill Competence</span>
                  <span className="text-xl font-bold text-amber-600 font-mono-num">{overallEmployerRating.skillCompetence} / 5</span>
                </div>
                <div className="bg-white p-3 rounded-xl border border-amber-100 shadow-xs text-center">
                  <span className="text-xs font-semibold text-slate-500 block">Punctuality</span>
                  <span className="text-xl font-bold text-amber-600 font-mono-num">{overallEmployerRating.punctuality} / 5</span>
                </div>
                <div className="bg-white p-3 rounded-xl border border-amber-100 shadow-xs text-center">
                  <span className="text-xs font-semibold text-slate-500 block">Reliability</span>
                  <span className="text-xl font-bold text-amber-600 font-mono-num">{overallEmployerRating.reliability} / 5</span>
                </div>
                <div className="bg-white p-3 rounded-xl border border-amber-100 shadow-xs text-center">
                  <span className="text-xs font-semibold text-slate-500 block">Professionalism</span>
                  <span className="text-xl font-bold text-amber-600 font-mono-num">{overallEmployerRating.professionalBehaviour} / 5</span>
                </div>
                <div className="bg-white p-3 rounded-xl border border-amber-100 shadow-xs text-center">
                  <span className="text-xs font-semibold text-slate-500 block">Would Hire Again</span>
                  <span className="text-xl font-bold text-emerald-600 font-mono-num">
                    {overallEmployerRating.wouldHireAgainPct !== undefined ? `${overallEmployerRating.wouldHireAgainPct}% YES` : 'YES'}
                  </span>
                </div>
              </div>

              {/* Written Comments if any */}
              {employerFeedback.filter(f => f.comment).length > 0 && (
                <div className="mt-4 pt-4 border-t border-amber-200/60 space-y-2">
                  <span className="text-xs font-bold text-amber-900 block">Employer Reviews:</span>
                  {employerFeedback.filter(f => f.comment).map((fb, idx) => (
                    <div key={idx} className="bg-white p-3 rounded-xl border border-amber-100 text-xs text-slate-700">
                      <p className="italic">"{fb.comment}"</p>
                      <div className="flex justify-between items-center text-[10px] text-slate-400 mt-1">
                        <span>— {fb.employerName || 'Verified Employer'}</span>
                        <span>{new Date(fb.createdAt || Date.now()).toLocaleDateString()}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="bg-amber-50/40 border border-amber-200 rounded-xl p-4 text-center">
              <p className="text-xs font-bold text-amber-900">NEW WORKER — No SkillBridge work rating yet</p>
              <p className="text-[11px] text-slate-600 mt-1">
                SkillBridge never assigns fake 5-star ratings to new profiles. Ratings are submitted by verified employers only after successful job completion.
              </p>
            </div>
          )}
        </div>

        {/* 5. VERIFIED ENDORSEMENTS (Part 10) */}
        <div>
          <h3 className="font-heading font-bold text-base text-slate-900 mb-3 flex items-center gap-2">
            <UserCheck className="w-5 h-5 text-blue-600" /> Verified Skill Endorsements
          </h3>

          {skillEndorsements.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {skillEndorsements.map((end, idx) => (
                <div key={idx} className="bg-slate-50 border border-slate-200 rounded-xl p-3 flex items-center justify-between">
                  <div>
                    <h4 className="font-bold text-xs text-slate-900">{end.skillName}</h4>
                    <p className="text-[11px] text-slate-500">Endorsed by: <span className="font-semibold text-slate-700">{end.endorserName}</span> ({end.endorserRole || 'Verified Employer'})</p>
                  </div>
                  <span className="bg-blue-100 text-blue-800 text-[10px] font-bold px-2 py-0.5 rounded-full border border-blue-200">
                    Verified Endorsement
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-slate-500 italic">No verified skill endorsements yet. Endorsements must come from employers who have worked with this candidate.</p>
          )}
        </div>

        {/* 6. SAFETY / SCAM WARNING CARD (Part 18) */}
        <div className="bg-amber-500/10 border border-amber-300 rounded-2xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <ShieldAlert className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
            <div className="text-xs text-slate-800">
              <strong className="text-amber-900 block font-heading mb-0.5">Worker Safety & Scam Protection</strong>
              <span>Never pay money for job placements. Never share OTPs or account passwords. Report suspicious activities to Admin immediately.</span>
            </div>
          </div>
          <button
            onClick={() => setShowSafetyModal(true)}
            className="bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold px-3 py-1.5 rounded-lg transition-colors shrink-0"
          >
            Report Issue
          </button>
        </div>

        {/* 7. DISCLAIMER FOOTER (Part 12) */}
        <div className="text-center border-t border-slate-100 pt-4">
          <p className="text-[11px] text-slate-400">
            "This profile contains verified evidence to help employers make informed hiring decisions. SkillBridge provides factual evidence, not future performance guarantees."
          </p>
        </div>

      </div>

      {/* CREDIBILITY BREAKDOWN MODAL (Part 11) */}
      {showCredibilityModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl relative animate-in fade-in zoom-in duration-200">
            <button
              onClick={() => setShowCredibilityModal(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 p-1"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-2 mb-4">
              <Award className="w-6 h-6 text-blue-600" />
              <h3 className="font-heading font-bold text-lg text-slate-900">How Trust Score is Calculated</h3>
            </div>

            <p className="text-xs text-slate-600 mb-4 leading-relaxed">
              Your Trust Score (0–100) uses <strong>only three factors</strong> based on genuine platform records. Profile views, streaks, referrals, and unverified endorsements are not counted.
            </p>

            <div className="space-y-2.5 text-xs">
              <div className="flex justify-between items-center bg-slate-50 p-3 rounded-lg border border-slate-100">
                <div>
                  <div className="font-bold text-slate-800">1. Profile Verification</div>
                  <div className="text-[11px] text-slate-500">Identity, phone &amp; required profile details</div>
                </div>
                <span className="font-bold text-blue-700 font-mono-num">
                  {credibilityBreakdown.profileVerification?.score ?? 0} / 30
                </span>
              </div>
              <div className="flex justify-between items-center bg-slate-50 p-3 rounded-lg border border-slate-100">
                <div>
                  <div className="font-bold text-slate-800">2. Work Performance</div>
                  <div className="text-[11px] text-slate-500">Completed jobs ({credibilityBreakdown.workPerformance?.completedJobsCount ?? totalVerifiedJobs}), verified evidence &amp; experience</div>
                </div>
                <span className="font-bold text-emerald-600 font-mono-num">
                  {credibilityBreakdown.workPerformance?.score ?? 0} / 40
                </span>
              </div>
              <div className="flex justify-between items-center bg-slate-50 p-3 rounded-lg border border-slate-100">
                <div>
                  <div className="font-bold text-slate-800">3. Employer Feedback</div>
                  <div className="text-[11px] text-slate-500">
                    {credibilityBreakdown.employerFeedback?.feedbackCount > 0
                      ? `${credibilityBreakdown.employerFeedback.averageRating}/5 avg across ${credibilityBreakdown.employerFeedback.feedbackCount} genuine review(s)`
                      : 'Genuine employer ratings & satisfaction'}
                  </div>
                </div>
                <span className="font-bold text-amber-600 font-mono-num">
                  {credibilityBreakdown.employerFeedback?.score ?? 0} / 30
                </span>
              </div>
            </div>

            {Array.isArray(credibilityTips) && credibilityTips.length > 0 && (
              <div className="mt-4 p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-1">
                <div className="text-[11px] font-bold text-slate-800">Ways to improve your score:</div>
                <ul className="list-disc pl-4 space-y-0.5 text-[11px] text-slate-600">
                  {credibilityTips.slice(0, 4).map((tip, i) => (
                    <li key={i}>{tip}</li>
                  ))}
                </ul>
              </div>
            )}

            <div className="mt-5 p-3 bg-blue-50 rounded-xl border border-blue-100 flex items-center justify-between text-xs font-bold text-blue-900">
              <span>Total Trust Score{credibilityStatusText ? ` (${credibilityStatusText})` : ''}:</span>
              <span className="text-base font-mono-num">{credibilityScore} / 100</span>
            </div>

            <button
              onClick={() => setShowCredibilityModal(false)}
              className="mt-4 w-full bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold py-2.5 rounded-xl transition-colors"
            >
              Close Breakdown
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
