import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { VerifiedRibbon } from '../components/common/VerifiedRibbon';
import { JobCard } from '../components/cards/JobCard';
import { Building2, MapPin, Users, UserPlus, UserCheck, Briefcase } from 'lucide-react';
import { DEFAULT_COMPANY_LOGO } from '../utils/placeholders';

export const CompanyPage = () => {
  const { id } = useParams();
  const { user, token, API_BASE } = useAuth();

  const [company, setCompany] = useState(null);
  const [jobs, setJobs] = useState([]);
  const [isFollowing, setIsFollowing] = useState(false);
  const [followerCount, setFollowerCount] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchCompanyData();
  }, [id]);

  const fetchCompanyData = async () => {
    try {
      const res = await fetch(`${API_BASE}/users/company/${id}`);
      if (res.ok) {
        const data = await res.json();
        setCompany(data.company);
        setJobs(data.jobs || []);
        const followers = data.company.followers || [];
        setFollowerCount(followers.length);
        if (user && followers.includes(user.id)) {
          setIsFollowing(true);
        }
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleToggleFollow = async () => {
    if (!token) {
      alert("Please login to follow companies.");
      return;
    }
    try {
      const res = await fetch(`${API_BASE}/users/follow/${id}`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setIsFollowing(data.isFollowing);
        setFollowerCount(data.followerCount);
      }
    } catch (e) {
      console.error(e);
    }
  };

  if (loading) return <div className="max-w-4xl mx-auto py-12 text-center text-slate-400 text-sm">Loading company profile...</div>;
  if (!company) return <div className="max-w-4xl mx-auto py-12 text-center text-slate-600 font-bold">Company page not found.</div>;

  return (
    <div className="max-w-4xl mx-auto px-4 py-6 space-y-6 pb-20">
      
      {/* Company Header Banner */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4 shadow-sm relative">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <img
              src={company.profilePhotoUrl || DEFAULT_COMPANY_LOGO}
              alt={company.name}
              className="w-20 h-20 rounded-2xl object-cover border-2 border-slate-100 shadow-sm flex-shrink-0"
            />
            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-heading font-extrabold text-2xl text-slate-900">{company.name}</h1>
                {company.verifiedEmployer && <VerifiedRibbon size="lg" text="Verified Business" />}
              </div>
              <div className="flex items-center gap-3 text-xs text-slate-500 mt-1">
                <span className="flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-[#1D4ED8]" />
                  <span>{company.area}</span>
                </span>
                <span>•</span>
                <span className="flex items-center gap-1 font-mono-num font-bold text-slate-700">
                  <Users className="w-3.5 h-3.5 text-slate-400" />
                  <span>{followerCount} Followers</span>
                </span>
              </div>
            </div>
          </div>

          {/* Follow Button */}
          <button
            onClick={handleToggleFollow}
            className={`px-5 py-2.5 rounded-xl font-heading font-bold text-xs flex items-center gap-2 transition-all shadow-sm ${
              isFollowing
                ? 'bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-200'
                : 'bg-[#1D4ED8] hover:bg-blue-800 text-white'
            }`}
          >
            {isFollowing ? <UserCheck className="w-4 h-4 text-emerald-600" /> : <UserPlus className="w-4 h-4" />}
            <span>{isFollowing ? 'Following Company' : 'Follow Company'}</span>
          </button>
        </div>

        {/* Company About text */}
        <p className="text-xs text-slate-600 bg-slate-50 p-3.5 rounded-xl border border-slate-200 leading-relaxed">
          {company.about || 'Hubli-Dharwad local enterprise registered on SkillBridge platform.'}
        </p>
      </div>

      {/* Currently Open Jobs by Company */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-heading font-bold text-lg text-slate-900 flex items-center gap-2">
            <Briefcase className="w-5 h-5 text-[#1D4ED8]" />
            <span>Currently Open Roles at {company.name}</span>
          </h3>
          <span className="font-mono-num text-xs font-bold text-[#1D4ED8] bg-blue-50 px-2.5 py-1 rounded-full border border-blue-200">
            {jobs.length} Active Positions
          </span>
        </div>

        {jobs.length === 0 ? (
          <div className="bg-white rounded-2xl p-8 text-center border border-slate-200">
            <p className="text-slate-500 text-sm">No open job positions right now.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {jobs.map(job => (
              <JobCard key={job.id} job={job} />
            ))}
          </div>
        )}
      </div>

    </div>
  );
};
