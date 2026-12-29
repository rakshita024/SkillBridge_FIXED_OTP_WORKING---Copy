import React from 'react';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { VerifiedRibbon } from '../common/VerifiedRibbon';
import { TrustScoreGauge } from '../common/TrustScoreGauge';
import { Eye, Share2, Flame, ShieldCheck, PlusCircle, Building2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { DEFAULT_AVATAR } from '../../utils/placeholders';

export const LeftProfileCard = ({ onOpenReferral }) => {
  const { user, mode } = useAuth();
  const { t } = useLanguage();
  const isInformal = mode === 'informal';

  if (!user) return null;

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden space-y-3">
      
      {/* Cover Photo & Avatar Header Overlay */}
      <div className="relative h-20 bg-gradient-to-r from-[#1E3A8A] to-[#0EA5E9]">
        {user.coverPhotoUrl ? (
          <img src={user.coverPhotoUrl} alt="Cover" className="w-full h-full object-cover" />
        ) : (
          <div className="w-full h-full bg-[#1E3A8A]" />
        )}

        <div className="absolute -bottom-6 left-4">
          <img
            src={user.profilePhotoUrl || DEFAULT_AVATAR}
            alt={user.name}
            className="w-14 h-14 rounded-2xl object-cover border-2 border-white shadow-md bg-white"
          />
        </div>
      </div>

      {/* Name, Headline & Ribbon */}
      <div className="pt-5 px-4 space-y-1.5">
        <div className="flex items-center gap-1.5 flex-wrap">
          <Link to="/profile" className="font-heading font-extrabold text-base text-slate-900 hover:text-[#1D4ED8] transition-colors">
            {user.name}
          </Link>
          <VerifiedRibbon size="sm" text={user.verifiedEmployer ? "Verified Employer" : "Verified Member"} />
        </div>

        <p className="text-xs text-slate-600 font-medium leading-snug line-clamp-2">
          {user.headline || (user.role === 'employer' ? 'Verified Business / Employer' : 'Skilled Member in Hubli-Dharwad')}
        </p>

        <p className="text-[11px] text-slate-400 font-medium">
          {user.area || 'Vidyanagar, Hubli'}
        </p>
      </div>

      {/* Trust Score */}
      <div className="px-4 py-2 bg-slate-50 border-y border-slate-100 flex items-center justify-between">
        <span className="text-xs font-semibold text-slate-600">{t('trust_score', 'Trust Score')}</span>
        <TrustScoreGauge score={user.trustScore ?? 0} showLabel={false} size="sm" details={user.trustScoreDetails || null} showBreakdownTrigger={true} />
      </div>

      {/* Employer Quick Action */}
      {(user.role === 'employer' || user.role === 'admin') && (
        <div className="px-4 space-y-2">
          <Link
            to="/post-job"
            className="w-full bg-[#1D4ED8] hover:bg-blue-800 text-white font-heading font-bold text-xs py-2 px-3 rounded-xl shadow-xs flex items-center justify-center gap-1.5 transition-colors"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Post a Job</span>
          </Link>

          <Link
            to="/employer/dashboard"
            className="w-full bg-blue-50 hover:bg-blue-100 text-[#1D4ED8] border border-blue-200 font-heading font-bold text-xs py-2 px-3 rounded-xl shadow-xs flex items-center justify-center gap-1.5 transition-colors"
          >
            <Building2 className="w-4 h-4" />
            <span>Employer Dashboard</span>
          </Link>
        </div>
      )}

      {/* Profile Views & Streaks */}
      <div className="px-4 space-y-2 text-xs">
        <div className="flex items-center justify-between py-1 border-b border-slate-100">
          <span className="text-slate-500 font-medium flex items-center gap-1.5">
            <Eye className="w-3.5 h-3.5 text-[#1D4ED8]" />
            <span>{t('profile_views', 'Profile views')}</span>
          </span>
          <span className="font-mono-num font-bold text-[#1D4ED8] bg-blue-50 px-2 py-0.5 rounded">
            {user.viewsCount || 12}
          </span>
        </div>

        {isInformal && (
          <div className="flex items-center justify-between py-1 border-b border-slate-100">
            <span className="text-slate-500 font-medium flex items-center gap-1.5">
              <Flame className="w-3.5 h-3.5 text-amber-500 fill-amber-400" />
              <span>{t('available_streak', 'Available streak')}</span>
            </span>
            <span className="font-mono-num font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded">
              {user.availableStreak || 5} Days
            </span>
          </div>
        )}

        {/* Badges */}
        <div className="pt-1">
          <div className="text-[11px] font-bold text-slate-700 mb-1.5">{t('earned_badges', 'Earned Badges')}</div>
          <div className="flex flex-wrap gap-1">
            {(user.badges || ['Quick Responder', 'Community Verified']).map((b, idx) => (
              <span key={idx} className="bg-emerald-50 text-emerald-800 text-[10px] font-bold px-2 py-0.5 rounded-full border border-emerald-200 flex items-center gap-1">
                <ShieldCheck className="w-3 h-3 text-emerald-600" />
                <span>{b}</span>
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Referral Link */}
      <div className="p-3 bg-blue-50/60 border-t border-blue-100 text-center">
        <button
          onClick={onOpenReferral}
          className="w-full bg-white hover:bg-blue-50 text-[#1D4ED8] border border-blue-200 font-heading font-bold text-xs py-2 px-3 rounded-xl shadow-xs flex items-center justify-center gap-1.5 transition-colors"
        >
          <Share2 className="w-3.5 h-3.5" />
          <span>{t('invite_earn', 'Invite & Earn +5 Trust Score')}</span>
        </button>
      </div>

    </div>
  );
};
