import React, { useState } from 'react';
import { VerifiedRibbon } from '../common/VerifiedRibbon';
import { LocationMapModal } from '../common/LocationMapModal';
import { MapPin, Clock, Zap, Building2, MessageCircle, Rocket, Map, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';

export const JobCard = ({ job, onBoost }) => {
  const { user, token, API_BASE } = useAuth();
  const { t } = useLanguage();
  const [boosted, setBoosted] = useState(false);
  const [mapOpen, setMapOpen] = useState(false);

  const category = job.category || job.jobCategory || (job.jobType === 'professional' ? 'professional' : 'skilled');
  const isInformal = category !== 'professional';
  const isEmployerOwner = user && (user.id === job.employerId || user.role === 'admin');

  const getCategoryBadge = () => {
    if (category === 'professional') {
      return (
        <span className="bg-blue-100 text-[#1D4ED8] font-bold text-[10px] px-2 py-0.5 rounded-md border border-blue-200">
          {t('professional_jobs', 'Professional Job')}
        </span>
      );
    } else if (category === 'general') {
      return (
        <span className="bg-emerald-100 text-[#16A34A] font-bold text-[10px] px-2 py-0.5 rounded-md border border-emerald-200">
          {t('general_local_works', 'General / Local Work')}
        </span>
      );
    } else {
      return (
        <span className="bg-amber-100 text-amber-800 font-bold text-[10px] px-2 py-0.5 rounded-md border border-amber-200">
          {t('skilled_works', 'Skilled Work')}
        </span>
      );
    }
  };

  const handleBoost = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    try {
      const res = await fetch(`${API_BASE}/jobs/${job.id}/boost`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        setBoosted(true);
        if (onBoost) onBoost(job.id);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const employerPhone = job.employerPhone || '919876543210';
  const whatsappUrl = `https://wa.me/${employerPhone.replace(/[^0-9]/g, '')}?text=${encodeURIComponent(`Hi! I am interested in your job post "${job.title}" on SkillBridge.`)}`;

  return (
    <>
      <div className={`bg-white rounded-2xl border p-4 transition-all hover:shadow-lg relative flex flex-col justify-between ${
        job.urgent ? 'border-amber-300 bg-amber-50/20' : 'border-slate-200'
      }`}>
        
        <div>
          {/* Top Header & Badges */}
          <div className="flex items-start justify-between gap-2 mb-2">
            <div>
              <div className="flex items-center gap-1.5 flex-wrap mb-1.5">
                {getCategoryBadge()}

                {job.urgent && (
                  <span className="bg-red-100 text-red-700 text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1 animate-pulse">
                    <Zap className="w-3 h-3 fill-red-500 text-red-500" />
                    <span>{t('urgent_need', 'URGENT NEED')}</span>
                  </span>
                )}

                {job.womenOnly && (
                  <span className="bg-pink-100 text-pink-700 text-[10px] font-bold px-2 py-0.5 rounded-full">
                    {t('women_only', 'Women Only')}
                  </span>
                )}

                {job.skill && (
                  <span className="bg-slate-100 text-slate-700 font-medium text-[10px] px-2 py-0.5 rounded-md">
                    {job.skill}
                  </span>
                )}
              </div>

              <Link to={`/jobs/${job.id}`} className="font-heading font-bold text-base text-slate-900 hover:text-[#1D4ED8] transition-colors line-clamp-1">
                {job.title}
              </Link>

              <div className="flex items-center gap-2 text-xs text-slate-500 mt-1">
                <Link to={`/company/${job.employerId}`} className="font-medium text-slate-700 hover:underline flex items-center gap-1">
                  <Building2 className="w-3.5 h-3.5 text-slate-400" />
                  <span>{job.employerName}</span>
                </Link>
                {job.employerVerified && <VerifiedRibbon size="sm" text="Verified Employer" />}
              </div>
            </div>

            {/* Salary / CTC Tag */}
            <div className="text-right shrink-0">
              {isInformal ? (
                <div className="bg-emerald-50 text-[#16A34A] border border-emerald-200 rounded-xl px-2.5 py-1">
                  <div className="text-[10px] text-slate-500 font-medium">{t('daily_wage', 'Daily Wage')}</div>
                  <div className="font-mono-num font-bold text-sm text-[#16A34A]">
                    ₹{job.salaryMin} - ₹{job.salaryMax}
                  </div>
                </div>
              ) : (
                <div className="bg-blue-50 text-[#1D4ED8] border border-blue-200 rounded-xl px-2.5 py-1">
                  <div className="text-[10px] text-slate-500 font-medium">{t('ctc_range', 'CTC Range')}</div>
                  <div className="font-mono-num font-bold text-sm text-[#1D4ED8]">
                    {job.ctcMin && job.ctcMax ? `₹${(job.ctcMin / 100000).toFixed(1)}L - ₹${(job.ctcMax / 100000).toFixed(1)}L` : `₹${job.salaryMin || 25000}/mo`}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Description Snippet */}
          <p className="text-xs text-slate-600 line-clamp-2 my-2.5 leading-relaxed">
            {job.description}
          </p>

          {/* Professional Skill Tags */}
          {job.professionalSkillTags && job.professionalSkillTags.length > 0 && (
            <div className="flex flex-wrap gap-1 mb-3">
              {job.professionalSkillTags.slice(0, 4).map((tag, idx) => (
                <span key={idx} className="bg-slate-100 text-slate-700 text-[10px] px-2 py-0.5 rounded-md font-medium">
                  {tag}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Card Footer: Location, Map & Action Buttons */}
        <div className="pt-3 border-t border-slate-100 space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <div className="flex items-center gap-1.5 truncate max-w-[65%]">
              <MapPin className="w-3.5 h-3.5 text-[#1D4ED8] shrink-0" />
              <span className="truncate">{job.area || 'Vidyanagar, Hubli'}</span>
              {job.distanceKm !== undefined && (
                <span className="font-mono-num text-slate-600 bg-slate-100 px-1.5 py-0.5 rounded text-[10px] shrink-0">
                  {job.distanceKm} km
                </span>
              )}
            </div>

            {/* Interactive Map Button */}
            <button
              onClick={() => setMapOpen(true)}
              className="bg-blue-50 hover:bg-blue-100 text-[#1D4ED8] text-[11px] font-bold px-2 py-1 rounded-lg border border-blue-200 flex items-center gap-1 transition-colors shrink-0"
              title="View on Map"
            >
              <Map className="w-3 h-3 text-[#1D4ED8]" />
              <span>Map</span>
            </button>
          </div>

          <div className="flex items-center justify-end gap-1.5">
            {isEmployerOwner && (
              <button
                onClick={handleBoost}
                disabled={boosted}
                className={`text-[11px] font-bold px-2 py-1 rounded-lg flex items-center gap-1 transition-all ${
                  boosted ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 hover:bg-amber-200 text-amber-900 border border-amber-300'
                }`}
              >
                <Rocket className="w-3 h-3 text-amber-600" />
                <span>{boosted ? 'Boosted' : 'Boost Job'}</span>
              </button>
            )}

            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold px-2.5 py-1.5 rounded-lg flex items-center gap-1 shadow-xs transition-colors"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              <span>{t('whatsapp', 'WhatsApp')}</span>
            </a>

            <Link
              to={`/jobs/${job.id}`}
              className="bg-[#1D4ED8] hover:bg-blue-800 text-white font-heading font-semibold text-xs px-3 py-1.5 rounded-lg transition-colors shadow-sm"
            >
              {t('view_details', 'View Details')}
            </Link>
          </div>
        </div>

      </div>

      {/* Location Map Modal */}
      <LocationMapModal
        isOpen={mapOpen}
        onClose={() => setMapOpen(false)}
        location={job.area}
        companyName={job.employerName}
        lat={job.lat}
        lng={job.lng}
        address={job.companyAddress || job.area}
      />
    </>
  );
};
