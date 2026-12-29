import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate, Link } from 'react-router-dom';
import {
  Briefcase, Wrench, HardHat, Palette, Building2, User, UserCheck,
  CheckCircle2, ArrowRight, ArrowLeft, Shield, Lock, MapPin, Upload,
  Sparkles, Phone, Mail, Camera, FileText, Check, AlertCircle, ShieldCheck
} from 'lucide-react';

export const AuthPage = () => {
  const { registerUser, loginUser, updateProfileSetup, API_BASE } = useAuth();
  const navigate = useNavigate();

  // Current View: 'welcome' | 'intent' | 'category' | 'register' | 'otp' | 'profile-setup' | 'login'
  const [view, setView] = useState('welcome');

  // Step 1 Intent: 'seeker' (Find Work) | 'employer' (Hire / Post Work)
  const [intent, setIntent] = useState('seeker');

  // Step 2 Categories (Multi-select array)
  const [selectedCategories, setSelectedCategories] = useState([]);

  // Step 3 Common Registration Form Fields
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [location, setLocation] = useState('Vidyanagar, Hubli');

  // Step 4 OTP Verification
  const [otpCode, setOtpCode] = useState('');
  const [resendCooldown, setResendCooldown] = useState(0);

  React.useEffect(() => {
    let timer;
    if (resendCooldown > 0) {
      timer = setTimeout(() => setResendCooldown(resendCooldown - 1), 1000);
    }
    return () => clearTimeout(timer);
  }, [resendCooldown]);

  // Login Form Fields
  const [loginIdentifier, setLoginIdentifier] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);

  // Status & Errors
  const [errorMsg, setErrorMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Step 5 Profile Setup Fields
  const [profilePhotoFile, setProfilePhotoFile] = useState(null);
  const [headline, setHeadline] = useState('');
  const [about, setAbout] = useState('');

  // Worker Profile Setup Fields
  const [professionalTitle, setProfessionalTitle] = useState('Software Developer');
  const [education, setEducation] = useState('Bachelor of Engineering (B.E.)');
  const [experienceYears, setExperienceYears] = useState(2);
  const [skillsInput, setSkillsInput] = useState('React.js, Node.js, Express, Tailwind');
  const [resumeFile, setResumeFile] = useState(null);

  // Skilled Worker Fields
  const [workCategory, setWorkCategory] = useState('Electrician');
  const [servicesOffered, setServicesOffered] = useState('House wiring, inverter installation, fault repairs');
  const [expectedRate, setExpectedRate] = useState('₹750 / day');
  const [workPhotoFile, setWorkPhotoFile] = useState(null);
  const [workVideoUrl, setWorkVideoUrl] = useState('');

  // Employer Profile Setup Fields
  const [employerType, setEmployerType] = useState('Business'); // Individual | Business | Company
  const [companyName, setCompanyName] = useState('Hubli Tech Enterprises');
  const [industry, setIndustry] = useState('Information Technology & Services');
  const [website, setWebsite] = useState('');
  const [companyDocFile, setCompanyDocFile] = useState(null);

  // Category Options mapping
  const seekerCategories = [
    {
      id: 'professional',
      icon: Briefcase,
      title: '💼 Professional Jobs',
      desc: 'Software Developer, Accountant, Teacher, Engineer, Office staff, Marketing Executive, Data Entry',
      badge: 'Admin Approved'
    },
    {
      id: 'skilled',
      icon: Wrench,
      title: '🔧 Skilled Works',
      desc: 'Plumber, Electrician, Carpenter, Mechanic, Painter, Welder, Tailor, Technician',
      badge: 'Trade Proof'
    },
    {
      id: 'general',
      icon: HardHat,
      title: '🏡 General / Local Works',
      desc: 'House cleaning, Gardening, Delivery/helper, Agricultural work, Household assistance',
      badge: 'Daily Local'
    }
  ];

  const employerCategories = [
    {
      id: 'emp_professional',
      icon: Building2,
      title: '🏢 Professional Employees',
      desc: 'Hire engineers, developers, accountants, office staff, marketing executives'
    },
    {
      id: 'emp_skilled',
      icon: Wrench,
      title: '🔧 Skilled Workers',
      desc: 'Hire plumbers, electricians, carpenters, mechanics, painters, welders, tailors'
    },
    {
      id: 'emp_general',
      icon: HardHat,
      title: '🏡 General / Local Workers',
      desc: 'Hire house cleaners, gardeners, delivery helpers, agricultural & daily assistance'
    }
  ];

  const toggleCategory = (catId) => {
    if (selectedCategories.includes(catId)) {
      setSelectedCategories(selectedCategories.filter(id => id !== catId));
    } else {
      setSelectedCategories([...selectedCategories, catId]);
    }
  };

  // Handler for Common Registration Form Submit
  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    if (!name.trim()) return setErrorMsg('Full Name is required.');
    if (!phone.trim() && !email.trim()) return setErrorMsg('Please enter either Mobile Number or Email.');

    setSubmitting(true);
    try {
      await registerUser({
        name,
        phone,
        email,
        password,
        area: location,
        intent,
        categories: selectedCategories
      });
      setView(email.trim() ? 'otp' : 'profile-setup');
    } catch (err) {
      setErrorMsg(err.message || 'Registration failed.');
    } finally {
      setSubmitting(false);
    }
  };

  // Handler for OTP Verification
  const handleOtpVerify = async (e) => {
    e.preventDefault();
    if (!otpCode || otpCode.trim().length !== 6) {
      return setErrorMsg('Please enter the 6-digit OTP code sent to your email.');
    }
    setErrorMsg('');
    setSubmitting(true);

    try {
      const targetEmail = email.trim() || phone.trim();
      const res = await fetch(`${API_BASE}/auth/verify-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: targetEmail, identifier: targetEmail, otp: otpCode.trim() })
      });
      const data = await res.json();
      if (res.ok) {
        setView('profile-setup');
      } else {
        setErrorMsg(data.error || 'Invalid OTP code. Please check your email inbox and try again.');
      }
    } catch (err) {
      console.error(err);
      setErrorMsg('Server error while verifying OTP.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleResendOtp = async () => {
    if (resendCooldown > 0) return;
    setErrorMsg('');
    setSubmitting(true);
    try {
      const targetEmail = email.trim() || phone.trim();
      const res = await fetch(`${API_BASE}/auth/send-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: targetEmail, identifier: targetEmail, name })
      });
      const data = await res.json();
      if (res.ok) {
        setResendCooldown(30);
        alert(`A new 6-digit OTP code has been delivered to ${targetEmail}. Please check your email inbox on your phone.`);
      } else {
        setErrorMsg(data.error || 'Failed to resend OTP code.');
      }
    } catch (err) {
      console.error(err);
      setErrorMsg('Server error while resending OTP.');
    } finally {
      setSubmitting(false);
    }
  };

  // Handler for Simple Login Submit
  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    if (!loginIdentifier.trim()) return setErrorMsg('Please enter Mobile Number or Email.');

    setSubmitting(true);
    try {
      const loggedInUser = await loginUser(loginIdentifier, loginPassword);
      navigate(loggedInUser?.role === 'admin' ? '/admin' : '/');
    } catch (err) {
      setErrorMsg(err.message || 'Login failed.');
    } finally {
      setSubmitting(false);
    }
  };

  // Handler for Profile Setup Save
  const handleSaveProfileSetup = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg('');

    try {
      const formData = new FormData();
      formData.append('headline', headline || (intent === 'employer' ? `${companyName} Employer` : `${name} - Skilled Specialist`));
      formData.append('about', about || `Member on SkillBridge Hubli-Dharwad.`);
      formData.append('area', location);

      if (profilePhotoFile) formData.append('profilePhoto', profilePhotoFile);

      if (intent === 'employer') {
        formData.append('employerType', employerType);
        formData.append('companyName', companyName);
        formData.append('industry', industry);
        formData.append('website', website);
        formData.append('role', 'employer');
        if (companyDocFile) formData.append('companyDoc', companyDocFile);
      } else {
        const isProfessional = selectedCategories.includes('professional');
        if (isProfessional) {
          formData.append('professionalTitle', professionalTitle);
          formData.append('education', education);
          formData.append('experienceYears', Number(experienceYears));
          formData.append('professionalSkills', skillsInput);
          if (resumeFile) formData.append('resume', resumeFile);
        } else {
          formData.append('skills', workCategory);
          formData.append('servicesOffered', servicesOffered);
          formData.append('expectedRate', expectedRate);
          formData.append('experienceYears', Number(experienceYears));
        }
      }

      await updateProfileSetup(formData);
      alert('Profile setup completed successfully!');
      navigate('/');
    } catch (err) {
      console.error(err);
      setErrorMsg(err.message || 'Failed to save profile setup.');
    } finally {
      setSubmitting(false);
    }
  };

  const isProfessionalCategory = selectedCategories.includes('professional');

  return (
    <div className="min-h-[100vh] flex items-center justify-center p-4 py-8 bg-gradient-to-br from-slate-50 via-blue-50/50 to-sky-50">
      <div className="max-w-5xl w-full grid md:grid-cols-2 bg-white rounded-3xl border border-slate-200 shadow-2xl overflow-hidden transition-all">

        {/* LEFT: Branding / Marketing Panel (desktop only) */}
        <div className="hidden md:flex flex-col justify-between bg-gradient-to-br from-[#1E3A8A] via-[#1D4ED8] to-[#0EA5E9] p-10 text-white relative overflow-hidden">
          {/* Decorative background shapes */}
          <div className="absolute -top-24 -right-24 w-72 h-72 rounded-full bg-white/10 blur-3xl" />
          <div className="absolute -bottom-32 -left-16 w-72 h-72 rounded-full bg-sky-300/20 blur-3xl" />

          <div className="relative z-10 space-y-8">
            <div className="flex items-center gap-2.5">
              <div className="w-11 h-11 rounded-2xl bg-white/15 backdrop-blur-md flex items-center justify-center font-heading font-extrabold text-lg border border-white/20">
                SB
              </div>
              <div>
                <div className="font-heading font-extrabold text-lg leading-tight">SkillBridge</div>
                <div className="text-[11px] text-blue-100/90 font-medium">Hubli-Dharwad Pilot City</div>
              </div>
            </div>

            <div className="space-y-3 pt-4">
              <h1 className="font-heading font-extrabold text-3xl leading-tight">
                Bridge your skills to real opportunities.
              </h1>
              <p className="text-sm text-blue-100/90 max-w-xs leading-relaxed">
                One trust-driven platform for trade workers and professionals across Hubli-Dharwad.
              </p>
            </div>

            <div className="space-y-4 pt-4">
              {[
                [ShieldCheck, 'Verified Trust Scores', 'Field-verified skill proof employers can rely on.'],
                [Sparkles, 'Smart Matching', 'AI-assisted candidate & job matching engine.'],
                [Phone, 'Direct Connect', 'Call, WhatsApp & real-time chat, instantly.'],
              ].map(([Icon, title, desc]) => (
                <div key={title} className="flex items-start gap-3">
                  <div className="w-9 h-9 rounded-xl bg-white/15 border border-white/20 flex items-center justify-center flex-shrink-0">
                    <Icon className="w-4.5 h-4.5" />
                  </div>
                  <div>
                    <div className="font-heading font-bold text-sm">{title}</div>
                    <div className="text-xs text-blue-100/80">{desc}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="relative z-10 flex items-center gap-8 pt-10 border-t border-white/15 mt-6 text-blue-100/90">
            <div>
              <div className="font-heading font-extrabold text-xl text-white">7+</div>
              <div className="text-[11px]">Demo Personas</div>
            </div>
            <div>
              <div className="font-heading font-extrabold text-xl text-white">100%</div>
              <div className="text-[11px]">Free &amp; Local</div>
            </div>
            <div>
              <div className="font-heading font-extrabold text-xl text-white">2</div>
              <div className="text-[11px]">Work Modes</div>
            </div>
          </div>
        </div>

        {/* RIGHT: Form Panel */}
        <div className="p-6 md:p-10 space-y-6 flex flex-col justify-center">

          {/* Compact mobile-only header */}
          <div className="md:hidden -m-6 mb-0 bg-gradient-to-r from-[#1E3A8A] via-[#1D4ED8] to-[#0EA5E9] p-6 text-white text-center relative overflow-hidden">
            <div className="relative z-10 space-y-1">
              <div className="inline-flex items-center gap-1.5 bg-white/10 backdrop-blur-md px-3 py-1 rounded-full text-xs font-semibold text-sky-100 border border-white/20">
                <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                <span>SkillBridge • Hubli-Dharwad</span>
              </div>
              <h1 className="font-heading font-extrabold text-2xl">SkillBridge</h1>
              <p className="text-xs text-blue-100 font-medium">Bridge your skills with the right opportunities</p>
            </div>
          </div>

          <div className="space-y-6 pt-2 md:pt-0">

          {/* ========================================================================= */}
          {/* VIEW 1: FIRST SCREEN (WELCOME TO SKILLBRIDGE)                             */}
          {/* ========================================================================= */}
          {view === 'welcome' && (
            <div className="space-y-6 text-center py-4">
              <div className="space-y-2">
                <h2 className="font-heading font-extrabold text-2xl text-slate-900">
                  Welcome to SkillBridge
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 max-w-md mx-auto leading-relaxed">
                  Connect your skills with the right opportunities across Hubli-Dharwad.
                </p>
              </div>

              {/* Action Buttons */}
              <div className="space-y-3 pt-4 max-w-sm mx-auto">
                <button
                  onClick={() => setView('intent')}
                  className="w-full bg-[#1D4ED8] hover:bg-blue-800 text-white font-heading font-bold text-sm py-3.5 px-6 rounded-2xl shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2 group"
                >
                  <span>Create Account</span>
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                </button>

                <button
                  onClick={() => setView('login')}
                  className="w-full bg-slate-100 hover:bg-slate-200 text-slate-800 font-heading font-bold text-sm py-3.5 px-6 rounded-2xl border border-slate-200 transition-all"
                >
                  Login
                </button>
              </div>
            </div>
          )}

          {/* ========================================================================= */}
          {/* VIEW 2: INTENT SELECTION (What are you here to do?)                       */}
          {/* ========================================================================= */}
          {view === 'intent' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <button onClick={() => setView('welcome')} className="text-xs font-bold text-slate-400 hover:text-slate-600 flex items-center gap-1">
                  <ArrowLeft className="w-4 h-4" />
                  <span>Back</span>
                </button>
                <span className="text-xs font-bold text-slate-400 font-mono-num">Step 1 of 4</span>
              </div>

              <div className="space-y-1">
                <h2 className="font-heading font-extrabold text-xl text-slate-900">
                  What are you here to do?
                </h2>
                <p className="text-xs text-slate-500">
                  Select your primary goal on SkillBridge.
                </p>
              </div>

              {/* Two Option Cards */}
              <div className="grid grid-cols-1 gap-4 pt-2">
                
                {/* Find Work Card */}
                <div
                  onClick={() => {
                    setIntent('seeker');
                    setSelectedCategories([]);
                    setView('category');
                  }}
                  className={`p-5 rounded-2xl border-2 cursor-pointer transition-all flex items-start gap-4 hover:shadow-md ${
                    intent === 'seeker' ? 'border-[#1D4ED8] bg-blue-50/40' : 'border-slate-200 hover:border-blue-200'
                  }`}
                >
                  <div className="w-12 h-12 rounded-2xl bg-blue-100 text-[#1D4ED8] flex items-center justify-center flex-shrink-0 text-xl font-bold">
                    👤
                  </div>
                  <div className="space-y-1">
                    <h3 className="font-heading font-bold text-base text-slate-900 flex items-center gap-2">
                      <span>Find Work</span>
                      <span className="bg-blue-100 text-[#1D4ED8] text-[10px] font-extrabold px-2 py-0.5 rounded-full">Seeker</span>
                    </h3>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      Find jobs, gigs, local work, daily work, and career opportunities near you.
                    </p>
                  </div>
                </div>

                {/* Hire / Post Work Card */}
                <div
                  onClick={() => {
                    setIntent('employer');
                    setSelectedCategories([]);
                    setView('category');
                  }}
                  className={`p-5 rounded-2xl border-2 cursor-pointer transition-all flex items-start gap-4 hover:shadow-md ${
                    intent === 'employer' ? 'border-[#1D4ED8] bg-blue-50/40' : 'border-slate-200 hover:border-blue-200'
                  }`}
                >
                  <div className="w-12 h-12 rounded-2xl bg-indigo-100 text-[#1E3A8A] flex items-center justify-center flex-shrink-0 text-xl font-bold">
                    🏢
                  </div>
                  <div className="space-y-1">
                    <h3 className="font-heading font-bold text-base text-slate-900 flex items-center gap-2">
                      <span>Hire / Post Work</span>
                      <span className="bg-indigo-100 text-[#1E3A8A] text-[10px] font-extrabold px-2 py-0.5 rounded-full">Employer</span>
                    </h3>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      Find employees, skilled trade workers, or people for your home or business work.
                    </p>
                  </div>
                </div>

              </div>
            </div>
          )}

          {/* ========================================================================= */}
          {/* VIEW 3: CATEGORY SELECTION (Multi-select)                                 */}
          {/* ========================================================================= */}
          {view === 'category' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <button onClick={() => setView('intent')} className="text-xs font-bold text-slate-400 hover:text-slate-600 flex items-center gap-1">
                  <ArrowLeft className="w-4 h-4" />
                  <span>Back</span>
                </button>
                <span className="text-xs font-bold text-slate-400 font-mono-num">Step 2 of 4</span>
              </div>

              <div className="space-y-1">
                <h2 className="font-heading font-extrabold text-xl text-slate-900">
                  {intent === 'seeker'
                    ? "Tell us what kind of work you are looking for"
                    : "What type of people are you looking for?"}
                </h2>
                <p className="text-xs text-slate-500">
                  Select all options that apply (Multiple selection enabled).
                </p>
              </div>

              {/* Multi-Select Cards List */}
              <div className="space-y-3 max-h-[340px] overflow-y-auto pr-1">
                {(intent === 'seeker' ? seekerCategories : employerCategories).map(cat => {
                  const isSelected = selectedCategories.includes(cat.id);
                  const IconComp = cat.icon;
                  return (
                    <div
                      key={cat.id}
                      onClick={() => toggleCategory(cat.id)}
                      className={`p-4 rounded-2xl border-2 cursor-pointer transition-all flex items-start justify-between gap-3 ${
                        isSelected ? 'border-[#1D4ED8] bg-blue-50/50 shadow-xs' : 'border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <div className={`p-2.5 rounded-xl ${isSelected ? 'bg-[#1D4ED8] text-white' : 'bg-slate-100 text-slate-600'}`}>
                          <IconComp className="w-5 h-5" />
                        </div>
                        <div className="space-y-0.5">
                          <h4 className="font-heading font-bold text-sm text-slate-900">{cat.title}</h4>
                          <p className="text-xs text-slate-500 leading-snug">{cat.desc}</p>
                        </div>
                      </div>

                      {/* Checkbox indicator */}
                      <div className={`w-6 h-6 rounded-lg border-2 flex items-center justify-center flex-shrink-0 mt-0.5 ${
                        isSelected ? 'bg-[#1D4ED8] border-[#1D4ED8] text-white' : 'border-slate-300 bg-white'
                      }`}>
                        {isSelected && <Check className="w-4 h-4 stroke-[3]" />}
                      </div>
                    </div>
                  );
                })}
              </div>

              <button
                onClick={() => setView('register')}
                disabled={selectedCategories.length === 0}
                className={`w-full font-heading font-bold text-sm py-3.5 rounded-2xl shadow-md transition-all flex items-center justify-center gap-2 ${
                  selectedCategories.length > 0
                    ? 'bg-[#1D4ED8] hover:bg-blue-800 text-white'
                    : 'bg-slate-200 text-slate-400 cursor-not-allowed'
                }`}
              >
                <span>Continue to Registration</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* ========================================================================= */}
          {/* VIEW 4: COMMON REGISTRATION FORM (Lightweight & Fast)                    */}
          {/* ========================================================================= */}
          {view === 'register' && (
            <div className="space-y-5">
              <div className="flex items-center justify-between">
                <button onClick={() => setView('category')} className="text-xs font-bold text-slate-400 hover:text-slate-600 flex items-center gap-1">
                  <ArrowLeft className="w-4 h-4" />
                  <span>Back</span>
                </button>
                <span className="text-xs font-bold text-slate-400 font-mono-num">Step 3 of 4</span>
              </div>

              <div className="space-y-1">
                <h2 className="font-heading font-extrabold text-xl text-slate-900">
                  Create your account
                </h2>
                <p className="text-xs text-slate-500">
                  Simple, quick registration. No unnecessary details required.
                </p>
              </div>

              {errorMsg && (
                <div className="bg-red-50 border border-red-200 text-red-700 p-3 rounded-xl text-xs font-medium flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 flex-shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              )}

              <form onSubmit={handleRegisterSubmit} className="space-y-3.5 text-xs">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Full Name *</label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Ramesh Patil"
                    className="w-full p-3 border border-slate-200 rounded-xl text-sm font-medium focus:ring-2 focus:ring-[#1D4ED8] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">Mobile Number *</label>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="e.g. 9876543210"
                    className="w-full p-3 border border-slate-200 rounded-xl text-sm font-mono-num font-medium focus:ring-2 focus:ring-[#1D4ED8] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">
                    Email <span className="text-slate-400 font-normal">(Optional for informal workers)</span>
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="e.g. ramesh@example.com"
                    className="w-full p-3 border border-slate-200 rounded-xl text-sm font-medium focus:ring-2 focus:ring-[#1D4ED8] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">Password *</label>
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Create a password"
                    className="w-full p-3 border border-slate-200 rounded-xl text-sm font-medium focus:ring-2 focus:ring-[#1D4ED8] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">Location 📍</label>
                  <select
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    className="w-full p-3 border border-slate-200 rounded-xl text-xs font-medium focus:ring-2 focus:ring-[#1D4ED8]"
                  >
                    <option value="Vidyanagar, Hubli">Vidyanagar, Hubli</option>
                    <option value="Gokul Road, Hubli">Gokul Road, Hubli</option>
                    <option value="Old Hubli">Old Hubli</option>
                    <option value="Keshwapur, Hubli">Keshwapur, Hubli</option>
                    <option value="Dharwad City">Dharwad City</option>
                  </select>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full bg-[#1D4ED8] hover:bg-blue-800 text-white font-heading font-bold text-sm py-3.5 rounded-2xl shadow-md transition-all pt-3"
                >
                  {submitting ? 'Creating Account...' : 'Create Account & Send OTP'}
                </button>
              </form>
            </div>
          )}

          {/* ========================================================================= */}
          {/* VIEW 5: OTP VERIFICATION                                                  */}
          {/* ========================================================================= */}
          {view === 'otp' && (
            <div className="space-y-6">
              <div className="space-y-1">
                <h2 className="font-heading font-extrabold text-xl text-slate-900">
                  Verify Your Email Address
                </h2>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Enter the 6-digit OTP code sent to <strong className="text-[#1D4ED8]">{email || phone}</strong>.
                </p>
              </div>

              {errorMsg && (
                <div className="bg-red-50 border border-red-200 text-red-700 p-3 rounded-xl text-xs font-medium flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              )}

              <form onSubmit={handleOtpVerify} className="space-y-4">
                <div>
                  <label className="font-bold text-slate-700 block mb-1 text-xs">Enter 6-Digit OTP Code</label>
                  <input
                    type="text"
                    maxLength={6}
                    required
                    value={otpCode}
                    onChange={(e) => setOtpCode(e.target.value)}
                    placeholder="• • • • • •"
                    className="w-full text-center tracking-[0.5em] font-mono-num font-extrabold text-2xl p-3 border border-slate-200 rounded-xl focus:ring-2 focus:ring-[#1D4ED8] focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting || otpCode.trim().length !== 6}
                  className={`w-full font-heading font-bold text-sm py-3.5 rounded-2xl shadow-md transition-all ${
                    otpCode.trim().length === 6
                      ? 'bg-[#1D4ED8] hover:bg-blue-800 text-white'
                      : 'bg-slate-200 text-slate-400 cursor-not-allowed'
                  }`}
                >
                  {submitting ? 'Verifying Code...' : 'Verify & Setup Profile →'}
                </button>
              </form>

              <div className="pt-2 text-center border-t border-slate-100">
                <button
                  type="button"
                  onClick={handleResendOtp}
                  disabled={resendCooldown > 0 || submitting}
                  className="text-xs font-bold text-[#1D4ED8] hover:underline disabled:text-slate-400 disabled:no-underline"
                >
                  {resendCooldown > 0 ? `Resend OTP in ${resendCooldown}s` : 'Didn\'t receive code? Resend OTP'}
                </button>
              </div>
            </div>
          )}

          {/* ========================================================================= */}
          {/* VIEW 6: INTELLIGENT POST-REGISTRATION PROFILE SETUP                       */}
          {/* ========================================================================= */}
          {view === 'profile-setup' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[#1D4ED8] bg-blue-50 px-2.5 py-1 rounded-full border border-blue-200 font-heading">
                  {intent === 'employer' ? 'Employer Setup' : (isProfessionalCategory ? 'Professional Profile' : 'Skilled Work Profile')}
                </span>
                <span className="text-xs font-bold text-slate-400 font-mono-num">Step 4 of 4</span>
              </div>

              <div className="space-y-1">
                <h2 className="font-heading font-extrabold text-xl text-slate-900">
                  {intent === 'employer'
                    ? "Create your employer profile"
                    : (isProfessionalCategory ? "Complete your professional profile" : "Show us your work")}
                </h2>
                <p className="text-xs text-slate-500">
                  {intent === 'employer'
                    ? "Tell job seekers about your company or hiring needs."
                    : (isProfessionalCategory ? "Add technical details & resume for corporate jobs." : "Upload photo/video proof. No resume required!")}
                </p>
              </div>

              {errorMsg && (
                <div className="bg-red-50 border border-red-200 text-red-700 p-3 rounded-xl text-xs font-medium">
                  {errorMsg}
                </div>
              )}

              <form onSubmit={handleSaveProfileSetup} className="space-y-4 text-xs">
                
                {/* Common Profile Photo Upload */}
                <div className="bg-slate-50 p-3.5 rounded-2xl border border-slate-200 flex items-center gap-3">
                  <div className="w-12 h-12 rounded-full bg-slate-200 border border-slate-300 flex items-center justify-center text-slate-400 font-bold overflow-hidden flex-shrink-0">
                    {profilePhotoFile ? (
                      <img src={URL.createObjectURL(profilePhotoFile)} alt="Avatar" className="w-full h-full object-cover" />
                    ) : (
                      <Camera className="w-5 h-5 text-slate-500" />
                    )}
                  </div>
                  <div>
                    <label className="font-bold text-slate-700 block mb-0.5">Upload Profile Photo / Logo</label>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => setProfilePhotoFile(e.target.files[0])}
                      className="text-[11px] text-slate-600"
                    />
                  </div>
                </div>

                {/* CASE 1: EMPLOYER PROFILE SETUP */}
                {intent === 'employer' && (
                  <div className="space-y-3">
                    <div>
                      <label className="font-bold text-slate-700 block mb-1">Employer Type</label>
                      <div className="grid grid-cols-3 gap-2">
                        {['Individual', 'Business', 'Company'].map(type => (
                          <button
                            key={type}
                            type="button"
                            onClick={() => setEmployerType(type)}
                            className={`py-2 rounded-xl border text-xs font-bold transition-all ${
                              employerType === type ? 'bg-[#1D4ED8] text-white border-[#1D4ED8]' : 'bg-slate-50 text-slate-700 border-slate-200'
                            }`}
                          >
                            {type}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <label className="font-bold text-slate-700 block mb-1">Business / Company Name *</label>
                      <input
                        type="text"
                        required
                        value={companyName}
                        onChange={(e) => setCompanyName(e.target.value)}
                        placeholder="e.g. Hubli Enterprises Ltd."
                        className="w-full p-2.5 border border-slate-200 rounded-xl"
                      />
                    </div>

                    <div>
                      <label className="font-bold text-slate-700 block mb-1">Industry / Category</label>
                      <input
                        type="text"
                        value={industry}
                        onChange={(e) => setIndustry(e.target.value)}
                        placeholder="e.g. Homecare / IT Services / Construction"
                        className="w-full p-2.5 border border-slate-200 rounded-xl"
                      />
                    </div>

                    <div>
                      <label className="font-bold text-slate-700 block mb-1">About Company / Business</label>
                      <textarea
                        value={about}
                        onChange={(e) => setAbout(e.target.value)}
                        placeholder="Briefly describe your company or hiring requirements..."
                        className="w-full h-20 p-2.5 border border-slate-200 rounded-xl"
                      />
                    </div>

                    <div>
                      <label className="font-bold text-slate-700 block mb-1">
                        Upload Verification Document <span className="text-slate-400 font-normal">(GST / License / Udyam)</span>
                      </label>
                      <input
                        type="file"
                        onChange={(e) => setCompanyDocFile(e.target.files[0])}
                        className="w-full p-2 border border-slate-200 rounded-xl text-slate-600"
                      />
                    </div>
                  </div>
                )}

                {/* CASE 2: FORMAL / PROFESSIONAL WORKER */}
                {intent === 'seeker' && isProfessionalCategory && (
                  <div className="space-y-3">
                    <div>
                      <label className="font-bold text-slate-700 block mb-1">Professional Title *</label>
                      <input
                        type="text"
                        required
                        value={professionalTitle}
                        onChange={(e) => setProfessionalTitle(e.target.value)}
                        placeholder="e.g. Senior Software Developer"
                        className="w-full p-2.5 border border-slate-200 rounded-xl font-medium"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="font-bold text-slate-700 block mb-1">Education</label>
                        <input
                          type="text"
                          value={education}
                          onChange={(e) => setEducation(e.target.value)}
                          placeholder="e.g. B.E. / B.Tech / MCA"
                          className="w-full p-2.5 border border-slate-200 rounded-xl"
                        />
                      </div>
                      <div>
                        <label className="font-bold text-slate-700 block mb-1">Experience (Years)</label>
                        <input
                          type="number"
                          value={experienceYears}
                          onChange={(e) => setExperienceYears(e.target.value)}
                          className="w-full p-2.5 border border-slate-200 rounded-xl font-mono-num"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="font-bold text-slate-700 block mb-1">Technical Skills (Comma Separated)</label>
                      <input
                        type="text"
                        value={skillsInput}
                        onChange={(e) => setSkillsInput(e.target.value)}
                        placeholder="React.js, Node.js, Express, MongoDB"
                        className="w-full p-2.5 border border-slate-200 rounded-xl"
                      />
                    </div>

                    <div>
                      <label className="font-bold text-slate-700 block mb-1">Resume (PDF Upload)</label>
                      <input
                        type="file"
                        accept=".pdf,.doc,.docx"
                        onChange={(e) => setResumeFile(e.target.files[0])}
                        className="w-full p-2 border border-slate-200 rounded-xl text-slate-600"
                      />
                    </div>
                  </div>
                )}

                {/* CASE 3: INFORMAL / SKILLED WORKER */}
                {intent === 'seeker' && !isProfessionalCategory && (
                  <div className="space-y-3">
                    <div>
                      <label className="font-bold text-slate-700 block mb-1">Work Category / Trade Skill *</label>
                      <select
                        value={workCategory}
                        onChange={(e) => setWorkCategory(e.target.value)}
                        className="w-full p-2.5 border border-slate-200 rounded-xl font-medium"
                      >
                        <option value="Electrician">Electrician</option>
                        <option value="Auto Mechanic">Auto Mechanic</option>
                        <option value="Tailor">Tailor</option>
                        <option value="Plumber">Plumber</option>
                        <option value="Cook">Cook</option>
                        <option value="Driver">Driver</option>
                        <option value="General Helper">General Helper</option>
                      </select>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="font-bold text-slate-700 block mb-1">Expected Rate</label>
                        <input
                          type="text"
                          value={expectedRate}
                          onChange={(e) => setExpectedRate(e.target.value)}
                          placeholder="e.g. ₹750 / day"
                          className="w-full p-2.5 border border-slate-200 rounded-xl font-mono-num"
                        />
                      </div>
                      <div>
                        <label className="font-bold text-slate-700 block mb-1">Years of Experience</label>
                        <input
                          type="number"
                          value={experienceYears}
                          onChange={(e) => setExperienceYears(e.target.value)}
                          className="w-full p-2.5 border border-slate-200 rounded-xl font-mono-num"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="font-bold text-slate-700 block mb-1">Services Offered</label>
                      <input
                        type="text"
                        value={servicesOffered}
                        onChange={(e) => setServicesOffered(e.target.value)}
                        placeholder="House wiring, inverter installation, repairs..."
                        className="w-full p-2.5 border border-slate-200 rounded-xl"
                      />
                    </div>

                    {/* Resume Optional Highlight */}
                    <div className="bg-sky-50 border border-sky-200 p-3 rounded-xl text-sky-900 flex items-center justify-between">
                      <span className="font-bold">📄 Resume Upload:</span>
                      <span className="bg-sky-200 text-sky-900 text-[10px] font-extrabold px-2 py-0.5 rounded">OPTIONAL - No resume required for trade skills</span>
                    </div>

                    <div>
                      <label className="font-bold text-slate-700 block mb-1">📸 Work Proof Photo (Tools / Job workplace)</label>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => setWorkPhotoFile(e.target.files[0])}
                        className="w-full p-2 border border-slate-200 rounded-xl text-slate-600"
                      />
                    </div>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full bg-[#1D4ED8] hover:bg-blue-800 text-white font-heading font-bold text-sm py-3.5 rounded-2xl shadow-md transition-all pt-4"
                >
                  {submitting ? 'Saving Profile...' : 'Complete Profile & Start Using SkillBridge'}
                </button>
              </form>
            </div>
          )}

          {/* ========================================================================= */}
          {/* VIEW 7: EXTREMELY SIMPLE LOGIN SCREEN (Welcome back 👋)                    */}
          {/* ========================================================================= */}
          {view === 'login' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <button onClick={() => setView('welcome')} className="text-xs font-bold text-slate-400 hover:text-slate-600 flex items-center gap-1">
                  <ArrowLeft className="w-4 h-4" />
                  <span>Back</span>
                </button>
                <span className="text-xs font-bold text-[#1D4ED8]">Sign In</span>
              </div>

              <div className="space-y-1">
                <h2 className="font-heading font-extrabold text-2xl text-slate-900 flex items-center gap-2">
                  <span>Welcome back</span>
                  <span>👋</span>
                </h2>
                <p className="text-xs text-slate-500">
                  Enter your credentials to access your SkillBridge account.
                </p>
              </div>

              {errorMsg && (
                <div className="bg-red-50 border border-red-200 text-red-700 p-3 rounded-xl text-xs font-medium flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 flex-shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              )}

              <form onSubmit={handleLoginSubmit} className="space-y-4 text-xs">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Mobile / Email *</label>
                  <input
                    type="text"
                    required
                    value={loginIdentifier}
                    onChange={(e) => setLoginIdentifier(e.target.value)}
                    placeholder="Enter mobile number or email"
                    className="w-full p-3 border border-slate-200 rounded-xl text-sm font-medium focus:ring-2 focus:ring-[#1D4ED8] focus:outline-none"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="font-bold text-slate-700">Password *</label>
                    <a href="#" onClick={(e) => { e.preventDefault(); setErrorMsg('For email verification, use the OTP sent to your registered email.'); }} className="text-[11px] text-[#1D4ED8] hover:underline font-semibold">
                      Forgot Password?
                    </a>
                  </div>
                  <input
                    type="password"
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="Enter password (or leave blank for demo)"
                    className="w-full p-3 border border-slate-200 rounded-xl text-sm font-medium focus:ring-2 focus:ring-[#1D4ED8] focus:outline-none"
                  />
                </div>

                <div className="flex items-center justify-between pt-1">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="w-4 h-4 text-[#1D4ED8] rounded"
                    />
                    <span className="font-medium text-slate-700">Remember me</span>
                  </label>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full bg-[#1D4ED8] hover:bg-blue-800 text-white font-heading font-bold text-sm py-3.5 rounded-2xl shadow-md transition-all"
                >
                  {submitting ? 'Signing in...' : 'Login'}
                </button>
              </form>

              {/* Alternative Actions */}
              <div className="space-y-3 pt-2">
                <button
                  onClick={() => alert("Google Single Sign-On Demo Triggered!")}
                  className="w-full bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 font-heading font-bold text-xs py-2.5 rounded-xl transition-all flex items-center justify-center gap-2"
                >
                  <span className="font-extrabold text-blue-600">G</span>
                  <span>Continue with Google</span>
                </button>

                <div className="text-center pt-2 text-xs text-slate-500">
                  <span>New to SkillBridge? </span>
                  <button onClick={() => setView('welcome')} className="text-[#1D4ED8] font-bold hover:underline">
                    Create Account
                  </button>
                </div>
              </div>

            </div>
          )}

          </div>
        </div>
      </div>
    </div>
  );
};
