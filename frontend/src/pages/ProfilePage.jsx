import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { VerifiedRibbon } from '../components/common/VerifiedRibbon';
import { TrustScoreGauge } from '../components/common/TrustScoreGauge';
import { SkillCard } from '../components/cards/SkillCard';
import { SkillPassportCard } from '../components/cards/SkillPassportCard';
import { WorkEvidenceModal } from '../components/common/WorkEvidenceModal';
import { AssistedModeModal } from '../components/common/AssistedModeModal';
import { SafetyReportModal } from '../components/common/SafetyReportModal';
import { generatePassportPDF } from '../utils/passportPdf';
import {
  FileText, Download, Award, ShieldCheck, Plus, Upload, Building2,
  ExternalLink, Users, Star, Eye, Sparkles, UserPlus, MessageCircle,
  Briefcase, GraduationCap, Share2, Check, AlertCircle, Gift, Camera,
  MapPin, ShieldAlert, CheckCircle2, XCircle, Edit, PlusCircle, UserCheck, Shield
} from 'lucide-react';
import { useSearchParams, Link } from 'react-router-dom';
import { DEFAULT_AVATAR } from '../utils/placeholders';

export const ProfilePage = () => {
  const { user: currentUser, token, API_BASE, refreshProfile, mode } = useAuth();
  const { t } = useLanguage();
  const [searchParams] = useSearchParams();

  const [profileUser, setProfileUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [views, setViews] = useState([]);

  // Modals
  const [uploadSkillModal, setUploadSkillModal] = useState(false);
  const [skillName, setSkillName] = useState('Plumber');
  const [proofMediaFile, setProofMediaFile] = useState(null);

  const [companyDocModal, setCompanyDocModal] = useState(false);
  const [docType, setDocType] = useState('GST Certificate');
  const [docFile, setDocFile] = useState(null);

  const [resumeUploadModal, setResumeUploadModal] = useState(false);
  const [resumeFile, setResumeFile] = useState(null);
  const [parsingResume, setParsingResume] = useState(false);

  // Rating Modal
  const [rateModalOpen, setRateModalOpen] = useState(false);
  const [ratingScore, setRatingScore] = useState(5);
  const [ratingComment, setRatingComment] = useState('');
  const [submittingRating, setSubmittingRating] = useState(false);

  // Referral code state
  const [referralCodeInput, setReferralCodeInput] = useState('');
  const [referralMsg, setReferralMsg] = useState('');

  // Portfolio image lightbox preview
  const [lightboxImg, setLightboxImg] = useState(null);

  // Quick photo upload
  const [uploadingCover, setUploadingCover] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);

  // Comprehensive Edit Profile Modal State
  const [editProfileModalOpen, setEditProfileModalOpen] = useState(false);
  const [profileForm, setProfileForm] = useState({
    name: '',
    phone: '',
    email: '',
    area: '',
    primarySkill: '',
    workCategory: 'professional',
    education: '',
    experienceYears: 1,
    headline: '',
    about: ''
  });
  const [savingProfile, setSavingProfile] = useState(false);

  // Phase 2 Skill Passport & Assisted Mode State
  const [passport, setPassport] = useState(null);
  const [workEvidenceModalOpen, setWorkEvidenceModalOpen] = useState(false);
  const [assistedModeModalOpen, setAssistedModeModalOpen] = useState(false);
  const [safetyModalOpen, setSafetyModalOpen] = useState(false);

  const explicitTargetId = searchParams.get('id');
  const targetId = explicitTargetId || currentUser?.id;

  useEffect(() => {
    if (targetId) {
      fetchProfile(targetId);
      fetchPassport(targetId);
      if (currentUser && targetId !== currentUser.id) {
        recordProfileView(targetId);
      }
    } else if (token && !currentUser) {
      setLoading(true);
    } else {
      setLoading(false);
    }
  }, [explicitTargetId, currentUser?.id, token]);

  const fetchPassport = async (uId) => {
    try {
      const endpoint = (currentUser && uId === currentUser.id)
        ? `${API_BASE}/passport/my`
        : `${API_BASE}/passport/${uId}`;
      const res = await fetch(endpoint, {
        headers: token ? { Authorization: `Bearer ${token}` } : {}
      });
      if (res.ok) {
        const data = await res.json();
        setPassport(data.passport || data);
      }
    } catch (e) {
      console.error("Failed to fetch passport:", e);
    }
  };

  useEffect(() => {
    if (searchParams.get('tab') === 'passport' && passport) {
      const el = document.getElementById('skill-passport-section');
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [searchParams, passport]);

  const fetchProfile = async (idToFetch) => {
    const activeId = idToFetch || targetId;
    if (!activeId) return;
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/users/${activeId}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {}
      });
      if (res.ok) {
        const data = await res.json();
        setProfileUser(data);
        setProfileForm({
          name: data.name || '',
          phone: data.phone || '',
          email: data.email || '',
          area: data.area || 'Vidyanagar, Hubli',
          primarySkill: data.primarySkill || (data.skills && data.skills[0]) || '',
          workCategory: data.workCategory || 'professional',
          education: data.education || 'Graduate',
          experienceYears: data.experienceYears || 1,
          headline: data.headline || '',
          about: data.about || ''
        });
        fetchProfileViews(data.id);
      } else {
        setProfileUser(null);
      }
    } catch (e) {
      console.error(e);
      setProfileUser(null);
    } finally {
      setLoading(false);
    }
  };

  const recordProfileView = async (tId) => {
    if (!token) return;
    try {
      await fetch(`${API_BASE}/profile-views`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ targetUserId: tId })
      });
    } catch (e) {
      console.error(e);
    }
  };

  const fetchProfileViews = async (uId) => {
    if (!token) return;
    try {
      const res = await fetch(`${API_BASE}/profile-views/${uId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setViews(data);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const uploadQuickPhoto = async (file, fieldName) => {
    if (!file || !token) return;
    if (fieldName === 'coverPhoto') setUploadingCover(true);
    if (fieldName === 'profilePhoto') setUploadingAvatar(true);

    const formData = new FormData();
    formData.append(fieldName, file);

    try {
      const res = await fetch(`${API_BASE}/users/profile`, {
        method: 'PUT',
        headers: { Authorization: `Bearer ${token}` },
        body: formData
      });
      if (res.ok) {
        refreshProfile();
        fetchProfile();
      }
    } catch (err) {
      console.error(err);
    } finally {
      setUploadingCover(false);
      setUploadingAvatar(false);
    }
  };

  const handleSaveFullProfile = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const formData = new FormData();
      formData.append('name', profileForm.name);
      formData.append('phone', profileForm.phone);
      formData.append('email', profileForm.email);
      formData.append('area', profileForm.area);
      formData.append('primarySkill', profileForm.primarySkill);
      formData.append('workCategory', profileForm.workCategory);
      formData.append('education', profileForm.education);
      formData.append('experienceYears', Number(profileForm.experienceYears));
      formData.append('headline', profileForm.headline);
      formData.append('about', profileForm.about);

      const res = await fetch(`${API_BASE}/users/profile`, {
        method: 'PUT',
        headers: { Authorization: `Bearer ${token}` },
        body: formData
      });

      if (res.ok) {
        alert("Profile updated successfully!");
        setEditProfileModalOpen(false);
        refreshProfile();
        fetchProfile();
      } else {
        const err = await res.json();
        alert(err.error || "Failed to update profile");
      }
    } catch (err) {
      console.error(err);
    } finally {
      setSavingProfile(false);
    }
  };

  const handleUploadSkill = async (e) => {
    e.preventDefault();
    const formData = new FormData();
    formData.append('skill', skillName);
    if (proofMediaFile) formData.append('proofMedia', proofMediaFile);

    try {
      const res = await fetch(`${API_BASE}/skill-cards`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: formData
      });
      if (res.ok) {
        setUploadSkillModal(false);
        refreshProfile();
        fetchProfile();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleUploadCompanyDoc = async (e) => {
    e.preventDefault();
    const formData = new FormData();
    formData.append('docType', docType);
    if (docFile) formData.append('document', docFile);

    try {
      const res = await fetch(`${API_BASE}/company-verification`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: formData
      });
      if (res.ok) {
        setCompanyDocModal(false);
        alert("Company document submitted! Pending admin review.");
        fetchProfile();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleAIParseResume = async (e) => {
    e.preventDefault();
    if (!resumeFile) return;
    setParsingResume(true);

    const formData = new FormData();
    formData.append('resumeFile', resumeFile);

    try {
      const res = await fetch(`${API_BASE}/ai/parse-resume`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: formData
      });

      if (res.ok) {
        const data = await res.json();
        alert(`AI Resume Parser completed!\nExtracted Skills: ${data.extracted.professionalSkills.join(', ')}`);
        setResumeUploadModal(false);
        refreshProfile();
        fetchProfile();
      }
    } catch (err) {
      console.error(err);
    } finally {
      setParsingResume(false);
    }
  };

  const handleSubmitRating = async (e) => {
    e.preventDefault();
    if (!token) return alert("Please log in to rate workers.");
    setSubmittingRating(true);

    try {
      const res = await fetch(`${API_BASE}/ratings`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          toId: profileUser.id,
          score: ratingScore,
          comment: ratingComment
        })
      });

      const data = await res.json();

      if (res.ok) {
        alert("Thank you! Review submitted successfully.");
        setRateModalOpen(false);
        setRatingComment('');
        fetchProfile();
      } else {
        alert(data.error || "Failed to submit review.");
      }
    } catch (err) {
      console.error(err);
    } finally {
      setSubmittingRating(false);
    }
  };

  const handleClaimReferral = async (e) => {
    e.preventDefault();
    setReferralMsg('');
    try {
      const res = await fetch(`${API_BASE}/referrals/claim`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ referrerCode: referralCodeInput })
      });
      const data = await res.json();
      if (res.ok) {
        setReferralMsg(data.message);
        refreshProfile();
        fetchProfile();
      } else {
        setReferralMsg(data.error || 'Failed to claim referral');
      }
    } catch (err) {
      console.error(err);
    }
  };

  if (loading) {
    return <div className="max-w-4xl mx-auto py-16 text-center text-slate-400 text-sm">Loading profile...</div>;
  }

  if (!profileUser) {
    return <div className="max-w-4xl mx-auto py-16 text-center text-slate-600 font-bold">User profile not found.</div>;
  }

  const isOwner = currentUser && currentUser.id === profileUser.id;
  const isEmployer = profileUser.role === 'employer';
  const isInformal = mode === 'informal' || profileUser.role === 'seeker';

  const nameParts = (profileUser?.name || 'SkillBridge Member').split(' ');
  const initials = nameParts.map(n => n ? n[0] : '').join('').toUpperCase().slice(0, 2) || 'SB';

  const whatsappUrl = `https://wa.me/${(profileUser?.phone || '919876543210').replace(/[^0-9]/g, '')}?text=${encodeURIComponent(`Hi ${profileUser?.name || 'User'}, I am reaching out from SkillBridge!`)}`;

  const verificationStatus = profileUser.verificationStatus || (profileUser.verifiedEmployer ? 'approved' : 'pending');

  return (
    <div className="w-full max-w-[1600px] mx-auto px-4 md:px-8 py-6 space-y-6 pb-24">

      {/* Profile Header Hero Card */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden relative">

        {/* Cover Photo */}
        <div className="relative h-44 sm:h-56 bg-slate-900 group">
          {profileUser.coverPhotoUrl ? (
            <img src={profileUser.coverPhotoUrl} alt="Cover" className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full bg-gradient-to-br from-[#1E3A8A] via-[#1D4ED8] to-[#0EA5E9]" />
          )}

          {isOwner && (
            <label className="absolute bottom-3 right-3 bg-black/50 hover:bg-black/70 text-white text-xs font-heading font-bold px-3 py-1.5 rounded-xl cursor-pointer backdrop-blur-sm flex items-center gap-1.5 transition-all">
              <Camera className="w-4 h-4" />
              <span>{uploadingCover ? 'Uploading...' : 'Change Cover Photo'}</span>
              <input type="file" accept="image/*" className="hidden" disabled={uploadingCover} onChange={(e) => uploadQuickPhoto(e.target.files[0], 'coverPhoto')} />
            </label>
          )}
        </div>

        {/* Profile Details Overlay */}
        <div className="p-6 md:p-8 pt-0 relative">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 -mt-16 mb-4">

            {/* Avatar */}
            <div className="relative group shrink-0">
              {profileUser.profilePhotoUrl ? (
                <img
                  src={profileUser.profilePhotoUrl}
                  alt={profileUser.name}
                  className="w-28 h-28 sm:w-32 sm:h-32 rounded-3xl object-cover border-4 border-white shadow-xl bg-white"
                />
              ) : (
                <div className="w-28 h-28 sm:w-32 sm:h-32 rounded-3xl border-4 border-white shadow-xl bg-gradient-to-br from-slate-200 to-slate-300 flex items-center justify-center">
                  <span className="font-heading font-extrabold text-3xl text-slate-500">{initials}</span>
                </div>
              )}

              {isOwner && (
                <label className="absolute -bottom-1 -right-1 bg-[#1D4ED8] hover:bg-blue-800 text-white p-2 rounded-xl cursor-pointer shadow-md transition-all">
                  <Camera className="w-4 h-4" />
                  <input type="file" accept="image/*" className="hidden" disabled={uploadingAvatar} onChange={(e) => uploadQuickPhoto(e.target.files[0], 'profilePhoto')} />
                </label>
              )}
            </div>

            {/* Header Action Buttons */}
            <div className="flex flex-wrap items-center gap-3">
              <TrustScoreGauge
                score={profileUser.trustScore ?? 0}
                details={profileUser.trustScoreDetails || null}
                showBreakdownTrigger={true}
              />

              {isOwner && (profileUser.role === 'employer' || profileUser.role === 'admin') && (
                <>
                  <Link
                    to="/post-job"
                    className="bg-[#1D4ED8] hover:bg-blue-800 text-white font-heading font-bold text-xs px-4 py-2.5 rounded-xl shadow-sm flex items-center gap-1.5 transition-all"
                  >
                    <PlusCircle className="w-4 h-4" />
                    <span>Post a Job</span>
                  </Link>

                  <Link
                    to="/employer/dashboard"
                    className="bg-blue-50 text-[#1D4ED8] border border-blue-200 hover:bg-blue-100 font-heading font-bold text-xs px-4 py-2.5 rounded-xl shadow-sm flex items-center gap-1.5 transition-all"
                  >
                    <Building2 className="w-4 h-4" />
                    <span>Employer Dashboard</span>
                  </Link>
                </>
              )}

              {isOwner && (
                <button
                  onClick={() => setEditProfileModalOpen(true)}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white font-heading font-bold text-xs px-4 py-2.5 rounded-xl shadow-sm flex items-center gap-1.5 transition-all"
                >
                  <Edit className="w-4 h-4 stroke-[2.5]" />
                  <span>Edit Profile</span>
                </button>
              )}

              {!isOwner && profileUser.role === 'seeker' && (
                <button
                  onClick={() => setRateModalOpen(true)}
                  className="bg-amber-500 hover:bg-amber-600 text-white font-heading font-bold text-xs px-4 py-2.5 rounded-xl shadow-sm flex items-center gap-1.5 transition-all"
                >
                  <Star className="w-4 h-4 fill-white" />
                  <span>{t('rate_worker', 'Rate & Review Worker')}</span>
                </button>
              )}

              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="bg-emerald-600 hover:bg-emerald-700 text-white font-heading font-bold text-xs px-4 py-2.5 rounded-xl shadow-sm flex items-center gap-1.5 transition-all"
              >
                <MessageCircle className="w-4 h-4" />
                <span>{t('whatsapp', 'WhatsApp')}</span>
              </a>

              {isOwner && (
                <button
                  onClick={() => setAssistedModeModalOpen(true)}
                  className="bg-indigo-600 hover:bg-indigo-700 text-white font-heading font-bold text-xs px-4 py-2.5 rounded-xl shadow-sm flex items-center gap-1.5 transition-all"
                >
                  <UserCheck className="w-4 h-4" />
                  <span>Assisted Mode</span>
                </button>
              )}

              <button
                onClick={() => generatePassportPDF(profileUser)}
                className="bg-[#1D4ED8] hover:bg-blue-800 text-white font-heading font-bold text-xs px-4 py-2.5 rounded-xl shadow-sm flex items-center gap-1.5 transition-all"
              >
                <Download className="w-4 h-4" />
                <span>{t('export_passport', 'Export Passport PDF')}</span>
              </button>
            </div>
          </div>

          {/* Name, Headline & Badges */}
          <div className="space-y-2">
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className="font-heading font-extrabold text-2xl md:text-3xl text-slate-900">{profileUser.name}</h1>
              {profileUser.verifiedEmployer ? (
                <VerifiedRibbon size="lg" text="Approved Employer" />
              ) : isEmployer ? (
                <span className="bg-amber-100 text-amber-900 border border-amber-300 text-xs font-bold px-2.5 py-1 rounded-full flex items-center gap-1">
                  <ShieldAlert className="w-3.5 h-3.5 text-amber-600" />
                  <span>{verificationStatus === 'pending' ? 'Verification Pending' : 'Employer Account'}</span>
                </span>
              ) : (
                <VerifiedRibbon size="lg" text="Community Verified" />
              )}
            </div>

            <p className="text-sm font-semibold text-slate-700 max-w-2xl leading-snug">
              {profileUser.headline || profileUser.professionalTitle || (isEmployer ? 'Verified Employer / Business Manager' : 'Skilled Specialist on SkillBridge')}
            </p>

            <div className="flex items-center gap-4 text-xs text-slate-500 flex-wrap pt-1">
              <span className="flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-[#1D4ED8]" />
                <span>{profileUser.area || 'Vidyanagar, Hubli'}</span>
              </span>

              {profileUser.phone && (
                <span>📱 {profileUser.phone}</span>
              )}

              {profileUser.email && (
                <span>✉️ {profileUser.email}</span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* PART 22 WORKER PROFILE STRENGTH METER (For workers) */}
      {!isEmployer && isOwner && (
        <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <h3 className="font-heading font-bold text-base text-slate-900 flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-blue-600" /> Your SkillBridge Profile Strength
            </h3>
            <span className="font-mono-num font-bold text-blue-700 text-sm">75% Complete</span>
          </div>
          <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden mb-3">
            <div className="bg-gradient-to-r from-blue-600 to-emerald-500 h-2 rounded-full" style={{ width: '75%' }} />
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs text-slate-700">
            <span className="flex items-center gap-1 text-emerald-700 font-semibold"><Check className="w-3.5 h-3.5" /> Phone Verified</span>
            <span className="flex items-center gap-1 text-slate-500"><PlusCircle className="w-3.5 h-3.5 text-blue-600" /> Complete Skill Assessment</span>
            <span className="flex items-center gap-1 text-slate-500"><PlusCircle className="w-3.5 h-3.5 text-blue-600" /> Upload 3 Work Samples</span>
            <span className="flex items-center gap-1 text-slate-500"><PlusCircle className="w-3.5 h-3.5 text-blue-600" /> Complete Field Verification</span>
          </div>
        </div>
      )}

      {/* PART 1 SKILLBRIDGE SKILL PASSPORT */}
      {!isEmployer && passport && (
        <div id="skill-passport-section" className="mt-6">
          <SkillPassportCard
            passport={passport}
            isOwnProfile={isOwner}
            token={token}
            API_BASE={API_BASE}
            onUpdate={() => fetchPassport(targetId)}
          />
        </div>
      )}

      {/* Profile Overview Content */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">

        <div className="lg:col-span-8 space-y-6">
          <div className="bg-white rounded-3xl border border-slate-200 p-6 md:p-8 space-y-4 shadow-sm">
            <h3 className="font-heading font-bold text-xl text-slate-900">About & Professional Summary</h3>
            <p className="text-sm text-slate-700 leading-relaxed font-medium">
              {profileUser.about || 'Member on SkillBridge Hubli-Dharwad platform.'}
            </p>
          </div>

          {/* Education & Experience */}
          <div className="bg-white rounded-3xl border border-slate-200 p-6 md:p-8 space-y-4 shadow-sm">
            <h3 className="font-heading font-bold text-xl text-slate-900">Education & Background</h3>
            <div className="grid sm:grid-cols-2 gap-4 text-xs">
              <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100">
                <span className="text-slate-400 block mb-1">Qualification</span>
                <span className="font-bold text-slate-900 text-sm">{profileUser.education || 'Graduate Degree'}</span>
              </div>
              <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100">
                <span className="text-slate-400 block mb-1">Experience</span>
                <span className="font-bold text-slate-900 text-sm">{profileUser.experienceYears || 1}+ Years</span>
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-4 space-y-6">
          <div className="bg-white rounded-3xl border border-slate-200 p-6 space-y-4 shadow-sm">
            <h3 className="font-heading font-bold text-lg text-slate-900">Skills & Expertise</h3>
            <div className="flex flex-wrap gap-2">
              {(profileUser.skills || profileUser.professionalSkills || ['SkillBridge Member']).map((s, idx) => (
                <span key={idx} className="bg-blue-50 text-[#1D4ED8] font-bold text-xs px-3 py-1.5 rounded-xl border border-blue-200">
                  {s}
                </span>
              ))}
            </div>
          </div>
        </div>

      </div>

      {/* Comprehensive Edit Profile Modal */}
      {editProfileModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <form onSubmit={handleSaveFullProfile} className="bg-white rounded-3xl max-w-lg w-full p-6 space-y-4 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-heading font-extrabold text-lg text-slate-900">Edit Profile Information</h3>
              <button type="button" onClick={() => setEditProfileModalOpen(false)} className="text-slate-400 font-bold hover:text-slate-700">✕</button>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">Full Name</label>
              <input
                type="text"
                required
                value={profileForm.name}
                onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
                className="w-full p-3 border border-slate-200 rounded-xl text-xs text-slate-900 focus:ring-2 focus:ring-[#1D4ED8]"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">Mobile Number</label>
                <input
                  type="text"
                  value={profileForm.phone}
                  onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                  className="w-full p-3 border border-slate-200 rounded-xl text-xs text-slate-900"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">Email Address</label>
                <input
                  type="email"
                  value={profileForm.email}
                  onChange={(e) => setProfileForm({ ...profileForm, email: e.target.value })}
                  className="w-full p-3 border border-slate-200 rounded-xl text-xs text-slate-900"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">Primary Skill</label>
                <input
                  type="text"
                  value={profileForm.primarySkill}
                  onChange={(e) => setProfileForm({ ...profileForm, primarySkill: e.target.value })}
                  className="w-full p-3 border border-slate-200 rounded-xl text-xs text-slate-900"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">Job Category</label>
                <select
                  value={profileForm.workCategory}
                  onChange={(e) => setProfileForm({ ...profileForm, workCategory: e.target.value })}
                  className="w-full p-3 border border-slate-200 rounded-xl text-xs font-bold"
                >
                  <option value="professional">Professional Jobs</option>
                  <option value="skilled">Skilled Works</option>
                  <option value="general">General / Local Works</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">Qualification</label>
                <input
                  type="text"
                  value={profileForm.education}
                  onChange={(e) => setProfileForm({ ...profileForm, education: e.target.value })}
                  className="w-full p-3 border border-slate-200 rounded-xl text-xs text-slate-900"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">Experience (Years)</label>
                <input
                  type="number"
                  value={profileForm.experienceYears}
                  onChange={(e) => setProfileForm({ ...profileForm, experienceYears: Number(e.target.value) })}
                  className="w-full p-3 border border-slate-200 rounded-xl text-xs text-slate-900"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">Preferred Location / Area</label>
              <input
                type="text"
                value={profileForm.area}
                onChange={(e) => setProfileForm({ ...profileForm, area: e.target.value })}
                className="w-full p-3 border border-slate-200 rounded-xl text-xs text-slate-900"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">Profile Headline</label>
              <input
                type="text"
                value={profileForm.headline}
                onChange={(e) => setProfileForm({ ...profileForm, headline: e.target.value })}
                className="w-full p-3 border border-slate-200 rounded-xl text-xs text-slate-900"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">About / Bio</label>
              <textarea
                rows={3}
                value={profileForm.about}
                onChange={(e) => setProfileForm({ ...profileForm, about: e.target.value })}
                className="w-full p-3 border border-slate-200 rounded-xl text-xs text-slate-900"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button type="button" onClick={() => setEditProfileModalOpen(false)} className="px-4 py-2 text-xs font-semibold text-slate-500">Cancel</button>
              <button type="submit" disabled={savingProfile} className="bg-[#1D4ED8] text-white font-bold text-xs px-5 py-2.5 rounded-xl shadow-xs">
                {savingProfile ? 'Saving...' : 'Save Profile Changes'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Work Evidence Upload Modal */}
      <WorkEvidenceModal
        isOpen={workEvidenceModalOpen}
        onClose={() => setWorkEvidenceModalOpen(false)}
        token={token}
        API_BASE={API_BASE}
        onUploadSuccess={() => fetchPassport(targetId)}
      />

      {/* Assisted Mode Modal */}
      <AssistedModeModal
        isOpen={assistedModeModalOpen}
        onClose={() => setAssistedModeModalOpen(false)}
        token={token}
        API_BASE={API_BASE}
        currentAssistedMode={passport?.assistedMode}
        onUpdate={() => fetchPassport(targetId)}
      />

      {/* Safety Report Modal */}
      <SafetyReportModal
        isOpen={safetyModalOpen}
        onClose={() => setSafetyModalOpen(false)}
        token={token}
        API_BASE={API_BASE}
        targetType="user"
        targetId={targetId}
      />

    </div>
  );
};
