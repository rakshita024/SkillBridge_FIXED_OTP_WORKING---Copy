import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { VerifiedRibbon } from '../components/common/VerifiedRibbon';
import {
  ShieldAlert, CheckCircle, XCircle, FileText, PieChart as PieIcon, BarChart3,
  AlertTriangle, Users, Briefcase, Award, Building2, UserCheck, Trash2, Eye, ExternalLink,
  ShieldCheck, Ban, CheckCircle2, Wrench, Home as HomeIcon, Search, Filter, Clock,
  Star, RefreshCw, FileCheck, AlertCircle, UserX, UserPlus, ChevronRight, Info, Lock,
  Shield, Activity, MessageSquare
} from 'lucide-react';
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import { Link, useNavigate } from 'react-router-dom';

export const AdminPage = () => {
  const { user, token, API_BASE } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();

  // Primary Data Collections from DB
  const [analytics, setAnalytics] = useState(null);
  const [usersList, setUsersList] = useState([]);
  const [employersList, setEmployersList] = useState([]);
  const [jobsList, setJobsList] = useState([]);
  const [applicationsList, setApplicationsList] = useState([]);
  const [activityLogs, setActivityLogs] = useState([]);
  const [ratingsList, setRatingsList] = useState([]);
  const [fieldVerificationsList, setFieldVerificationsList] = useState([]);
  const [workEvidencesList, setWorkEvidencesList] = useState([]);
  const [safetyReportsList, setSafetyReportsList] = useState([]);
  const [loading, setLoading] = useState(true);

  // Tab & Active Card State
  const [activeTab, setActiveTab] = useState('statistics'); // 'statistics', 'users', 'job_seekers', 'employers', 'pending_employers', 'approved_employers', 'rejected_employers', 'skilled_workers', 'professional_jobs', 'skilled_jobs', 'general_jobs', 'applications', 'active_jobs', 'activity_logs', 'ratings', 'field_verifications', 'work_evidences', 'safety_reports'
  const [activeCardKey, setActiveCardKey] = useState(null);

  // Search & Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [locationFilter, setLocationFilter] = useState('all');
  const [sortBy, setSortBy] = useState('newest');

  // Modals state
  const [previewDocUrl, setPreviewDocUrl] = useState(null);
  const [selectedItemDetails, setSelectedItemDetails] = useState(null); // { type: 'user'|'job'|'application'|'employer'|'log', item: object }
  const [actionModal, setActionModal] = useState({
    isOpen: false,
    actionType: '', // 'approve', 'reject', 'hold', 'suspend', 'deactivate', 'activate', 'restore', 'correction'
    targetType: '', // 'user', 'employer', 'job', 'application', 'rating'
    targetItem: null,
    title: '',
    requireReason: false
  });
  const [actionReason, setActionReason] = useState('');
  const [submittingAction, setSubmittingAction] = useState(false);
  const [toastMessage, setToastMessage] = useState(null);

  useEffect(() => {
    if (user && user.role !== 'admin') {
      alert("Access Restricted: Admin Portal is accessible only to Administrator accounts.");
      navigate('/');
    }
  }, [user, navigate]);

  useEffect(() => {
    fetchAdminData();
  }, [token]);

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 4000);
  };

  const fetchAdminData = async () => {
    if (!token) return;
    setLoading(true);
    try {
      // 1. Analytics & Totals
      const resAnalytics = await fetch(`${API_BASE}/analytics`);
      if (resAnalytics.ok) {
        const dataA = await resAnalytics.json();
        setAnalytics(dataA);
      }

      // 2. Users List
      const resUsers = await fetch(`${API_BASE}/admin/users`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (resUsers.ok) {
        const dataU = await resUsers.json();
        setUsersList(dataU);
      }

      // 3. Employers List
      const resEmployers = await fetch(`${API_BASE}/admin/employers`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (resEmployers.ok) {
        const dataE = await resEmployers.json();
        setEmployersList(dataE);
      }

      // 4. Jobs List
      const resJobs = await fetch(`${API_BASE}/admin/jobs`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (resJobs.ok) {
        const dataJ = await resJobs.json();
        setJobsList(dataJ);
      }

      // 5. Applications List
      const resApps = await fetch(`${API_BASE}/admin/applications`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (resApps.ok) {
        const dataApp = await resApps.json();
        setApplicationsList(dataApp);
      }

      // 6. Activity Logs
      const resLogs = await fetch(`${API_BASE}/admin/activity-logs`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (resLogs.ok) {
        const dataLogs = await resLogs.json();
        setActivityLogs(dataLogs);
      }

      // 7. Ratings List
      const resRatings = await fetch(`${API_BASE}/admin/ratings`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (resRatings.ok) {
        const dataR = await resRatings.json();
        setRatingsList(dataR);
      }

      // 8. Field Verifications
      const resFieldVer = await fetch(`${API_BASE}/field-verifications`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (resFieldVer.ok) {
        const dataFV = await resFieldVer.json();
        setFieldVerificationsList(dataFV.verifications || []);
      }

      // 9. Safety Reports
      const resSafety = await fetch(`${API_BASE}/admin/safety-reports`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (resSafety.ok) {
        const dataSR = await resSafety.json();
        setSafetyReportsList(dataSR.reports || []);
      }
    } catch (e) {
      console.error("Error fetching admin control data:", e);
    } finally {
      setLoading(false);
    }
  };

  // Card click triggers specific record management view
  const handleCardClick = (cardKey, tabName) => {
    setActiveCardKey(cardKey);
    setActiveTab(tabName);
    setSearchQuery('');
    setStatusFilter('all');
    setLocationFilter('all');
  };

  // Open prompt modal for status action
  const openActionModal = (actionType, targetType, targetItem, title, requireReason = false) => {
    setActionReason('');
    setActionModal({
      isOpen: true,
      actionType,
      targetType,
      targetItem,
      title,
      requireReason
    });
  };

  const closeActionModal = () => {
    setActionModal({ isOpen: false, actionType: '', targetType: '', targetItem: null, title: '', requireReason: false });
    setActionReason('');
  };

  // Submit Admin Status Action to Backend
  const handleExecuteAction = async () => {
    const { actionType, targetType, targetItem, requireReason } = actionModal;
    if (!targetItem) return;

    if (requireReason && !actionReason.trim()) {
      alert("Please provide a reason for this administrative action.");
      return;
    }

    setSubmittingAction(true);
    try {
      let endpoint = '';
      let method = 'PUT';
      let payload = { status: actionType, reason: actionReason };

      if (targetType === 'user') {
        endpoint = `${API_BASE}/admin/users/${targetItem.id}/status`;
        if (actionType === 'approve' || actionType === 'verify') {
          payload.status = 'active';
          payload.verificationStatus = 'approved';
        } else if (actionType === 'reject') {
          payload.status = 'rejected';
          payload.verificationStatus = 'rejected';
        } else if (actionType === 'hold') {
          payload.status = 'on_hold';
        } else if (actionType === 'suspend') {
          payload.status = 'suspended';
        } else if (actionType === 'deactivate') {
          payload.status = 'deactivated';
        } else if (actionType === 'activate' || actionType === 'restore') {
          payload.status = 'active';
        }
      } else if (targetType === 'employer') {
        endpoint = `${API_BASE}/admin/employers/${targetItem.id}/verify`;
        if (actionType === 'approve' || actionType === 'verify') payload.status = 'approved';
        else if (actionType === 'reject') payload.status = 'rejected';
        else if (actionType === 'hold') payload.status = 'on_hold';
        else if (actionType === 'correction') payload.status = 'correction_requested';
        else if (actionType === 'suspend') payload.status = 'suspended';
        else if (actionType === 'activate' || actionType === 'restore') payload.status = 'approved';
      } else if (targetType === 'job') {
        endpoint = `${API_BASE}/admin/jobs/${targetItem.id}/status`;
        if (actionType === 'approve' || actionType === 'activate') payload.status = 'open';
        else if (actionType === 'reject') payload.status = 'rejected';
        else if (actionType === 'hold') payload.status = 'on_hold';
        else if (actionType === 'suspend' || actionType === 'deactivate') payload.status = 'suspended';
        else if (actionType === 'delete') {
          endpoint = `${API_BASE}/admin/jobs/${targetItem.id}`;
          method = 'DELETE';
        }
      } else if (targetType === 'application') {
        endpoint = `${API_BASE}/admin/applications/${targetItem.id}/status`;
        if (actionType === 'hold') payload.status = 'ON_HOLD';
        else if (actionType === 'flag') payload.status = 'FLAGGED';
        else if (actionType === 'restore') payload.status = 'Applied';
      } else if (targetType === 'rating') {
        if (actionType === 'delete') {
          endpoint = `${API_BASE}/admin/ratings/${targetItem.id}`;
          method = 'DELETE';
        }
      }

      const res = await fetch(endpoint, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      });

      if (res.ok) {
        const data = await res.json();
        showToast(data.message || `Action ${actionType} executed successfully.`);
        closeActionModal();
        fetchAdminData();
      } else {
        const err = await res.json();
        alert(err.error || `Failed to execute action ${actionType}`);
      }
    } catch (e) {
      console.error(e);
      alert("Error executing admin action.");
    } finally {
      setSubmittingAction(false);
    }
  };

  const COLORS = ['#1D4ED8', '#0EA5E9', '#16A34A', '#F59E0B', '#DC2626', '#8B5CF6'];

  if (loading) {
    return (
      <div className="w-full max-w-[1600px] mx-auto py-24 text-center space-y-4">
        <div className="inline-block animate-spin rounded-full h-10 w-10 border-4 border-blue-600 border-t-transparent"></div>
        <p className="text-slate-500 font-heading text-sm font-semibold">Loading real-time admin platform control center...</p>
      </div>
    );
  }

  const totals = analytics?.totals || {};

  // Filter Helper for Tables
  const applyCommonFilters = (items, searchFields = ['name', 'email', 'phone', 'area', 'title', 'employerName', 'applicantName']) => {
    return items.filter(item => {
      // Search
      const matchSearch = !searchQuery || searchFields.some(field => {
        const val = item[field];
        return val && String(val).toLowerCase().includes(searchQuery.toLowerCase());
      });

      // Status
      const itemStatus = (item.accountStatus || item.verificationStatus || item.status || item.jobStatus || '').toLowerCase();
      const matchStatus = statusFilter === 'all' || itemStatus === statusFilter.toLowerCase();

      // Location
      const itemLoc = (item.area || item.location || '').toLowerCase();
      const matchLoc = locationFilter === 'all' || itemLoc.includes(locationFilter.toLowerCase());

      return matchSearch && matchStatus && matchLoc;
    });
  };

  // Specific Record Collections
  const allUsersFiltered = applyCommonFilters(usersList);
  const jobSeekersFiltered = applyCommonFilters(usersList.filter(u => u.role === 'seeker'));
  const employersFiltered = applyCommonFilters(employersList);
  const pendingEmployersFiltered = applyCommonFilters(employersList.filter(e => e.verificationStatus === 'pending' || e.verificationStatus === 'correction_requested' || (!e.verifiedEmployer && e.companyLicenseUrl)));
  const approvedEmployersFiltered = applyCommonFilters(employersList.filter(e => e.verifiedEmployer === true || e.verificationStatus === 'approved'));
  const rejectedEmployersFiltered = applyCommonFilters(employersList.filter(e => e.verificationStatus === 'rejected'));
  const skilledWorkersFiltered = applyCommonFilters(usersList.filter(u => u.role === 'seeker' && (u.workCategory === 'skilled' || (u.skills && u.skills.length > 0) || (u.primarySkill && u.primarySkill.trim().length > 0))));

  const professionalJobsFiltered = applyCommonFilters(jobsList.filter(j => j.category === 'professional' || j.jobCategory === 'professional' || j.jobType === 'professional'), ['title', 'employerName', 'area', 'skills']);
  const skilledJobsFiltered = applyCommonFilters(jobsList.filter(j => j.category === 'skilled' || j.jobCategory === 'skilled' || (j.jobType === 'informal' && j.category !== 'general')), ['title', 'employerName', 'area', 'skills']);
  const generalJobsFiltered = applyCommonFilters(jobsList.filter(j => j.category === 'general' || j.jobCategory === 'general'), ['title', 'employerName', 'area']);
  const activeJobsFiltered = applyCommonFilters(jobsList.filter(j => j.status === 'open' || j.status === 'APPROVED' || j.status === 'ACTIVE' || j.status === 'active'), ['title', 'employerName', 'area']);

  const applicationsFiltered = applyCommonFilters(applicationsList, ['applicantName', 'applicantEmail', 'jobTitle', 'employerName', 'location']);

  return (
    <div className="w-full max-w-[1600px] mx-auto px-4 md:px-8 py-6 space-y-6 pb-24 font-sans text-slate-800">
      
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed top-20 right-8 z-50 bg-slate-900 text-white font-medium text-xs px-5 py-3 rounded-2xl shadow-2xl flex items-center gap-2 border border-slate-700 animate-bounce">
          <CheckCircle className="w-4 h-4 text-emerald-400" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Header Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-blue-900 text-white rounded-3xl p-6 md:p-8 shadow-xl flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 bg-blue-500/20 text-blue-200 border border-blue-400/30 px-3 py-1 rounded-full text-xs font-semibold">
            <Shield className="w-3.5 h-3.5" />
            <span>Platform Governance & Central Control Panel</span>
          </div>
          <h1 className="font-heading font-extrabold text-2xl md:text-3xl text-white flex items-center gap-3">
            <ShieldAlert className="w-8 h-8 text-blue-400" />
            <span>{t('admin_dashboard', 'SkillBridge Central Admin Control')}</span>
          </h1>
          <p className="text-xs md:text-sm text-slate-300 max-w-2xl">
            Live database management for users, employers, skilled workers, jobs, applications & moderation logs across Hubli-Dharwad.
          </p>
        </div>

        <div className="flex items-center gap-3 self-start lg:self-center shrink-0">
          <button
            onClick={fetchAdminData}
            className="bg-white/10 hover:bg-white/20 border border-white/20 text-white px-4 py-2.5 rounded-xl text-xs font-bold inline-flex items-center gap-2 transition-all"
          >
            <RefreshCw className="w-4 h-4" />
            <span>Refresh Database Data</span>
          </button>
          <div className="bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 px-3 py-2 rounded-xl text-xs font-mono font-bold flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
            <span>Live DB Connected</span>
          </div>
        </div>
      </div>

      {/* ======================================================= */}
      {/* 12 REAL INTERACTIVE ADMIN CONTROL CARDS                   */}
      {/* ======================================================= */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-heading font-extrabold text-base text-slate-900 flex items-center gap-2">
            <Activity className="w-4 h-4 text-blue-600" />
            <span>Real Database Statistics Cards (Click Any Card to Open Records)</span>
          </h2>
          <span className="text-xs text-slate-500 font-medium">12 Interactive Control Cards</span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-3.5">

          {/* 1. Total Users */}
          <button
            onClick={() => handleCardClick('totalUsers', 'users')}
            className={`text-left p-4 rounded-2xl border transition-all cursor-pointer ${
              activeTab === 'users' ? 'bg-blue-50 border-blue-500 shadow-md ring-2 ring-blue-500/30' : 'bg-white border-slate-200 hover:border-blue-300 hover:shadow-xs'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-slate-500 text-xs font-semibold">{t('total_users', 'Total Users')}</span>
              <Users className="w-4 h-4 text-slate-400" />
            </div>
            <div className="font-mono-num font-extrabold text-2xl text-slate-900 mt-1">{totals.totalUsers || 0}</div>
            <p className="text-[10px] text-blue-600 font-bold mt-1 inline-flex items-center gap-0.5">
              <span>View Records</span> <ChevronRight className="w-3 h-3" />
            </p>
          </button>

          {/* 2. Total Job Seekers */}
          <button
            onClick={() => handleCardClick('totalJobSeekers', 'job_seekers')}
            className={`text-left p-4 rounded-2xl border transition-all cursor-pointer ${
              activeTab === 'job_seekers' ? 'bg-blue-50 border-blue-500 shadow-md ring-2 ring-blue-500/30' : 'bg-white border-slate-200 hover:border-blue-300 hover:shadow-xs'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-slate-500 text-xs font-semibold">{t('total_seekers', 'Total Seekers')}</span>
              <UserPlus className="w-4 h-4 text-blue-500" />
            </div>
            <div className="font-mono-num font-extrabold text-2xl text-blue-600 mt-1">{totals.totalJobSeekers || 0}</div>
            <p className="text-[10px] text-blue-600 font-bold mt-1 inline-flex items-center gap-0.5">
              <span>View Seekers</span> <ChevronRight className="w-3 h-3" />
            </p>
          </button>

          {/* 3. Total Employers */}
          <button
            onClick={() => handleCardClick('totalEmployers', 'employers')}
            className={`text-left p-4 rounded-2xl border transition-all cursor-pointer ${
              activeTab === 'employers' ? 'bg-indigo-50 border-indigo-500 shadow-md ring-2 ring-indigo-500/30' : 'bg-white border-slate-200 hover:border-indigo-300 hover:shadow-xs'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-slate-500 text-xs font-semibold">{t('total_employers', 'Total Employers')}</span>
              <Building2 className="w-4 h-4 text-indigo-500" />
            </div>
            <div className="font-mono-num font-extrabold text-2xl text-indigo-600 mt-1">{totals.totalEmployers || 0}</div>
            <p className="text-[10px] text-indigo-600 font-bold mt-1 inline-flex items-center gap-0.5">
              <span>Manage Employers</span> <ChevronRight className="w-3 h-3" />
            </p>
          </button>

          {/* 4. Total Skilled Workers */}
          <button
            onClick={() => handleCardClick('totalSkilledWorkers', 'skilled_workers')}
            className={`text-left p-4 rounded-2xl border transition-all cursor-pointer ${
              activeTab === 'skilled_workers' ? 'bg-amber-50 border-amber-500 shadow-md ring-2 ring-amber-500/30' : 'bg-white border-slate-200 hover:border-amber-300 hover:shadow-xs'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-slate-500 text-xs font-semibold">{t('total_skilled_workers', 'Skilled Workers')}</span>
              <Wrench className="w-4 h-4 text-amber-500" />
            </div>
            <div className="font-mono-num font-extrabold text-2xl text-amber-600 mt-1">{totals.totalSkilledWorkers || 0}</div>
            <p className="text-[10px] text-amber-600 font-bold mt-1 inline-flex items-center gap-0.5">
              <span>Trade Workers</span> <ChevronRight className="w-3 h-3" />
            </p>
          </button>

          {/* 5. Total Professional Jobs */}
          <button
            onClick={() => handleCardClick('totalProfessionalJobs', 'professional_jobs')}
            className={`text-left p-4 rounded-2xl border transition-all cursor-pointer ${
              activeTab === 'professional_jobs' ? 'bg-sky-50 border-sky-500 shadow-md ring-2 ring-sky-500/30' : 'bg-white border-slate-200 hover:border-sky-300 hover:shadow-xs'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-slate-500 text-xs font-semibold">{t('total_professional_jobs', 'Professional Jobs')}</span>
              <Briefcase className="w-4 h-4 text-sky-600" />
            </div>
            <div className="font-mono-num font-extrabold text-2xl text-sky-700 mt-1">{totals.totalProfessionalJobs || 0}</div>
            <p className="text-[10px] text-sky-600 font-bold mt-1 inline-flex items-center gap-0.5">
              <span>View Listings</span> <ChevronRight className="w-3 h-3" />
            </p>
          </button>

          {/* 6. Total Skilled Jobs */}
          <button
            onClick={() => handleCardClick('totalSkilledJobs', 'skilled_jobs')}
            className={`text-left p-4 rounded-2xl border transition-all cursor-pointer ${
              activeTab === 'skilled_jobs' ? 'bg-orange-50 border-orange-500 shadow-md ring-2 ring-orange-500/30' : 'bg-white border-slate-200 hover:border-orange-300 hover:shadow-xs'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-slate-500 text-xs font-semibold">{t('total_skilled_jobs', 'Skilled Jobs')}</span>
              <Wrench className="w-4 h-4 text-orange-600" />
            </div>
            <div className="font-mono-num font-extrabold text-2xl text-orange-700 mt-1">{totals.totalSkilledJobs || 0}</div>
            <p className="text-[10px] text-orange-600 font-bold mt-1 inline-flex items-center gap-0.5">
              <span>Trade Jobs</span> <ChevronRight className="w-3 h-3" />
            </p>
          </button>

          {/* 7. Total General / Local Jobs */}
          <button
            onClick={() => handleCardClick('totalGeneralJobs', 'general_jobs')}
            className={`text-left p-4 rounded-2xl border transition-all cursor-pointer ${
              activeTab === 'general_jobs' ? 'bg-emerald-50 border-emerald-500 shadow-md ring-2 ring-emerald-500/30' : 'bg-white border-slate-200 hover:border-emerald-300 hover:shadow-xs'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-slate-500 text-xs font-semibold">{t('total_general_jobs', 'General / Local Jobs')}</span>
              <HomeIcon className="w-4 h-4 text-emerald-600" />
            </div>
            <div className="font-mono-num font-extrabold text-2xl text-emerald-700 mt-1">{totals.totalGeneralJobs || 0}</div>
            <p className="text-[10px] text-emerald-600 font-bold mt-1 inline-flex items-center gap-0.5">
              <span>Daily Works</span> <ChevronRight className="w-3 h-3" />
            </p>
          </button>

          {/* 8. Pending Employer Approvals */}
          <button
            onClick={() => handleCardClick('pendingEmployerApprovals', 'pending_employers')}
            className={`text-left p-4 rounded-2xl border transition-all cursor-pointer ${
              activeTab === 'pending_employers' ? 'bg-amber-100 border-amber-600 shadow-md ring-2 ring-amber-500/40' : 'bg-amber-50/70 border-amber-200 hover:border-amber-400'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-amber-900 text-xs font-bold">{t('pending_approvals', 'Pending Approvals')}</span>
              <AlertTriangle className="w-4 h-4 text-amber-600 animate-pulse" />
            </div>
            <div className="font-mono-num font-extrabold text-2xl text-amber-800 mt-1">{totals.totalPendingEmployerApprovals || 0}</div>
            <p className="text-[10px] text-amber-700 font-bold mt-1 inline-flex items-center gap-0.5">
              <span>Review Queue</span> <ChevronRight className="w-3 h-3" />
            </p>
          </button>

          {/* 9. Approved Employers */}
          <button
            onClick={() => handleCardClick('approvedEmployers', 'approved_employers')}
            className={`text-left p-4 rounded-2xl border transition-all cursor-pointer ${
              activeTab === 'approved_employers' ? 'bg-emerald-100 border-emerald-600 shadow-md ring-2 ring-emerald-500/40' : 'bg-emerald-50/70 border-emerald-200 hover:border-emerald-400'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-emerald-900 text-xs font-bold">{t('approved_employers', 'Approved Employers')}</span>
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
            </div>
            <div className="font-mono-num font-extrabold text-2xl text-emerald-800 mt-1">{totals.totalApprovedEmployers || 0}</div>
            <p className="text-[10px] text-emerald-700 font-bold mt-1 inline-flex items-center gap-0.5">
              <span>Verified Companies</span> <ChevronRight className="w-3 h-3" />
            </p>
          </button>

          {/* 10. Rejected Employers */}
          <button
            onClick={() => handleCardClick('rejectedEmployers', 'rejected_employers')}
            className={`text-left p-4 rounded-2xl border transition-all cursor-pointer ${
              activeTab === 'rejected_employers' ? 'bg-red-100 border-red-600 shadow-md ring-2 ring-red-500/40' : 'bg-red-50/70 border-red-200 hover:border-red-400'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-red-900 text-xs font-bold">{t('rejected_employers', 'Rejected Employers')}</span>
              <XCircle className="w-4 h-4 text-red-600" />
            </div>
            <div className="font-mono-num font-extrabold text-2xl text-red-800 mt-1">{totals.totalRejectedEmployers || 0}</div>
            <p className="text-[10px] text-red-700 font-bold mt-1 inline-flex items-center gap-0.5">
              <span>Rejected List</span> <ChevronRight className="w-3 h-3" />
            </p>
          </button>

          {/* 11. Total Applications */}
          <button
            onClick={() => handleCardClick('totalApplications', 'applications')}
            className={`text-left p-4 rounded-2xl border transition-all cursor-pointer ${
              activeTab === 'applications' ? 'bg-purple-50 border-purple-500 shadow-md ring-2 ring-purple-500/30' : 'bg-white border-slate-200 hover:border-purple-300 hover:shadow-xs'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-slate-500 text-xs font-semibold">{t('total_applications', 'Applications')}</span>
              <FileText className="w-4 h-4 text-purple-600" />
            </div>
            <div className="font-mono-num font-extrabold text-2xl text-purple-700 mt-1">{totals.totalApplications || 0}</div>
            <p className="text-[10px] text-purple-600 font-bold mt-1 inline-flex items-center gap-0.5">
              <span>Monitor Applications</span> <ChevronRight className="w-3 h-3" />
            </p>
          </button>

          {/* 12. Active Jobs */}
          <button
            onClick={() => handleCardClick('activeJobs', 'active_jobs')}
            className={`text-left p-4 rounded-2xl border transition-all cursor-pointer ${
              activeTab === 'active_jobs' ? 'bg-blue-50 border-blue-600 shadow-md ring-2 ring-blue-500/30' : 'bg-white border-slate-200 hover:border-blue-300 hover:shadow-xs'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-slate-500 text-xs font-semibold">{t('active_jobs', 'Active Open Jobs')}</span>
              <CheckCircle2 className="w-4 h-4 text-blue-600" />
            </div>
            <div className="font-mono-num font-extrabold text-2xl text-blue-700 mt-1">{totals.activeJobs || 0}</div>
            <p className="text-[10px] text-blue-600 font-bold mt-1 inline-flex items-center gap-0.5">
              <span>Active Public Jobs</span> <ChevronRight className="w-3 h-3" />
            </p>
          </button>

        </div>
      </div>

      {/* ======================================================= */}
      {/* NAVIGATION TAB STRIP                                    */}
      {/* ======================================================= */}
      <div className="bg-slate-100 p-2 rounded-2xl border border-slate-200 flex items-center gap-1.5 overflow-x-auto text-xs font-heading font-bold scrollbar-none">
        <button
          onClick={() => { setActiveTab('statistics'); setActiveCardKey(null); }}
          className={`px-4 py-2.5 rounded-xl transition-all shrink-0 flex items-center gap-1.5 ${
            activeTab === 'statistics' ? 'bg-white text-blue-700 shadow-sm border border-slate-200' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <span>📊 Overview & Charts</span>
        </button>

        <button
          onClick={() => { setActiveTab('users'); setActiveCardKey('totalUsers'); }}
          className={`px-4 py-2.5 rounded-xl transition-all shrink-0 flex items-center gap-1.5 ${
            activeTab === 'users' ? 'bg-white text-blue-700 shadow-sm border border-slate-200' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <span>👥 All Users ({usersList.length})</span>
        </button>

        <button
          onClick={() => { setActiveTab('job_seekers'); setActiveCardKey('totalJobSeekers'); }}
          className={`px-4 py-2.5 rounded-xl transition-all shrink-0 flex items-center gap-1.5 ${
            activeTab === 'job_seekers' ? 'bg-white text-blue-700 shadow-sm border border-slate-200' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <span>🎓 Seekers ({totals.totalJobSeekers || 0})</span>
        </button>

        <button
          onClick={() => { setActiveTab('employers'); setActiveCardKey('totalEmployers'); }}
          className={`px-4 py-2.5 rounded-xl transition-all shrink-0 flex items-center gap-1.5 ${
            ['employers', 'pending_employers', 'approved_employers', 'rejected_employers'].includes(activeTab) ? 'bg-white text-blue-700 shadow-sm border border-slate-200' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <span>🏢 Employers ({employersList.length})</span>
        </button>

        <button
          onClick={() => { setActiveTab('skilled_workers'); setActiveCardKey('totalSkilledWorkers'); }}
          className={`px-4 py-2.5 rounded-xl transition-all shrink-0 flex items-center gap-1.5 ${
            activeTab === 'skilled_workers' ? 'bg-white text-blue-700 shadow-sm border border-slate-200' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <span>🛠 Skilled Workers ({totals.totalSkilledWorkers || 0})</span>
        </button>

        <button
          onClick={() => { setActiveTab('professional_jobs'); setActiveCardKey('totalProfessionalJobs'); }}
          className={`px-4 py-2.5 rounded-xl transition-all shrink-0 flex items-center gap-1.5 ${
            ['professional_jobs', 'skilled_jobs', 'general_jobs', 'active_jobs'].includes(activeTab) ? 'bg-white text-blue-700 shadow-sm border border-slate-200' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <span>💼 Jobs Moderation ({jobsList.length})</span>
        </button>

        <button
          onClick={() => { setActiveTab('applications'); setActiveCardKey('totalApplications'); }}
          className={`px-4 py-2.5 rounded-xl transition-all shrink-0 flex items-center gap-1.5 ${
            activeTab === 'applications' ? 'bg-white text-blue-700 shadow-sm border border-slate-200' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <span>📄 Applications ({applicationsList.length})</span>
        </button>

        <button
          onClick={() => { setActiveTab('activity_logs'); setActiveCardKey(null); }}
          className={`px-4 py-2.5 rounded-xl transition-all shrink-0 flex items-center gap-1.5 ${
            activeTab === 'activity_logs' ? 'bg-white text-blue-700 shadow-sm border border-slate-200' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <span>📜 Audit Logs ({activityLogs.length})</span>
        </button>

        <button
          onClick={() => { setActiveTab('ratings'); setActiveCardKey(null); }}
          className={`px-4 py-2.5 rounded-xl transition-all shrink-0 flex items-center gap-1.5 ${
            activeTab === 'ratings' ? 'bg-white text-blue-700 shadow-sm border border-slate-200' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <span>⭐ Ratings & Moderation</span>
        </button>
      </div>

      {/* ======================================================= */}
      {/* SEARCH AND FILTER BAR (For Data Views)                  */}
      {/* ======================================================= */}
      {activeTab !== 'statistics' && activeTab !== 'activity_logs' && (
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-col md:flex-row items-center justify-between gap-3 text-xs">
          {/* Search Box */}
          <div className="relative w-full md:w-80">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search by Name, Email, Phone, Company, Skill, Area..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 text-xs font-medium"
            />
          </div>

          {/* Filters */}
          <div className="flex items-center gap-2.5 w-full md:w-auto flex-wrap">
            <div className="flex items-center gap-1.5">
              <Filter className="w-3.5 h-3.5 text-slate-400" />
              <span className="font-bold text-slate-500">Status:</span>
              <select
                value={statusFilter}
                onChange={e => setStatusFilter(e.target.value)}
                className="bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-xl font-medium focus:outline-none text-xs"
              >
                <option value="all">All Statuses</option>
                <option value="active">Active</option>
                <option value="approved">Approved</option>
                <option value="pending">Pending</option>
                <option value="on_hold">On Hold</option>
                <option value="suspended">Suspended</option>
                <option value="deactivated">Deactivated</option>
                <option value="rejected">Rejected</option>
              </select>
            </div>

            <div className="flex items-center gap-1.5">
              <span className="font-bold text-slate-500">Area:</span>
              <select
                value={locationFilter}
                onChange={e => setLocationFilter(e.target.value)}
                className="bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-xl font-medium focus:outline-none text-xs"
              >
                <option value="all">All Locations</option>
                <option value="Vidyanagar">Vidyanagar</option>
                <option value="Gokul Road">Gokul Road</option>
                <option value="Keshwapur">Keshwapur</option>
                <option value="Old Hubli">Old Hubli</option>
                <option value="Dharwad">Dharwad City</option>
              </select>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================= */}
      {/* VIEW CONTENT BASED ON ACTIVE TAB                        */}
      {/* ======================================================= */}

      {/* 1. OVERVIEW & CHARTS TAB */}
      {activeTab === 'statistics' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            
            {/* Skill Distribution Pie Chart */}
            <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-3">
              <h3 className="font-heading font-bold text-base text-slate-900 flex items-center gap-2">
                <PieIcon className="w-5 h-5 text-blue-600" />
                <span>Trade & Technical Skill Distribution (Live DB Data)</span>
              </h3>
              
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={analytics?.skillPieChart || []}
                      dataKey="count"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      outerRadius={85}
                      label={({ name, percent }) => `${name} (${(percent * 100).toFixed(0)}%)`}
                    >
                      {(analytics?.skillPieChart || []).map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Hubli-Dharwad Area Bar Chart */}
            <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-3">
              <h3 className="font-heading font-bold text-base text-slate-900 flex items-center gap-2">
                <BarChart3 className="w-5 h-5 text-sky-500" />
                <span>Open Opportunities by Hubli-Dharwad Area (Live DB Data)</span>
              </h3>

              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={analytics?.areaBarChart || []}>
                    <XAxis dataKey="area" stroke="#64748B" fontSize={11} />
                    <YAxis stroke="#64748B" fontSize={11} />
                    <Tooltip />
                    <Bar dataKey="jobs" fill="#1D4ED8" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

          </div>

          {/* Admin Control Capabilities Summary */}
          <div className="bg-blue-50/70 border border-blue-200 rounded-3xl p-6 space-y-3">
            <h3 className="font-heading font-bold text-slate-900 text-sm flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-blue-600" />
              <span>Admin Control & Governance Principles</span>
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs text-slate-600">
              <div className="bg-white p-4 rounded-2xl border border-blue-100 space-y-1">
                <div className="font-bold text-slate-800">1. Verification & Compliance</div>
                <p>Review employer license documents, GST proofs, and skill cards before marking users/employers verified.</p>
              </div>
              <div className="bg-white p-4 rounded-2xl border border-blue-100 space-y-1">
                <div className="font-bold text-slate-800">2. Enforced Moderation</div>
                <p>Status changes (Suspended, Deactivated, On Hold, Rejected) are enforced by backend APIs and require mandatory reasons.</p>
              </div>
              <div className="bg-white p-4 rounded-2xl border border-blue-100 space-y-1">
                <div className="font-bold text-slate-800">3. Audit Logging & Security</div>
                <p>All administrative actions are saved to audit logs. Password hashes, OTP secrets, and JWT secrets are strictly hidden.</p>
              </div>
            </div>
          </div>

        </div>
      )}

      {/* 2. TOTAL USERS VIEW */}
      {activeTab === 'users' && (
        <RecordTableWrapper
          title="1. Registered Users Management (Platform-Wide)"
          subtitle={`Showing ${allUsersFiltered.length} database users. Manage user accounts, statuses, and verification.`}
          badgeCount={`${allUsersFiltered.length} Users`}
        >
          {allUsersFiltered.map(u => (
            <UserRecordRow
              key={u.id}
              user={u}
              onView={() => setSelectedItemDetails({ type: 'user', item: u })}
              onAction={(actionType, title, reqReason) => openActionModal(actionType, 'user', u, title, reqReason)}
            />
          ))}
        </RecordTableWrapper>
      )}

      {/* 3. TOTAL JOB SEEKERS VIEW */}
      {activeTab === 'job_seekers' && (
        <RecordTableWrapper
          title="2. Total Job Seekers / Youth Directory"
          subtitle={`Showing ${jobSeekersFiltered.length} registered job seekers and trade candidates.`}
          badgeCount={`${jobSeekersFiltered.length} Seekers`}
        >
          {jobSeekersFiltered.map(u => (
            <UserRecordRow
              key={u.id}
              user={u}
              onView={() => setSelectedItemDetails({ type: 'user', item: u })}
              onAction={(actionType, title, reqReason) => openActionModal(actionType, 'user', u, title, reqReason)}
            />
          ))}
        </RecordTableWrapper>
      )}

      {/* 4. TOTAL EMPLOYERS VIEW (All Employers) */}
      {activeTab === 'employers' && (
        <RecordTableWrapper
          title="3. Hiring Organizations & Employer Accounts"
          subtitle={`Showing ${employersFiltered.length} registered employers.`}
          badgeCount={`${employersFiltered.length} Employers`}
        >
          {employersFiltered.map(e => (
            <EmployerRecordRow
              key={e.id}
              employer={e}
              onViewDoc={(url) => setPreviewDocUrl(url)}
              onView={() => setSelectedItemDetails({ type: 'user', item: e })}
              onAction={(actionType, title, reqReason) => openActionModal(actionType, 'employer', e, title, reqReason)}
            />
          ))}
        </RecordTableWrapper>
      )}

      {/* 5. PENDING EMPLOYER APPROVALS VIEW */}
      {activeTab === 'pending_employers' && (
        <RecordTableWrapper
          title="4. Pending Employer License Approvals Queue"
          subtitle={`Showing ${pendingEmployersFiltered.length} employers waiting for document/account verification.`}
          badgeCount={`${pendingEmployersFiltered.length} Pending`}
        >
          {pendingEmployersFiltered.length === 0 ? (
            <p className="text-center py-8 text-xs text-slate-500 font-medium">No pending employer verification requests in queue.</p>
          ) : (
            pendingEmployersFiltered.map(e => (
              <EmployerRecordRow
                key={e.id}
                employer={e}
                highlightPending
                onViewDoc={(url) => setPreviewDocUrl(url)}
                onView={() => setSelectedItemDetails({ type: 'user', item: e })}
                onAction={(actionType, title, reqReason) => openActionModal(actionType, 'employer', e, title, reqReason)}
              />
            ))
          )}
        </RecordTableWrapper>
      )}

      {/* 6. APPROVED EMPLOYERS VIEW */}
      {activeTab === 'approved_employers' && (
        <RecordTableWrapper
          title="5. Approved & Verified Employers"
          subtitle={`Showing ${approvedEmployersFiltered.length} verified hiring organizations authorized to post jobs.`}
          badgeCount={`${approvedEmployersFiltered.length} Verified`}
        >
          {approvedEmployersFiltered.map(e => (
            <EmployerRecordRow
              key={e.id}
              employer={e}
              onViewDoc={(url) => setPreviewDocUrl(url)}
              onView={() => setSelectedItemDetails({ type: 'user', item: e })}
              onAction={(actionType, title, reqReason) => openActionModal(actionType, 'employer', e, title, reqReason)}
            />
          ))}
        </RecordTableWrapper>
      )}

      {/* 7. REJECTED EMPLOYERS VIEW */}
      {activeTab === 'rejected_employers' && (
        <RecordTableWrapper
          title="6. Rejected Employer Applications"
          subtitle={`Showing ${rejectedEmployersFiltered.length} employer accounts rejected by Administrator.`}
          badgeCount={`${rejectedEmployersFiltered.length} Rejected`}
        >
          {rejectedEmployersFiltered.map(e => (
            <EmployerRecordRow
              key={e.id}
              employer={e}
              onViewDoc={(url) => setPreviewDocUrl(url)}
              onView={() => setSelectedItemDetails({ type: 'user', item: e })}
              onAction={(actionType, title, reqReason) => openActionModal(actionType, 'employer', e, title, reqReason)}
            />
          ))}
        </RecordTableWrapper>
      )}

      {/* 8. TOTAL SKILLED WORKERS VIEW */}
      {activeTab === 'skilled_workers' && (
        <RecordTableWrapper
          title="7. Trade & Skilled Workers Management"
          subtitle={`Showing ${skilledWorkersFiltered.length} registered skilled workers (Electricians, Plumbers, Carpenters, Tailors, Drivers, Mechanics, Maids, etc.).`}
          badgeCount={`${skilledWorkersFiltered.length} Skilled Workers`}
        >
          {skilledWorkersFiltered.map(u => (
            <SkilledWorkerRecordRow
              key={u.id}
              user={u}
              onView={() => setSelectedItemDetails({ type: 'user', item: u })}
              onAction={(actionType, title, reqReason) => openActionModal(actionType, 'user', u, title, reqReason)}
            />
          ))}
        </RecordTableWrapper>
      )}

      {/* 9. TOTAL PROFESSIONAL JOBS VIEW */}
      {activeTab === 'professional_jobs' && (
        <RecordTableWrapper
          title="8. Professional & Corporate Job Listings"
          subtitle={`Showing ${professionalJobsFiltered.length} corporate, software, finance, and technical jobs.`}
          badgeCount={`${professionalJobsFiltered.length} Professional Jobs`}
        >
          {professionalJobsFiltered.map(j => (
            <JobRecordRow
              key={j.id}
              job={j}
              onView={() => setSelectedItemDetails({ type: 'job', item: j })}
              onAction={(actionType, title, reqReason) => openActionModal(actionType, 'job', j, title, reqReason)}
            />
          ))}
        </RecordTableWrapper>
      )}

      {/* 10. TOTAL SKILLED JOBS VIEW */}
      {activeTab === 'skilled_jobs' && (
        <RecordTableWrapper
          title="9. Skilled & Trade Job Opportunities"
          subtitle={`Showing ${skilledJobsFiltered.length} trade, electrical, plumbing, driving, repair, and artisan jobs.`}
          badgeCount={`${skilledJobsFiltered.length} Trade Jobs`}
        >
          {skilledJobsFiltered.map(j => (
            <JobRecordRow
              key={j.id}
              job={j}
              onView={() => setSelectedItemDetails({ type: 'job', item: j })}
              onAction={(actionType, title, reqReason) => openActionModal(actionType, 'job', j, title, reqReason)}
            />
          ))}
        </RecordTableWrapper>
      )}

      {/* 11. TOTAL GENERAL / LOCAL JOBS VIEW */}
      {activeTab === 'general_jobs' && (
        <RecordTableWrapper
          title="10. General & Local Service Jobs"
          subtitle={`Showing ${generalJobsFiltered.length} household, maid, helper, daily-wage, and local service jobs.`}
          badgeCount={`${generalJobsFiltered.length} Local Jobs`}
        >
          {generalJobsFiltered.map(j => (
            <JobRecordRow
              key={j.id}
              job={j}
              onView={() => setSelectedItemDetails({ type: 'job', item: j })}
              onAction={(actionType, title, reqReason) => openActionModal(actionType, 'job', j, title, reqReason)}
            />
          ))}
        </RecordTableWrapper>
      )}

      {/* 12. ACTIVE JOBS VIEW */}
      {activeTab === 'active_jobs' && (
        <RecordTableWrapper
          title="12. Active Public Job Postings"
          subtitle={`Showing ${activeJobsFiltered.length} currently open, approved, and active job listings.`}
          badgeCount={`${activeJobsFiltered.length} Active`}
        >
          {activeJobsFiltered.map(j => (
            <JobRecordRow
              key={j.id}
              job={j}
              onView={() => setSelectedItemDetails({ type: 'job', item: j })}
              onAction={(actionType, title, reqReason) => openActionModal(actionType, 'job', j, title, reqReason)}
            />
          ))}
        </RecordTableWrapper>
      )}

      {/* 13. TOTAL APPLICATIONS VIEW */}
      {activeTab === 'applications' && (
        <RecordTableWrapper
          title="11. Platform Job Applications Monitoring"
          subtitle={`Showing ${applicationsFiltered.length} submitted job applications across the platform.`}
          badgeCount={`${applicationsFiltered.length} Applications`}
        >
          {applicationsFiltered.map(app => (
            <ApplicationRecordRow
              key={app.id}
              app={app}
              onView={() => setSelectedItemDetails({ type: 'application', item: app })}
              onAction={(actionType, title, reqReason) => openActionModal(actionType, 'application', app, title, reqReason)}
            />
          ))}
        </RecordTableWrapper>
      )}

      {/* 14. AUDIT ACTIVITY LOGS VIEW */}
      {activeTab === 'activity_logs' && (
        <RecordTableWrapper
          title="16. Administrative Activity & Governance Audit Trail"
          subtitle="Complete record of all status changes, approvals, rejections, suspensions, and moderations performed by Admin."
          badgeCount={`${activityLogs.length} Log Entries`}
        >
          {activityLogs.length === 0 ? (
            <p className="text-center py-8 text-xs text-slate-500">No administrative activity recorded yet.</p>
          ) : (
            activityLogs.map(log => (
              <div key={log.id} className="bg-slate-50 p-4 rounded-2xl border border-slate-200 text-xs space-y-1">
                <div className="flex items-center justify-between font-mono font-bold text-slate-800">
                  <span className="text-blue-700">{log.action}</span>
                  <span className="text-slate-400 font-normal text-[11px]">{new Date(log.createdAt).toLocaleString()}</span>
                </div>
                <p className="text-slate-700">Target: <strong>{log.targetName}</strong> ({log.targetType} #{log.targetId})</p>
                <p className="text-slate-600">Status Change: <span className="bg-slate-200 px-1.5 py-0.5 rounded text-[10px]">{log.previousStatus}</span> → <span className="bg-blue-100 text-blue-800 font-bold px-1.5 py-0.5 rounded text-[10px]">{log.newStatus}</span></p>
                {log.reason && <p className="text-amber-800 font-medium bg-amber-50 border border-amber-200 p-2 rounded-xl mt-1">Reason: "{log.reason}"</p>}
                <p className="text-[10px] text-slate-400">By Admin: {log.adminName} ({log.adminId})</p>
              </div>
            ))
          )}
        </RecordTableWrapper>
      )}

      {/* 15. RATINGS & CONTENT MODERATION VIEW */}
      {activeTab === 'ratings' && (
        <RecordTableWrapper
          title="18. Ratings, Reviews & Feedback Moderation"
          subtitle="Monitor user ratings, reviews, testimonials, and remove fraudulent or abusive content."
          badgeCount={`${ratingsList.length} Ratings`}
        >
          {ratingsList.length === 0 ? (
            <p className="text-center py-8 text-xs text-slate-500">No user ratings or feedback found in database.</p>
          ) : (
            ratingsList.map(r => (
              <div key={r.id} className="bg-slate-50 p-4 rounded-2xl border border-slate-200 text-xs space-y-2 flex flex-col md:flex-row md:items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <div className="flex text-amber-500 font-bold">
                      {'★'.repeat(r.rating || 5)}{'☆'.repeat(5 - (r.rating || 5))}
                    </div>
                    <span className="font-bold text-slate-900">{r.fromName} → {r.toName}</span>
                  </div>
                  <p className="text-slate-700 italic">"{r.comment || 'No written comment'}"</p>
                  <p className="text-[10px] text-slate-400">Date: {new Date(r.createdAt || Date.now()).toLocaleDateString()}</p>
                </div>
                <button
                  onClick={() => openActionModal('delete', 'rating', r, 'Delete Inappropriate Rating', true)}
                  className="bg-red-600 hover:bg-red-700 text-white px-3.5 py-2 rounded-xl font-bold text-xs flex items-center gap-1 self-start md:self-center shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Remove Rating</span>
                </button>
              </div>
            ))
          )}
        </RecordTableWrapper>
      )}

      {/* ======================================================= */}
      {/* ACTION & REASON MODAL (Prompt for Reject/Hold/Suspend)  */}
      {/* ======================================================= */}
      {actionModal.isOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="max-w-lg w-full bg-white p-6 rounded-3xl space-y-4 shadow-2xl border border-slate-200 animate-in fade-in zoom-in duration-150">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-heading font-extrabold text-slate-900 text-base flex items-center gap-2">
                <ShieldAlert className="w-5 h-5 text-blue-600" />
                <span>{actionModal.title || 'Administrative Confirmation'}</span>
              </h3>
              <button onClick={closeActionModal} className="text-slate-400 hover:text-slate-700 font-bold text-sm">✕</button>
            </div>

            <div className="space-y-2 text-xs text-slate-600">
              <p className="font-semibold text-slate-900">
                Are you sure you want to execute status action <span className="uppercase text-blue-700 bg-blue-50 px-2 py-0.5 rounded border border-blue-200">{actionModal.actionType}</span> on {actionModal.targetType}:
              </p>
              <div className="bg-slate-100 p-3 rounded-2xl font-mono text-slate-800 font-bold">
                {actionModal.targetItem?.name || actionModal.targetItem?.companyName || actionModal.targetItem?.title || `ID: ${actionModal.targetItem?.id}`}
              </div>

              <div className="space-y-1.5 pt-2">
                <label className="font-bold text-slate-800 block">
                  {actionModal.requireReason ? 'Reason for action (Mandatory):' : 'Reason for action (Optional):'}
                </label>
                <textarea
                  rows={3}
                  value={actionReason}
                  onChange={e => setActionReason(e.target.value)}
                  placeholder="Enter reason for rejection / hold / suspension (this reason is saved to DB and sent via notification)..."
                  className="w-full p-3 bg-slate-50 border border-slate-200 rounded-2xl text-xs font-sans focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
              <button
                onClick={closeActionModal}
                disabled={submittingAction}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition-all"
              >
                Cancel
              </button>

              <button
                onClick={handleExecuteAction}
                disabled={submittingAction}
                className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white font-heading font-extrabold text-xs rounded-xl shadow-md transition-all flex items-center gap-1.5"
              >
                {submittingAction && <span className="animate-spin text-xs">⏳</span>}
                <span>Confirm & Execute Action</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================= */}
      {/* DOCUMENT PREVIEW LIGHTBOX MODAL                         */}
      {/* ======================================================= */}
      {previewDocUrl && (
        <div className="fixed inset-0 z-50 bg-slate-900/80 backdrop-blur-md flex items-center justify-center p-4" onClick={() => setPreviewDocUrl(null)}>
          <div className="max-w-3xl w-full bg-white p-5 rounded-3xl overflow-hidden shadow-2xl space-y-3" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-heading font-bold text-slate-900 text-base flex items-center gap-2">
                <FileText className="w-5 h-5 text-blue-600" />
                <span>Uploaded License Document Preview</span>
              </h3>
              <button onClick={() => setPreviewDocUrl(null)} className="text-slate-400 font-bold hover:text-slate-700">Close ✕</button>
            </div>
            
            <div className="h-[60vh] bg-slate-100 rounded-2xl overflow-hidden">
              {previewDocUrl.endsWith('.pdf') ? (
                <iframe src={previewDocUrl} title="License PDF" className="w-full h-full" />
              ) : (
                <img src={previewDocUrl} alt="License" className="w-full h-full object-contain" />
              )}
            </div>

            <div className="flex items-center justify-between pt-2 text-xs text-slate-500">
              <a href={previewDocUrl} target="_blank" rel="noreferrer" className="text-blue-600 font-bold hover:underline flex items-center gap-1">
                <ExternalLink className="w-3.5 h-3.5" />
                <span>Open Original File in New Tab</span>
              </a>
              <button onClick={() => setPreviewDocUrl(null)} className="px-4 py-1.5 bg-slate-200 font-bold rounded-xl text-slate-700">
                Close Preview
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================= */}
      {/* RECORD DETAILS MODAL (Rich Structured Card View)        */}
      {/* ======================================================= */}
      {selectedItemDetails && (
        <div className="fixed inset-0 z-50 bg-slate-900/80 backdrop-blur-md flex items-center justify-center p-4" onClick={() => setSelectedItemDetails(null)}>
          <div className="max-w-2xl w-full bg-white p-6 rounded-3xl space-y-5 shadow-2xl max-h-[85vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-heading font-extrabold text-slate-900 text-base flex items-center gap-2">
                <Eye className="w-5 h-5 text-blue-600" />
                <span className="capitalize">{selectedItemDetails.type} Full Database Record</span>
              </h3>
              <button onClick={() => setSelectedItemDetails(null)} className="text-slate-400 font-bold hover:text-slate-700 text-sm">✕</button>
            </div>

            {/* Detailed Structured View based on Record Type */}
            {selectedItemDetails.type === 'user' || selectedItemDetails.type === 'employer' ? (
              <div className="space-y-4 text-xs">
                <div className="flex items-start justify-between bg-slate-50 p-4 rounded-2xl border border-slate-200 gap-3">
                  <div className="space-y-1">
                    <h4 className="font-heading font-extrabold text-base text-slate-900">{selectedItemDetails.item.name || selectedItemDetails.item.companyName}</h4>
                    <p className="text-slate-600 font-medium">📍 {selectedItemDetails.item.area || selectedItemDetails.item.companyAddress || 'Hubli-Dharwad'}</p>
                    <div className="flex items-center gap-2 pt-1 flex-wrap">
                      <span className="bg-blue-100 text-blue-800 font-bold text-[10px] px-2.5 py-0.5 rounded uppercase">{selectedItemDetails.item.role}</span>
                      <span className="bg-emerald-100 text-emerald-800 font-bold text-[10px] px-2.5 py-0.5 rounded-full border border-emerald-300">Status: {selectedItemDetails.item.accountStatus || 'active'}</span>
                      <span className="bg-amber-100 text-amber-900 font-bold text-[10px] px-2.5 py-0.5 rounded-full border border-amber-300">Verify: {selectedItemDetails.item.verificationStatus || 'none'}</span>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="text-[10px] text-slate-400 font-bold uppercase block">Trust Score</span>
                    <span className="font-mono font-extrabold text-2xl text-blue-700">{selectedItemDetails.item.trustScore ?? 0}/100</span>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="bg-slate-50 p-3.5 rounded-2xl border border-slate-200 space-y-1">
                    <span className="font-bold text-slate-500 text-[10px] uppercase">Email Address</span>
                    <p className="font-bold text-slate-900">{selectedItemDetails.item.email || 'N/A'}</p>
                  </div>
                  <div className="bg-slate-50 p-3.5 rounded-2xl border border-slate-200 space-y-1">
                    <span className="font-bold text-slate-500 text-[10px] uppercase">Mobile Phone</span>
                    <p className="font-bold text-slate-900">{selectedItemDetails.item.phone || 'N/A'}</p>
                  </div>
                  <div className="bg-slate-50 p-3.5 rounded-2xl border border-slate-200 space-y-1">
                    <span className="font-bold text-slate-500 text-[10px] uppercase">Primary Skill / Title</span>
                    <p className="font-bold text-slate-900">{selectedItemDetails.item.primarySkill || selectedItemDetails.item.professionalTitle || 'N/A'}</p>
                  </div>
                  <div className="bg-slate-50 p-3.5 rounded-2xl border border-slate-200 space-y-1">
                    <span className="font-bold text-slate-500 text-[10px] uppercase">Experience & Education</span>
                    <p className="font-bold text-slate-900">{selectedItemDetails.item.experienceYears ? `${selectedItemDetails.item.experienceYears} Years Exp` : ''} {selectedItemDetails.item.education ? `• ${selectedItemDetails.item.education}` : ''}</p>
                  </div>
                </div>

                {selectedItemDetails.item.companyLicenseUrl && (
                  <div className="bg-blue-50 border border-blue-200 p-4 rounded-2xl flex items-center justify-between">
                    <div>
                      <h5 className="font-bold text-blue-900">Uploaded Business License / Verification Document</h5>
                      <p className="text-[11px] text-blue-700">Official document submitted by employer for verification.</p>
                    </div>
                    <button
                      onClick={() => setPreviewDocUrl(selectedItemDetails.item.companyLicenseUrl)}
                      className="bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs px-3.5 py-1.5 rounded-xl shadow-xs"
                    >
                      Preview Document
                    </button>
                  </div>
                )}

                {selectedItemDetails.item.statusReason && (
                  <div className="bg-amber-50 border border-amber-200 p-3.5 rounded-2xl space-y-1">
                    <span className="font-bold text-amber-900 text-[10px] uppercase">Admin Status Reason</span>
                    <p className="text-amber-800 font-medium text-xs">"{selectedItemDetails.item.statusReason}"</p>
                  </div>
                )}
              </div>
            ) : selectedItemDetails.type === 'job' ? (
              <div className="space-y-4 text-xs">
                <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 space-y-1">
                  <span className="bg-blue-100 text-blue-800 font-bold text-[10px] px-2 py-0.5 rounded uppercase">{selectedItemDetails.item.category || selectedItemDetails.item.jobCategory}</span>
                  <h4 className="font-heading font-extrabold text-lg text-slate-900">{selectedItemDetails.item.title}</h4>
                  <p className="text-slate-600 font-medium">Employer: <strong>{selectedItemDetails.item.employerName}</strong> • Area: <strong>{selectedItemDetails.item.area || 'Hubli'}</strong></p>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="bg-slate-50 p-3 rounded-2xl border border-slate-200 space-y-0.5">
                    <span className="text-[10px] text-slate-400 font-bold">Salary / CTC Range</span>
                    <p className="font-extrabold text-emerald-700">₹{selectedItemDetails.item.salaryMin || selectedItemDetails.item.ctcMin || 500} - ₹{selectedItemDetails.item.salaryMax || selectedItemDetails.item.ctcMax || 1500}</p>
                  </div>
                  <div className="bg-slate-50 p-3 rounded-2xl border border-slate-200 space-y-0.5">
                    <span className="text-[10px] text-slate-400 font-bold">Application Count</span>
                    <p className="font-extrabold text-blue-700">{selectedItemDetails.item.applicationCount || 0} Submitted</p>
                  </div>
                </div>

                <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 space-y-1">
                  <span className="font-bold text-slate-500 text-[10px] uppercase">Job Description</span>
                  <p className="text-slate-700 leading-relaxed">{selectedItemDetails.item.description || selectedItemDetails.item.about || 'No detailed description provided.'}</p>
                </div>
              </div>
            ) : selectedItemDetails.type === 'application' ? (
              <div className="space-y-4 text-xs">
                <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 space-y-1">
                  <span className="bg-purple-100 text-purple-800 font-bold text-[10px] px-2 py-0.5 rounded uppercase">Status: {selectedItemDetails.item.applicationStatus}</span>
                  <h4 className="font-heading font-extrabold text-base text-slate-900">Applicant: {selectedItemDetails.item.applicantName}</h4>
                  <p className="text-slate-600 font-medium">Applied for: <strong>{selectedItemDetails.item.jobTitle}</strong></p>
                  <p className="text-slate-500 text-[11px]">Employer: {selectedItemDetails.item.employerName} • Date: {new Date(selectedItemDetails.item.applicationDate).toLocaleString()}</p>
                </div>
              </div>
            ) : null}

            <div className="flex justify-end pt-2 border-t border-slate-100">
              <button onClick={() => setSelectedItemDetails(null)} className="px-5 py-2 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-xl text-xs shadow-xs">
                Close Record View
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};

// Sub-component wrapper for records tables
const RecordTableWrapper = ({ title, subtitle, badgeCount, children }) => (
  <div className="bg-white rounded-3xl border border-slate-200 p-6 space-y-4 shadow-sm">
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
      <div>
        <h3 className="font-heading font-extrabold text-lg text-slate-900 flex items-center gap-2">
          <span>{title}</span>
        </h3>
        <p className="text-xs text-slate-500 font-medium">{subtitle}</p>
      </div>
      <span className="font-mono-num text-xs font-bold text-blue-700 bg-blue-50 border border-blue-200 px-3.5 py-1.5 rounded-full shrink-0 self-start sm:self-center">
        {badgeCount}
      </span>
    </div>
    <div className="space-y-3">{children}</div>
  </div>
);

// Single User Row Component
const UserRecordRow = ({ user, onView, onAction }) => (
  <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 flex flex-col md:flex-row md:items-center justify-between gap-4 text-xs">
    <div className="space-y-1.5 max-w-xl">
      <div className="flex items-center gap-2 flex-wrap">
        <span className="font-heading font-extrabold text-slate-900 text-sm">{user.name}</span>
        <span className="bg-slate-200 text-slate-800 font-bold text-[10px] px-2.5 py-0.5 rounded-md uppercase">
          {user.role}
        </span>
        <span className={`font-bold text-[10px] px-2.5 py-0.5 rounded-full border uppercase ${
          user.accountStatus === 'suspended' ? 'bg-red-100 text-red-800 border-red-300' :
          user.accountStatus === 'on_hold' ? 'bg-amber-100 text-amber-800 border-amber-300' :
          user.accountStatus === 'deactivated' ? 'bg-slate-200 text-slate-700 border-slate-300' :
          'bg-emerald-100 text-emerald-800 border-emerald-300'
        }`}>
          {user.accountStatus || 'active'}
        </span>
      </div>

      <p className="text-slate-600 font-medium">📍 {user.area || user.companyAddress || 'Hubli-Dharwad'} • Title/Skill: <strong>{user.primarySkill || user.professionalTitle || (user.skills && user.skills.join(', ')) || 'Member'}</strong></p>
      <p className="text-slate-500 text-[11px]">Email: <strong>{user.email || 'N/A'}</strong> • Phone: <strong>{user.phone || 'N/A'}</strong> • Trust Score: <strong>{user.trustScore ?? 0}/100</strong> • Apps: <strong>{user.applicationsCount || 0}</strong></p>
      {user.statusReason && <p className="text-amber-800 text-[11px] bg-amber-50 px-2.5 py-1 rounded-lg border border-amber-200">Admin Note: "{user.statusReason}"</p>}
    </div>

    <div className="flex items-center gap-2 shrink-0 flex-wrap">
      <button onClick={onView} className="bg-slate-200 hover:bg-slate-300 text-slate-800 font-bold px-3 py-1.5 rounded-xl text-xs flex items-center gap-1">
        <Eye className="w-3.5 h-3.5" />
        <span>View</span>
      </button>

      {user.accountStatus === 'suspended' ? (
        <button onClick={() => onAction('restore', 'Restore User Account', false)} className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-3 py-1.5 rounded-xl text-xs">
          Restore Account
        </button>
      ) : (
        <>
          <button onClick={() => onAction('hold', 'Put User Account On Hold', true)} className="bg-amber-100 hover:bg-amber-200 text-amber-900 border border-amber-300 font-bold px-3 py-1.5 rounded-xl text-xs">
            Hold
          </button>
          <button onClick={() => onAction('suspend', 'Suspend User Account', true)} className="bg-red-600 hover:bg-red-700 text-white font-bold px-3 py-1.5 rounded-xl text-xs">
            Suspend
          </button>
        </>
      )}
    </div>
  </div>
);

// Employer Record Row Component
const EmployerRecordRow = ({ employer, highlightPending, onViewDoc, onView, onAction }) => (
  <div className={`p-5 rounded-2xl border flex flex-col md:flex-row md:items-center justify-between gap-4 text-xs ${
    highlightPending ? 'bg-amber-50/80 border-amber-300 shadow-xs' : 'bg-slate-50 border-slate-200'
  }`}>
    <div className="space-y-1.5 max-w-xl">
      <div className="flex items-center gap-2 flex-wrap">
        <span className="font-heading font-extrabold text-slate-900 text-sm">{employer.companyName || employer.name}</span>
        {employer.verificationStatus === 'approved' || employer.verifiedEmployer ? (
          <span className="bg-emerald-100 text-emerald-800 font-bold text-[10px] px-2.5 py-0.5 rounded-full border border-emerald-300">
            Approved Employer
          </span>
        ) : employer.verificationStatus === 'rejected' ? (
          <span className="bg-red-100 text-red-800 font-bold text-[10px] px-2.5 py-0.5 rounded-full border border-red-300">
            Rejected
          </span>
        ) : (
          <span className="bg-amber-100 text-amber-900 font-bold text-[10px] px-2.5 py-0.5 rounded-full border border-amber-300 animate-pulse">
            Pending Admin Review
          </span>
        )}
      </div>

      <p className="text-slate-600 font-medium">📍 {employer.companyAddress || employer.area || 'Hubballi'} • Contact: {employer.name || 'Hiring Manager'}</p>
      <p className="text-slate-500 text-[11px]">Email: {employer.email || 'N/A'} • Phone: {employer.phone || 'N/A'} • Posted Jobs: {employer.jobsCount || 0}</p>

      {employer.companyLicenseUrl ? (
        <div className="pt-1">
          <button
            onClick={() => onViewDoc(employer.companyLicenseUrl)}
            className="text-blue-700 font-bold hover:underline inline-flex items-center gap-1 text-xs"
          >
            <FileText className="w-3.5 h-3.5 text-blue-600" />
            <span>View Uploaded Business License Document →</span>
          </button>
        </div>
      ) : (
        <p className="text-amber-800 font-semibold text-[11px]">No business license document uploaded yet.</p>
      )}

      {employer.statusReason && <p className="text-amber-800 text-[11px] bg-amber-50 px-2.5 py-1 rounded-lg border border-amber-200">Reason: "{employer.statusReason}"</p>}
    </div>

    <div className="flex items-center gap-2 shrink-0 flex-wrap">
      <button onClick={onView} className="bg-slate-200 hover:bg-slate-300 text-slate-800 font-bold px-3 py-1.5 rounded-xl text-xs">
        View Profile
      </button>

      {employer.verificationStatus !== 'approved' && !employer.verifiedEmployer && (
        <button onClick={() => onAction('approve', 'Approve Employer Account', false)} className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-3 py-1.5 rounded-xl text-xs flex items-center gap-1">
          <CheckCircle className="w-3.5 h-3.5" />
          <span>Approve</span>
        </button>
      )}

      {employer.verificationStatus !== 'rejected' && (
        <button onClick={() => onAction('reject', 'Reject Employer Application', true)} className="bg-red-600 hover:bg-red-700 text-white font-bold px-3 py-1.5 rounded-xl text-xs flex items-center gap-1">
          <XCircle className="w-3.5 h-3.5" />
          <span>Reject</span>
        </button>
      )}

      <button onClick={() => onAction('hold', 'Put Employer On Hold', true)} className="bg-amber-100 hover:bg-amber-200 text-amber-900 border border-amber-300 font-bold px-3 py-1.5 rounded-xl text-xs">
        Hold
      </button>

      <button onClick={() => onAction('suspend', 'Suspend Employer', true)} className="bg-slate-700 hover:bg-slate-800 text-white font-bold px-3 py-1.5 rounded-xl text-xs">
        Suspend
      </button>
    </div>
  </div>
);

// Skilled Worker Record Row
const SkilledWorkerRecordRow = ({ user, onView, onAction }) => (
  <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 flex flex-col md:flex-row md:items-center justify-between gap-4 text-xs">
    <div className="space-y-1.5 max-w-xl">
      <div className="flex items-center gap-2 flex-wrap">
        <span className="font-heading font-extrabold text-slate-900 text-sm">{user.name}</span>
        <span className="bg-amber-100 text-amber-900 font-bold text-[10px] px-2.5 py-0.5 rounded-full border border-amber-300">
          🛠 Trade & Skilled Worker
        </span>
        <span className="bg-slate-200 text-slate-800 font-bold text-[10px] px-2 py-0.5 rounded">
          {user.primarySkill || (user.skills && user.skills[0]) || 'Skilled'}
        </span>
      </div>

      <p className="text-slate-600 font-medium">📍 Area: {user.area || 'Hubli'} • All Skills: {user.skills?.join(', ') || user.primarySkill || 'Trade Skills'}</p>
      <p className="text-slate-500 text-[11px]">Experience: {user.experienceYears || 1} yrs • Rating: ★ {user.avgRating || 5.0} • Trust Score: {user.trustScore ?? 0}/100 • Phone: {user.phone || 'N/A'}</p>
    </div>

    <div className="flex items-center gap-2 shrink-0 flex-wrap">
      <button onClick={onView} className="bg-slate-200 hover:bg-slate-300 text-slate-800 font-bold px-3 py-1.5 rounded-xl text-xs">
        View Profile
      </button>
      <button onClick={() => onAction('hold', 'Put Worker On Hold', true)} className="bg-amber-100 hover:bg-amber-200 text-amber-900 border border-amber-300 font-bold px-3 py-1.5 rounded-xl text-xs">
        Hold
      </button>
      <button onClick={() => onAction('suspend', 'Suspend Worker', true)} className="bg-red-600 hover:bg-red-700 text-white font-bold px-3 py-1.5 rounded-xl text-xs">
        Suspend
      </button>
    </div>
  </div>
);

// Job Listing Record Row Component
const JobRecordRow = ({ job, onView, onAction }) => (
  <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 flex flex-col md:flex-row md:items-center justify-between gap-4 text-xs">
    <div className="space-y-1.5 max-w-xl">
      <div className="flex items-center gap-2 flex-wrap">
        <span className="font-heading font-extrabold text-slate-900 text-sm">{job.title}</span>
        <span className="bg-blue-100 text-blue-800 font-bold text-[10px] px-2.5 py-0.5 rounded-md uppercase">
          {job.category || job.jobCategory || 'Job'}
        </span>
        <span className={`font-bold text-[10px] px-2 py-0.5 rounded-full uppercase ${
          job.status === 'open' || job.approved ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-900'
        }`}>
          {job.status || (job.approved ? 'open' : 'pending')}
        </span>
      </div>

      <p className="text-slate-600 font-medium">Employer: <strong>{job.employerName}</strong> • Area: <strong>{job.area || 'Hubli'}</strong></p>
      <p className="text-slate-500 text-[11px]">Pay: ₹{job.salaryMin || job.ctcMin || 500} - ₹{job.salaryMax || job.ctcMax || 1500} • Applicants: <strong>{job.applicationCount || 0}</strong> • Posted: {new Date(job.createdAt || Date.now()).toLocaleDateString()}</p>
      {job.statusReason && <p className="text-amber-800 text-[11px] bg-amber-50 px-2 py-0.5 rounded border border-amber-200">Reason: "{job.statusReason}"</p>}
    </div>

    <div className="flex items-center gap-2 shrink-0 flex-wrap">
      <button onClick={onView} className="bg-slate-200 hover:bg-slate-300 text-slate-800 font-bold px-3 py-1.5 rounded-xl text-xs">
        View Job
      </button>

      {job.status !== 'open' && (
        <button onClick={() => onAction('approve', 'Approve & Publish Job Listing', false)} className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-3 py-1.5 rounded-xl text-xs flex items-center gap-1">
          <CheckCircle className="w-3.5 h-3.5" />
          <span>Approve Job</span>
        </button>
      )}

      <button onClick={() => onAction('hold', 'Put Job On Hold', true)} className="bg-amber-100 hover:bg-amber-200 text-amber-900 border border-amber-300 font-bold px-3 py-1.5 rounded-xl text-xs">
        Hold
      </button>

      <button onClick={() => onAction('delete', 'Delete Job Listing', true)} className="bg-red-600 hover:bg-red-700 text-white font-bold px-3 py-1.5 rounded-xl text-xs flex items-center gap-1">
        <Trash2 className="w-3.5 h-3.5" />
        <span>Delete</span>
      </button>
    </div>
  </div>
);

// Application Record Row Component
const ApplicationRecordRow = ({ app, onView, onAction }) => (
  <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 flex flex-col md:flex-row md:items-center justify-between gap-4 text-xs">
    <div className="space-y-1.5 max-w-xl">
      <div className="flex items-center gap-2 flex-wrap">
        <span className="font-heading font-extrabold text-slate-900 text-sm">Applicant: {app.applicantName}</span>
        <span className="bg-purple-100 text-purple-800 font-bold text-[10px] px-2.5 py-0.5 rounded-full uppercase">
          Status: {app.applicationStatus}
        </span>
      </div>

      <p className="text-slate-700 font-medium">Applied for Job: <strong>{app.jobTitle}</strong> ({app.jobCategory}) • Employer: <strong>{app.employerName}</strong></p>
      <p className="text-slate-500 text-[11px]">Applied Date: {new Date(app.applicationDate).toLocaleDateString()} • Location: {app.location}</p>
    </div>

    <div className="flex items-center gap-2 shrink-0 flex-wrap">
      <button onClick={onView} className="bg-slate-200 hover:bg-slate-300 text-slate-800 font-bold px-3 py-1.5 rounded-xl text-xs">
        View Application
      </button>
      <button onClick={() => onAction('hold', 'Put Application On Hold', true)} className="bg-amber-100 hover:bg-amber-200 text-amber-900 border border-amber-300 font-bold px-3 py-1.5 rounded-xl text-xs">
        Hold
      </button>
    </div>
  </div>
);
