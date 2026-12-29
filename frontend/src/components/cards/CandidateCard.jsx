import React, { useState } from 'react';
import { TrustScoreGauge } from '../common/TrustScoreGauge';
import { VerifiedRibbon } from '../common/VerifiedRibbon';
import { Star, MapPin, Sparkles, UserPlus, MessageCircle, Check, Briefcase } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { DEFAULT_AVATAR } from '../../utils/placeholders';

export const CandidateCard = ({ candidate, matchScore, distanceKm }) => {
  const c = candidate;
  const { user, token, API_BASE } = useAuth();
  const { t } = useLanguage();
  const [connected, setConnected] = useState(false);
  const [connecting, setConnecting] = useState(false);

  const handleConnect = async () => {
    if (!token) return alert('Please login to connect.');
    setConnecting(true);
    try {
      const res = await fetch(`${API_BASE}/connections/request`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ toId: c.id })
      });
      if (res.ok) {
        setConnected(true);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setConnecting(false);
    }
  };

  const completedJobs = c.completedJobsCount || (c.verifiedWorkHistory ? c.verifiedWorkHistory.length : 0);
  const isNewWorker = completedJobs === 0;
  const avgRating = c.avgRating;

  const whatsappPhone = c.phone || '919876543210';
  const whatsappUrl = `https://wa.me/${whatsappPhone.replace(/[^0-9]/g, '')}?text=${encodeURIComponent(`Hi ${c.name}, I found your Skill Passport on SkillBridge!`)}`;

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-sm hover:border-blue-300 hover:shadow-md transition-all">
      <div className="flex items-center gap-3">
        <img
          src={c.profilePhotoUrl || DEFAULT_AVATAR}
          alt={c.name}
          className="w-13 h-13 rounded-full object-cover border-2 border-blue-100 shrink-0"
        />

        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h4 className="font-heading font-bold text-sm text-slate-900">{c.name}</h4>
            <TrustScoreGauge score={c.trustScore ?? c.credibilityScore ?? 0} showLabel={false} size="sm" />
            {c.fieldVerified && (
              <span className="bg-emerald-100 text-emerald-800 text-[10px] font-bold px-1.5 py-0.5 rounded border border-emerald-200">
                ✓ Field Verified
              </span>
            )}
            {c.skillVerified && !c.fieldVerified && (
              <span className="bg-blue-100 text-blue-800 text-[10px] font-bold px-1.5 py-0.5 rounded border border-blue-200">
                ✓ Skill Verified
              </span>
            )}
          </div>

          <p className="text-xs text-[#1D4ED8] font-semibold">
            {c.primarySkill || c.professionalTitle || (c.skills ? c.skills.join(', ') : 'Skilled Specialist')}
          </p>

          <div className="flex items-center gap-3 text-[11px] text-slate-500 mt-1 flex-wrap">
            <span className="flex items-center gap-0.5">
              <MapPin className="w-3 h-3 text-[#1D4ED8]" />
              <span>{c.area}</span>
            </span>

            {distanceKm !== undefined && (
              <span className="font-mono-num font-medium text-slate-600">
                {distanceKm} km away
              </span>
            )}

            {/* Worker Rating vs NEW WORKER */}
            {isNewWorker ? (
              <span className="text-[10px] font-bold text-slate-600 bg-slate-100 px-1.5 py-0.5 rounded border border-slate-200">
                NEW WORKER
              </span>
            ) : (
              <span className="flex items-center gap-1 font-bold text-amber-600 bg-amber-50 px-1.5 py-0.5 rounded border border-amber-200">
                <Star className="w-3 h-3 fill-amber-400 text-amber-500" />
                <span>{avgRating ? avgRating.toFixed(1) : '4.8'}</span>
              </span>
            )}

            {/* Completed Jobs Count */}
            <span className="flex items-center gap-1 text-slate-600 font-medium">
              <Briefcase className="w-3 h-3 text-slate-400" />
              <span>{completedJobs} {completedJobs === 1 ? 'job' : 'jobs'} completed</span>
            </span>
          </div>
        </div>
      </div>

      {/* Match Score Badge & Action Controls */}
      <div className="flex items-center sm:flex-col sm:items-end gap-2 shrink-0">
        {matchScore !== undefined && (
          <div className="bg-emerald-50 border border-emerald-200 text-emerald-700 px-2.5 py-1 rounded-lg text-xs font-heading font-bold flex items-center gap-1">
            <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
            <span>{matchScore}% Match</span>
          </div>
        )}

        <div className="flex items-center gap-1.5">
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold px-2.5 py-1.5 rounded-lg flex items-center gap-1 shadow-xs transition-colors"
          >
            <MessageCircle className="w-3.5 h-3.5" />
            <span>WhatsApp</span>
          </a>

          {user && user.id !== c.id && (
            <button
              onClick={handleConnect}
              disabled={connected || connecting}
              className={`text-xs font-bold px-2.5 py-1.5 rounded-lg flex items-center gap-1 transition-colors ${
                connected
                  ? 'bg-emerald-100 text-emerald-800'
                  : 'bg-blue-50 hover:bg-blue-100 text-[#1D4ED8] border border-blue-200'
              }`}
            >
              {connected ? <Check className="w-3.5 h-3.5" /> : <UserPlus className="w-3.5 h-3.5" />}
              <span>{connected ? 'Connected' : 'Connect'}</span>
            </button>
          )}

          <Link
            to={`/profile?id=${c.id}`}
            className="bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold px-2.5 py-1.5 rounded-lg transition-colors"
          >
            {t('view_profile', 'Profile')}
          </Link>
        </div>
      </div>
    </div>
  );
};
