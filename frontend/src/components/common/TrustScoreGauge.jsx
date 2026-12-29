import React, { useState } from 'react';
import { ShieldCheck, Info, X, CheckCircle2, ArrowUpRight } from 'lucide-react';

export function getTrustScoreLevel(score = 0) {
  const n = Number(score) || 0;
  if (n >= 95) return 'Excellent Trust';
  if (n >= 85) return 'Highly Trusted';
  if (n >= 70) return 'Trusted Member';
  if (n >= 50) return 'Developing Trust';
  if (n >= 30) return 'Building Trust';
  return 'Getting Started';
}

export const TrustScoreGauge = ({
  score = 0,
  showLabel = true,
  size = "md",
  details = null,
  showBreakdownTrigger = false
}) => {
  const [modalOpen, setModalOpen] = useState(false);
  const numScore = Math.min(100, Math.max(0, Number(score ?? 0)));
  const level = details?.level || getTrustScoreLevel(numScore);

  let colorClass = "text-[#16A34A] bg-emerald-50 border-emerald-200"; // >= 70
  let progressColor = "bg-[#16A34A]";
  if (numScore < 30) {
    colorClass = "text-slate-700 bg-slate-100 border-slate-300";
    progressColor = "bg-slate-500";
  } else if (numScore < 50) {
    colorClass = "text-[#F59E0B] bg-amber-50 border-amber-200";
    progressColor = "bg-[#F59E0B]";
  } else if (numScore < 70) {
    colorClass = "text-[#1D4ED8] bg-blue-50 border-blue-200";
    progressColor = "bg-[#1D4ED8]";
  }

  const pv = details?.breakdown?.profileVerification;
  const wp = details?.breakdown?.workPerformance;
  const ef = details?.breakdown?.employerFeedback;
  const tips = Array.isArray(details?.tips) ? details.tips : [];

  const interactive = Boolean(showBreakdownTrigger && details);

  return (
    <>
      <div className="inline-flex flex-col gap-1">
        <button
          type="button"
          onClick={() => interactive && setModalOpen(true)}
          className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg border font-mono-num font-bold ${colorClass} ${
            size === 'sm' ? 'text-xs' : 'text-sm'
          } ${interactive ? 'hover:opacity-90 cursor-pointer' : 'cursor-default'}`}
          title={`${level} — Profile Verification (30) + Work Performance (40) + Employer Feedback (30)`}
        >
          <ShieldCheck className="w-4 h-4" />
          <span>{numScore} / 100</span>
          {interactive && <Info className="w-3.5 h-3.5 opacity-75" />}
        </button>

        {showLabel && (
          <div className="w-full space-y-0.5">
            <div className="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden">
              <div
                className={`h-full ${progressColor} transition-all duration-500`}
                style={{ width: `${numScore}%` }}
              />
            </div>
            <div className="text-[10px] font-semibold text-slate-500 text-center">
              {level}
            </div>
          </div>
        )}
      </div>

      {modalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="font-heading font-bold text-lg text-slate-900 flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-[#1D4ED8]" />
                  <span>Trust Score Breakdown</span>
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Calculated using 3 factors only (Max 100 points)
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className={`p-3.5 rounded-xl border flex items-center justify-between ${colorClass}`}>
              <div>
                <div className="text-[11px] font-bold uppercase tracking-wide opacity-80">Level</div>
                <div className="font-heading font-bold text-sm">{level}</div>
              </div>
              <div className="font-mono-num font-extrabold text-2xl">{numScore} / 100</div>
            </div>

            <div className="space-y-2.5 text-xs">
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 space-y-1.5">
                <div className="flex justify-between font-bold text-slate-800">
                  <span>1. Profile Verification</span>
                  <span className="font-mono-num text-[#1D4ED8]">{pv?.score ?? 0} / 30</span>
                </div>
                <div className="w-full bg-slate-200 h-1.5 rounded-full overflow-hidden">
                  <div className="bg-[#1D4ED8] h-full" style={{ width: `${((pv?.score ?? 0) / 30) * 100}%` }} />
                </div>
                <p className="text-[11px] text-slate-500">Identity, phone number &amp; required profile details.</p>
              </div>

              <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 space-y-1.5">
                <div className="flex justify-between font-bold text-slate-800">
                  <span>2. Work Performance</span>
                  <span className="font-mono-num text-[#16A34A]">{wp?.score ?? 0} / 40</span>
                </div>
                <div className="w-full bg-slate-200 h-1.5 rounded-full overflow-hidden">
                  <div className="bg-[#16A34A] h-full" style={{ width: `${((wp?.score ?? 0) / 40) * 100}%` }} />
                </div>
                <p className="text-[11px] text-slate-500">
                  Completed jobs ({wp?.completedJobsCount ?? 0}), verified work evidence ({wp?.verifiedEvidenceCount ?? 0}) &amp; verified experience ({wp?.verifiedExperienceCount ?? 0}).
                </p>
              </div>

              <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 space-y-1.5">
                <div className="flex justify-between font-bold text-slate-800">
                  <span>3. Employer Feedback</span>
                  <span className="font-mono-num text-amber-600">{ef?.score ?? 0} / 30</span>
                </div>
                <div className="w-full bg-slate-200 h-1.5 rounded-full overflow-hidden">
                  <div className="bg-[#F59E0B] h-full" style={{ width: `${((ef?.score ?? 0) / 30) * 100}%` }} />
                </div>
                <p className="text-[11px] text-slate-500">
                  {ef?.feedbackCount > 0
                    ? `${ef.averageRating}/5 avg rating across ${ef.feedbackCount} genuine review(s).`
                    : 'No genuine employer feedback received yet.'}
                </p>
              </div>
            </div>

            {tips.length > 0 && (
              <div className="bg-blue-50 border border-blue-100 rounded-xl p-3 space-y-1.5">
                <div className="text-[11px] font-bold text-blue-900 flex items-center gap-1">
                  <ArrowUpRight className="w-3.5 h-3.5" />
                  <span>How to improve your score</span>
                </div>
                <ul className="space-y-1 text-[11px] text-blue-800">
                  {tips.slice(0, 4).map((tip, idx) => (
                    <li key={idx} className="flex items-start gap-1.5">
                      <CheckCircle2 className="w-3 h-3 text-blue-600 shrink-0 mt-0.5" />
                      <span>{tip}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="w-full bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold py-2.5 rounded-xl transition-colors"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </>
  );
};
