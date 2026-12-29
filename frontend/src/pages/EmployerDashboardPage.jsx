import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { useSearchParams, Link, useNavigate } from 'react-router-dom';
import { VerifiedRibbon } from '../components/common/VerifiedRibbon';
import { TrustScoreGauge } from '../components/common/TrustScoreGauge';
import {
  Briefcase, Users, UserCheck, Star, Bell, CheckCircle2, Clock, MapPin,
  Calendar, FileText, ExternalLink, Filter, Search, ChevronRight, XCircle,
  Eye, RefreshCw, AlertCircle, Sparkles, Building2, ShieldAlert, ArrowLeft,
  Check, Play, Pause, Download, MessageCircle, Edit, Trash2, PlusCircle, User, Settings, LogOut
} from 'lucide-react';
import { DEFAULT_AVATAR } from '../utils/placeholders';

export const EmployerDashboardPage = () => {
  const { user, token, API_BASE, refreshProfile, logout } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const targetJobId = searchParams.get('jobId');

  // Navigation tab state: 'dashboard' | 'jobs' | 'applicants' | 'notifications' | 'company'
  const [activeTab, setActiveTab] = useState('dashboard');

  // Data states
  const [analytics, setAnalytics] = useState(null);
  const [jobs, setJobs] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);

  // Selected job for viewing applicants
  const [selectedJobId, setSelectedJobId] = useState(targetJobId || null);
  const [jobApplicantsData, setJobApplicantsData] = useState(null);
  const [loadingApplicants, setLoadingApplicants] = useState(false);
  const [applicantFilterStatus, setApplicantFilterStatus] = useState('All');

  // Candidate preview modal
  const [previewCandidate, setPreviewCandidate] = useState(null);

  // Edit Job modal state
  const [editingJob, setEditingJob] = useState(null);
  const [editJobForm, setEditJobForm] = useState({
    title: '', category: 'professional', skill: '', description: '',
    salaryMin: 300000, salaryMax: 600000, area: 'Vidyanagar, Hubli',
    qualificationRequired: 'Graduate', experienceRequired: 1, employmentType: 'Full-time', workMode: 'Onsite', deadline: ''
  });
  const [savingJob, setSavingJob] = useState(false);

  // Edit Employer Profile modal state
  const [editProfileModalOpen, setEditProfileModalOpen] = useState(false);
  const [profileForm, setProfileForm] = useState({
    name: user?.name || '',
    email: user?.email || '',
    phone: user?.phone || '',
    companyName: user?.companyName || user?.name || '',
    area: user?.area || 'Vidyanagar, Hubli',
    headline: user?.headline || '',
    about: user?.about || ''
  });
  const [savingProfile, setSavingProfile] = useState(false);

  useEffect(() => {
    if (user && user.role === 'seeker') {
      alert("Access Restricted: Employer Dashboard is accessible only to Employer accounts.");
      navigate('/profile');
    }
  }, [user, navigate]);

  useEffect(() => {
    fetchEmployerDashboard();
    fetchEmployerNotifications();
  }, [token]);

  useEffect(() => {
    if (targetJobId) {
      setSelectedJobId(targetJobId);
    }
  }, [targetJobId]);

  useEffect(() => {
    if (selectedJobId) {
      fetchJobApplicants(selectedJobId);
    }
  }, [selectedJobId]);

  const fetchEmployerDashboard = async () => {
    if (!token) return;
    setLoading(true);
    try {
      const resAnalytics = await fetch(`${API_BASE}/employer/analytics`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (resAnalytics.ok) {
        const dataA = await resAnalytics.json();
        setAnalytics(dataA);
      }

      const resJobs = await fetch(`${API_BASE}/employer/jobs`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (resJobs.ok) {
        const dataJ = await resJobs.json();
        setJobs(dataJ);
        if (targetJobId && !selectedJobId) {
          setSelectedJobId(targetJobId);
        }
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const fetchEmployerNotifications = async () => {
    if (!token) return;
    try {
      const res = await fetch(`${API_BASE}/notifications`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setNotifications(Array.isArray(data.notifications) ? data.notifications : Array.isArray(data) ? data : []);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const fetchJobApplicants = async (jobId) => {
    if (!token || !jobId) return;
    setLoadingApplicants(true);
    try {
      const res = await fetch(`${API_BASE}/employer/jobs/${jobId}/applicants`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setJobApplicantsData(data);
      } else {
        const err = await res.json();
        alert(err.error || "Failed to load job applicants");
        setSelectedJobId(null);
        setSearchParams({});
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingApplicants(false);
    }
  };

  const handleUpdateApplicationStatus = async (appId, newStatus) => {
    try {
      const res = await fetch(`${API_BASE}/applications/${appId}/stage`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ status: newStatus })
      });

      if (res.ok) {
        if (selectedJobId) fetchJobApplicants(selectedJobId);
        fetchEmployerDashboard();
      } else {
        const err = await res.json();
        alert(err.error || "Failed to update status");
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Edit Job Handler
  const openEditJobModal = (job, e) => {
    if (e) e.stopPropagation();
    setEditingJob(job);
    setEditJobForm({
      title: job.title || '',
      category: job.category || 'professional',
      skill: job.skill || '',
      description: job.description || '',
      salaryMin: job.salaryMin || 300000,
      salaryMax: job.salaryMax || 600000,
      area: job.area || 'Vidyanagar, Hubli',
      qualificationRequired: job.qualificationRequired || 'Graduate',
      experienceRequired: job.experienceRequired || 1,
      employmentType: job.employmentType || 'Full-time',
      workMode: job.workMode || 'Onsite',
      deadline: job.deadline || ''
    });
  };

  const handleSaveEditedJob = async (e) => {
    e.preventDefault();
    if (!editingJob) return;
    setSavingJob(true);
    try {
      const res = await fetch(`${API_BASE}/jobs/${editingJob.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(editJobForm)
      });
      if (res.ok) {
        alert("Job posting updated successfully!");
        setEditingJob(null);
        fetchEmployerDashboard();
      } else {
        const err = await res.json();
        alert(err.error || "Failed to update job posting");
      }
    } catch (err) {
      console.error(err);
      alert("Server error while updating job");
    } finally {
      setSavingJob(false);
    }
  };

  // Delete Job Handler
  const handleDeleteJob = async (jobId, jobTitle, e) => {
    if (e) e.stopPropagation();
    if (!window.confirm(`Are you sure you want to delete your job posting "${jobTitle}"?\nThis action cannot be undone.`)) {
      return;
    }
    try {
      const res = await fetch(`${API_BASE}/jobs/${jobId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        alert(`Job "${jobTitle}" deleted successfully.`);
        if (selectedJobId === jobId) {
          setSelectedJobId(null);
          setSearchParams({});
        }
        fetchEmployerDashboard();
      } else {
        const err = await res.json();
        alert(err.error || "Failed to delete job");
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Toggle Job Status
  const handleToggleJobStatus = async (jobId, currentStatus, e) => {
    if (e) e.stopPropagation();
    const nextStatus = currentStatus === 'closed' ? 'open' : 'closed';
    try {
      const res = await fetch(`${API_BASE}/employer/jobs/${jobId}/status`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ status: nextStatus })
      });

      if (res.ok) {
        fetchEmployerDashboard();
        if (selectedJobId === jobId) fetchJobApplicants(jobId);
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Edit Profile Handler
  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const formData = new FormData();
      formData.append('name', profileForm.name);
      formData.append('email', profileForm.email);
      formData.append('phone', profileForm.phone);
      formData.append('companyName', profileForm.companyName);
      formData.append('area', profileForm.area);
      formData.append('headline', profileForm.headline);
      formData.append('about', profileForm.about);

      const res = await fetch(`${API_BASE}/users/profile`, {
        method: 'PUT',
        headers: { Authorization: `Bearer ${token}` },
        body: formData
      });

      if (res.ok) {
        alert("Employer profile updated successfully!");
        setEditProfileModalOpen(false);
        refreshProfile();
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

  if (loading) {
    return <div className="w-full max-w-[1600px] mx-auto py-16 text-center text-slate-400 text-sm">Loading Employer Dashboard...</div>;
  }

  const isApprovedEmployer = user?.role === 'admin' || user?.verifiedEmployer === true || user?.verificationStatus === 'approved';
  const notifList = Array.isArray(notifications) ? notifications : [];
  const unreadCount = notifList.filter(n => !n.read).length;

  const rawApplicants = jobApplicantsData?.applicants || [];
  const filteredApplicants = rawApplicants.filter(a => {
    if (applicantFilterStatus === 'All') return true;
    return a.status === applicantFilterStatus;
  });

  return (
    <div className="w-full max-w-[1600px] mx-auto px-4 md:px-8 py-6 space-y-6 pb-24">
      
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <h1 className="font-heading font-extrabold text-2xl md:text-3xl text-slate-900 flex items-center gap-2.5">
            <Building2 className="w-7 h-7 text-[#1D4ED8]" />
            <span>{t('employer_dashboard', 'Employer Job Dashboard')}</span>
          </h1>
          <p className="text-xs md:text-sm text-slate-500 mt-1">
            Manage your posted jobs, review candidate applications, and track candidate pipeline in real time.
          </p>
        </div>

        <div className="flex items-center gap-3 flex-wrap">
          <Link
            to="/post-job"
            className="bg-[#1D4ED8] hover:bg-blue-800 text-white font-heading font-bold text-xs px-5 py-2.5 rounded-2xl shadow-sm transition-all flex items-center gap-1.5"
          >
            <PlusCircle className="w-4 h-4" />
            <span>{t('post_job', 'Post a Job')}</span>
          </Link>

          {!isApprovedEmployer && (
            <span className="bg-amber-100 text-amber-900 border border-amber-300 text-xs font-bold px-3 py-2 rounded-2xl flex items-center gap-1">
              <ShieldAlert className="w-4 h-4 text-amber-600" />
              <span>Pending Admin Verification</span>
            </span>
          )}
        </div>
      </div>

      {/* Required Employer Options Navigation Pills */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 border-b border-slate-200 text-xs font-heading font-bold">
        <button
          onClick={() => setActiveTab('dashboard')}
          className={`px-4 py-2 rounded-2xl flex items-center gap-1.5 transition-all shrink-0 ${
            activeTab === 'dashboard' ? 'bg-[#1D4ED8] text-white shadow-xs' : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
          }`}
        >
          <Building2 className="w-4 h-4" />
          <span>Dashboard</span>
        </button>

        <Link
          to="/profile"
          className="px-4 py-2 bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 rounded-2xl flex items-center gap-1.5 transition-all shrink-0"
        >
          <User className="w-4 h-4 text-[#1D4ED8]" />
          <span>My Profile</span>
        </Link>

        <button
          onClick={() => setEditProfileModalOpen(true)}
          className="px-4 py-2 bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 rounded-2xl flex items-center gap-1.5 transition-all shrink-0"
        >
          <Edit className="w-4 h-4 text-emerald-600" />
          <span>Edit Profile</span>
        </button>

        <Link
          to="/post-job"
          className="px-4 py-2 bg-blue-50 text-[#1D4ED8] border border-blue-200 hover:bg-blue-100 rounded-2xl flex items-center gap-1.5 transition-all shrink-0 font-extrabold"
        >
          <PlusCircle className="w-4 h-4" />
          <span>Post a Job</span>
        </Link>

        <button
          onClick={() => { setActiveTab('dashboard'); setSelectedJobId(null); }}
          className={`px-4 py-2 rounded-2xl flex items-center gap-1.5 transition-all shrink-0 ${
            activeTab === 'dashboard' ? 'bg-slate-100 text-slate-900 font-extrabold' : 'bg-white border border-slate-200 text-slate-700'
          }`}
        >
          <Briefcase className="w-4 h-4 text-[#1D4ED8]" />
          <span>My Posted Jobs ({jobs.length})</span>
        </button>

        <button
          onClick={() => { setActiveTab('applicants'); if (jobs.length > 0 && !selectedJobId) setSelectedJobId(jobs[0].id); }}
          className={`px-4 py-2 rounded-2xl flex items-center gap-1.5 transition-all shrink-0 ${
            activeTab === 'applicants' ? 'bg-[#1D4ED8] text-white shadow-xs' : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
          }`}
        >
          <Users className="w-4 h-4" />
          <span>Applicants</span>
        </button>

        <button
          onClick={() => setActiveTab('notifications')}
          className={`px-4 py-2 rounded-2xl flex items-center gap-1.5 transition-all shrink-0 relative ${
            activeTab === 'notifications' ? 'bg-[#1D4ED8] text-white shadow-xs' : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
          }`}
        >
          <Bell className="w-4 h-4" />
          <span>Notifications</span>
          {unreadCount > 0 && (
            <span className="bg-red-500 text-white text-[10px] font-extrabold px-1.5 py-0.2 rounded-full">
              {unreadCount}
            </span>
          )}
        </button>

        <Link
          to="/profile"
          className="px-4 py-2 bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 rounded-2xl flex items-center gap-1.5 transition-all shrink-0"
        >
          <Building2 className="w-4 h-4 text-indigo-600" />
          <span>Company Details</span>
        </Link>

        <Link
          to="/profile"
          className="px-4 py-2 bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 rounded-2xl flex items-center gap-1.5 transition-all shrink-0"
        >
          <Settings className="w-4 h-4 text-slate-500" />
          <span>Settings</span>
        </Link>

        <button
          onClick={() => { logout(); navigate('/auth'); }}
          className="px-4 py-2 bg-red-50 text-red-700 border border-red-200 hover:bg-red-100 rounded-2xl flex items-center gap-1.5 transition-all shrink-0"
        >
          <LogOut className="w-4 h-4 text-red-600" />
          <span>Logout</span>
        </button>
      </div>

      {/* Verification Guard Alert */}
      {!isApprovedEmployer && (
        <div className="bg-amber-50 border-2 border-amber-300 rounded-3xl p-5 flex items-start gap-4 text-xs md:text-sm text-amber-900 shadow-xs">
          <ShieldAlert className="w-6 h-6 text-amber-600 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <h4 className="font-heading font-extrabold text-base text-amber-950">Employer License Verification Required</h4>
            <p className="text-amber-800 leading-relaxed">
              Before your job postings can be viewed by public job seekers across Hubballi-Dharwad, Admin verification is mandatory. Upload your GST or Business License in your profile.
            </p>
            <Link to="/profile" className="inline-block mt-2 font-bold text-[#1D4ED8] hover:underline bg-white px-3.5 py-1 rounded-xl border border-blue-200 shadow-xs">
              Go to Profile & Upload Verification License Document →
            </Link>
          </div>
        </div>
      )}

      {/* Notifications Tab View */}
      {activeTab === 'notifications' && (
        <div className="bg-white rounded-3xl border border-slate-200 p-6 space-y-4 shadow-sm">
          <h3 className="font-heading font-bold text-lg text-slate-900 flex items-center gap-2">
            <Bell className="w-5 h-5 text-[#1D4ED8]" />
            <span>Employer Notifications 🔔 ({unreadCount} Unread)</span>
          </h3>
          
          <div className="space-y-2">
            {notifList.length === 0 ? (
              <div className="text-center py-8 text-slate-500 text-xs bg-slate-50 rounded-2xl">
                No notifications received yet. When Job Seekers apply for your posted jobs, notifications will appear here.
              </div>
            ) : (
              notifList.map(n => (
                <div
                  key={n.id}
                  onClick={() => {
                    if (n.payload?.jobId) {
                      setSelectedJobId(n.payload.jobId);
                      setActiveTab('dashboard');
                    }
                  }}
                  className={`p-4 rounded-2xl border transition-all cursor-pointer flex items-start justify-between gap-3 ${
                    !n.read ? 'bg-blue-50/60 border-blue-200 font-semibold' : 'bg-white border-slate-200 text-slate-600'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <span className="text-lg">🔔</span>
                    <div>
                      <h4 className="font-bold text-slate-900 text-sm">
                        {n.payload?.applicantName ? `${n.payload.applicantName} applied for your job!` : 'New Application Received'}
                      </h4>
                      <p className="text-xs text-slate-600 mt-0.5">
                        Job: <strong className="text-[#1D4ED8]">{n.payload?.jobTitle || 'Posted Position'}</strong> • Area: {n.payload?.area || 'Hubli'}
                      </p>
                      <span className="text-[10px] text-slate-400 font-mono-num block mt-1">
                        {new Date(n.createdAt).toLocaleString()}
                      </span>
                    </div>
                  </div>

                  <span className="text-xs font-bold text-[#1D4ED8] flex items-center gap-1 shrink-0">
                    <span>View Application</span>
                    <ChevronRight className="w-4 h-4" />
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Top Dynamic Summary Metrics Cards */}
      {activeTab === 'dashboard' && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
          <div className="bg-white p-4.5 rounded-3xl border border-slate-200 shadow-xs space-y-1">
            <div className="text-slate-400 text-xs font-medium">{t('my_posted_jobs', 'My Jobs')}</div>
            <div className="font-mono-num font-extrabold text-2xl text-slate-900">{analytics?.myJobs || jobs.length || 0}</div>
            <div className="text-[10px] text-slate-500 font-medium">Active Listings</div>
          </div>

          <div className="bg-white p-4.5 rounded-3xl border border-slate-200 shadow-xs space-y-1">
            <div className="text-slate-400 text-xs font-medium">Total Applicants</div>
            <div className="font-mono-num font-extrabold text-2xl text-[#1D4ED8]">{analytics?.totalApplicants || 0}</div>
            <div className="text-[10px] text-slate-500 font-medium">Submissions Received</div>
          </div>

          <div className="bg-sky-50 p-4.5 rounded-3xl border border-sky-200 shadow-xs space-y-1">
            <div className="text-sky-800 text-xs font-bold">New Applications</div>
            <div className="font-mono-num font-extrabold text-2xl text-sky-700">{analytics?.newApplications || 0}</div>
            <div className="text-[10px] text-sky-600 font-medium">Awaiting Review</div>
          </div>

          <div className="bg-indigo-50 p-4.5 rounded-3xl border border-indigo-200 shadow-xs space-y-1">
            <div className="text-indigo-800 text-xs font-bold">Shortlisted</div>
            <div className="font-mono-num font-extrabold text-2xl text-indigo-700">{analytics?.shortlisted || 0}</div>
            <div className="text-[10px] text-indigo-600 font-medium">Interview & Review Stage</div>
          </div>

          <div className="bg-emerald-50 p-4.5 rounded-3xl border border-emerald-200 shadow-xs space-y-1">
            <div className="text-emerald-800 text-xs font-bold">Selected / Hired</div>
            <div className="font-mono-num font-extrabold text-2xl text-emerald-700">{analytics?.selected || 0}</div>
            <div className="text-[10px] text-emerald-600 font-medium">Successful Hires</div>
          </div>

          <div className="bg-amber-50 p-4.5 rounded-3xl border border-amber-200 shadow-xs space-y-1">
            <div className="text-amber-800 text-xs font-bold">{t('unread_notifications', 'Unread Alerts')}</div>
            <div className="font-mono-num font-extrabold text-2xl text-amber-700">{unreadCount}</div>
            <div className="text-[10px] text-amber-600 font-medium">Notifications 🔔</div>
          </div>
        </div>
      )}

      {/* Main Content Split: My Posted Jobs List vs Job Applicants Drawer */}
      {(activeTab === 'dashboard' || activeTab === 'applicants') && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          
          {/* Left Column: My Posted Jobs */}
          <div className={`${selectedJobId ? 'lg:col-span-6' : 'lg:col-span-12'} transition-all space-y-4`}>
            
            <div className="bg-white rounded-3xl border border-slate-200 p-6 space-y-4 shadow-sm">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-heading font-bold text-lg text-slate-900 flex items-center gap-2">
                    <Briefcase className="w-5 h-5 text-[#1D4ED8]" />
                    <span>{t('my_posted_jobs', 'My Posted Jobs')} ({jobs.length})</span>
                  </h3>
                  <p className="text-xs text-slate-500">Click any job to view candidate applications or use Edit/Delete options</p>
                </div>

                <div className="flex items-center gap-2">
                  <Link
                    to="/post-job"
                    className="bg-[#1D4ED8] hover:bg-blue-800 text-white font-bold text-xs px-3.5 py-2 rounded-xl shadow-xs flex items-center gap-1"
                  >
                    <PlusCircle className="w-4 h-4" />
                    <span>Post Job</span>
                  </Link>

                  <button
                    onClick={fetchEmployerDashboard}
                    className="text-slate-400 hover:text-slate-700 p-2 rounded-xl border border-slate-200 hover:bg-slate-50"
                    title="Refresh jobs feed"
                  >
                    <RefreshCw className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Jobs List Grid / Cards */}
              <div className="space-y-3.5">
                {jobs.length === 0 ? (
                  <div className="text-center py-12 text-slate-500 bg-slate-50 rounded-2xl space-y-3">
                    <Briefcase className="w-10 h-10 text-slate-400 mx-auto stroke-[1.5]" />
                    <p className="font-heading font-bold text-sm text-slate-700">You haven't posted any jobs yet.</p>
                    <Link
                      to="/post-job"
                      className="inline-block bg-[#1D4ED8] text-white font-heading font-bold text-xs px-4 py-2.5 rounded-xl shadow-xs"
                    >
                      Post Your First Job Listing →
                    </Link>
                  </div>
                ) : (
                  jobs.map(j => {
                    const isSelected = selectedJobId === j.id;
                    const isClosed = j.status === 'closed';

                    return (
                      <div
                        key={j.id}
                        onClick={() => {
                          setSelectedJobId(j.id);
                          setSearchParams({ jobId: j.id });
                        }}
                        className={`p-5 rounded-2xl border-2 transition-all cursor-pointer space-y-3 ${
                          isSelected
                            ? 'border-[#1D4ED8] bg-blue-50/40 shadow-sm'
                            : 'border-slate-200 bg-white hover:border-blue-200 hover:shadow-xs'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="space-y-1">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-heading font-extrabold text-base text-slate-900">{j.title}</span>
                              <span className={`text-[10px] font-extrabold px-2.5 py-0.5 rounded-md uppercase border ${
                                j.category === 'professional' ? 'bg-blue-100 text-[#1D4ED8] border-blue-200' :
                                j.category === 'general' ? 'bg-emerald-100 text-emerald-800 border-emerald-200' :
                                'bg-amber-100 text-amber-800 border-amber-200'
                              }`}>
                                {j.category || 'job'}
                              </span>
                            </div>

                            <div className="flex items-center gap-3 text-xs text-slate-500 flex-wrap">
                              <span className="flex items-center gap-1 font-medium">
                                <MapPin className="w-3.5 h-3.5 text-[#1D4ED8]" />
                                <span>{j.area}</span>
                              </span>
                              <span>•</span>
                              <span className="font-mono-num">
                                {j.category === 'professional'
                                  ? (j.ctcMin ? `₹${(j.ctcMin/100000).toFixed(1)}L - ₹${(j.ctcMax/100000).toFixed(1)}L` : 'Salary N/A')
                                  : `₹${j.salaryMin || 700} - ₹${j.salaryMax || 900}/day`}
                              </span>
                            </div>
                          </div>

                          {/* Status Badge */}
                          <div className="flex items-center gap-2">
                            <span className={`px-3 py-1 rounded-full text-xs font-bold font-heading ${
                              isClosed ? 'bg-slate-200 text-slate-700' : 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                            }`}>
                              {isClosed ? 'Closed' : '🟢 Active'}
                            </span>
                          </div>
                        </div>

                        {/* Job Metrics Row */}
                        <div className="grid grid-cols-4 gap-2 pt-2 border-t border-slate-100 text-center text-xs">
                          <div className="bg-slate-50 p-2 rounded-xl border border-slate-100">
                            <div className="font-mono-num font-extrabold text-sm text-slate-900">{j.applicantsCount || 0}</div>
                            <div className="text-[10px] text-slate-400">Total Applicants</div>
                          </div>

                          <div className="bg-sky-50 p-2 rounded-xl border border-sky-100">
                            <div className="font-mono-num font-extrabold text-sm text-sky-700">{j.underReviewCount || 0}</div>
                            <div className="text-[10px] text-sky-600 font-medium">Under Review</div>
                          </div>

                          <div className="bg-indigo-50 p-2 rounded-xl border border-indigo-100">
                            <div className="font-mono-num font-extrabold text-sm text-indigo-700">{j.shortlistedCount || 0}</div>
                            <div className="text-[10px] text-indigo-600 font-medium">Shortlisted</div>
                          </div>

                          <div className="bg-emerald-50 p-2 rounded-xl border border-emerald-100">
                            <div className="font-mono-num font-extrabold text-sm text-emerald-700">{j.selectedCount || 0}</div>
                            <div className="text-[10px] text-emerald-600 font-medium">Selected</div>
                          </div>
                        </div>

                        {/* Card Action Row with Edit & Delete Options */}
                        <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs">
                          <span className="text-slate-400 font-mono-num text-[11px]">
                            Posted: {new Date(j.createdAt).toLocaleDateString()}
                          </span>

                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={(e) => openEditJobModal(j, e)}
                              className="bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold px-2.5 py-1 rounded-lg flex items-center gap-1 transition-colors"
                              title="Edit Job Details"
                            >
                              <Edit className="w-3.5 h-3.5 text-blue-600" />
                              <span>Edit</span>
                            </button>

                            <button
                              type="button"
                              onClick={(e) => handleDeleteJob(j.id, j.title, e)}
                              className="bg-red-50 hover:bg-red-100 text-red-700 font-bold px-2.5 py-1 rounded-lg flex items-center gap-1 transition-colors"
                              title="Delete Job Listing"
                            >
                              <Trash2 className="w-3.5 h-3.5 text-red-600" />
                              <span>Delete</span>
                            </button>

                            <button
                              type="button"
                              onClick={(e) => handleToggleJobStatus(j.id, j.status, e)}
                              className="text-slate-500 hover:text-slate-800 text-[11px] font-bold underline ml-1"
                            >
                              {isClosed ? 'Reopen' : 'Close'}
                            </button>

                            <span className="text-[#1D4ED8] font-heading font-bold text-xs flex items-center gap-0.5 ml-1">
                              <span>Applicants ({j.applicantsCount || 0})</span>
                              <ChevronRight className="w-4 h-4" />
                            </span>
                          </div>
                        </div>

                      </div>
                    );
                  })
                )}
              </div>
            </div>

          </div>

          {/* Right Column: Applicants List for Selected Job */}
          {selectedJobId && (
            <div className="lg:col-span-6 space-y-4">
              <div className="bg-white rounded-3xl border-2 border-[#1D4ED8]/30 p-6 space-y-5 shadow-lg relative">
                
                {/* Header */}
                <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                  <div>
                    <button
                      onClick={() => {
                        setSelectedJobId(null);
                        setSearchParams({});
                      }}
                      className="text-xs font-bold text-slate-400 hover:text-slate-700 flex items-center gap-1 mb-1"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" />
                      <span>Close Applicants Drawer</span>
                    </button>

                    <h3 className="font-heading font-extrabold text-lg text-slate-900">
                      Applicants for {jobApplicantsData?.job?.title || 'Selected Job'}
                    </h3>
                    <p className="text-xs text-slate-500">
                      📍 {jobApplicantsData?.job?.area || 'Hubli'} • {rawApplicants.length} Total Applicants
                    </p>
                  </div>

                  <button
                    onClick={() => {
                      setSelectedJobId(null);
                      setSearchParams({});
                    }}
                    className="text-slate-400 hover:text-slate-700 font-bold p-1 rounded-lg"
                  >
                    ✕
                  </button>
                </div>

                {/* Status Filter Tabs */}
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs font-heading font-bold">
                  {['All', 'Applied', 'Under Review', 'Shortlisted', 'Interview Scheduled', 'Selected', 'Rejected'].map(st => (
                    <button
                      key={st}
                      onClick={() => setApplicantFilterStatus(st)}
                      className={`px-3 py-1.5 rounded-xl transition-all shrink-0 ${
                        applicantFilterStatus === st
                          ? 'bg-[#1D4ED8] text-white shadow-xs'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>

                {/* Applicants Cards List */}
                {loadingApplicants ? (
                  <div className="text-center py-12 text-slate-400 text-xs">Loading candidate applications...</div>
                ) : filteredApplicants.length === 0 ? (
                  <div className="text-center py-12 text-slate-500 bg-slate-50 rounded-2xl">
                    {rawApplicants.length === 0 ? t('no_applicants', 'No applicants for this job yet.') : `No applicants matching filter "${applicantFilterStatus}".`}
                  </div>
                ) : (
                  <div className="space-y-4 max-h-[600px] overflow-y-auto pr-1">
                    {filteredApplicants.map(app => {
                      const seeker = app.seeker || {};
                      const whatsappPhone = seeker.phone || '919876543210';
                      const whatsappUrl = `https://wa.me/${whatsappPhone.replace(/[^0-9]/g, '')}?text=${encodeURIComponent(`Hi ${seeker.name}, regarding your application for "${jobApplicantsData?.job?.title}" on SkillBridge...`)}`;

                      return (
                        <div key={app.id} className="bg-slate-50 p-4 md:p-5 rounded-2xl border border-slate-200 space-y-3.5 text-xs shadow-xs">
                          
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex items-center gap-3">
                              <img
                                src={seeker.profilePhotoUrl || DEFAULT_AVATAR}
                                alt={seeker.name}
                                className="w-12 h-12 rounded-full object-cover border-2 border-white shadow-xs shrink-0"
                              />
                              <div>
                                <div className="flex items-center gap-2">
                                  <h4 className="font-heading font-extrabold text-sm text-slate-900">{seeker.name || 'Job Seeker'}</h4>
                                  <TrustScoreGauge score={seeker.trustScore ?? 0} size="sm" />
                                </div>
                                <p className="text-slate-600 font-semibold text-[11px] mt-0.5">
                                  {seeker.professionalTitle || seeker.skills?.join(', ') || 'Skilled Specialist'}
                                </p>
                                <p className="text-slate-400 text-[10px]">📍 {seeker.area || 'Hubballi-Dharwad'}</p>
                              </div>
                            </div>

                            {/* Current Status Dropdown */}
                            <div className="shrink-0 space-y-1 text-right">
                              <span className="text-[10px] text-slate-400 font-medium block">Application Status</span>
                              <select
                                value={app.status || 'Applied'}
                                onChange={(e) => handleUpdateApplicationStatus(app.id, e.target.value)}
                                className={`p-1.5 rounded-xl border text-xs font-bold focus:ring-2 focus:ring-[#1D4ED8] ${
                                  app.status === 'Selected' || app.status === 'Hired' ? 'bg-emerald-100 text-emerald-900 border-emerald-300' :
                                  app.status === 'Shortlisted' ? 'bg-indigo-100 text-indigo-900 border-indigo-300' :
                                  app.status === 'Under Review' ? 'bg-sky-100 text-sky-900 border-sky-300' :
                                  app.status === 'Interview Scheduled' ? 'bg-blue-100 text-blue-900 border-blue-300' :
                                  app.status === 'Rejected' ? 'bg-red-100 text-red-900 border-red-300' :
                                  'bg-white text-slate-800 border-slate-300'
                                }`}
                              >
                                <option value="Applied">Applied</option>
                                <option value="Under Review">Under Review</option>
                                <option value="Shortlisted">Shortlisted</option>
                                <option value="Interview Scheduled">Interview</option>
                                <option value="Selected">Selected</option>
                                <option value="Rejected">Rejected</option>
                              </select>
                            </div>
                          </div>

                          {/* Applicant Qualifications & Experience Details */}
                          <div className="grid grid-cols-3 gap-2 bg-white p-2.5 rounded-xl border border-slate-100 text-[11px]">
                            <div>
                              <span className="text-slate-400 block">Qualification</span>
                              <span className="font-semibold text-slate-800">{seeker.education || seeker.qualificationRequired || 'Graduate'}</span>
                            </div>
                            <div>
                              <span className="text-slate-400 block">Experience</span>
                              <span className="font-semibold text-slate-800">{seeker.experienceYears || 1}+ Years</span>
                            </div>
                            <div>
                              <span className="text-slate-400 block">Applied On</span>
                              <span className="font-semibold text-slate-800 font-mono-num">{new Date(app.createdAt).toLocaleDateString()}</span>
                            </div>
                          </div>

                          {/* Actions Row */}
                          <div className="pt-2 border-t border-slate-200/60 flex items-center justify-between gap-2 flex-wrap text-xs">
                            <div className="flex items-center gap-2">
                              {seeker.resumeUrl || app.resumeSnapshotUrl ? (
                                <a
                                  href={seeker.resumeUrl || app.resumeSnapshotUrl}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="bg-blue-50 text-[#1D4ED8] border border-blue-200 font-bold px-3 py-1.5 rounded-xl flex items-center gap-1 hover:bg-blue-100 transition-colors"
                                >
                                  <FileText className="w-3.5 h-3.5" />
                                  <span>Download Resume</span>
                                </a>
                              ) : null}

                              <a
                                href={whatsappUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-3 py-1.5 rounded-xl flex items-center gap-1 shadow-xs transition-colors"
                              >
                                <MessageCircle className="w-3.5 h-3.5" />
                                <span>WhatsApp</span>
                              </a>
                            </div>

                            <button
                              onClick={() => setPreviewCandidate(seeker)}
                              className="bg-slate-200 hover:bg-slate-300 text-slate-800 font-bold px-3 py-1.5 rounded-xl flex items-center gap-1 transition-colors"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              <span>Full Profile</span>
                            </button>
                          </div>

                        </div>
                      );
                    })}
                  </div>
                )}

              </div>
            </div>
          )}

        </div>
      )}

      {/* Edit Job Modal */}
      {editingJob && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <form onSubmit={handleSaveEditedJob} className="bg-white rounded-3xl max-w-xl w-full p-6 space-y-4 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-heading font-extrabold text-lg text-slate-900">Edit Job Posting</h3>
              <button type="button" onClick={() => setEditingJob(null)} className="text-slate-400 font-bold hover:text-slate-700">✕</button>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">Job Title</label>
              <input
                type="text"
                required
                value={editJobForm.title}
                onChange={(e) => setEditJobForm({ ...editJobForm, title: e.target.value })}
                className="w-full p-3 border border-slate-200 rounded-xl text-xs text-slate-900 focus:ring-2 focus:ring-[#1D4ED8]"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">Job Category</label>
                <select
                  value={editJobForm.category}
                  onChange={(e) => setEditJobForm({ ...editJobForm, category: e.target.value })}
                  className="w-full p-3 border border-slate-200 rounded-xl text-xs font-bold"
                >
                  <option value="professional">Professional Job</option>
                  <option value="skilled">Skilled Work</option>
                  <option value="general">General / Local Work</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">Required Skill</label>
                <input
                  type="text"
                  value={editJobForm.skill}
                  onChange={(e) => setEditJobForm({ ...editJobForm, skill: e.target.value })}
                  className="w-full p-3 border border-slate-200 rounded-xl text-xs text-slate-900"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">Min Salary (Annual ₹)</label>
                <input
                  type="number"
                  value={editJobForm.salaryMin}
                  onChange={(e) => setEditJobForm({ ...editJobForm, salaryMin: Number(e.target.value) })}
                  className="w-full p-3 border border-slate-200 rounded-xl text-xs text-slate-900"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">Max Salary (Annual ₹)</label>
                <input
                  type="number"
                  value={editJobForm.salaryMax}
                  onChange={(e) => setEditJobForm({ ...editJobForm, salaryMax: Number(e.target.value) })}
                  className="w-full p-3 border border-slate-200 rounded-xl text-xs text-slate-900"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">Qualification</label>
                <input
                  type="text"
                  value={editJobForm.qualificationRequired}
                  onChange={(e) => setEditJobForm({ ...editJobForm, qualificationRequired: e.target.value })}
                  className="w-full p-3 border border-slate-200 rounded-xl text-xs text-slate-900"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">Experience (Years)</label>
                <input
                  type="number"
                  value={editJobForm.experienceRequired}
                  onChange={(e) => setEditJobForm({ ...editJobForm, experienceRequired: Number(e.target.value) })}
                  className="w-full p-3 border border-slate-200 rounded-xl text-xs text-slate-900"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">Job Location / Area</label>
              <input
                type="text"
                value={editJobForm.area}
                onChange={(e) => setEditJobForm({ ...editJobForm, area: e.target.value })}
                className="w-full p-3 border border-slate-200 rounded-xl text-xs text-slate-900"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">Job Description</label>
              <textarea
                rows={3}
                value={editJobForm.description}
                onChange={(e) => setEditJobForm({ ...editJobForm, description: e.target.value })}
                className="w-full p-3 border border-slate-200 rounded-xl text-xs text-slate-900"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button type="button" onClick={() => setEditingJob(null)} className="px-4 py-2 text-xs font-semibold text-slate-500">Cancel</button>
              <button type="submit" disabled={savingJob} className="bg-[#1D4ED8] text-white font-bold text-xs px-5 py-2.5 rounded-xl shadow-xs">
                {savingJob ? 'Saving Changes...' : 'Save Job Changes'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Edit Employer Profile Modal */}
      {editProfileModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <form onSubmit={handleSaveProfile} className="bg-white rounded-3xl max-w-lg w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-heading font-extrabold text-lg text-slate-900">Edit Employer Profile</h3>
              <button type="button" onClick={() => setEditProfileModalOpen(false)} className="text-slate-400 font-bold hover:text-slate-700">✕</button>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">Full Name / Contact Person</label>
              <input
                type="text"
                required
                value={profileForm.name}
                onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
                className="w-full p-3 border border-slate-200 rounded-xl text-xs text-slate-900"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">Email Address</label>
                <input
                  type="email"
                  value={profileForm.email}
                  onChange={(e) => setProfileForm({ ...profileForm, email: e.target.value })}
                  className="w-full p-3 border border-slate-200 rounded-xl text-xs text-slate-900"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">Mobile Number</label>
                <input
                  type="text"
                  value={profileForm.phone}
                  onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                  className="w-full p-3 border border-slate-200 rounded-xl text-xs text-slate-900"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">Company / Business Name</label>
              <input
                type="text"
                value={profileForm.companyName}
                onChange={(e) => setProfileForm({ ...profileForm, companyName: e.target.value })}
                className="w-full p-3 border border-slate-200 rounded-xl text-xs text-slate-900"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">Company Address / Location</label>
              <input
                type="text"
                value={profileForm.area}
                onChange={(e) => setProfileForm({ ...profileForm, area: e.target.value })}
                className="w-full p-3 border border-slate-200 rounded-xl text-xs text-slate-900"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">Headline</label>
              <input
                type="text"
                value={profileForm.headline}
                onChange={(e) => setProfileForm({ ...profileForm, headline: e.target.value })}
                className="w-full p-3 border border-slate-200 rounded-xl text-xs text-slate-900"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button type="button" onClick={() => setEditProfileModalOpen(false)} className="px-4 py-2 text-xs font-semibold text-slate-500">Cancel</button>
              <button type="submit" disabled={savingProfile} className="bg-[#1D4ED8] text-white font-bold text-xs px-5 py-2.5 rounded-xl shadow-xs">
                {savingProfile ? 'Saving Profile...' : 'Save Profile Changes'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Candidate Full Profile Lightbox Modal */}
      {previewCandidate && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-heading font-extrabold text-lg text-slate-900">Candidate Full Profile</h3>
              <button onClick={() => setPreviewCandidate(null)} className="text-slate-400 font-bold hover:text-slate-700">✕</button>
            </div>

            <div className="flex items-center gap-3">
              <img src={previewCandidate.profilePhotoUrl || DEFAULT_AVATAR} alt="Candidate" className="w-16 h-16 rounded-full object-cover border-2 border-white shadow-sm" />
              <div>
                <h4 className="font-heading font-extrabold text-base text-slate-900">{previewCandidate.name}</h4>
                <p className="text-xs font-semibold text-[#1D4ED8]">{previewCandidate.professionalTitle || previewCandidate.skills?.join(', ') || 'Specialist'}</p>
                <p className="text-xs text-slate-500">📍 {previewCandidate.area || 'Hubli'}</p>
              </div>
            </div>

            <div className="space-y-2 bg-slate-50 p-4 rounded-2xl text-xs">
              <div>
                <span className="font-bold text-slate-700 block">About / Bio:</span>
                <p className="text-slate-600">{previewCandidate.about || 'Member on SkillBridge.'}</p>
              </div>

              <div>
                <span className="font-bold text-slate-700 block">Education & Qualification:</span>
                <p className="text-slate-600">{previewCandidate.education || 'Graduate'}</p>
              </div>

              <div>
                <span className="font-bold text-slate-700 block">Skills & Expertise:</span>
                <p className="text-slate-600">{previewCandidate.skills?.join(', ') || previewCandidate.professionalSkills?.join(', ') || 'N/A'}</p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <Link
                to={`/profile?id=${previewCandidate.id}`}
                target="_blank"
                className="bg-[#1D4ED8] text-white font-bold text-xs px-4 py-2 rounded-xl shadow-xs"
              >
                Open Full Public Profile Page →
              </Link>
              <button onClick={() => setPreviewCandidate(null)} className="px-4 py-2 bg-slate-200 text-slate-700 font-bold text-xs rounded-xl">Close</button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
