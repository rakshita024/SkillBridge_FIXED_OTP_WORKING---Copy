import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { useNavigate, Link } from 'react-router-dom';
import { VerifiedRibbon } from '../components/common/VerifiedRibbon';
import { AlertCircle, Zap, Building2, PlusCircle, CheckCircle2, ShieldAlert, MapPin, Briefcase, Wrench, Home as HomeIcon } from 'lucide-react';

export const PostJobPage = () => {
  const { user, token, API_BASE } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();

  // Category Selection: 'professional' | 'skilled' | 'general'
  const [category, setCategory] = useState('professional');

  // Form Fields
  const [title, setTitle] = useState('');
  const [area, setArea] = useState('Vidyanagar, Hubli');
  const [companyAddress, setCompanyAddress] = useState(user?.companyAddress || user?.area || 'Vidyanagar, Hubli');
  const [description, setDescription] = useState('');
  const [urgent, setUrgent] = useState(false);
  const [womenOnly, setWomenOnly] = useState(false);

  // Category Specific Fields
  const [skill, setSkill] = useState('Software Developer');
  const [salaryMin, setSalaryMin] = useState(25000);
  const [salaryMax, setSalaryMax] = useState(45000);
  const [skillTagsInput, setSkillTagsInput] = useState('React.js, Node.js, REST API');
  const [ctcMin, setCtcMin] = useState(400000);
  const [ctcMax, setCtcMax] = useState(800000);
  const [employmentType, setEmploymentType] = useState('Full-time');
  const [experienceRequired, setExperienceRequired] = useState(1);
  const [qualificationRequired, setQualificationRequired] = useState('Bachelor Degree');
  const [workMode, setWorkMode] = useState('Onsite');
  const [deadline, setDeadline] = useState('');
  const [contactInfo, setContactInfo] = useState(user?.phone || user?.email || '');

  const [errorMsg, setErrorMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);

  React.useEffect(() => {
    if (user && user.role === 'seeker') {
      alert("Access Restricted: Job Seekers are not allowed to post jobs.");
      navigate('/jobs');
    }
  }, [user, navigate]);

  const isApproved = user?.role === 'admin' || user?.verifiedEmployer === true || user?.verificationStatus === 'approved';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (!user) {
      alert("Please login first.");
      navigate('/auth');
      return;
    }

    if (!isApproved) {
      setErrorMsg("Mandatory Admin Approval Required: Your employer account must be verified and approved by Admin before publishing jobs.");
      return;
    }

    setSubmitting(true);

    const body = {
      category,
      jobCategory: category,
      jobType: category === 'professional' ? 'professional' : 'informal',
      title,
      area,
      companyAddress,
      description,
      urgent,
      womenOnly,
      skill,
      salaryMin: Number(salaryMin),
      salaryMax: Number(salaryMax),
      professionalSkillTags: skillTagsInput.split(',').map(s => s.trim()),
      ctcMin: Number(ctcMin),
      ctcMax: Number(ctcMax),
      employmentType,
      experienceRequired: Number(experienceRequired),
      qualificationRequired,
      workMode,
      deadline,
      contactInfo
    };

    try {
      const res = await fetch(`${API_BASE}/jobs`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(body)
      });

      const data = await res.json();

      if (!res.ok) {
        if (data.verificationRequired) {
          setErrorMsg("Unverified Employer: Admin approval & document verification is mandatory before job postings are published.");
        } else {
          setErrorMsg(data.error || "Failed to post job");
        }
      } else {
        alert("Job published successfully!");
        navigate('/jobs');
      }
    } catch (err) {
      console.error(err);
      setErrorMsg("Network error occurred");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="w-full max-w-[1200px] mx-auto px-4 md:px-8 py-6 space-y-6 pb-24">
      
      <div className="bg-white rounded-3xl border border-slate-200 p-6 md:p-8 space-y-6 shadow-sm">
        
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-5">
          <div>
            <h2 className="font-heading font-extrabold text-2xl md:text-3xl text-slate-900 flex items-center gap-2.5">
              <PlusCircle className="w-7 h-7 text-[#1D4ED8]" />
              <span>{t('post_job', 'Post a Job / Work Opportunity')}</span>
            </h2>
            <p className="text-xs md:text-sm text-slate-500 mt-1">
              Connect with job seekers & skilled professionals in Hubballi-Dharwad.
            </p>
          </div>

          <div className="flex items-center gap-2">
            {isApproved ? (
              <span className="bg-emerald-100 text-emerald-800 border border-emerald-300 px-3.5 py-1.5 rounded-full text-xs font-bold flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>Admin Approved Employer</span>
              </span>
            ) : (
              <span className="bg-amber-100 text-amber-900 border border-amber-300 px-3.5 py-1.5 rounded-full text-xs font-bold flex items-center gap-1.5">
                <ShieldAlert className="w-4 h-4 text-amber-600" />
                <span>Pending Admin Approval</span>
              </span>
            )}
          </div>
        </div>

        {/* Employer Verification Alert Banner */}
        {!isApproved && (
          <div className="bg-amber-50 border-2 border-amber-300 rounded-2xl p-5 flex items-start gap-4 text-xs md:text-sm text-amber-900 shadow-xs">
            <ShieldAlert className="w-6 h-6 text-amber-600 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <h4 className="font-heading font-extrabold text-base text-amber-950">Employer License Verification Mandatory</h4>
              <p className="text-amber-800 leading-relaxed">
                As per SkillBridge platform rules, employers must undergo <strong>Admin License Verification</strong> before publishing jobs publicly. Please upload your business license document in your profile settings.
              </p>
              <Link to="/profile" className="inline-block mt-2 font-bold text-[#1D4ED8] hover:underline bg-white px-3.5 py-1.5 rounded-xl border border-blue-200 shadow-xs">
                Go to Employer Profile & Upload Verification License Document →
              </Link>
            </div>
          </div>
        )}

        {errorMsg && (
          <div className="bg-red-50 border border-red-200 text-red-700 p-4 rounded-2xl text-xs md:text-sm font-medium">
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6 text-xs md:text-sm">
          
          {/* Work Category Selector */}
          <div className="space-y-2">
            <label className="font-heading font-bold text-slate-800 text-sm block">Select Work Category</label>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              
              <div
                onClick={() => setCategory('professional')}
                className={`cursor-pointer p-4 rounded-2xl border transition-all flex items-center gap-3 ${
                  category === 'professional' ? 'bg-blue-50 border-blue-500 ring-2 ring-blue-300' : 'bg-slate-50 border-slate-200 hover:border-blue-200'
                }`}
              >
                <div className={`p-2.5 rounded-xl ${category === 'professional' ? 'bg-blue-600 text-white' : 'bg-slate-200 text-slate-700'}`}>
                  <Briefcase className="w-5 h-5" />
                </div>
                <div>
                  <div className="font-bold text-slate-900">{t('professional_jobs', 'Professional Jobs')}</div>
                  <div className="text-[11px] text-slate-500">Developer, Accountant, Engineer, Office Staff</div>
                </div>
              </div>

              <div
                onClick={() => setCategory('skilled')}
                className={`cursor-pointer p-4 rounded-2xl border transition-all flex items-center gap-3 ${
                  category === 'skilled' ? 'bg-amber-50 border-amber-500 ring-2 ring-amber-300' : 'bg-slate-50 border-slate-200 hover:border-amber-200'
                }`}
              >
                <div className={`p-2.5 rounded-xl ${category === 'skilled' ? 'bg-amber-600 text-white' : 'bg-slate-200 text-slate-700'}`}>
                  <Wrench className="w-5 h-5" />
                </div>
                <div>
                  <div className="font-bold text-slate-900">{t('skilled_works', 'Skilled Works')}</div>
                  <div className="text-[11px] text-slate-500">Plumber, Electrician, Carpenter, Mechanic, Tailor</div>
                </div>
              </div>

              <div
                onClick={() => setCategory('general')}
                className={`cursor-pointer p-4 rounded-2xl border transition-all flex items-center gap-3 ${
                  category === 'general' ? 'bg-emerald-50 border-emerald-500 ring-2 ring-emerald-300' : 'bg-slate-50 border-slate-200 hover:border-emerald-200'
                }`}
              >
                <div className={`p-2.5 rounded-xl ${category === 'general' ? 'bg-emerald-600 text-white' : 'bg-slate-200 text-slate-700'}`}>
                  <HomeIcon className="w-5 h-5" />
                </div>
                <div>
                  <div className="font-bold text-slate-900">{t('general_local_works', 'General / Local Works')}</div>
                  <div className="text-[11px] text-slate-500">House cleaning, Gardening, Delivery, Household</div>
                </div>
              </div>

            </div>
          </div>

          {/* Job Title */}
          <div>
            <label className="font-bold text-slate-700 block mb-1">Job Title</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Senior Software Developer or Urgent Residential Plumber"
              className="w-full p-3.5 border border-slate-200 rounded-2xl text-sm font-medium focus:ring-2 focus:ring-[#1D4ED8] focus:outline-none"
            />
          </div>

          {/* Location & Address */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="font-bold text-slate-700 block mb-1">Hubli-Dharwad Area</label>
              <select
                value={area}
                onChange={(e) => setArea(e.target.value)}
                className="w-full p-3.5 border border-slate-200 rounded-2xl font-medium focus:ring-2 focus:ring-[#1D4ED8]"
              >
                <option value="Vidyanagar, Hubli">Vidyanagar, Hubli</option>
                <option value="Gokul Road, Hubli">Gokul Road, Hubli</option>
                <option value="Old Hubli">Old Hubli</option>
                <option value="Keshwapur, Hubli">Keshwapur, Hubli</option>
                <option value="Dharwad City">Dharwad City</option>
                <option value="Navanagar, Hubli">Navanagar, Hubli</option>
              </select>
            </div>

            <div>
              <label className="font-bold text-slate-700 block mb-1">Company Work Location / Address</label>
              <input
                type="text"
                value={companyAddress}
                onChange={(e) => setCompanyAddress(e.target.value)}
                placeholder="e.g. IT Park Gokul Road or Vidyanagar Main Street"
                className="w-full p-3.5 border border-slate-200 rounded-2xl font-medium focus:ring-2 focus:ring-[#1D4ED8]"
              />
            </div>
          </div>

          {/* Skill & Mode Specific Fields */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="font-bold text-slate-700 block mb-1">Primary Required Skill</label>
              <input
                type="text"
                required
                value={skill}
                onChange={(e) => setSkill(e.target.value)}
                placeholder="e.g. Plumber, Electrician, Accountant"
                className="w-full p-3.5 border border-slate-200 rounded-2xl font-medium focus:ring-2 focus:ring-[#1D4ED8]"
              />
            </div>

            <div>
              <label className="font-bold text-slate-700 block mb-1">Qualification Required</label>
              <input
                type="text"
                value={qualificationRequired}
                onChange={(e) => setQualificationRequired(e.target.value)}
                placeholder="e.g. Graduate, ITI, SSLC, B.E."
                className="w-full p-3.5 border border-slate-200 rounded-2xl font-medium focus:ring-2 focus:ring-[#1D4ED8]"
              />
            </div>

            <div>
              <label className="font-bold text-slate-700 block mb-1">Experience Required (Years)</label>
              <input
                type="number"
                value={experienceRequired}
                onChange={(e) => setExperienceRequired(e.target.value)}
                className="w-full p-3.5 border border-slate-200 rounded-2xl font-mono-num"
              />
            </div>
          </div>

          {/* Salary / CTC Fields */}
          {category === 'professional' ? (
            <div className="space-y-4 bg-slate-50 p-4 md:p-5 rounded-2xl border border-slate-200">
              <div className="font-bold text-slate-800">Professional Salary Range / Annual CTC</div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Min Annual CTC (₹)</label>
                  <input
                    type="number"
                    value={ctcMin}
                    onChange={(e) => setCtcMin(e.target.value)}
                    className="w-full p-3 border border-slate-200 rounded-xl font-mono-num"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Max Annual CTC (₹)</label>
                  <input
                    type="number"
                    value={ctcMax}
                    onChange={(e) => setCtcMax(e.target.value)}
                    className="w-full p-3 border border-slate-200 rounded-xl font-mono-num"
                  />
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-4 bg-slate-50 p-4 md:p-5 rounded-2xl border border-slate-200">
              <div className="font-bold text-slate-800">Daily / Task Wage Range</div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Min Daily Wage (₹)</label>
                  <input
                    type="number"
                    value={salaryMin}
                    onChange={(e) => setSalaryMin(e.target.value)}
                    className="w-full p-3 border border-slate-200 rounded-xl font-mono-num"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Max Daily Wage (₹)</label>
                  <input
                    type="number"
                    value={salaryMax}
                    onChange={(e) => setSalaryMax(e.target.value)}
                    className="w-full p-3 border border-slate-200 rounded-xl font-mono-num"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Urgent & Options */}
          <div className="flex items-center gap-6 bg-slate-50 p-4 rounded-2xl border border-slate-200 flex-wrap">
            <label className="flex items-center gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={urgent}
                onChange={(e) => setUrgent(e.target.checked)}
                className="w-4.5 h-4.5 text-[#1D4ED8] rounded"
              />
              <span className="font-heading font-bold text-slate-800 flex items-center gap-1.5">
                <Zap className="w-4 h-4 text-amber-500 fill-amber-400" />
                <span>Mark as Urgent Listing</span>
              </span>
            </label>

            <label className="flex items-center gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={womenOnly}
                onChange={(e) => setWomenOnly(e.target.checked)}
                className="w-4.5 h-4.5 text-pink-600 rounded"
              />
              <span className="font-heading font-bold text-pink-700">{t('women_only', 'Women Only')}</span>
            </label>
          </div>

          <div>
            <label className="font-bold text-slate-700 block mb-1">Job Description & Scope</label>
            <textarea
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe job duties, work location, requirements, working hours..."
              className="w-full h-32 p-4 border border-slate-200 rounded-2xl focus:ring-2 focus:ring-[#1D4ED8]"
            />
          </div>

          <button
            type="submit"
            disabled={submitting || !isApproved}
            className={`w-full font-heading font-bold text-sm py-4 rounded-2xl shadow-md transition-all ${
              !isApproved
                ? 'bg-slate-300 text-slate-500 cursor-not-allowed'
                : 'bg-[#1D4ED8] hover:bg-blue-800 text-white'
            }`}
          >
            {submitting ? 'Publishing Job...' : !isApproved ? 'Admin Approval Required to Publish' : 'Publish Job Listing'}
          </button>
        </form>

      </div>
    </div>
  );
};
