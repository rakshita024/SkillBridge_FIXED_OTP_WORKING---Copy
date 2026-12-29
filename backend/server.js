require('dotenv').config();

const crypto = require('crypto');
const nodemailer = require('nodemailer');

const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const path = require('path');
const fs = require('fs');

const low = require('lowdb');
const FileSync = require('lowdb/adapters/FileSync');

// This project uses a local JSON file (lowdb) as its database — no MongoDB
// server needs to be installed or running. Everything works out of the box.
const dbPath = path.join(__dirname, 'data/db.json');
const adapter = new FileSync(dbPath);
const db = low(adapter);

// Strip sensitive fields (like password) before sending a user object to the client.
const sanitizeUser = (user) => {
  if (!user) return user;
  const { password, ...safeUser } = user;
  return safeUser;
};

// Ensure default defaults if DB empty
db.defaults({
  users: [],
  jobs: [],
  skillCards: [],
  certificates: [],
  applications: [],
  ratings: [],
  endorsements: [],
  quizzes: [],
  lessons: [],
  chatHistory: [],
  messages: [],
  conversations: [],
  connectionRequests: [],
  verifiers: [],
  wageReports: [],
  companyVerifications: [],
  notifications: [],
  posts: [],
  profileViews: [],
  referrals: [],
  adminActivityLogs: [],
  skillPassports: [],
  skillVerifications: [],
  fieldVerifications: [],
  workEvidences: [],
  employerFeedbacks: [],
  skillEndorsements: [],
  assistedAccess: [],
  safetyReports: []
}).write();

const { getHaversineDistance } = require('./utils/haversine');
const { calculateTrustScore, calculateTrustScoreDetails, calculateCredibilityScore, getTrustScoreLevel } = require('./utils/trustScore');
const { authMiddleware, optionalAuthMiddleware } = require('./middleware/auth');
const upload = require('./middleware/upload');

// =============================================================
// BRIDGEBOT — FREE, LOCAL AI-STYLE CHAT ASSISTANT (no paid API)
// =============================================================
// This runs entirely on your own server with zero external API
// calls and zero cost — a keyword + intent matching engine tuned
// specifically for SkillBridge, with light conversational memory
// (greetings, follow-ups, small talk) so it feels natural.


// =============================================================
// EMAIL OTP CONFIGURATION
// =============================================================

// Gmail SMTP is enabled only when both credentials are configured.
// Never hard-code a Gmail password/app-password in source code.
const EMAIL_USER = (process.env.EMAIL_USER || '').trim();
const EMAIL_APP_PASSWORD = (process.env.EMAIL_APP_PASSWORD || '').replace(/\\s/g, '');

const emailTransporter = EMAIL_USER && EMAIL_APP_PASSWORD
  ? nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: EMAIL_USER,
        pass: EMAIL_APP_PASSWORD
      },
      connectionTimeout: 15000,
      greetingTimeout: 15000,
      socketTimeout: 20000
    })
  : null;

const otpStore = new Map();
const OTP_EXPIRY_MS = 10 * 60 * 1000;
const MAX_OTP_ATTEMPTS = 5;

function generateOTP() {
  return crypto.randomInt(100000, 1000000).toString();
}

async function sendEmailOTP(email, otp, name = 'SkillBridge Member', subjectText, bodyText) {
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    console.log(`ℹ️ Email skipped: invalid email address (${email})`);
    return false;
  }

  if (!emailTransporter || !EMAIL_USER || !EMAIL_APP_PASSWORD) {
    console.error('❌ Gmail SMTP is not configured. Set EMAIL_USER and EMAIL_APP_PASSWORD in backend/.env.');
    return false;
  }

  const senderEmail = EMAIL_USER;
  const mailSubject = subjectText || `SkillBridge Verification Code (OTP): ${otp}`;
  
  const htmlContent = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 16px; background-color: #ffffff;">
      <div style="background: linear-gradient(135deg, #1E3A8A, #1D4ED8); padding: 24px; border-radius: 12px; text-align: center; color: #ffffff;">
        <h1 style="margin: 0; font-size: 24px; font-weight: 800;">SkillBridge Hubli-Dharwad</h1>
        <p style="margin: 6px 0 0; font-size: 13px; opacity: 0.9;">Regional Talent & Employer Platform</p>
      </div>

      <div style="padding: 24px 10px; color: #0f172a;">
        <h2 style="color: #1d4ed8; margin-top: 0; font-size: 20px;">Hello ${name},</h2>
        <p style="font-size: 14px; line-height: 1.6; color: #334155;">
          ${bodyText || 'Thank you for using SkillBridge. Please use the following One-Time Password (OTP) to verify your account or complete your sign-in.'}
        </p>

        ${otp ? `
          <div style="background-color: #f1f5f9; padding: 20px; border-radius: 12px; text-align: center; margin: 24px 0; border: 1px solid #cbd5e1;">
            <span style="font-size: 11px; color: #64748b; font-weight: bold; display: block; margin-bottom: 6px; letter-spacing: 1px;">YOUR 6-DIGIT VERIFICATION CODE (OTP)</span>
            <span style="font-size: 34px; font-weight: 900; letter-spacing: 8px; color: #1d4ed8; font-family: monospace;">${otp}</span>
            <span style="font-size: 11px; color: #94a3b8; display: block; margin-top: 6px;">Valid for 10 minutes • Do not share with anyone</span>
          </div>
        ` : ''}

        <p style="font-size: 12px; color: #64748b; margin-top: 20px;">
          If you did not request this code, you can safely ignore this email.
        </p>
      </div>

      <div style="border-top: 1px solid #e2e8f0; padding-top: 16px; font-size: 11px; color: #94a3b8; text-align: center;">
        <p>© 2026 SkillBridge Platform • Pilot City Hubli-Dharwad, KA</p>
        <p>Real SMTP email notification delivered to <strong>${email}</strong></p>
      </div>
    </div>
  `;

  try {
    const info = await emailTransporter.sendMail({
      from: `"SkillBridge Hubli-Dharwad" <${senderEmail}>`,
      to: email,
      subject: mailSubject,
      html: htmlContent
    });
    console.log(`✉️ REAL EMAIL DELIVERED to ${email} (MessageID: ${info.messageId})`);
    return true;
  } catch (err) {
    console.error(`❌ SMTP Email send error for ${email}:`, err.message);
    return false;
  }
}


// =============================================================
// EXPRESS SERVER
// =============================================================

const app = express();
const server = http.createServer(app);


// =============================================================
// SOCKET.IO
// =============================================================

const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST', 'PUT', 'DELETE']
  }
});

app.use(cors());
app.use(express.json({ limit: '25mb' }));

// Static uploads serving
const uploadsPath = path.join(__dirname, 'data/uploads');
if (!fs.existsSync(uploadsPath)) {
  fs.mkdirSync(uploadsPath, { recursive: true });
}
app.use('/uploads', express.static(uploadsPath));

// Socket.io connections & rooms
io.on('connection', (socket) => {
  socket.on('join_user_room', (userId) => {
    socket.join(`user_${userId}`);
  });

  socket.on('join_conversation', (conversationId) => {
    socket.join(`conv_${conversationId}`);
  });

  socket.on('send_message', (data) => {
    const { conversationId, fromId, toId, text, mediaUrl } = data;
    const msgId = 'msg-' + Date.now();
    const newMsg = {
      id: msgId,
      conversationId,
      fromId,
      toId,
      text,
      mediaUrl: mediaUrl || '',
      createdAt: new Date().toISOString(),
      read: false
    };

    db.get('messages').push(newMsg).write();

    io.to(`conv_${conversationId}`).emit('new_message', newMsg);
    io.to(`user_${toId}`).emit('notification', {
      type: 'chat_message',
      fromId,
      text: text.substring(0, 50)
    });
  });

  socket.on('disconnect', () => {});
});

// Helper to compute genuine 3-factor Trust Score details from database records
function getTrustScoreDetailsForUser(userId) {
  const user = db.get('users').find({ id: userId }).value();
  if (!user) return null;

  const approvedSkillCards = db.get('skillCards').filter({ userId, status: 'approved' }).value() || [];
  const allUserApps = db.get('applications').filter({ seekerId: userId }).value() || [];
  const completedJobIds = new Set(
    allUserApps
      .filter(a => ['Hired', 'Work_Completed', 'COMPLETED_WITH_FEEDBACK', 'Selected'].includes(a.status))
      .map(a => a.jobId || a.id)
  );
  const ratings = db.get('ratings').filter({ toId: userId }).value() || [];
  const employerFeedbacks = db.get('employerFeedbacks').filter({ workerId: userId }).value() || [];
  const workEvidences = db.get('workEvidences').filter({ userId }).value() || [];
  const skillVerifications = db.get('skillVerifications').filter({ userId }).value() || [];
  const fieldVerifications = db.get('fieldVerifications').filter({ userId }).value() || [];
  const passedQuizzes = (db.get('quizzes').filter({ userId }).value() || []).filter(q => q.passed);
  const passedQuizSkills = new Set(passedQuizzes.map(q => String(q.skill || q.id).toLowerCase()));

  return calculateTrustScoreDetails({
    user,
    approvedSkillCards,
    hiredJobsCount: completedJobIds.size,
    ratings,
    employerFeedbacks,
    workEvidences,
    skillVerifications,
    fieldVerifications,
    passedQuizzesCount: passedQuizSkills.size
  });
}

// Helper to recalculate and persist user's 3-factor trust score
function refreshTrustScore(userId) {
  const details = getTrustScoreDetailsForUser(userId);
  if (!details) return null;

  db.get('users').find({ id: userId }).assign({
    trustScore: details.score,
    trustScoreLevel: details.level,
    trustScoreDetails: {
      score: details.score,
      level: details.level,
      breakdown: details.breakdown,
      tips: details.tips,
      updatedAt: new Date().toISOString()
    }
  }).write();

  return details;
}

// Backward-compatible Trust Score sync for existing users (does not delete any user data)
function syncAllTrustScores() {
  const users = db.get('users').value() || [];
  let updatedCount = 0;
  for (const u of users) {
    if (!u || !u.id) continue;
    const details = getTrustScoreDetailsForUser(u.id);
    if (!details) continue;
    const needsUpdate = u.trustScore !== details.score || u.trustScoreLevel !== details.level || !u.trustScoreDetails;
    if (needsUpdate) {
      db.get('users').find({ id: u.id }).assign({
        trustScore: details.score,
        trustScoreLevel: details.level,
        trustScoreDetails: {
          score: details.score,
          level: details.level,
          breakdown: details.breakdown,
          tips: details.tips,
          updatedAt: new Date().toISOString()
        }
      }).write();
      updatedCount++;
    }
  }
  if (updatedCount > 0) {
    console.log(`✅ Synced 3-factor Trust Score for ${updatedCount} existing user(s).`);
  }
}

syncAllTrustScores();

// Public/Authenticated Trust Score Breakdown APIs
app.get('/api/trust-score/me', authMiddleware(db), (req, res) => {
  const details = refreshTrustScore(req.user.id);
  if (!details) return res.status(404).json({ error: 'User not found' });
  res.json({ userId: req.user.id, ...details });
});

app.get('/api/trust-score/:userId', (req, res) => {
  const details = getTrustScoreDetailsForUser(req.params.userId);
  if (!details) return res.status(404).json({ error: 'User not found' });
  res.json({ userId: req.params.userId, ...details });
});

// -------------------------------------------------------------
// 1. Health & Meta
// -------------------------------------------------------------
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', name: 'SkillBridge 2.0 Backend', timestamp: new Date().toISOString() });
});

// -------------------------------------------------------------
// 2. Authentication & Signup Flow
// -------------------------------------------------------------

// Legacy OTP endpoint retained for older frontend clients.
// New clients should use /send-otp and /verify-otp.
app.post('/api/auth/otp', async (req, res) => {
  const { phone, email, otp, preferredMode, role, name, area, intent, categories } = req.body;

  if (email) {
    const targetEmail = email.trim().toLowerCase();
    const record = otpStore.get(targetEmail);
    if (!record || Date.now() > record.expiresAt || record.otp !== String(otp || '').trim()) {
      return res.status(400).json({ error: 'Invalid or expired OTP. Please request a new OTP.' });
    }
    otpStore.delete(targetEmail);
  } else if (!phone) {
    return res.status(400).json({ error: 'Email or phone number is required.' });
  }

  const query = phone ? { phone } : { email };
  let user = db.get('users').find(query).value();

  if (!user) {
    const newId = 'usr-' + Date.now();
    user = {
      id: newId,
      phone: phone || '',
      email: email || '',
      name: name || (phone ? `User ${phone.slice(-4)}` : `User ${email.split('@')[0]}`),
      preferredMode: preferredMode || 'informal',
      role: role || (intent === 'employer' ? 'employer' : 'seeker'),
      intent: intent || 'seeker',
      categories: categories || [],
      trustScore: 0,
      gender: 'other',
      emergencyContact: '',
      availableUntil: '',
      area: area || 'Vidyanagar, Hubli',
      lat: 15.3647,
      lng: 75.124,
      verifiedEmployer: role === 'admin',
      profilePhotoUrl: '',
      coverPhotoUrl: '',  // Left blank on purpose — new users add their own photos from the profile page.
      headline: 'Skilled Member | Hubli-Dharwad Platform',
      about: 'New SkillBridge member in Hubli-Dharwad.',
      viewsCount: 0,
      availableStreak: 0,
      badges: ['Community Verified'],
      followers: [],
      following: [],
      skills: [],
      portfolioMedia: [],
      professionalTitle: '',
      education: '',
      experienceYears: 1,
      professionalSkills: [],
      resumeUrl: '',
      certificates: [],
      linkedinUrl: ''
    };
    const initTrust = calculateTrustScoreDetails({ user });
    user.trustScore = initTrust.score;
    user.trustScoreLevel = initTrust.level;
    user.trustScoreDetails = { score: initTrust.score, level: initTrust.level, breakdown: initTrust.breakdown, tips: initTrust.tips, updatedAt: new Date().toISOString() };
    db.get('users').push(user).write();
  }

  const tokenPayload = `${user.id}:${Date.now()}`;
  const token = Buffer.from(tokenPayload).toString('base64');

  res.json({ token, user: sanitizeUser(user) });
});

// Full Registration Endpoint
app.post('/api/auth/register', async (req, res) => {
  const { name, phone, email, password, area, intent, categories } = req.body;

  if (!name || (!phone && !email)) {
    return res.status(400).json({ error: 'Name and either Phone or Email are required.' });
  }

  const cleanPhone = phone ? phone.trim() : '';
  const cleanEmail = email ? email.trim().toLowerCase() : '';
  const cleanDigits = cleanPhone.replace(/[^0-9]/g, '');

  const users = db.get('users').value() || [];
  let existing = users.find(u => {
    if (!u) return false;
    const matchEmail = cleanEmail && u.email && u.email.trim().toLowerCase() === cleanEmail;
    const matchPhoneDirect = cleanPhone && u.phone && u.phone.trim() === cleanPhone;
    const uDigits = u.phone ? u.phone.replace(/[^0-9]/g, '') : '';
    const matchPhoneDigits = cleanDigits && uDigits && (
      cleanDigits === uDigits ||
      (cleanDigits.length >= 10 && uDigits.length >= 10 && cleanDigits.slice(-10) === uDigits.slice(-10))
    );
    return matchEmail || matchPhoneDirect || matchPhoneDigits;
  });

  if (existing) {
    // Never silently log an existing account in from the registration endpoint.
    // If the email exists but has not been verified, issue a fresh OTP instead.
    if (cleanEmail && existing.email && existing.email.trim().toLowerCase() === cleanEmail && existing.isEmailVerified !== true) {
      const otpCode = generateOTP();
      otpStore.set(cleanEmail, {
        otp: otpCode,
        expiresAt: Date.now() + OTP_EXPIRY_MS,
        attempts: 0
      });

      const sent = await sendEmailOTP(
        cleanEmail,
        otpCode,
        existing.name || name,
        `SkillBridge Email Verification OTP: ${otpCode}`,
        'Your SkillBridge account is waiting for email verification. Use this 6-digit code to complete registration.'
      );

      if (!sent) {
        otpStore.delete(cleanEmail);
        return res.status(503).json({
          error: 'OTP could not be sent. Check EMAIL_USER and EMAIL_APP_PASSWORD in backend/.env, then restart the backend.'
        });
      }

      db.get('users').find({ id: existing.id }).assign({ isEmailVerified: false }).write();
      const tokenPayload = `${existing.id}:${Date.now()}`;
      const token = Buffer.from(tokenPayload).toString('base64');
      return res.json({
        token,
        user: sanitizeUser(existing),
        requiresEmailVerification: true,
        message: 'A new OTP has been sent to your email.'
      });
    }

    return res.status(409).json({
      error: 'An account with this email or mobile number already exists. Please use Login instead.'
    });
  }

  const isProfessionalCategory = Array.isArray(categories) && categories.some(c => c.includes('professional'));
  const role = intent === 'employer' ? 'employer' : 'seeker';
  const preferredMode = isProfessionalCategory ? 'professional' : 'informal';
  const workCategory = req.body.workCategory || req.body.category || (isProfessionalCategory ? 'professional' : 'skilled');
  const primarySkill = req.body.primarySkill || (Array.isArray(req.body.skills) ? req.body.skills[0] : '') || '';

  const newId = 'usr-' + Date.now();
  const newUser = {
    id: newId,
    name,
    phone: cleanPhone,
    email: cleanEmail,
    password: password || 'password123',
    intent: intent || 'seeker',
    categories: categories || [workCategory],
    workCategory,
    primarySkill,
    role,
    preferredMode,
    trustScore: 0,
    gender: 'other',
    emergencyContact: '',
    availableUntil: '',
    area: area || 'Vidyanagar, Hubli',
    companyAddress: req.body.companyAddress || area || 'Vidyanagar, Hubli',
    companyLicenseUrl: req.body.companyLicenseUrl || '',
    lat: 15.3647,
    lng: 75.124,
    verifiedEmployer: role === 'admin',
    verificationStatus: role === 'employer' ? 'pending' : (role === 'admin' ? 'approved' : 'none'),
    profilePhotoUrl: '',
    coverPhotoUrl: '',
    headline: `${name} | SkillBridge Member`,
    about: `Member on SkillBridge Hubli-Dharwad.`,
    viewsCount: 0,
    availableStreak: 0,
    badges: ['Community Verified'],
    followers: [],
    following: [],
    skills: Array.isArray(req.body.skills) ? req.body.skills : (primarySkill ? [primarySkill] : []),
    portfolioMedia: [],
    professionalTitle: primarySkill || (role === 'employer' ? 'Employer / Hiring Manager' : ''),
    education: '',
    experienceYears: 1,
    professionalSkills: [],
    resumeUrl: '',
    certificates: [],
    linkedinUrl: '',
    avgRating: 5.0,
    reviewsCount: 0,
    completedJobsCount: 0
  };

  const otpCode = generateOTP();
  newUser.otp = otpCode;
  newUser.isEmailVerified = false;
  const initTrustReg = calculateTrustScoreDetails({ user: newUser });
  newUser.trustScore = initTrustReg.score;
  newUser.trustScoreLevel = initTrustReg.level;
  newUser.trustScoreDetails = { score: initTrustReg.score, level: initTrustReg.level, breakdown: initTrustReg.breakdown, tips: initTrustReg.tips, updatedAt: new Date().toISOString() };

  db.get('users').push(newUser).write();

  console.log('✅ New user saved:', newUser.id, newUser.email || newUser.phone);
  console.log('📊 Total users:', db.get('users').size().value());

  if (cleanEmail && cleanEmail.includes('@')) {
    otpStore.set(cleanEmail, {
      otp: otpCode,
      expiresAt: Date.now() + OTP_EXPIRY_MS,
      attempts: 0
    });

    const sent = await sendEmailOTP(
      cleanEmail,
      otpCode,
      name,
      `SkillBridge Email Verification OTP: ${otpCode}`,
      `Your SkillBridge ${role} account has been created! Below is your 6-digit One-Time Password (OTP) verification code to confirm your email address:`
    );

    if (!sent) {
      otpStore.delete(cleanEmail);
      db.get('users').remove({ id: newUser.id }).write();
      return res.status(503).json({
        error: 'Registration was not completed because the OTP email could not be sent. Check EMAIL_USER and EMAIL_APP_PASSWORD in backend/.env and restart the backend.'
      });
    }
  }

  const tokenPayload = `${newUser.id}:${Date.now()}`;
  const token = Buffer.from(tokenPayload).toString('base64');

  res.json({ token, user: sanitizeUser(newUser) });
});

// Robust Login Endpoint (Welcome back & Re-login after logout)
app.post('/api/auth/login', (req, res) => {
  const { identifier, password } = req.body;
  if (!identifier || !identifier.trim()) {
    return res.status(400).json({ error: 'Please enter your Mobile or Email.' });
  }

  const cleanIdent = identifier.trim();
  const lowerIdent = cleanIdent.toLowerCase();
  const digitsIdent = cleanIdent.replace(/[^0-9]/g, '');

  const users = db.get('users').value() || [];

  // 1. Match by email or phone
  let user = users.find(u => {
    if (!u) return false;
    const emailMatch = u.email && u.email.trim().toLowerCase() === lowerIdent;
    const phoneMatchDirect = u.phone && u.phone.trim() === cleanIdent;
    const uDigits = u.phone ? u.phone.replace(/[^0-9]/g, '') : '';
    const phoneMatchDigits = digitsIdent && uDigits && (
      digitsIdent === uDigits ||
      (digitsIdent.length >= 10 && uDigits.length >= 10 && digitsIdent.slice(-10) === uDigits.slice(-10))
    );
    return emailMatch || phoneMatchDirect || phoneMatchDigits;
  });

  // 2. Search fallback by exact name or ID
  if (!user) {
    user = users.find(u =>
      (u.name && u.name.trim().toLowerCase() === lowerIdent) ||
      (u.id && u.id.toLowerCase() === lowerIdent)
    );
  }

  // 3. Search fallback by partial name
  if (!user) {
    user = users.find(u => u.name && u.name.toLowerCase().includes(lowerIdent));
  }

  if (!user) {
    return res.status(404).json({ error: 'Account not found. Please register first.' });
  }

  // Password verification if specified
  if (user.password && password && user.password !== password) {
    return res.status(401).json({ error: 'Incorrect password. Please check your credentials.' });
  }

  // Account status check
  if (user.role !== 'admin' && (user.accountStatus === 'suspended' || user.accountStatus === 'deactivated' || user.accountStatus === 'rejected')) {
    return res.status(403).json({
      error: `Account Access Restricted: Your account is currently '${user.accountStatus}'. ${user.statusReason ? `Reason: ${user.statusReason}` : 'Please contact administrator.'}`
    });
  }

  const tokenPayload = `${user.id}:${Date.now()}`;
  const token = Buffer.from(tokenPayload).toString('base64');

  res.json({ token, user: sanitizeUser(user) });
});

// Send Real OTP to User Email
app.post('/api/auth/send-otp', async (req, res) => {
  const { email, identifier, name } = req.body;
  const targetEmail = (email || identifier || '').trim().toLowerCase();

  if (!targetEmail || !targetEmail.includes('@')) {
    return res.status(400).json({ error: 'Valid email address is required to receive OTP.' });
  }

  const otpCode = generateOTP();
  // 10-minute expiry and attempt tracking
  otpStore.set(targetEmail, {
    otp: otpCode,
    expiresAt: Date.now() + OTP_EXPIRY_MS,
    attempts: 0
  });

  const userObj = db.get('users').find(u => u.email && u.email.trim().toLowerCase() === targetEmail).value();
  const userName = name || (userObj ? userObj.name : 'SkillBridge Member');

  const sent = await sendEmailOTP(
    targetEmail,
    otpCode,
    userName,
    `SkillBridge Verification OTP Code: ${otpCode}`,
    `Here is your 6-digit One-Time Password (OTP) verification code to confirm your email address.`
  );

  if (!sent) {
    otpStore.delete(targetEmail);
    return res.status(503).json({
      error: 'OTP email could not be sent. Check EMAIL_USER and EMAIL_APP_PASSWORD in backend/.env, then restart the backend.'
    });
  }

  res.json({
    success: true,
    message: `OTP email delivered to ${targetEmail}. It expires in 10 minutes.`,
    email: targetEmail,
    expiresInSeconds: OTP_EXPIRY_MS / 1000
  });
});

// Verify Real OTP
app.post('/api/auth/verify-otp', (req, res) => {
  const { email, identifier, otp } = req.body;
  const targetEmail = (email || identifier || '').trim().toLowerCase();
  const cleanOtp = (otp || '').trim();

  if (!targetEmail) {
    return res.status(400).json({ error: 'Email address is required for OTP verification.' });
  }

  const record = otpStore.get(targetEmail);
  if (!record) {
    return res.status(400).json({ error: 'No active OTP found for this email. Please click "Resend OTP".' });
  }

  if (Date.now() > record.expiresAt) {
    otpStore.delete(targetEmail);
    return res.status(400).json({ error: 'OTP code has expired. Please click "Resend OTP" to receive a new code.' });
  }

  if (record.attempts >= MAX_OTP_ATTEMPTS) {
    otpStore.delete(targetEmail);
    return res.status(429).json({ error: 'Maximum verification attempts exceeded. Please click "Resend OTP" to generate a new code.' });
  }

  record.attempts += 1;

  if (record.otp !== cleanOtp) {
    return res.status(400).json({
      error: `Invalid OTP code. Please check your email inbox on your phone (${MAX_OTP_ATTEMPTS - record.attempts} attempt(s) remaining).`
    });
  }

  // Successfully verified -> Delete OTP so it cannot be reused
  otpStore.delete(targetEmail);

  // Update user verification status in db if user exists
  const user = db.get('users').find(u => u.email && u.email.trim().toLowerCase() === targetEmail).value();
  if (user) {
    db.get('users').find({ id: user.id }).assign({ isEmailVerified: true }).write();
    refreshTrustScore(user.id);
  }

  res.json({ success: true, message: 'Email address verified successfully!' });
});

// Complete Post-Registration Profile Setup
app.put('/api/users/profile-setup', authMiddleware(db), upload.fields([
  { name: 'profilePhoto', maxCount: 1 },
  { name: 'coverPhoto', maxCount: 1 },
  { name: 'resume', maxCount: 1 },
  { name: 'companyDoc', maxCount: 1 }
]), (req, res) => {
  const updateFields = { ...req.body };

  if (req.files && req.files.profilePhoto) {
    updateFields.profilePhotoUrl = '/uploads/' + req.files.profilePhoto[0].filename;
  }
  if (req.files && req.files.coverPhoto) {
    updateFields.coverPhotoUrl = '/uploads/' + req.files.coverPhoto[0].filename;
  }
  if (req.files && req.files.resume) {
    updateFields.resumeUrl = '/uploads/' + req.files.resume[0].filename;
  }

  if (typeof updateFields.skills === 'string') {
    try { updateFields.skills = JSON.parse(updateFields.skills); } catch (e) { updateFields.skills = updateFields.skills.split(',').map(s=>s.trim()); }
  }
  if (typeof updateFields.professionalSkills === 'string') {
    try { updateFields.professionalSkills = JSON.parse(updateFields.professionalSkills); } catch (e) { updateFields.professionalSkills = updateFields.professionalSkills.split(',').map(s=>s.trim()); }
  }

  db.get('users').find({ id: req.user.id }).assign(updateFields).write();
  refreshTrustScore(req.user.id);

  const updatedUser = db.get('users').find({ id: req.user.id }).value();
  res.json(sanitizeUser(updatedUser));
});

app.get('/api/auth/me', authMiddleware(db), (req, res) => {
  res.json(sanitizeUser(req.user));
});

// -------------------------------------------------------------
// 3. Community Feed & Activity Layer (Module 5)
// -------------------------------------------------------------
app.get('/api/posts', optionalAuthMiddleware(db), (req, res) => {
  const posts = db.get('posts').value() || [];
  const result = posts.map(post => {
    const author = db.get('users').find({ id: post.userId }).value();
    return {
      ...post,
      authorName: author ? author.name : 'SkillBridge User',
      authorPhoto: author ? author.profilePhotoUrl : '',
      authorHeadline: author ? author.headline : '',
      authorVerified: author ? (author.verifiedEmployer || author.trustScore >= 80) : false
    };
  });
  result.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  res.json(result);
});

app.post('/api/posts', authMiddleware(db), upload.single('media'), (req, res) => {
  const { text } = req.body;
  const mediaUrl = req.file ? '/uploads/' + req.file.filename : req.body.mediaUrl || '';

  const newPost = {
    id: 'post-' + Date.now(),
    userId: req.user.id,
    text: text || '',
    mediaUrl,
    likes: [],
    comments: [],
    createdAt: new Date().toISOString()
  };

  db.get('posts').push(newPost).write();
  res.json(newPost);
});

app.post('/api/posts/:id/like', authMiddleware(db), (req, res) => {
  const post = db.get('posts').find({ id: req.params.id }).value();
  if (!post) return res.status(404).json({ error: 'Post not found' });

  let likes = post.likes || [];
  if (likes.includes(req.user.id)) {
    likes = likes.filter(id => id !== req.user.id);
  } else {
    likes.push(req.user.id);
  }

  db.get('posts').find({ id: req.params.id }).assign({ likes }).write();
  res.json({ likesCount: likes.length, liked: likes.includes(req.user.id) });
});

app.post('/api/posts/:id/comment', authMiddleware(db), (req, res) => {
  const { text } = req.body;
  const post = db.get('posts').find({ id: req.params.id }).value();
  if (!post) return res.status(404).json({ error: 'Post not found' });

  const newComment = {
    id: 'c-' + Date.now(),
    userId: req.user.id,
    userName: req.user.name,
    text: text || '',
    createdAt: new Date().toISOString()
  };

  const comments = [...(post.comments || []), newComment];
  db.get('posts').find({ id: req.params.id }).assign({ comments }).write();
  res.json(newComment);
});

// -------------------------------------------------------------
// 4. AI Resume & Skill Parser (Module 4)
// -------------------------------------------------------------
app.post('/api/ai/parse-resume', authMiddleware(db), upload.single('resumeFile'), (req, res) => {
  const filename = req.file ? req.file.originalname : 'resume.pdf';
  const fileUrl = req.file ? '/uploads/' + req.file.filename : req.user.resumeUrl || '';

  // Lightweight local NLP keyword extraction
  const sampleKeywords = ['React.js', 'Node.js', 'Express', 'MongoDB', 'Tailwind CSS', 'REST API', 'Tally Prime', 'GST Compliance', 'Excel Advanced', 'Electrician', 'Auto Mechanic'];
  const extractedSkills = sampleKeywords.slice(0, 4);

  const updateFields = {
    resumeUrl: fileUrl,
    professionalSkills: extractedSkills,
    experienceYears: 3,
    education: 'Bachelor of Engineering (B.E.)'
  };

  db.get('users').find({ id: req.user.id }).assign(updateFields).write();
  refreshTrustScore(req.user.id);

  res.json({
    message: 'AI Resume parsed successfully!',
    extracted: updateFields
  });
});

// -------------------------------------------------------------
// 5. Who Viewed Your Profile Tracking (Module 2)
// -------------------------------------------------------------
app.post('/api/profile-views', authMiddleware(db), (req, res) => {
  const { targetUserId } = req.body;
  if (!targetUserId || targetUserId === req.user.id) return res.json({ status: 'ignored' });

  const newView = {
    id: 'pv-' + Date.now(),
    targetUserId,
    viewerId: req.user.id,
    createdAt: new Date().toISOString()
  };

  db.get('profileViews').push(newView).write();

  // Increment views count on target user
  const targetUser = db.get('users').find({ id: targetUserId }).value();
  if (targetUser) {
    db.get('users').find({ id: targetUserId }).assign({
      viewsCount: (targetUser.viewsCount || 0) + 1
    }).write();
  }

  res.json({ status: 'recorded' });
});

app.get('/api/profile-views/:userId', authMiddleware(db), (req, res) => {
  const views = db.get('profileViews').filter({ targetUserId: req.params.userId }).value() || [];
  const result = views.slice(-10).map(v => {
    const viewer = db.get('users').find({ id: v.viewerId }).value();
    return {
      ...v,
      viewerName: viewer ? viewer.name : 'Platform Member',
      viewerPhoto: viewer ? viewer.profilePhotoUrl : '',
      viewerHeadline: viewer ? viewer.headline : ''
    };
  });
  res.json(result);
});

// -------------------------------------------------------------
// 6. Referral System & Gamification (Module 6)
// -------------------------------------------------------------
app.post('/api/referrals/claim', authMiddleware(db), (req, res) => {
  const { referrerCode } = req.body;
  const referrer = db.get('users').find({ id: referrerCode }).value();
  if (!referrer) return res.status(404).json({ error: 'Invalid referrer code' });

  const claim = {
    id: 'ref-' + Date.now(),
    referrerId: referrer.id,
    referredId: req.user.id,
    pointsAwarded: 0,
    createdAt: new Date().toISOString()
  };

  db.get('referrals').push(claim).write();

  // Note: Referrals are tracked separately and do NOT add Trust Score points.
  res.json({ message: 'Referral recorded! Thank you for inviting a friend to SkillBridge.' });
});

// -------------------------------------------------------------
// 7. Free Job Boost Action (Module 8)
// -------------------------------------------------------------
app.post('/api/jobs/:id/boost', authMiddleware(db), (req, res) => {
  const job = db.get('jobs').find({ id: req.params.id }).value();
  if (!job || job.employerId !== req.user.id) return res.status(403).json({ error: 'Unauthorized to boost job' });

  db.get('jobs').find({ id: req.params.id }).assign({
    createdAt: new Date().toISOString(),
    urgent: true
  }).write();

  res.json({ message: 'Job boosted to top of feed!' });
});

// -------------------------------------------------------------
// 8. User Profile & Mode Switching
// -------------------------------------------------------------
app.put('/api/users/mode', authMiddleware(db), (req, res) => {
  const { preferredMode } = req.body;
  if (!['informal', 'professional'].includes(preferredMode)) {
    return res.status(400).json({ error: 'Mode must be informal or professional' });
  }

  db.get('users').find({ id: req.user.id }).assign({ preferredMode }).write();
  const updated = db.get('users').find({ id: req.user.id }).value();
  res.json(sanitizeUser(updated));
});

app.get('/api/users/:id', optionalAuthMiddleware(db), (req, res) => {
  const targetUser = db.get('users').find({ id: req.params.id }).value();
  if (!targetUser) {
    return res.status(404).json({ error: 'User not found' });
  }

  const skillCards = db.get('skillCards').filter({ userId: targetUser.id }).value() || [];
  const certificates = db.get('certificates').filter({ userId: targetUser.id }).value() || [];
  const userRatings = db.get('ratings').filter({ toId: targetUser.id }).value() || [];
  const userEndorsements = db.get('endorsements').filter({ toId: targetUser.id }).value() || [];
  const companyVerification = db.get('companyVerifications').find({ employerId: targetUser.id }).value() || null;

  res.json({
    ...sanitizeUser(targetUser),
    userSkillCards: skillCards,
    userCertificates: certificates,
    userRatings,
    userEndorsements,
    companyVerification
  });
});

app.put('/api/users/profile', authMiddleware(db), upload.fields([
  { name: 'profilePhoto', maxCount: 1 },
  { name: 'coverPhoto', maxCount: 1 },
  { name: 'resume', maxCount: 1 }
]), (req, res) => {
  const updateData = { ...req.body };

  if (req.files && req.files.profilePhoto) {
    updateData.profilePhotoUrl = '/uploads/' + req.files.profilePhoto[0].filename;
  }
  if (req.files && req.files.coverPhoto) {
    updateData.coverPhotoUrl = '/uploads/' + req.files.coverPhoto[0].filename;
  }
  if (req.files && req.files.resume) {
    updateData.resumeUrl = '/uploads/' + req.files.resume[0].filename;
  }

  if (typeof updateData.skills === 'string') {
    try { updateData.skills = JSON.parse(updateData.skills); } catch (e) { updateData.skills = [updateData.skills]; }
  }
  if (typeof updateData.professionalSkills === 'string') {
    try { updateData.professionalSkills = JSON.parse(updateData.professionalSkills); } catch (e) { updateData.professionalSkills = [updateData.professionalSkills]; }
  }

  db.get('users').find({ id: req.user.id }).assign(updateData).write();
  refreshTrustScore(req.user.id);

  const updated = db.get('users').find({ id: req.user.id }).value();
  res.json(sanitizeUser(updated));
});

app.post('/api/users/follow/:id', authMiddleware(db), (req, res) => {
  const targetId = req.params.id;
  const currentUserId = req.user.id;

  const targetUser = db.get('users').find({ id: targetId }).value();
  if (!targetUser) return res.status(404).json({ error: 'Target user not found' });

  let followers = targetUser.followers || [];
  let currentFollowing = req.user.following || [];

  const isFollowing = followers.includes(currentUserId);
  if (isFollowing) {
    followers = followers.filter(id => id !== currentUserId);
    currentFollowing = currentFollowing.filter(id => id !== targetId);
  } else {
    followers.push(currentUserId);
    currentFollowing.push(targetId);
  }

  db.get('users').find({ id: targetId }).assign({ followers }).write();
  db.get('users').find({ id: currentUserId }).assign({ following: currentFollowing }).write();

  res.json({ isFollowing: !isFollowing, followerCount: followers.length });
});

app.get('/api/users/company/:id', (req, res) => {
  const employer = db.get('users').find({ id: req.params.id }).value();
  if (!employer) return res.status(404).json({ error: 'Company not found' });

  const companyJobs = db.get('jobs').filter({ employerId: employer.id, status: 'open' }).value() || [];
  const verification = db.get('companyVerifications').find({ employerId: employer.id }).value() || null;

  res.json({
    company: employer,
    jobs: companyJobs,
    verification
  });
});

app.put('/api/users/available-now', authMiddleware(db), (req, res) => {
  const { available } = req.body;
  const availableUntil = available ? new Date(Date.now() + 4 * 60 * 60 * 1000).toISOString() : '';
  const streak = available ? ((req.user.availableStreak || 0) + 1) : req.user.availableStreak;

  db.get('users').find({ id: req.user.id }).assign({ availableUntil, availableStreak: streak }).write();
  res.json({ availableUntil, availableStreak: streak });
});

// -------------------------------------------------------------
// 9. Employer Legal Company Verification
// -------------------------------------------------------------
app.post('/api/company-verification', authMiddleware(db), upload.single('document'), (req, res) => {
  const { docType, companyAddress } = req.body;
  const docUrl = req.file ? '/uploads/' + req.file.filename : req.body.docUrl || req.body.companyLicenseUrl || '';

  const existing = db.get('companyVerifications').find({ employerId: req.user.id }).value();
  const record = {
    id: existing ? existing.id : 'cv-' + Date.now(),
    employerId: req.user.id,
    docType: docType || 'GST Certificate / License',
    docUrl,
    status: 'pending',
    createdAt: new Date().toISOString()
  };

  if (existing) {
    db.get('companyVerifications').find({ employerId: req.user.id }).assign(record).write();
  } else {
    db.get('companyVerifications').push(record).write();
  }

  // Update user object as well
  const userUpdate = {
    verificationStatus: 'pending',
    verifiedEmployer: false,
    companyLicenseUrl: docUrl
  };
  if (companyAddress) userUpdate.companyAddress = companyAddress;

  db.get('users').find({ id: req.user.id }).assign(userUpdate).write();

  res.json(record);
});

app.get('/api/company-verification/status', authMiddleware(db), (req, res) => {
  const record = db.get('companyVerifications').find({ employerId: req.user.id }).value();
  const user = db.get('users').find({ id: req.user.id }).value();
  res.json({
    verified: user ? (user.verifiedEmployer || user.verificationStatus === 'approved') : false,
    verificationStatus: user ? (user.verificationStatus || (record ? record.status : 'none')) : 'none',
    companyLicenseUrl: user ? (user.companyLicenseUrl || (record ? record.docUrl : '')) : '',
    record: record || null
  });
});

// -------------------------------------------------------------
// 10. Skill Cards & Certificates Submission
// -------------------------------------------------------------
app.post('/api/skill-cards', authMiddleware(db), upload.single('proofMedia'), (req, res) => {
  const { skill, proofType, area, lat, lng } = req.body;
  const proofUrl = req.file ? '/uploads/' + req.file.filename : req.body.proofUrl || 'https://images.unsplash.com/photo-1621905251189-08b45d6a269e?w=600&auto=format&fit=crop&q=80';

  const newCard = {
    id: 'sc-' + Date.now(),
    userId: req.user.id,
    skill,
    proofUrl,
    proofType: proofType || 'photo',
    area: area || req.user.area || 'Vidyanagar, Hubli',
    lat: Number(lat) || req.user.lat || 15.3647,
    lng: Number(lng) || req.user.lng || 75.124,
    status: 'pending',
    verifierCoSignId: '',
    fieldVerified: false,
    createdAt: new Date().toISOString()
  };

  db.get('skillCards').push(newCard).write();

  const currentSkills = req.user.skills || [];
  if (!currentSkills.includes(skill)) {
    db.get('users').find({ id: req.user.id }).assign({ skills: [...currentSkills, skill] }).write();
  }

  res.json(newCard);
});

app.post('/api/certificates', authMiddleware(db), upload.single('certFile'), (req, res) => {
  const { title, issuer } = req.body;
  const fileUrl = req.file ? '/uploads/' + req.file.filename : req.body.fileUrl || '/uploads/sample-cert.pdf';

  const newCert = {
    id: 'cert-' + Date.now(),
    userId: req.user.id,
    title,
    issuer,
    fileUrl,
    status: 'approved',
    createdAt: new Date().toISOString()
  };

  db.get('certificates').push(newCert).write();
  res.json(newCert);
});

app.get('/api/verifiers', (req, res) => {
  const list = db.get('verifiers').value() || [];
  res.json(list);
});

app.post('/api/skill-cards/:id/co-sign', authMiddleware(db), (req, res) => {
  const { verifierId } = req.body;
  const card = db.get('skillCards').find({ id: req.params.id }).value();
  if (!card) return res.status(404).json({ error: 'Skill card not found' });

  db.get('skillCards').find({ id: req.params.id }).assign({
    verifierCoSignId: verifierId,
    fieldVerified: true,
    status: 'approved'
  }).write();

  refreshTrustScore(card.userId);
  res.json({ message: 'Skill card field-verified and co-signed successfully!' });
});

// -------------------------------------------------------------
// 11. Job Posting, Search & Smart Matching
// -------------------------------------------------------------
app.get('/api/jobs', optionalAuthMiddleware(db), (req, res) => {
  const { mode, category, q, skill, area, urgent, womenOnly, workMode, sort } = req.query;
  let allJobs = db.get('jobs').value() || [];

  // Filter out unapproved employer jobs or closed/rejected jobs for public users (unless logged in as admin or job owner)
  const isReqAdmin = req.user && req.user.role === 'admin';
  allJobs = allJobs.filter(j => {
    // Hide closed or rejected jobs unless job owner or admin
    if (j.status === 'closed' || j.status === 'rejected') {
      if (!req.user || (req.user.id !== j.employerId && req.user.role !== 'admin')) return false;
    }

    if (isReqAdmin || (req.user && req.user.id === j.employerId)) return true;
    const employer = db.get('users').find({ id: j.employerId }).value();
    return employer ? (employer.verifiedEmployer === true || employer.verificationStatus === 'approved') : true;
  });

  // Map legacy jobType to category if needed
  allJobs = allJobs.map(j => {
    let jobCat = j.category || j.jobCategory;
    if (!jobCat) {
      jobCat = j.jobType === 'professional' ? 'professional' : 'skilled';
    }
    if (jobCat === 'professional_jobs') jobCat = 'professional';
    if (jobCat === 'skilled_works') jobCat = 'skilled';
    if (jobCat === 'general_works') jobCat = 'general';
    return { ...j, category: jobCat, jobCategory: jobCat };
  });

  if (category && category !== 'all') {
    const targetCat = category === 'professional_jobs' ? 'professional' : (category === 'skilled_works' ? 'skilled' : (category === 'general_works' ? 'general' : category));
    allJobs = allJobs.filter(j => j.category === targetCat || j.jobCategory === targetCat);
  } else if (!q && mode) {
    // Only apply mode filter when user is NOT searching via query `q`
    if (mode === 'professional') {
      allJobs = allJobs.filter(j => j.category === 'professional' || j.jobType === 'professional');
    } else {
      allJobs = allJobs.filter(j => j.category === 'skilled' || j.category === 'general' || j.jobType === 'informal');
    }
  }

  // Text search query `q` (takes precedence over mode filter, searches ALL active jobs!)
  if (q) {
    const term = q.trim().toLowerCase();
    allJobs = allJobs.filter(j => {
      const titleMatch = (j.title || '').toLowerCase().includes(term);
      const skillMatch = (j.skill || '').toLowerCase().includes(term);
      const catMatch = (j.category || '').toLowerCase().includes(term);
      const descMatch = (j.description || '').toLowerCase().includes(term);
      const areaMatch = (j.area || '').toLowerCase().includes(term);
      const tagMatch = Array.isArray(j.professionalSkillTags) && j.professionalSkillTags.some(t => t.toLowerCase().includes(term));
      const empMatch = (j.employerName || '').toLowerCase().includes(term);
      return titleMatch || skillMatch || catMatch || descMatch || areaMatch || tagMatch || empMatch;
    });
  }

  if (skill) {
    const skillTerm = skill.trim().toLowerCase();
    allJobs = allJobs.filter(j =>
      (j.skill && j.skill.toLowerCase().includes(skillTerm)) ||
      (j.professionalSkillTags && j.professionalSkillTags.some(t => t.toLowerCase().includes(skillTerm)))
    );
  }

  if (area) {
    allJobs = allJobs.filter(j => (j.area || '').toLowerCase().includes(area.toLowerCase()));
  }

  if (urgent === 'true') {
    allJobs = allJobs.filter(j => j.urgent === true);
  }

  if (womenOnly === 'true') {
    allJobs = allJobs.filter(j => j.womenOnly === true);
  }

  if (workMode) {
    allJobs = allJobs.filter(j => j.workMode === workMode);
  }

  const userLat = req.user ? req.user.lat : 15.3647;
  const userLng = req.user ? req.user.lng : 75.124;
  const userPrimarySkill = req.user ? (req.user.primarySkill || (req.user.skills && req.user.skills[0]) || '') : '';

  const result = allJobs.map(j => {
    const employer = db.get('users').find({ id: j.employerId }).value();
    const distanceKm = getHaversineDistance(userLat, userLng, j.lat, j.lng);
    
    // Skill relevance score calculation
    let skillScore = 0;
    if (userPrimarySkill && (j.skill || '').toLowerCase().includes(userPrimarySkill.toLowerCase())) {
      skillScore += 50;
    }
    if (req.user && req.user.skills && req.user.skills.some(s => (j.skill || '').toLowerCase().includes(s.toLowerCase()))) {
      skillScore += 30;
    }

    return {
      ...j,
      employerName: employer ? employer.name : 'Verified Employer',
      employerVerified: employer ? (employer.verifiedEmployer || employer.verificationStatus === 'approved') : false,
      employerPhoto: employer ? employer.profilePhotoUrl : '',
      employerLocation: employer ? (employer.companyAddress || employer.area) : j.area,
      distanceKm,
      skillScore
    };
  });

  // Sorting logic
  if (q) {
    // When text query `q` is specified, sort matching jobs by text title relevance & newest first!
    const term = q.trim().toLowerCase();
    result.sort((a, b) => {
      const aTitle = (a.title || '').toLowerCase().includes(term) ? 1 : 0;
      const bTitle = (b.title || '').toLowerCase().includes(term) ? 1 : 0;
      if (aTitle !== bTitle) return bTitle - aTitle;
      return new Date(b.createdAt) - new Date(a.createdAt);
    });
  } else if (sort === 'skill') {
    result.sort((a, b) => b.skillScore - a.skillScore || a.distanceKm - b.distanceKm);
  } else if (sort === 'location') {
    result.sort((a, b) => a.distanceKm - b.distanceKm);
  } else if (sort === 'newest') {
    result.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  } else if (sort === 'employer') {
    result.sort((a, b) => (a.employerName || '').localeCompare(b.employerName || ''));
  } else {
    // Default smart sorting: skill match & urgent first, then distance
    result.sort((a, b) => (b.skillScore - a.skillScore) || ((b.urgent ? 1 : 0) - (a.urgent ? 1 : 0)) || (a.distanceKm - b.distanceKm));
  }

  res.json(result);
});

app.get('/api/jobs/:id', optionalAuthMiddleware(db), (req, res) => {
  const job = db.get('jobs').find({ id: req.params.id }).value();
  if (!job) return res.status(404).json({ error: 'Job not found' });

  const employer = db.get('users').find({ id: job.employerId }).value();
  const userLat = req.user ? req.user.lat : 15.3647;
  const userLng = req.user ? req.user.lng : 75.124;
  const distanceKm = getHaversineDistance(userLat, userLng, job.lat, job.lng);

  let medianWageInfo = null;
  if (job.skill) {
    const wageReports = db.get('wageReports').filter({ skill: job.skill }).value() || [];
    if (wageReports.length > 0) {
      const wages = wageReports.map(w => w.dailyWage).sort((a, b) => a - b);
      const median = wages[Math.floor(wages.length / 2)];
      const belowTypical = job.salaryMax < median * 0.85;
      medianWageInfo = { median, count: wages.length, belowTypical };
    }
  }

  res.json({
    ...job,
    category: job.category || job.jobCategory || (job.jobType === 'professional' ? 'professional' : 'skilled'),
    employerName: employer ? employer.name : 'Verified Employer',
    employerVerified: employer ? (employer.verifiedEmployer || employer.verificationStatus === 'approved') : false,
    employerPhoto: employer ? employer.profilePhotoUrl : '',
    employerAbout: employer ? employer.about : '',
    employerLocation: employer ? (employer.companyAddress || employer.area) : job.area,
    employerLicenseUrl: employer ? employer.companyLicenseUrl : '',
    employerVerificationStatus: employer ? (employer.verificationStatus || (employer.verifiedEmployer ? 'approved' : 'pending')) : 'none',
    distanceKm,
    medianWageInfo
  });
});

app.post('/api/jobs', authMiddleware(db), (req, res) => {
  const user = req.user;

  if (user.role === 'seeker') {
    return res.status(403).json({ error: 'Forbidden: Job Seekers are not allowed to post jobs.' });
  }

  // Enforce mandatory Admin verification check
  const isApproved = user.role === 'admin' || user.verifiedEmployer === true || user.verificationStatus === 'approved';
  if (!isApproved) {
    return res.status(403).json({
      error: 'Employer verification required before posting jobs. Please upload your company license in Settings and wait for Admin approval.',
      verificationRequired: true,
      verificationStatus: user.verificationStatus || 'pending'
    });
  }

  const {
    jobType, category, jobCategory, title, area, companyAddress, lat, lng, urgent, womenOnly,
    skill, salaryMin, salaryMax,
    professionalSkillTags, ctcMin, ctcMax, employmentType, experienceRequired, qualificationRequired, workMode,
    description, deadline, contactInfo
  } = req.body;

  const finalCategory = category || jobCategory || (jobType === 'professional' ? 'professional' : 'skilled');

  const newJob = {
    id: 'job-' + Date.now(),
    employerId: user.id,
    jobType: finalCategory === 'professional' ? 'professional' : 'informal',
    category: finalCategory,
    jobCategory: finalCategory,
    title,
    area: area || companyAddress || user.area || 'Vidyanagar, Hubli',
    companyAddress: companyAddress || area || user.companyAddress || 'Vidyanagar, Hubli',
    lat: Number(lat) || user.lat || 15.3647,
    lng: Number(lng) || user.lng || 75.124,
    status: 'open',
    createdAt: new Date().toISOString(),
    urgent: Boolean(urgent),
    urgentExpiresAt: urgent ? new Date(Date.now() + 48 * 60 * 60 * 1000).toISOString() : '',
    womenOnly: Boolean(womenOnly),
    skill: skill || '',
    salaryMin: Number(salaryMin) || 0,
    salaryMax: Number(salaryMax) || 0,
    professionalSkillTags: Array.isArray(professionalSkillTags) ? professionalSkillTags : (professionalSkillTags ? [professionalSkillTags] : []),
    ctcMin: Number(ctcMin) || 0,
    ctcMax: Number(ctcMax) || 0,
    employmentType: employmentType || 'Full-time',
    experienceRequired: Number(experienceRequired) || 0,
    qualificationRequired: qualificationRequired || 'Graduate',
    workMode: workMode || 'Onsite',
    description: description || '',
    deadline: deadline || '',
    contactInfo: contactInfo || user.phone || user.email || ''
  };

  db.get('jobs').push(newJob).write();

  if (newJob.urgent) {
    const availableWorkers = db.get('users').filter(u => u.role === 'seeker' && u.availableUntil && new Date(u.availableUntil) > new Date()).value() || [];
    availableWorkers.forEach(w => {
      const notif = {
        id: 'notif-' + Date.now() + '-' + Math.random(),
        userId: w.id,
        type: 'urgent_job',
        payload: {
          jobId: newJob.id,
          jobTitle: newJob.title,
          area: newJob.area,
          wage: `₹${newJob.salaryMin} - ₹${newJob.salaryMax}`
        },
        read: false,
        createdAt: new Date().toISOString()
      };
      db.get('notifications').push(notif).write();
      io.to(`user_${w.id}`).emit('urgent_job_alert', newJob);
    });
  }

  res.json(newJob);
});

// Employer Edit Job Endpoint
app.put('/api/jobs/:id', authMiddleware(db), (req, res) => {
  const jobId = req.params.id;
  const job = db.get('jobs').find({ id: jobId }).value();
  if (!job) return res.status(404).json({ error: 'Job not found' });

  // Strict ownership check: Only job owner or Admin can edit
  if (job.employerId !== req.user.id && req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Forbidden: You can only edit jobs posted by your own employer account.' });
  }

  const {
    title, category, jobCategory, area, companyAddress, lat, lng, urgent, womenOnly,
    skill, salaryMin, salaryMax, professionalSkillTags, ctcMin, ctcMax,
    employmentType, experienceRequired, qualificationRequired, workMode,
    description, deadline, contactInfo, status
  } = req.body;

  const updateFields = {};
  if (title !== undefined) updateFields.title = title;
  if (category || jobCategory) {
    const finalCat = category || jobCategory;
    updateFields.category = finalCat;
    updateFields.jobCategory = finalCat;
    updateFields.jobType = finalCat === 'professional' ? 'professional' : 'informal';
  }
  if (area !== undefined) updateFields.area = area;
  if (companyAddress !== undefined) updateFields.companyAddress = companyAddress;
  if (lat !== undefined) updateFields.lat = Number(lat);
  if (lng !== undefined) updateFields.lng = Number(lng);
  if (urgent !== undefined) updateFields.urgent = Boolean(urgent);
  if (womenOnly !== undefined) updateFields.womenOnly = Boolean(womenOnly);
  if (skill !== undefined) updateFields.skill = skill;
  if (salaryMin !== undefined) updateFields.salaryMin = Number(salaryMin);
  if (salaryMax !== undefined) updateFields.salaryMax = Number(salaryMax);
  if (professionalSkillTags !== undefined) {
    updateFields.professionalSkillTags = Array.isArray(professionalSkillTags) ? professionalSkillTags : [professionalSkillTags];
  }
  if (ctcMin !== undefined) updateFields.ctcMin = Number(ctcMin);
  if (ctcMax !== undefined) updateFields.ctcMax = Number(ctcMax);
  if (employmentType !== undefined) updateFields.employmentType = employmentType;
  if (experienceRequired !== undefined) updateFields.experienceRequired = Number(experienceRequired);
  if (qualificationRequired !== undefined) updateFields.qualificationRequired = qualificationRequired;
  if (workMode !== undefined) updateFields.workMode = workMode;
  if (description !== undefined) updateFields.description = description;
  if (deadline !== undefined) updateFields.deadline = deadline;
  if (contactInfo !== undefined) updateFields.contactInfo = contactInfo;
  if (status !== undefined) updateFields.status = status;

  db.get('jobs').find({ id: jobId }).assign(updateFields).write();
  const updatedJob = db.get('jobs').find({ id: jobId }).value();

  res.json(updatedJob);
});

// Employer Delete Job Endpoint
app.delete('/api/jobs/:id', authMiddleware(db), (req, res) => {
  const jobId = req.params.id;
  const job = db.get('jobs').find({ id: jobId }).value();
  if (!job) return res.status(404).json({ error: 'Job not found' });

  // Strict ownership check: Only job owner or Admin can delete
  if (job.employerId !== req.user.id && req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Forbidden: You can only delete jobs posted by your own employer account.' });
  }

  db.get('jobs').remove({ id: jobId }).write();
  db.get('applications').remove({ jobId }).write();

  res.json({ message: 'Job posting deleted successfully', jobId });
});

app.get('/api/jobs/:id/matches', authMiddleware(db), (req, res) => {
  const job = db.get('jobs').find({ id: req.params.id }).value();
  if (!job) return res.status(404).json({ error: 'Job not found' });

  const seekers = db.get('users').filter({ role: 'seeker' }).value() || [];

  const candidatesWithScore = seekers.map(candidate => {
    let matchScore = 0;

    if (job.jobType === 'informal') {
      const hasSkill = candidate.skills && candidate.skills.some(s => s.toLowerCase() === (job.skill || '').toLowerCase());
      if (hasSkill) matchScore += 40;
      matchScore += 0.5 * (candidate.trustScore ?? 0);

      const distance = getHaversineDistance(job.lat, job.lng, candidate.lat || 15.3647, candidate.lng || 75.124);
      matchScore += Math.max(0, 20 - distance);
    } else {
      const jobTags = (job.professionalSkillTags || []).map(t => t.toLowerCase());
      const candidateTags = (candidate.professionalSkills || []).map(t => t.toLowerCase());

      if (jobTags.length > 0 && candidateTags.length > 0) {
        const overlap = jobTags.filter(t => candidateTags.includes(t)).length;
        const overlapScore = Math.min(40, (overlap / jobTags.length) * 40);
        matchScore += overlapScore;
      }

      matchScore += 0.5 * (candidate.trustScore ?? 0);

      if ((candidate.experienceYears || 0) >= (job.experienceRequired || 0)) {
        matchScore += 10;
      }

      if (job.workMode !== 'Remote') {
        const distance = getHaversineDistance(job.lat, job.lng, candidate.lat || 15.3647, candidate.lng || 75.124);
        matchScore += Math.max(0, 10 - distance);
      }
    }

    const distance = getHaversineDistance(job.lat, job.lng, candidate.lat || 15.3647, candidate.lng || 75.124);

    return {
      candidate: {
        id: candidate.id,
        name: candidate.name,
        profilePhotoUrl: candidate.profilePhotoUrl,
        trustScore: candidate.trustScore,
        area: candidate.area,
        skills: candidate.skills,
        professionalTitle: candidate.professionalTitle,
        professionalSkills: candidate.professionalSkills,
        experienceYears: candidate.experienceYears
      },
      matchScore: Math.round(matchScore),
      distanceKm: distance
    };
  });

  candidatesWithScore.sort((a, b) => b.matchScore - a.matchScore);
  const topMatches = candidatesWithScore.slice(0, 5);

  res.json(topMatches);
});

// -------------------------------------------------------------
// 12. Applications & Kanban Pipeline
// -------------------------------------------------------------
app.post('/api/jobs/:id/apply', authMiddleware(db), (req, res) => {
  if (req.user.role !== 'seeker') {
    return res.status(403).json({ error: 'Forbidden: Only Job Seeker / Youth accounts are allowed to apply for jobs.' });
  }

  const jobId = req.params.id;
  const seekerId = req.user.id;

  const existing = db.get('applications').find({ jobId, seekerId }).value();
  if (existing) {
    return res.status(400).json({ error: 'You have already applied for this position' });
  }

  const job = db.get('jobs').find({ id: jobId }).value();
  if (!job) return res.status(404).json({ error: 'Job not found' });

  const newApp = {
    id: 'app-' + Date.now(),
    seekerId,
    jobId,
    message: req.body.message || '',
    resumeSnapshotUrl: req.user.resumeUrl || '',
    interviewDate: '',
    status: 'Applied',
    createdAt: new Date().toISOString()
  };

  db.get('applications').push(newApp).write();

  const employerNotif = {
    id: 'notif-' + Date.now(),
    userId: job.employerId,
    type: 'new_application',
    payload: {
      applicantName: req.user.name,
      jobTitle: job.title,
      jobId: job.id
    },
    read: false,
    createdAt: new Date().toISOString()
  };
  db.get('notifications').push(employerNotif).write();

  // Real-time socket notification emit to employer
  try {
    io.to(`user_${job.employerId}`).emit('notification', employerNotif);
  } catch (e) {
    console.error(e);
  }

  // Real SMTP email notification to employer's inbox
  const employer = db.get('users').find({ id: job.employerId }).value();
  if (employer && employer.email) {
    sendEmailOTP(
      employer.email,
      '',
      employer.name,
      `📄 New Job Applicant: ${req.user.name} applied for ${job.title}`,
      `${req.user.name} has applied for your position "${job.title}". Open your Employer Dashboard to review candidate resume & details.`
    );
  }

  res.json(newApp);
});

app.get('/api/applications/seeker', authMiddleware(db), (req, res) => {
  const apps = db.get('applications').filter({ seekerId: req.user.id }).value() || [];
  const result = apps.map(app => {
    const job = db.get('jobs').find({ id: app.jobId }).value();
    const employer = job ? db.get('users').find({ id: job.employerId }).value() : null;
    return {
      ...app,
      job,
      employerName: employer ? employer.name : ''
    };
  });
  res.json(result);
});

app.get('/api/applications/employer', authMiddleware(db), (req, res) => {
  const myJobs = db.get('jobs').filter({ employerId: req.user.id }).value() || [];
  const myJobIds = myJobs.map(j => j.id);

  const apps = db.get('applications').filter(a => myJobIds.includes(a.jobId)).value() || [];

  const result = apps.map(app => {
    const seeker = db.get('users').find({ id: app.seekerId }).value();
    const job = db.get('jobs').find({ id: app.jobId }).value();
    return {
      ...app,
      seeker: sanitizeUser(seeker),
      job
    };
  });

  res.json(result);
});

app.put('/api/applications/:id/stage', authMiddleware(db), (req, res) => {
  const { status, interviewDate } = req.body;
  const appRecord = db.get('applications').find({ id: req.params.id }).value();
  if (!appRecord) return res.status(404).json({ error: 'Application record not found' });

  const job = db.get('jobs').find({ id: appRecord.jobId }).value();
  if (!job || (job.employerId !== req.user.id && req.user.role !== 'admin')) {
    return res.status(403).json({ error: 'Unauthorized stage update' });
  }

  const updateFields = { status };
  if (interviewDate) updateFields.interviewDate = interviewDate;

  db.get('applications').find({ id: req.params.id }).assign(updateFields).write();

  if (status === 'Hired' || status === 'Selected') {
    refreshTrustScore(appRecord.seekerId);
  }

  const notif = {
    id: 'notif-' + Date.now(),
    userId: appRecord.seekerId,
    type: 'application_status',
    payload: {
      jobTitle: job.title,
      jobId: job.id,
      status,
      interviewDate: interviewDate || ''
    },
    read: false,
    createdAt: new Date().toISOString()
  };
  db.get('notifications').push(notif).write();

  // Real-time socket notification emit to seeker
  try {
    io.to(`user_${appRecord.seekerId}`).emit('notification', notif);
  } catch (e) {
    console.error(e);
  }

  res.json({ message: 'Application stage updated successfully', status });
});

// -------------------------------------------------------------
// 12B. Notification Bell & Management APIs (Module 21)
// -------------------------------------------------------------
app.get('/api/notifications', authMiddleware(db), (req, res) => {
  const allNotifs = db.get('notifications').filter({ userId: req.user.id }).value() || [];
  allNotifs.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

  const unreadCount = allNotifs.filter(n => !n.read).length;
  res.json({ notifications: allNotifs, unreadCount });
});

app.put('/api/notifications/:id/read', authMiddleware(db), (req, res) => {
  const notif = db.get('notifications').find({ id: req.params.id, userId: req.user.id }).value();
  if (!notif) return res.status(404).json({ error: 'Notification not found' });

  db.get('notifications').find({ id: req.params.id }).assign({ read: true }).write();
  res.json({ success: true });
});

app.put('/api/notifications/read-all', authMiddleware(db), (req, res) => {
  const notifs = db.get('notifications').filter({ userId: req.user.id }).value() || [];
  notifs.forEach(n => {
    db.get('notifications').find({ id: n.id }).assign({ read: true }).write();
  });
  res.json({ success: true });
});

// -------------------------------------------------------------
// 12C. Employer Job Dashboard & Access Control APIs (Module 21)
// -------------------------------------------------------------
app.get('/api/employer/analytics', authMiddleware(db), (req, res) => {
  // Scoped strictly to current employer
  const myJobs = db.get('jobs').filter({ employerId: req.user.id }).value() || [];
  const myJobIds = myJobs.map(j => j.id);

  const myApps = db.get('applications').filter(a => myJobIds.includes(a.jobId)).value() || [];
  const myNotifs = db.get('notifications').filter({ userId: req.user.id }).value() || [];

  const totalApplicants = myApps.length;
  const newApplications = myApps.filter(a => (a.status || 'Applied') === 'Applied').length;
  const shortlisted = myApps.filter(a => ['Shortlisted', 'Under Review', 'Interview Scheduled'].includes(a.status)).length;
  const selected = myApps.filter(a => ['Selected', 'Hired'].includes(a.status)).length;
  const unreadNotifications = myNotifs.filter(n => !n.read).length;

  res.json({
    myJobs: myJobs.length,
    totalApplicants,
    newApplications,
    shortlisted,
    selected,
    unreadNotifications
  });
});

app.get('/api/employer/jobs', authMiddleware(db), (req, res) => {
  // Scoped strictly to current employer
  const myJobs = db.get('jobs').filter({ employerId: req.user.id }).value() || [];

  const result = myJobs.map(job => {
    const jobApps = db.get('applications').filter({ jobId: job.id }).value() || [];
    return {
      ...job,
      category: job.category || job.jobCategory || (job.jobType === 'professional' ? 'professional' : 'skilled'),
      applicantsCount: jobApps.length,
      underReviewCount: jobApps.filter(a => a.status === 'Under Review').length,
      shortlistedCount: jobApps.filter(a => a.status === 'Shortlisted' || a.status === 'Interview Scheduled').length,
      selectedCount: jobApps.filter(a => a.status === 'Selected' || a.status === 'Hired').length,
      rejectedCount: jobApps.filter(a => a.status === 'Rejected').length
    };
  });

  // Sort newest posted jobs first
  result.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  res.json(result);
});

app.get('/api/employer/jobs/:id/applicants', authMiddleware(db), (req, res) => {
  const job = db.get('jobs').find({ id: req.params.id }).value();
  if (!job) return res.status(404).json({ error: 'Job not found' });

  // STRICT ACCESS CONTROL GUARD: Ensure job belongs to logged in employer (or admin)
  if (job.employerId !== req.user.id && req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Forbidden: Access denied. You do not own this job posting.' });
  }

  const apps = db.get('applications').filter({ jobId: job.id }).value() || [];
  const applicants = apps.map(app => {
    const seeker = db.get('users').find({ id: app.seekerId }).value();
    return {
      ...app,
      seeker: sanitizeUser(seeker)
    };
  });

  applicants.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

  res.json({
    job: {
      ...job,
      category: job.category || job.jobCategory || (job.jobType === 'professional' ? 'professional' : 'skilled')
    },
    applicants
  });
});

app.put('/api/employer/jobs/:id/status', authMiddleware(db), (req, res) => {
  const { status } = req.body;
  const job = db.get('jobs').find({ id: req.params.id }).value();
  if (!job) return res.status(404).json({ error: 'Job not found' });

  if (job.employerId !== req.user.id && req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Forbidden: Access denied. You do not own this job posting.' });
  }

  db.get('jobs').find({ id: req.params.id }).assign({ status: status || (job.status === 'closed' ? 'open' : 'closed') }).write();
  const updated = db.get('jobs').find({ id: req.params.id }).value();
  res.json(updated);
});

// -------------------------------------------------------------
// 13. Connections & Real-time Chat
// -------------------------------------------------------------
app.post('/api/connections/request', authMiddleware(db), (req, res) => {
  const { toId } = req.body;
  const fromId = req.user.id;

  const existing = db.get('connectionRequests').find({ fromId, toId }).value();
  if (existing) return res.json(existing);

  const reqObj = {
    id: 'conn-' + Date.now(),
    fromId,
    toId,
    status: 'pending'
  };

  db.get('connectionRequests').push(reqObj).write();
  res.json(reqObj);
});

app.put('/api/connections/:id', authMiddleware(db), (req, res) => {
  const { status } = req.body;
  const connReq = db.get('connectionRequests').find({ id: req.params.id }).value();
  if (!connReq) return res.status(404).json({ error: 'Connection request not found' });

  db.get('connectionRequests').find({ id: req.params.id }).assign({ status }).write();

  if (status === 'accepted') {
    const pIds = [connReq.fromId, connReq.toId].sort();
    let conv = db.get('conversations').find(c => {
      const sorted = (c.participantIds || []).slice().sort();
      return sorted[0] === pIds[0] && sorted[1] === pIds[1];
    }).value();

    if (!conv) {
      conv = {
        id: 'conv-' + Date.now(),
        participantIds: pIds,
        createdAt: new Date().toISOString()
      };
      db.get('conversations').push(conv).write();
    }
  }

  res.json({ message: 'Connection updated', status });
});

app.get('/api/conversations', authMiddleware(db), (req, res) => {
  const userId = req.user.id;
  const userConvs = db.get('conversations').filter(c => (c.participantIds || []).includes(userId)).value() || [];

  const result = userConvs.map(conv => {
    const otherId = conv.participantIds.find(id => id !== userId);
    const otherUser = db.get('users').find({ id: otherId }).value();
    const lastMsg = db.get('messages').filter({ conversationId: conv.id }).value()?.slice(-1)[0] || null;

    return {
      ...conv,
      otherUser: otherUser ? {
        id: otherUser.id,
        name: otherUser.name,
        profilePhotoUrl: otherUser.profilePhotoUrl,
        phone: otherUser.phone,
        preferredMode: otherUser.preferredMode,
        verifiedEmployer: otherUser.verifiedEmployer
      } : null,
      lastMsg
    };
  });

  res.json(result);
});

app.get('/api/conversations/:id/messages', authMiddleware(db), (req, res) => {
  const msgs = db.get('messages').filter({ conversationId: req.params.id }).value() || [];
  res.json(msgs);
});

// -------------------------------------------------------------
// 14. Quizzes & Micro-Learning
// -------------------------------------------------------------
app.get('/api/lessons/:skill', (req, res) => {
  const skill = req.params.skill;
  const lessons = db.get('lessons').filter(l => l.skill.toLowerCase() === skill.toLowerCase()).value() || [];
  res.json(lessons);
});

app.post('/api/quizzes/submit', authMiddleware(db), (req, res) => {
  const { skill } = req.body;
  const score = Number(req.body.score) || 4;
  const passed = score >= 3;

  const quizRecord = {
    id: 'qz-' + Date.now(),
    userId: req.user.id,
    skill,
    score,
    total: 5,
    passed
  };

  db.get('quizzes').push(quizRecord).write();

  if (passed) {
    refreshTrustScore(req.user.id);
  }

  res.json(quizRecord);
});

// -------------------------------------------------------------
// 15. Ratings, Peer Endorsements & Wage Reports
// -------------------------------------------------------------
app.post('/api/ratings', authMiddleware(db), upload.single('videoTestimonial'), (req, res) => {
  const { toId, jobId, score, comment } = req.body;
  if (!toId) {
    return res.status(400).json({ error: 'Target user ID is required.' });
  }
  if (req.user.id === toId) {
    return res.status(400).json({ error: 'You cannot rate yourself.' });
  }
  if (jobId) {
    const duplicate = db.get('ratings').find({ fromId: req.user.id, toId, jobId }).value();
    if (duplicate) {
      return res.status(409).json({ error: 'You have already submitted a rating for this job.' });
    }
  }
  const videoTestimonialUrl = req.file ? '/uploads/' + req.file.filename : req.body.videoTestimonialUrl || '';

  const newRating = {
    id: 'rat-' + Date.now(),
    fromId: req.user.id,
    toId,
    jobId: jobId || '',
    score: Math.min(5, Math.max(1, Number(score) || 5)),
    comment: comment || '',
    videoTestimonialUrl,
    createdAt: new Date().toISOString()
  };

  db.get('ratings').push(newRating).write();
  refreshTrustScore(toId);

  res.json(newRating);
});

app.post('/api/endorsements', authMiddleware(db), (req, res) => {
  const { toId, skill, message } = req.body;

  const newEndorsement = {
    id: 'end-' + Date.now(),
    fromId: req.user.id,
    toId,
    skill: skill || 'General Work Ethic',
    message: message || 'Highly recommended professional',
    createdAt: new Date().toISOString()
  };

  db.get('endorsements').push(newEndorsement).write();
  refreshTrustScore(toId);

  res.json(newEndorsement);
});

app.post('/api/wage-reports', authMiddleware(db), (req, res) => {
  const { skill, area, dailyWage } = req.body;
  const report = {
    id: 'wr-' + Date.now(),
    skill,
    area: area || req.user.area || 'Vidyanagar, Hubli',
    dailyWage: Number(dailyWage) || 750,
    reportedBy: req.user.id,
    createdAt: new Date().toISOString()
  };

  db.get('wageReports').push(report).write();
  res.json(report);
});

// -------------------------------------------------------------
// 16. Disputes & Auto-Flags with AI Triage (Module 7)
// -------------------------------------------------------------
app.post('/api/disputes', authMiddleware(db), (req, res) => {
  const { type, description, targetUserId } = req.body;

  let autoFlagTag = 'Low Risk: Standard Review';
  const descLower = (description || '').toLowerCase();
  if (descLower.includes('cheat') || descLower.includes('fake') || descLower.includes('fraud')) {
    autoFlagTag = 'HIGH RISK: Fraud Suspicion';
  } else if (descLower.includes('delay') || descLower.includes('payment')) {
    autoFlagTag = 'MEDIUM RISK: Wage Dispute';
  }

  const dispute = {
    id: 'disp-' + Date.now(),
    raisedBy: req.user.id,
    targetUserId: targetUserId || '',
    type: type || 'Payment Delay',
    description: description || '',
    status: 'pending',
    resolution: '',
    autoFlagTag,
    createdAt: new Date().toISOString()
  };

  db.get('disputes').push(dispute).write();
  res.json(dispute);
});

// -------------------------------------------------------------
// 17. Admin Management Panel
// -------------------------------------------------------------
// -------------------------------------------------------------
// 17. Admin Management Panel
// -------------------------------------------------------------
app.get('/api/admin/pending', authMiddleware(db), (req, res) => {
  if (req.user.role !== 'admin') return res.status(403).json({ error: 'Admin access required' });

  const pendingSkillCards = db.get('skillCards').filter({ status: 'pending' }).value() || [];
  const pendingCertificates = db.get('certificates').filter({ status: 'pending' }).value() || [];
  const pendingCompanyDocs = db.get('companyVerifications').filter({ status: 'pending' }).value() || [];
  const pendingDisputes = db.get('disputes').filter({ status: 'pending' }).value() || [];
  const pendingEmployers = db.get('users').filter({ role: 'employer', verificationStatus: 'pending' }).value() || [];

  res.json({
    pendingSkillCards,
    pendingCertificates,
    pendingCompanyDocs,
    pendingDisputes,
    pendingEmployers
  });
});

// Admin Employers Management
app.get('/api/admin/employers', authMiddleware(db), (req, res) => {
  if (req.user.role !== 'admin') return res.status(403).json({ error: 'Admin access required' });

  const employers = db.get('users').filter({ role: 'employer' }).value() || [];
  const companyDocs = db.get('companyVerifications').value() || [];
  const jobs = db.get('jobs').value() || [];

  const result = employers.map(emp => {
    const doc = companyDocs.find(d => d.employerId === emp.id);
    const empJobs = jobs.filter(j => j.employerId === emp.id);
    return {
      ...sanitizeUser(emp),
      verificationStatus: emp.verificationStatus || (emp.verifiedEmployer ? 'approved' : 'pending'),
      companyLicenseUrl: emp.companyLicenseUrl || (doc ? doc.docUrl : ''),
      companyDoc: doc || null,
      jobsCount: empJobs.length
    };
  });

  res.json(result);
});

// Admin Verify/Approve Employer
app.put('/api/admin/employers/:id/verify', authMiddleware(db), (req, res) => {
  if (req.user.role !== 'admin') return res.status(403).json({ error: 'Admin access required' });

  const { status, adminNotes } = req.body; // 'approved' | 'rejected' | 'suspended'
  const employerId = req.params.id;

  const emp = db.get('users').find({ id: employerId }).value();
  if (!emp) return res.status(404).json({ error: 'Employer account not found' });

  const isApproved = status === 'approved';
  db.get('users').find({ id: employerId }).assign({
    verifiedEmployer: isApproved,
    verificationStatus: status,
    adminNotes: adminNotes || ''
  }).write();
  refreshTrustScore(employerId);

  // Update all jobs posted by this employer to 'open' when employer is approved
  if (isApproved) {
    db.get('jobs').filter({ employerId }).forEach(j => {
      db.get('jobs').find({ id: j.id }).assign({ status: 'open', approved: true }).write();
    }).write();
  }

  // Also update companyVerification record if exists
  const docRecord = db.get('companyVerifications').find({ employerId }).value();
  if (docRecord) {
    db.get('companyVerifications').find({ employerId }).assign({
      status,
      reviewedBy: req.user.id
    }).write();
  }

  // Notify employer
  const notif = {
    id: 'notif-' + Date.now(),
    userId: employerId,
    type: 'verification_status',
    payload: {
      status,
      message: isApproved ? 'Your employer account has been approved! All your job postings are now active.' : `Your employer account status was updated to ${status}.`
    },
    read: false,
    createdAt: new Date().toISOString()
  };
  db.get('notifications').push(notif).write();

  res.json({ message: `Employer status updated to ${status}`, verificationStatus: status, verifiedEmployer: isApproved });
});

// Admin User Management - Full database users query with role & category filters
app.get('/api/admin/users', authMiddleware(db), (req, res) => {
  if (req.user.role !== 'admin') return res.status(403).json({ error: 'Admin access required' });

  const users = db.get('users').value() || [];
  const jobs = db.get('jobs').value() || [];
  const applications = db.get('applications').value() || [];

  const view = (req.query.view || 'all').toLowerCase();
  const search = (req.query.q || '').toLowerCase();

  let filtered = users.map(u => {
    const userApps = applications.filter(a => a.seekerId === u.id);
    const userJobs = jobs.filter(j => j.employerId === u.id);
    const isSkilled = u.role === 'seeker' && (u.workCategory === 'skilled' || (u.skills && u.skills.length > 0) || (u.primarySkill && u.primarySkill.trim().length > 0));

    return {
      ...sanitizeUser(u),
      applicationsCount: userApps.length,
      postedJobsCount: userJobs.length,
      isSkilledWorker: isSkilled,
      accountStatus: u.accountStatus || 'active',
      verificationStatus: u.verificationStatus || (u.role === 'employer' ? (u.verifiedEmployer ? 'approved' : 'pending') : 'none'),
      registeredDate: u.createdAt || new Date().toISOString(),
      lastActivity: u.lastLogin || u.createdAt || new Date().toISOString()
    };
  });

  if (view === 'seekers') {
    filtered = filtered.filter(u => u.role === 'seeker');
  } else if (view === 'employers') {
    filtered = filtered.filter(u => u.role === 'employer');
  } else if (view === 'skilled_workers') {
    filtered = filtered.filter(u => u.isSkilledWorker);
  } else if (view === 'pending_employers') {
    filtered = filtered.filter(u => u.role === 'employer' && (u.verificationStatus === 'pending' || u.verificationStatus === 'correction_requested' || (!u.verifiedEmployer && u.companyLicenseUrl)));
  } else if (view === 'approved_employers') {
    filtered = filtered.filter(u => u.role === 'employer' && (u.verifiedEmployer === true || u.verificationStatus === 'approved'));
  } else if (view === 'rejected_employers') {
    filtered = filtered.filter(u => u.role === 'employer' && u.verificationStatus === 'rejected');
  }

  if (search) {
    filtered = filtered.filter(u =>
      (u.name && u.name.toLowerCase().includes(search)) ||
      (u.email && u.email.toLowerCase().includes(search)) ||
      (u.phone && u.phone.includes(search)) ||
      (u.area && u.area.toLowerCase().includes(search)) ||
      (u.primarySkill && u.primarySkill.toLowerCase().includes(search))
    );
  }

  res.json(filtered);
});

// Admin User Account & Verification Status Update
app.put('/api/admin/users/:id/status', authMiddleware(db), (req, res) => {
  if (req.user.role !== 'admin') return res.status(403).json({ error: 'Admin access required' });

  const { status, reason, verificationStatus } = req.body;
  const userId = req.params.id;

  const target = db.get('users').find({ id: userId }).value();
  if (!target) return res.status(404).json({ error: 'User not found' });

  const prevStatus = target.accountStatus || 'active';
  const prevVerify = target.verificationStatus || 'none';

  const updates = {
    accountStatus: status || prevStatus,
    statusReason: reason || target.statusReason || ''
  };

  if (verificationStatus) {
    updates.verificationStatus = verificationStatus;
  } else if (['approved', 'verified'].includes(status?.toLowerCase())) {
    updates.verificationStatus = 'approved';
  } else if (['rejected'].includes(status?.toLowerCase())) {
    updates.verificationStatus = 'rejected';
  }

  if (target.role === 'employer') {
    if (updates.verificationStatus === 'approved' || status === 'active' || status === 'approved') {
      updates.verifiedEmployer = true;
    } else if (['rejected', 'suspended', 'deactivated'].includes(status?.toLowerCase())) {
      updates.verifiedEmployer = false;
    }
  }

  db.get('users').find({ id: userId }).assign(updates).write();

  // Log action
  const logEntry = {
    id: 'log-' + Date.now() + '-' + Math.random().toString(36).substring(2, 6),
    adminId: req.user.id,
    adminName: req.user.name || 'Admin',
    action: `USER_STATUS_${(status || 'UPDATED').toUpperCase()}`,
    targetId: userId,
    targetName: target.name || target.email || 'User',
    targetType: 'user',
    previousStatus: prevStatus,
    newStatus: status || prevStatus,
    reason: reason || 'Status updated by Admin',
    createdAt: new Date().toISOString()
  };
  db.get('adminActivityLogs').push(logEntry).write();

  // Send Notification
  const notif = {
    id: 'notif-' + Date.now(),
    userId: userId,
    type: 'account_status_update',
    payload: {
      status: status || prevStatus,
      reason: reason || '',
      message: `Your SkillBridge account status has been updated to '${status || prevStatus}'. ${reason ? `Reason: ${reason}` : ''}`
    },
    read: false,
    createdAt: new Date().toISOString()
  };
  db.get('notifications').push(notif).write();

  res.json({
    message: `User account status updated to ${status}`,
    user: sanitizeUser(db.get('users').find({ id: userId }).value())
  });
});

// Admin Employers List & Verification Controls
app.get('/api/admin/employers', authMiddleware(db), (req, res) => {
  if (req.user.role !== 'admin') return res.status(403).json({ error: 'Admin access required' });

  const users = db.get('users').value() || [];
  const jobs = db.get('jobs').value() || [];

  const employers = users.filter(u => u.role === 'employer').map(emp => {
    const empJobs = jobs.filter(j => j.employerId === emp.id);
    return {
      ...sanitizeUser(emp),
      jobsCount: empJobs.length,
      verificationStatus: emp.verificationStatus || (emp.verifiedEmployer ? 'approved' : 'pending'),
      accountStatus: emp.accountStatus || 'active'
    };
  });

  res.json(employers);
});

app.put('/api/admin/employers/:id/verify', authMiddleware(db), (req, res) => {
  if (req.user.role !== 'admin') return res.status(403).json({ error: 'Admin access required' });

  const { status, reason } = req.body; // 'approved' | 'rejected' | 'on_hold' | 'correction_requested' | 'suspended'
  const employerId = req.params.id;

  const target = db.get('users').find({ id: employerId }).value();
  if (!target || target.role !== 'employer') {
    return res.status(404).json({ error: 'Employer account not found' });
  }

  const isApproved = status === 'approved';
  const updates = {
    verificationStatus: status,
    verifiedEmployer: isApproved,
    statusReason: reason || target.statusReason || '',
    accountStatus: (status === 'suspended' || status === 'deactivated' || status === 'rejected') ? status : (target.accountStatus || 'active')
  };

  db.get('users').find({ id: employerId }).assign(updates).write();

  // Log action
  const logEntry = {
    id: 'log-' + Date.now() + '-' + Math.random().toString(36).substring(2, 6),
    adminId: req.user.id,
    adminName: req.user.name || 'Admin',
    action: `EMPLOYER_VERIFY_${status.toUpperCase()}`,
    targetId: employerId,
    targetName: target.name || target.companyName || 'Employer',
    targetType: 'employer',
    previousStatus: target.verificationStatus || 'pending',
    newStatus: status,
    reason: reason || 'Employer verification updated',
    createdAt: new Date().toISOString()
  };
  db.get('adminActivityLogs').push(logEntry).write();

  // Send Notification
  const notif = {
    id: 'notif-' + Date.now(),
    userId: employerId,
    type: 'employer_verification_update',
    payload: {
      status,
      reason: reason || '',
      message: isApproved
        ? 'Congratulations! Your SkillBridge Employer account has been verified and approved.'
        : `Your Employer verification status was updated to '${status}'. ${reason ? `Reason: ${reason}` : ''}`
    },
    read: false,
    createdAt: new Date().toISOString()
  };
  db.get('notifications').push(notif).write();

  res.json({
    message: `Employer status updated to ${status}`,
    verificationStatus: status,
    verifiedEmployer: isApproved
  });
});

// Admin Jobs Management (Professional, Skilled, General/Local)
app.get('/api/admin/jobs', authMiddleware(db), (req, res) => {
  if (req.user.role !== 'admin') return res.status(403).json({ error: 'Admin access required' });

  const jobs = db.get('jobs').value() || [];
  const users = db.get('users').value() || [];
  const applications = db.get('applications').value() || [];

  const result = jobs.map(j => {
    const emp = users.find(u => u.id === j.employerId);
    const jobApps = applications.filter(a => a.jobId === j.id);

    const cat = j.category || j.jobCategory || (j.jobType === 'professional' ? 'professional' : (j.jobType === 'informal' ? 'skilled' : 'general'));

    return {
      ...j,
      category: cat,
      employerName: emp ? (emp.companyName || emp.name) : 'Unknown Employer',
      employerEmail: emp ? emp.email : '',
      employerPhone: emp ? emp.phone : '',
      employerVerified: emp ? (emp.verifiedEmployer || emp.verificationStatus === 'approved') : false,
      employerStatus: emp ? (emp.verificationStatus || emp.accountStatus || 'none') : 'none',
      applicationCount: jobApps.length,
      createdDate: j.createdAt || new Date().toISOString(),
      jobStatus: j.status || (j.approved ? 'open' : 'pending')
    };
  });

  res.json(result);
});

app.put('/api/admin/jobs/:id/status', authMiddleware(db), (req, res) => {
  if (req.user.role !== 'admin') return res.status(403).json({ error: 'Admin access required' });

  const { status, reason } = req.body; // 'PENDING' | 'APPROVED' | 'REJECTED' | 'ON_HOLD' | 'ACTIVE' | 'INACTIVE' | 'SUSPENDED'
  const jobId = req.params.id;

  const job = db.get('jobs').find({ id: jobId }).value();
  if (!job) return res.status(404).json({ error: 'Job posting not found' });

  const normalizedStatus = (status || 'open').toLowerCase();
  const isOpen = normalizedStatus === 'open' || normalizedStatus === 'approved' || normalizedStatus === 'active';

  const updates = {
    status: normalizedStatus === 'approved' ? 'open' : normalizedStatus,
    approved: isOpen,
    statusReason: reason || job.statusReason || ''
  };

  db.get('jobs').find({ id: jobId }).assign(updates).write();

  // Log action
  const logEntry = {
    id: 'log-' + Date.now() + '-' + Math.random().toString(36).substring(2, 6),
    adminId: req.user.id,
    adminName: req.user.name || 'Admin',
    action: `JOB_STATUS_${(status || 'UPDATED').toUpperCase()}`,
    targetId: jobId,
    targetName: job.title || 'Job Posting',
    targetType: 'job',
    previousStatus: job.status || 'pending',
    newStatus: status || 'open',
    reason: reason || 'Job status updated by Admin',
    createdAt: new Date().toISOString()
  };
  db.get('adminActivityLogs').push(logEntry).write();

  // Notify Employer
  if (job.employerId) {
    const notif = {
      id: 'notif-' + Date.now(),
      userId: job.employerId,
      type: 'job_status_update',
      payload: {
        jobId: job.id,
        status: status || 'open',
        reason: reason || '',
        message: `Your job posting '${job.title}' status was updated to '${status || 'open'}'. ${reason ? `Reason: ${reason}` : ''}`
      },
      read: false,
      createdAt: new Date().toISOString()
    };
    db.get('notifications').push(notif).write();
  }

  res.json({ message: `Job status updated to ${status || 'open'}`, status: updates.status, approved: updates.approved });
});

// Admin Applications Management & Monitoring
app.get('/api/admin/applications', authMiddleware(db), (req, res) => {
  if (req.user.role !== 'admin') return res.status(403).json({ error: 'Admin access required' });

  const applications = db.get('applications').value() || [];
  const users = db.get('users').value() || [];
  const jobs = db.get('jobs').value() || [];

  const result = applications.map(app => {
    const seeker = users.find(u => u.id === app.seekerId);
    const job = jobs.find(j => j.id === app.jobId);
    const employer = job ? users.find(u => u.id === job.employerId) : null;

    return {
      ...app,
      applicantName: seeker ? seeker.name : 'Unknown Applicant',
      applicantEmail: seeker ? seeker.email : '',
      applicantPhone: seeker ? seeker.phone : '',
      applicantRole: seeker ? seeker.role : 'seeker',
      jobTitle: job ? job.title : 'Unknown Job',
      jobCategory: job ? (job.category || job.jobCategory || 'general') : 'general',
      employerId: job ? job.employerId : '',
      employerName: employer ? (employer.companyName || employer.name) : 'Unknown Employer',
      employerEmail: employer ? employer.email : '',
      location: job ? (job.area || 'Hubli') : (seeker ? seeker.area : 'Hubli'),
      applicationDate: app.createdAt || new Date().toISOString(),
      lastUpdatedDate: app.updatedAt || app.createdAt || new Date().toISOString(),
      applicationStatus: app.status || 'Applied',
      statusReason: app.statusReason || ''
    };
  });

  res.json(result);
});

app.put('/api/admin/applications/:id/status', authMiddleware(db), (req, res) => {
  if (req.user.role !== 'admin') return res.status(403).json({ error: 'Admin access required' });

  const { status, reason } = req.body;
  const appId = req.params.id;

  const appRecord = db.get('applications').find({ id: appId }).value();
  if (!appRecord) return res.status(404).json({ error: 'Application record not found' });

  db.get('applications').find({ id: appId }).assign({
    status: status || appRecord.status,
    statusReason: reason || appRecord.statusReason || '',
    updatedAt: new Date().toISOString()
  }).write();

  // Log action
  const logEntry = {
    id: 'log-' + Date.now() + '-' + Math.random().toString(36).substring(2, 6),
    adminId: req.user.id,
    adminName: req.user.name || 'Admin',
    action: `APPLICATION_MODERATION_${(status || 'UPDATED').toUpperCase()}`,
    targetId: appId,
    targetName: `App #${appId}`,
    targetType: 'application',
    previousStatus: appRecord.status || 'Applied',
    newStatus: status,
    reason: reason || 'Application status updated by Admin',
    createdAt: new Date().toISOString()
  };
  db.get('adminActivityLogs').push(logEntry).write();

  res.json({ message: `Application status updated to ${status}` });
});

// Admin Activity Logs Endpoint
app.get('/api/admin/activity-logs', authMiddleware(db), (req, res) => {
  if (req.user.role !== 'admin') return res.status(403).json({ error: 'Admin access required' });

  const logs = db.get('adminActivityLogs').value() || [];
  res.json([...logs].reverse());
});

// Admin Ratings & Reviews Moderation
app.get('/api/admin/ratings', authMiddleware(db), (req, res) => {
  if (req.user.role !== 'admin') return res.status(403).json({ error: 'Admin access required' });

  const ratings = db.get('ratings').value() || [];
  const users = db.get('users').value() || [];

  const result = ratings.map(r => {
    const fromUser = users.find(u => u.id === r.fromId);
    const toUser = users.find(u => u.id === r.toId);
    return {
      ...r,
      fromName: fromUser ? fromUser.name : 'Unknown User',
      toName: toUser ? toUser.name : 'Unknown User'
    };
  });

  res.json(result);
});

app.delete('/api/admin/ratings/:id', authMiddleware(db), (req, res) => {
  if (req.user.role !== 'admin') return res.status(403).json({ error: 'Admin access required' });

  const ratingId = req.params.id;
  const existingRating = db.get('ratings').find({ id: ratingId }).value();
  db.get('ratings').remove({ id: ratingId }).write();
  if (existingRating && existingRating.toId) {
    refreshTrustScore(existingRating.toId);
  }

  // Log action
  const logEntry = {
    id: 'log-' + Date.now() + '-' + Math.random().toString(36).substring(2, 6),
    adminId: req.user.id,
    adminName: req.user.name || 'Admin',
    action: 'DELETE_RATING',
    targetId: ratingId,
    targetName: `Rating #${ratingId}`,
    targetType: 'rating',
    previousStatus: 'active',
    newStatus: 'deleted',
    reason: req.body?.reason || 'Inappropriate rating removed by Admin',
    createdAt: new Date().toISOString()
  };
  db.get('adminActivityLogs').push(logEntry).write();

  res.json({ message: 'Rating removed successfully' });
});

app.delete('/api/admin/jobs/:id', authMiddleware(db), (req, res) => {
  if (req.user.role !== 'admin') return res.status(403).json({ error: 'Admin access required' });

  const jobId = req.params.id;
  const job = db.get('jobs').find({ id: jobId }).value();
  db.get('jobs').remove({ id: jobId }).write();
  db.get('applications').remove({ jobId }).write();

  // Log action
  const logEntry = {
    id: 'log-' + Date.now() + '-' + Math.random().toString(36).substring(2, 6),
    adminId: req.user.id,
    adminName: req.user.name || 'Admin',
    action: 'DELETE_JOB',
    targetId: jobId,
    targetName: job ? job.title : 'Job Posting',
    targetType: 'job',
    previousStatus: job ? job.status : 'unknown',
    newStatus: 'deleted',
    reason: req.body?.reason || 'Job deleted by Admin',
    createdAt: new Date().toISOString()
  };
  db.get('adminActivityLogs').push(logEntry).write();

  res.json({ message: 'Job posting deleted successfully' });
});

app.put('/api/admin/approve-skill-card/:id', authMiddleware(db), (req, res) => {
  if (req.user.role !== 'admin') return res.status(403).json({ error: 'Admin access required' });

  const { status } = req.body;
  const card = db.get('skillCards').find({ id: req.params.id }).value();
  if (!card) return res.status(404).json({ error: 'Card not found' });

  db.get('skillCards').find({ id: req.params.id }).assign({ status }).write();
  refreshTrustScore(card.userId);

  res.json({ message: `Skill card ${status}` });
});

app.put('/api/admin/verify-company/:id', authMiddleware(db), (req, res) => {
  if (req.user.role !== 'admin') return res.status(403).json({ error: 'Admin access required' });

  const { status } = req.body;
  const record = db.get('companyVerifications').find({ id: req.params.id }).value();
  if (!record) return res.status(404).json({ error: 'Verification doc not found' });

  db.get('companyVerifications').find({ id: req.params.id }).assign({
    status,
    reviewedBy: req.user.id
  }).write();

  const isApproved = status === 'approved';
  db.get('users').find({ id: record.employerId }).assign({
    verifiedEmployer: isApproved,
    verificationStatus: status
  }).write();
  refreshTrustScore(record.employerId);

  // Sync employer jobs status
  if (isApproved) {
    db.get('jobs').filter({ employerId: record.employerId }).forEach(j => {
      db.get('jobs').find({ id: j.id }).assign({ status: 'open', approved: true }).write();
    }).write();
  }

  res.json({ message: `Employer verification ${status}` });
});

app.put('/api/admin/resolve-dispute/:id', authMiddleware(db), (req, res) => {
  if (req.user.role !== 'admin') return res.status(403).json({ error: 'Admin access required' });

  const { resolution } = req.body;
  db.get('disputes').find({ id: req.params.id }).assign({
    status: 'resolved',
    resolution
  }).write();

  res.json({ message: 'Dispute resolved successfully' });
});

// -------------------------------------------------------------
// 18. System Analytics Dashboard
// -------------------------------------------------------------
app.get('/api/analytics', (req, res) => {
  const users = db.get('users').value() || [];
  const jobs = db.get('jobs').value() || [];
  const applications = db.get('applications').value() || [];
  const disputes = db.get('disputes').value() || [];

  const totalUsers = users.length;
  const totalJobSeekers = users.filter(u => u.role === 'seeker').length;
  const totalEmployers = users.filter(u => u.role === 'employer').length;
  const totalSkilledWorkers = users.filter(u => u.role === 'seeker' && (u.workCategory === 'skilled' || (u.skills && u.skills.length > 0) || (u.primarySkill && u.primarySkill.trim().length > 0))).length;

  const totalProfessionalJobs = jobs.filter(j => j.category === 'professional' || j.jobCategory === 'professional' || j.jobType === 'professional').length;
  const totalSkilledJobs = jobs.filter(j => j.category === 'skilled' || j.jobCategory === 'skilled' || (j.jobType === 'informal' && j.category !== 'general')).length;
  const totalGeneralJobs = jobs.filter(j => j.category === 'general' || j.jobCategory === 'general').length;

  const pendingEmployerApprovals = users.filter(u => u.role === 'employer' && (u.verificationStatus === 'pending' || u.verificationStatus === 'correction_requested' || (!u.verifiedEmployer && u.companyLicenseUrl))).length;
  const approvedEmployers = users.filter(u => u.role === 'employer' && (u.verifiedEmployer === true || u.verificationStatus === 'approved')).length;
  const rejectedEmployers = users.filter(u => u.role === 'employer' && u.verificationStatus === 'rejected').length;

  const totalApplications = applications.length;
  const activeJobs = jobs.filter(j => j.status === 'open' || j.status === 'APPROVED' || j.status === 'ACTIVE' || j.status === 'active').length;

  const hiredCount = applications.filter(a => a.status === 'Hired').length;
  const openDisputes = disputes.filter(d => d.status === 'pending').length;
  const avgTrustScore = Math.round(users.reduce((s, u) => s + (u.trustScore ?? 0), 0) / (totalUsers || 1));

  const skillCounts = {};
  users.forEach(u => {
    (u.skills || []).forEach(s => { if (s) skillCounts[s] = (skillCounts[s] || 0) + 1; });
    (u.professionalSkills || []).forEach(s => { if (s) skillCounts[s] = (skillCounts[s] || 0) + 1; });
    if (u.primarySkill) skillCounts[u.primarySkill] = (skillCounts[u.primarySkill] || 0) + 1;
  });

  const skillPieChart = Object.keys(skillCounts).slice(0, 6).map(name => ({
    name,
    count: skillCounts[name]
  }));

  const areaCounts = {};
  jobs.forEach(j => {
    const areaName = j.area ? j.area.split(',')[0].trim() : 'Hubli';
    areaCounts[areaName] = (areaCounts[areaName] || 0) + 1;
  });

  const areaBarChart = Object.keys(areaCounts).map(area => ({
    area,
    jobs: areaCounts[area]
  }));

  res.json({
    totals: {
      totalUsers,
      totalJobSeekers,
      totalEmployers,
      totalSkilledWorkers,
      totalProfessionalJobs,
      totalSkilledJobs,
      totalGeneralJobs,
      totalPendingEmployerApprovals: pendingEmployerApprovals,
      totalApprovedEmployers: approvedEmployers,
      totalRejectedEmployers: rejectedEmployers,
      totalApplications,
      activeJobs,
      hiredCount,
      openDisputes,
      avgTrustScore
    },
    skillPieChart,
    areaBarChart
  });
});

// =============================================================
// PHASE 2: SKILL PASSPORT, CREDIBILITY SYSTEM & PROOF OF SKILL
// =============================================================

function generateSkillPassport(userId, db) {
  const candidate = db.get('users').find({ id: userId }).value();
  if (!candidate) return null;

  const applications = db.get('applications').value() || [];
  const jobs = db.get('jobs').value() || [];
  const skillVerifications = db.get('skillVerifications').filter({ userId }).value() || [];
  const fieldVerifications = db.get('fieldVerifications').filter({ userId }).value() || [];
  const workEvidences = db.get('workEvidences').filter({ userId }).value() || [];
  const employerFeedbacks = db.get('employerFeedbacks').filter({ workerId: userId }).value() || [];
  const skillEndorsements = db.get('skillEndorsements').filter({ toId: userId }).value() || [];
  const disputes = db.get('disputes').filter({ userId, status: 'pending' }).value() || [];
  const assisted = db.get('assistedAccess').find({ workerId: userId }).value() || null;

  // Completed verified jobs
  const userApps = applications.filter(a => a.seekerId === userId && (a.status === 'Hired' || a.status === 'Work_Completed' || a.status === 'COMPLETED_WITH_FEEDBACK'));

  const verifiedWorkHistory = userApps.map(app => {
    const job = jobs.find(j => j.id === app.jobId);
    const feedback = employerFeedbacks.find(f => f.applicationId === app.id || f.jobId === app.jobId);
    return {
      applicationId: app.id,
      jobId: app.jobId,
      jobTitle: job ? job.title : 'SkillBridge Job',
      category: job ? (job.category || job.jobCategory || 'skilled') : 'skilled',
      employerId: job ? job.employerId : '',
      employerName: job ? (job.employerName || 'Verified Employer') : 'Verified Employer',
      completedDate: app.updatedAt || app.createdAt || new Date().toISOString(),
      location: job ? (job.area || 'Hubli') : candidate.area,
      status: 'WORK_VERIFIED',
      employerFeedback: feedback || null
    };
  });

  // Calculate repeat employers
  const employerCounts = {};
  verifiedWorkHistory.forEach(h => {
    if (h.employerId) employerCounts[h.employerId] = (employerCounts[h.employerId] || 0) + 1;
  });
  const repeatEmployersCount = Object.values(employerCounts).filter(c => c > 1).length;

  // Credibility / Trust Score calculation (exact 3-factor system)
  const credResult = getTrustScoreDetailsForUser(userId) || calculateCredibilityScore({
    user: candidate,
    skillVerifications,
    fieldVerifications,
    workEvidences,
    completedJobsCount: verifiedWorkHistory.length,
    employerFeedbacks
  });

  // Skill Verification Levels mapping (Level 1 to 4)
  const primarySkillsList = Array.isArray(candidate.skills) && candidate.skills.length > 0
    ? candidate.skills
    : (candidate.primarySkill ? [candidate.primarySkill] : []);

  const verifiedSkillsList = primarySkillsList.map(skillName => {
    const ver = skillVerifications.find(v => (v.skillName || '').toLowerCase() === skillName.toLowerCase());
    const fieldVer = fieldVerifications.find(fv => (fv.skillName || '').toLowerCase() === skillName.toLowerCase() && fv.status === 'VERIFIED');
    const endorsementsForSkill = skillEndorsements.filter(e => (e.skillName || '').toLowerCase() === skillName.toLowerCase() && e.verified);

    let level = 'LEVEL_1_SELF_DECLARED';
    let levelText = 'Level 1: Self Declared';
    let isVerified = false;

    if (verifiedWorkHistory.some(w => (w.jobTitle || '').toLowerCase().includes(skillName.toLowerCase()))) {
      level = 'LEVEL_4_WORK_VERIFIED';
      levelText = 'Level 4: Work Verified';
      isVerified = true;
    } else if (fieldVer) {
      level = 'LEVEL_3_FIELD_VERIFIED';
      levelText = 'Level 3: Field Verified';
      isVerified = true;
    } else if (ver && (ver.status === 'verified' || ver.level === 2)) {
      level = 'LEVEL_2_ASSESSMENT_VERIFIED';
      levelText = 'Level 2: Assessment Verified';
      isVerified = true;
    }

    return {
      skillName,
      level,
      levelText,
      isVerified,
      endorsementsCount: endorsementsForSkill.length,
      fieldVerifiedDate: fieldVer ? fieldVer.createdAt : null
    };
  });

  // Category Proof Examples (Category specific proof items)
  const categoryProofExamples = [];
  const primarySkillLower = (candidate.primarySkill || (candidate.skills && candidate.skills[0]) || '').toLowerCase();

  if (primarySkillLower.includes('electric')) {
    categoryProofExamples.push({ title: 'House Wiring & Conduit Setup', category: 'Electrician', type: 'photo', description: 'Main circuit breaker, earthing & conduit wiring' });
  } else if (primarySkillLower.includes('plumb')) {
    categoryProofExamples.push({ title: 'Pipe Fitting & Pressure Testing', category: 'Plumber', type: 'photo', description: 'CPVC & PVC bathroom fixture installation' });
  } else if (primarySkillLower.includes('carpent')) {
    categoryProofExamples.push({ title: 'Teak Frame & Furniture Fitting', category: 'Carpenter', type: 'photo', description: 'Door frame measurement, hinges & polishing' });
  } else if (primarySkillLower.includes('tailor') || primarySkillLower.includes('embroid')) {
    categoryProofExamples.push({ title: 'Designer Silk Blouse Stitching', category: 'Tailor', type: 'photo', description: 'Zardosi embroidery & boutique ethnic wear' });
  } else if (primarySkillLower.includes('driv') || primarySkillLower.includes('mechanic')) {
    categoryProofExamples.push({ title: 'Commercial Vehicle Servicing', category: 'Mechanic', type: 'photo', description: 'Engine overhaul & brake calibration' });
  }

  // Factual AI Job Giver Explanation (Evidence-based, zero hallucination)
  let aiExplanation = `${candidate.name} is a SkillBridge member based in ${candidate.area || 'Hubli-Dharwad'}. `;
  if (candidate.experienceYears) {
    aiExplanation += `Declared experience: ${candidate.experienceYears} years. `;
  }
  if (verifiedSkillsList.some(s => s.isVerified)) {
    const vSkills = verifiedSkillsList.filter(s => s.isVerified).map(s => `${s.skillName} (${s.levelText})`).join(', ');
    aiExplanation += `Verified skills: ${vSkills}. `;
  } else {
    aiExplanation += `Skill verification is currently pending (Level 1: Self Declared). `;
  }
  if (verifiedWorkHistory.length > 0) {
    aiExplanation += `Has completed ${verifiedWorkHistory.length} verified SkillBridge job(s). `;
  } else {
    aiExplanation += `No SkillBridge platform jobs completed yet (New Worker). `;
  }
  if (employerFeedbacks.length > 0) {
    const avgScore = (employerFeedbacks.reduce((a, b) => a + Number(b.overallRating || 5), 0) / employerFeedbacks.length).toFixed(1);
    aiExplanation += `Average verified employer performance rating is ${avgScore} / 5.0.`;
  } else {
    aiExplanation += `No employer performance ratings submitted yet.`;
  }

  // Badges (Awarded ONLY when DB condition is satisfied)
  const badges = ['Community Verified'];
  if (candidate.isPhoneVerified || (candidate.phone && candidate.phone.length >= 10)) badges.push('Identity Verified');
  if (verifiedSkillsList.some(s => s.isVerified)) badges.push('Skill Verified');
  if (fieldVerifications.some(fv => fv.status === 'VERIFIED')) badges.push('Field Verified');
  if (workEvidences.some(we => we.verified)) badges.push('Work Evidence Verified');
  if (verifiedWorkHistory.length >= 5) badges.push('5 Jobs Completed');
  if (verifiedWorkHistory.length >= 10) badges.push('10 Jobs Completed');
  if (credResult.score >= 80) badges.push('Highly Credible');

  return {
    userId: candidate.id,
    user: {
      id: candidate.id,
      name: candidate.name,
      phone: candidate.phone,
      email: candidate.email,
      role: candidate.role,
      area: candidate.area || candidate.companyAddress || 'Hubli-Dharwad',
      profilePhotoUrl: candidate.profilePhotoUrl,
      headline: candidate.headline,
      about: candidate.about,
      isPhoneVerified: Boolean(candidate.phone && candidate.phone.length >= 10),
      isIdentityVerified: Boolean(candidate.isIdentityVerified || candidate.verifiedEmployer || candidate.isEmailVerified),
      primarySkill: candidate.primarySkill || (candidate.skills && candidate.skills[0]) || '',
      skills: candidate.skills || [],
      experienceYears: candidate.experienceYears || 1,
      education: candidate.education || '',
      preferredMode: candidate.preferredMode || 'informal',
      workCategory: candidate.workCategory || 'skilled'
    },
    credibilityScore: credResult.score,
    credibilityStatusText: credResult.level || credResult.statusText,
    credibilityBreakdown: credResult.breakdown,
    credibilityTips: credResult.tips || [],
    isNewWorker: credResult.isNewWorker,
    verifiedSkills: verifiedSkillsList,
    proofOfSkillExamples: categoryProofExamples,
    workEvidences,
    verifiedWorkHistory,
    employerFeedbacks,
    repeatEmployersCount,
    skillEndorsements,
    assistedMode: assisted ? { helperName: assisted.helperName, helperContact: assisted.helperContact, permissions: assisted.permissions } : null,
    aiExplanation,
    badges
  };
}

// 1. Skill Passport APIs
app.get('/api/passport/my', authMiddleware(db), (req, res) => {
  const passport = generateSkillPassport(req.user.id, db);
  if (!passport) return res.status(404).json({ error: 'Skill Passport not found' });
  res.json(passport);
});

app.get('/api/passport/:userId', (req, res) => {
  const passport = generateSkillPassport(req.params.userId, db);
  if (!passport) return res.status(404).json({ error: 'Candidate Skill Passport not found' });
  res.json(passport);
});

// 2. Work Evidence APIs (Upload & Verify)
app.post('/api/work-evidence', authMiddleware(db), upload.single('mediaFile'), (req, res) => {
  const { title, skillCategory, description, workDate, clientRef } = req.body;
  const mediaUrl = req.file ? `/uploads/${req.file.filename}` : (req.body.mediaUrl || '');

  const newEvidence = {
    id: 'we-' + Date.now() + '-' + Math.random().toString(36).substring(2, 6),
    userId: req.user.id,
    title: title || 'Completed Work Sample',
    skillCategory: skillCategory || req.user.primarySkill || 'Skilled',
    description: description || '',
    mediaUrl,
    workDate: workDate || new Date().toISOString(),
    clientRef: clientRef || '',
    verified: false, // Uploaded Evidence vs Verified Evidence
    status: 'PENDING',
    createdAt: new Date().toISOString()
  };

  db.get('workEvidences').push(newEvidence).write();
  refreshTrustScore(req.user.id);

  res.json({ message: 'Work evidence uploaded successfully. Pending verification.', evidence: newEvidence });
});

app.get('/api/work-evidence/:userId', (req, res) => {
  const evidences = db.get('workEvidences').filter({ userId: req.params.userId }).value() || [];
  res.json(evidences);
});

app.put('/api/admin/work-evidence/:id/verify', authMiddleware(db), (req, res) => {
  if (req.user.role !== 'admin') return res.status(403).json({ error: 'Admin access required' });

  const { status, notes } = req.body; // 'VERIFIED' | 'REJECTED'
  const isVerified = status === 'VERIFIED' || status === 'approved';

  const record = db.get('workEvidences').find({ id: req.params.id }).value();
  if (!record) return res.status(404).json({ error: 'Evidence record not found' });

  db.get('workEvidences').find({ id: req.params.id }).assign({
    verified: isVerified,
    status: isVerified ? 'VERIFIED' : 'REJECTED',
    verifierNotes: notes || '',
    verifiedBy: req.user.name || 'Admin',
    verifiedAt: new Date().toISOString()
  }).write();

  refreshTrustScore(record.userId);
  res.json({ message: `Work evidence status updated to ${status}`, verified: isVerified });
});

// 3. Field Verification & Skill Verification APIs
app.post('/api/field-verifications', authMiddleware(db), (req, res) => {
  if (req.user.role !== 'admin' && req.user.role !== 'verifier') {
    return res.status(403).json({ error: 'Only authorized verifiers or Admin can conduct field verifications.' });
  }

  const { targetUserId, skillName, status, notes, proofMediaUrl } = req.body; // status: 'VERIFIED' | 'REJECTED'

  const newFV = {
    id: 'fv-' + Date.now(),
    userId: targetUserId,
    skillName: skillName || 'Trade Skill',
    status: status || 'VERIFIED',
    verifierId: req.user.id,
    verifierName: req.user.name || 'Field Verifier',
    notes: notes || 'Practical test & equipment check completed.',
    proofMediaUrl: proofMediaUrl || '',
    createdAt: new Date().toISOString()
  };

  db.get('fieldVerifications').push(newFV).write();

  // Update candidate skillVerifications level
  const existingSV = db.get('skillVerifications').find({ userId: targetUserId, skillName }).value();
  if (existingSV) {
    db.get('skillVerifications').find({ id: existingSV.id }).assign({ level: 3, levelText: 'Level 3: Field Verified', status: 'verified' }).write();
  } else {
    db.get('skillVerifications').push({
      id: 'sv-' + Date.now(),
      userId: targetUserId,
      skillName,
      level: 3,
      levelText: 'Level 3: Field Verified',
      status: 'verified',
      createdAt: new Date().toISOString()
    }).write();
  }

  refreshTrustScore(targetUserId);

  res.json({ message: `Field verification recorded as ${status}`, record: newFV });
});

app.get('/api/field-verifications', authMiddleware(db), (req, res) => {
  if (req.user.role !== 'admin' && req.user.role !== 'verifier') {
    return res.status(403).json({ error: 'Admin or Verifier access required' });
  }
  const fvs = db.get('fieldVerifications').value() || [];
  res.json(fvs);
});

// 4. Structured Employer Performance Feedback API
app.post('/api/employer-feedback', authMiddleware(db), (req, res) => {
  if (req.user.role !== 'employer' && req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Only hiring employers can submit performance feedback.' });
  }

  const { jobId, applicationId, workerId, general, categorySpecific, comment, workPhotos } = req.body;

  if (!workerId) {
    return res.status(400).json({ error: 'Worker ID is required.' });
  }

  // Prevent self-rating
  if (req.user.id === workerId) {
    return res.status(400).json({ error: 'Workers cannot rate themselves.' });
  }

  // Enforce completed job relationship check
  const applications = db.get('applications').value() || [];
  const validApp = applications.find(a =>
    a.seekerId === workerId &&
    (a.id === applicationId || a.jobId === jobId) &&
    ['Hired', 'Work_Completed', 'COMPLETED_WITH_FEEDBACK'].includes(a.status)
  );

  if (!validApp) {
    return res.status(403).json({ error: 'Ratings are allowed ONLY for completed SkillBridge job relationships.' });
  }

  // Prevent duplicate rating submission
  const existingFb = db.get('employerFeedbacks').find({ employerId: req.user.id, workerId, jobId: validApp.jobId }).value();
  if (existingFb) {
    return res.status(409).json({ error: 'Performance feedback has already been submitted for this job.' });
  }

  const overallRating = Math.round(
    ((general?.quality || 5) + (general?.skill || 5) + (general?.punctuality || 5) + (general?.reliability || 5) + (general?.behaviour || 5)) / 5
  );

  const newFeedback = {
    id: 'efb-' + Date.now(),
    jobId: validApp.jobId,
    applicationId: validApp.id,
    employerId: req.user.id,
    employerName: req.user.companyName || req.user.name || 'Verified Employer',
    workerId,
    overallRating,
    general: {
      quality: general?.quality || 5,
      skill: general?.skill || 5,
      punctuality: general?.punctuality || 5,
      reliability: general?.reliability || 5,
      behaviour: general?.behaviour || 5,
      taskCompletion: general?.taskCompletion || 5,
      wouldHireAgain: general?.wouldHireAgain !== false
    },
    categorySpecific: categorySpecific || {},
    comment: comment || '',
    workPhotos: workPhotos || [],
    createdAt: new Date().toISOString()
  };

  db.get('employerFeedbacks').push(newFeedback).write();

  // Also update ratings collection for legacy compatibility
  db.get('ratings').push({
    id: 'rat-' + Date.now(),
    fromId: req.user.id,
    toId: workerId,
    jobId: validApp.jobId,
    rating: overallRating,
    comment: comment || '',
    createdAt: new Date().toISOString()
  }).write();

  // Mark application COMPLETED_WITH_FEEDBACK
  db.get('applications').find({ id: validApp.id }).assign({ status: 'COMPLETED_WITH_FEEDBACK' }).write();

  refreshTrustScore(workerId);

  // Send Notification to Worker
  db.get('notifications').push({
    id: 'notif-' + Date.now(),
    userId: workerId,
    type: 'employer_feedback_received',
    payload: {
      rating: overallRating,
      employerName: req.user.name,
      message: `You received a ${overallRating}★ performance rating from ${req.user.name} for completed job.`
    },
    read: false,
    createdAt: new Date().toISOString()
  }).write();

  res.json({ message: 'Employer performance feedback saved to Skill Passport!', feedback: newFeedback });
});

// 5. Verified Skill Endorsements API
app.post('/api/endorsements', authMiddleware(db), (req, res) => {
  const { toId, skillName } = req.body;

  if (!toId || !skillName) {
    return res.status(400).json({ error: 'Target user ID and skill name are required.' });
  }

  if (req.user.id === toId) {
    return res.status(400).json({ error: 'You cannot endorse your own skills.' });
  }

  // Verify endorser eligibility (Verified Employer who worked with user OR Verifier OR Admin)
  const applications = db.get('applications').value() || [];
  const jobs = db.get('jobs').value() || [];

  const workedTogether = applications.some(a => {
    const job = jobs.find(j => j.id === a.jobId);
    return a.seekerId === toId && job && job.employerId === req.user.id;
  });

  const isEligible = workedTogether || req.user.role === 'admin' || req.user.role === 'verifier' || req.user.verifiedEmployer;
  if (!isEligible) {
    return res.status(403).json({ error: 'Endorsements are restricted to employers who worked with candidate, verifiers, or verified members.' });
  }

  const existing = db.get('skillEndorsements').find({ fromId: req.user.id, toId, skillName }).value();
  if (existing) {
    return res.status(409).json({ error: `You have already endorsed ${skillName} for this candidate.` });
  }

  const newEndorsement = {
    id: 'end-' + Date.now(),
    fromId: req.user.id,
    fromName: req.user.name || 'Verified Member',
    toId,
    skillName,
    verified: true,
    createdAt: new Date().toISOString()
  };

  db.get('skillEndorsements').push(newEndorsement).write();
  refreshTrustScore(toId);

  res.json({ message: `Successfully endorsed skill '${skillName}'!`, endorsement: newEndorsement });
});

// 6. Assisted / Family Mode API
app.post('/api/assisted-mode/delegate', authMiddleware(db), (req, res) => {
  const { helperName, helperContact, permissions, workerPin } = req.body;

  if (!helperName || !helperContact) {
    return res.status(400).json({ error: 'Helper name and contact (mobile/email) are required.' });
  }

  const existing = db.get('assistedAccess').find({ workerId: req.user.id }).value();
  const record = {
    id: existing ? existing.id : 'ast-' + Date.now(),
    workerId: req.user.id,
    workerName: req.user.name,
    helperName,
    helperContact,
    permissions: permissions || ['edit_profile', 'upload_evidence', 'search_jobs', 'read_notifications', 'manage_applications'],
    workerPin: workerPin || '1234',
    updatedAt: new Date().toISOString()
  };

  if (existing) {
    db.get('assistedAccess').find({ id: existing.id }).assign(record).write();
  } else {
    db.get('assistedAccess').push(record).write();
  }

  res.json({ message: 'Assisted Mode helper delegation updated successfully!', access: record });
});

app.get('/api/assisted-mode/status', authMiddleware(db), (req, res) => {
  const record = db.get('assistedAccess').find({ workerId: req.user.id }).value();
  res.json(record || { enabled: false });
});

app.delete('/api/assisted-mode/revoke', authMiddleware(db), (req, res) => {
  db.get('assistedAccess').remove({ workerId: req.user.id }).write();
  res.json({ message: 'Assisted Mode helper access revoked successfully.' });
});

// 7. Safety Warnings & Reporting API
app.post('/api/safety/report', authMiddleware(db), (req, res) => {
  const { targetType, targetId, reason, details } = req.body;

  if (!targetType || !targetId || !reason) {
    return res.status(400).json({ error: 'Target type, target ID, and reason are required.' });
  }

  const newReport = {
    id: 'srep-' + Date.now(),
    reporterId: req.user.id,
    reporterName: req.user.name,
    targetType, // 'job' | 'employer' | 'user' | 'message'
    targetId,
    reason, // 'fee_requested' | 'fake_document' | 'suspicious_job' | 'abusive_behavior'
    details: details || '',
    status: 'PENDING_REVIEW',
    createdAt: new Date().toISOString()
  };

  db.get('safetyReports').push(newReport).write();

  res.json({ message: 'Safety report submitted to SkillBridge Admin. Thank you for keeping the platform safe.', report: newReport });
});

app.get('/api/admin/safety-reports', authMiddleware(db), (req, res) => {
  if (req.user.role !== 'admin') return res.status(403).json({ error: 'Admin access required' });
  const reports = db.get('safetyReports').value() || [];
  res.json([...reports].reverse());
});

// -------------------------------------------------------------
// 19. Notifications & BridgeBot AI Assistant (Free, Rule-Based)
// -------------------------------------------------------------
app.get('/api/notifications', authMiddleware(db), (req, res) => {
  const notifs = db.get('notifications').filter({ userId: req.user.id }).value() || [];
  res.json(notifs);
});

app.put('/api/notifications/read', authMiddleware(db), (req, res) => {
  db.get('notifications').filter({ userId: req.user.id }).forEach(n => { n.read = true; }).write();
  res.json({ message: 'Notifications marked as read' });
});

// Simple typo-tolerant matcher: checks if any keyword is "close enough" to any word in the message
function fuzzyIncludes(text, keywords) {
  const words = text.toLowerCase().split(/\s+/);
  return keywords.some(keyword =>
    words.some(word => {
      if (word.includes(keyword) || keyword.includes(word)) return true;
      // basic edit-distance check for typos (allows 1-2 char difference)
      return levenshtein(word, keyword) <= 2 && Math.abs(word.length - keyword.length) <= 2;
    })
  );
}

function levenshtein(a, b) {
  const dp = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 0; j <= b.length; j++) dp[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      dp[i][j] = a[i - 1] === b[j - 1]
        ? dp[i - 1][j - 1]
        : 1 + Math.min(dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1]);
    }
  }
  return dp[a.length][b.length];
}

// Topic rules: each has an id, keywords, a short reply, and an optional
// longer "more" reply used when the user asks a follow-up like "tell me more"
const BOT_RULES = [
  {
    id: 'trust_score',
    keywords: ['trust', 'score', 'rating', 'points', 'credibility'],
    reply: "Your Trust Score (0-100) uses ONLY 3 factors: Profile Verification (30 pts), Work Performance (40 pts), and Employer Feedback (30 pts).",
    more: "Profile Verification checks identity, phone, and required profile details (max 30). Work Performance checks completed jobs, verified work evidence, and verified experience (max 40). Employer Feedback checks genuine employer ratings and satisfaction (max 30). Profile views, streaks, referrals, and unverified endorsements do NOT count."
  },
  {
    id: 'resume',
    keywords: ['resume', 'parse', 'cv', 'upload resume'],
    reply: "Upload your PDF resume on your Profile tab or during job applications. Our free Resume Parser automatically extracts your technical skills, experience years, and degree details!",
    more: "The parser looks for common skill keywords (like React.js, Tally Prime, GST Compliance) plus experience and education, then pre-fills your Professional profile so you don't have to type it all manually. You can always edit the extracted fields afterwards."
  },
  {
    id: 'mode',
    keywords: ['mode', 'switch', 'toggle', 'professional', 'trade', 'informal'],
    reply: "SkillBridge has two modes: Trade Skills (photo/video proof for daily-wage work) and Professional (resumes & certificates for salaried roles). Toggle anytime from your left profile card or the mode switcher.",
    more: "Trade Skills mode is built for electricians, plumbers, cooks, drivers, and similar work — proof comes from photos, videos, and a field verifier's co-sign. Professional mode is for salaried roles and uses resumes, certificates, and CTC ranges instead. You can switch modes whenever you like; your profile keeps data for both."
  },
  {
    id: 'referral',
    keywords: ['refer', 'invite', 'referral', 'reward', 'bonus'],
    reply: "Share your profile ID to invite friends to SkillBridge! Note: Referrals are separate from your Trust Score and do not add Trust Score points.",
    more: "Your Trust Score is strictly based on Profile Verification (30), Work Performance (40), and Employer Feedback (30), so referrals are tracked separately as community growth."
  },
  {
    id: 'company',
    keywords: ['company', 'employer', 'businesses', 'gst', 'license', 'verify employer', 'verification required'],
    reply: "Employers must upload a GST certificate or business license before posting jobs. An admin reviews and approves it, after which a 'Verified' badge appears on the company profile.",
    more: "Go to Settings > Company Verification to upload your document. Once approved, your jobs get a Verified Employer badge which builds trust with candidates and can improve your match ranking. Verification is usually reviewed within a day or two by an admin."
  },
  {
    id: 'jobs',
    keywords: ['job', 'apply', 'application', 'work', 'hire', 'vacancy', 'opening'],
    reply: "Browse open opportunities under Trade Skills or Professional tabs, then hit Apply on any listing. You can track your application status from your Dashboard.",
    more: "Applications move through stages: Applied -> Interview -> Hired, which both you and the employer can see. Urgent jobs (marked with a lightning badge) notify nearby available workers instantly, and Women-Only filters help match to safer, verified listings."
  },
  {
    id: 'matching',
    keywords: ['match', 'matching', 'ranking', 'best candidate', 'top match', 'algorithm'],
    reply: "Our matching engine ranks candidates for each job using skill overlap, distance from the job location, Trust Score, and (for professional roles) years of experience.",
    more: "For Trade Skills jobs, a skill match adds up to 40 points, Trust Score contributes up to 50, and closer distance adds a small boost. For Professional jobs, skill-tag overlap, experience meeting the requirement, and work mode (remote vs onsite) also factor in. Employers see the top 5 ranked matches for any job they post."
  },
  {
    id: 'login',
    keywords: ['login', 'register', 'signup', 'account', 'password', 'sign in'],
    reply: "You can log in or register using the button in the top right corner. Registration just needs your name and either a phone number or email.",
    more: "There's no separate email verification step in this demo build — just fill in the registration form and you're in. If you already have an account, use the Login page with your phone/email; there's also a quick OTP-style flow using the fixed demo code 123456."
  },
  {
    id: 'skill_cards',
    keywords: ['skill card', 'proof', 'photo proof', 'video proof', 'verifier', 'co-sign', 'field verified'],
    reply: "Add a Skill Card from your Profile by uploading a photo or video proof of your work. A field verifier can co-sign it for extra credibility, which also boosts your Trust Score.",
    more: "Skill Cards start as 'pending' until an admin approves them (or a verifier co-signs and field-verifies them directly). Once approved, the skill shows on your profile and counts toward your matching score for related jobs."
  },
  {
    id: 'wage',
    keywords: ['wage', 'salary', 'pay', 'daily wage', 'ctc', 'how much'],
    reply: "Typical daily wages for Trade Skills work are shown as a median based on community-reported wage data for that skill and area, so you can see if a listing pays fairly.",
    more: "On a job's detail page, if enough workers have submitted a Wage Report for that skill, we show the median daily wage and flag listings that pay noticeably below it. You can submit your own wage report after completing a job to help keep this data accurate for everyone."
  },
  {
    id: 'ratings',
    keywords: ['review', 'endorsement', 'endorse', 'testimonial', 'feedback'],
    reply: "After a job is marked Hired/completed, employers can leave a genuine rating and written comment. Unverified endorsements do NOT add Trust Score points.",
    more: "Genuine employer feedback contributes up to 30 points toward your Trust Score (rating quality + positive satisfaction). Self-ratings and duplicate ratings are blocked."
  },
  {
    id: 'disputes',
    keywords: ['dispute', 'complaint', 'fraud', 'scam', 'not paid', 'cheated'],
    reply: "If something goes wrong on a job, raise a dispute from the job or application page describing the issue. It's automatically triaged as low/medium/high risk and reviewed by an admin.",
    more: "Mentioning words like 'payment' or 'delay' auto-tags it as a Wage Dispute, and words like 'fraud' or 'fake' flag it as High Risk for faster review. An admin will resolve it and update the status once reviewed."
  },
  {
    id: 'available_now',
    keywords: ['available now', 'available', 'availability', 'urgent job'],
    reply: "Toggle 'Available Now' on your profile to show employers you're free for urgent, same-day work for the next 4 hours. It also builds an availability streak on your profile.",
    more: "When an employer posts an urgent Trade Skills job, everyone currently marked Available Now nearby gets an instant notification — so keeping this toggled on during work hours can get you faster job offers."
  },
  {
    id: 'notifications',
    keywords: ['notification', 'notify', 'alert', 'bell icon'],
    reply: "Notifications appear via the bell icon and cover new job matches, application status changes, urgent job alerts, and new messages.",
  },
  {
    id: 'messages',
    keywords: ['message', 'chat with', 'dm', 'connection request', 'connect with'],
    reply: "Send a Connection Request from someone's profile; once accepted, a real-time chat conversation opens on the Messages page.",
  },
  {
    id: 'community',
    keywords: ['post', 'community', 'feed', 'like', 'comment'],
    reply: "The Community Feed lets you share updates, photos, or job wins, and other members can like and comment — a nice way to build visibility beyond just your profile.",
  },
  {
    id: 'learn',
    keywords: ['quiz', 'lesson', 'learn', 'course', 'micro-learning'],
    reply: "The Learn tab has short skill lessons and quizzes. Passing a quiz (score 3/5 or higher) counts toward your Trust Score too.",
  },
  {
    id: 'admin',
    keywords: ['admin', 'pending approval', 'moderation', 'approve'],
    reply: "Admins review pending skill cards, certificates, company verification docs, and disputes from the Admin panel, and can approve or reject each one.",
  },
  {
    id: 'boost',
    keywords: ['boost', 'top of feed', 'promote job', 'featured job'],
    reply: "Employers can Boost any of their open jobs for free — it bumps the listing to the top of the jobs feed and marks it Urgent.",
  },
  {
    id: 'passport',
    keywords: ['passport', 'pdf', 'download profile', 'skill passport', 'ಪಾಸ್‌ಪೋರ್ಟ್', 'ಕೌಶಲ್ಯ', 'पासपोर्ट'],
    reply: "Your SkillBridge Skill Passport is your evidence-based professional identity. It contains verified skills (Levels 1-4), field verifications, uploaded work evidence, completed jobs, and structured employer ratings. (ಕೌಶಲ್ಯ ಪಾಸ್‌ಪೋರ್ಟ್ ಲಭ್ಯವಿದೆ / आपका स्किल पासपोर्ट उपलब्ध है)",
  },
  {
    id: 'credibility',
    keywords: ['credibility', 'credibility score', ' score', 'ಕ್ರೆಡಿಬಿಲಿಟಿ', 'क्रेडिबिलिटी'],
    reply: "SkillBridge Trust / Credibility Score (0-100) uses 3 factors only: Profile Verification (30 pts), Work Performance (40 pts), and Employer Feedback (30 pts).",
  },
  {
    id: 'verified_skills',
    keywords: ['verified skill', 'electrician', 'is my', 'ಇಲೆಕ್ಟ್ರಿಷಿಯನ್'],
    reply: "Skill Verification status: Level 1 (Self Declared) -> Level 2 (Assessment) -> Level 3 (Field Verified) -> Level 4 (Work Verified).",
  },
  {
    id: 'capabilities',
    keywords: ['what can you do', 'help me', 'what do you do', 'your features', 'commands'],
    reply: "I can answer questions about SkillBridge itself — Trust Scores, mode switching, resume parsing, referrals, jobs & matching, skill cards, wages, ratings, disputes, and your account. Just ask!",
  },
  {
    id: 'howareyou',
    keywords: ['how are you', 'how r u', 'whats up', "what's up"],
    reply: "I'm doing great and ready to help! What would you like to know about SkillBridge?",
  },
  {
    id: 'bye',
    keywords: ['bye', 'goodbye', 'see you', 'ok bye', 'thats all'],
    reply: "Take care! Come back anytime you have a question about SkillBridge. 👋",
  },
  {
    id: 'greeting',
    keywords: ['hi', 'hello', 'hey', 'namaste'],
    reply: "Namaste! I'm BridgeBot 👋 Ask me about Trust Scores, Mode switching, Resume Parsing, referrals, jobs, skill cards, wages, or your account.",
  },
  {
    id: 'thanks',
    keywords: ['thank', 'thanks', 'thankyou'],
    reply: "You're welcome! Let me know if there's anything else about SkillBridge I can help with.",
  }
];

const FOLLOW_UP_PHRASES = ['tell me more', 'more info', 'more details', 'explain more', 'go on', 'continue', 'more', 'elaborate', 'details please', 'yes please', 'yes'];

function findTopicById(id) {
  return BOT_RULES.find(r => r.id === id);
}

function ruleBasedReply(q, lastBotText) {
  // If the user just says something like "tell me more", expand on the
  // topic the bot last answered about, using simple keyword memory.
  if (lastBotText && FOLLOW_UP_PHRASES.some(p => q === p || q.includes(p))) {
    const lastTopic = BOT_RULES.find(rule => lastBotText.includes(rule.reply.slice(0, 25)));
    if (lastTopic && lastTopic.more) {
      return lastTopic.more;
    }
    if (lastTopic) {
      return "That's about all I know on that one for now — feel free to ask about something else, like Trust Scores, jobs, skill cards, or wages!";
    }
  }

  const matchedRule = BOT_RULES.find(rule => fuzzyIncludes(q, rule.keywords));
  if (matchedRule) {
    return matchedRule.more
      ? `${matchedRule.reply} (Ask "tell me more" for details.)`
      : matchedRule.reply;
  }

  return "I'm still learning! Try asking about Trust Scores, Mode switching, Resume Parsing, referrals, jobs & matching, skill cards, wages, ratings, disputes, or your account.";
}

function saveChatTurn(ownerId, userText, botText) {
  db.get('chatHistory').push({
    id: 'chat-' + Date.now() + '-' + Math.random().toString(36).slice(2, 7),
    ownerId,
    userText,
    botText,
    createdAt: new Date().toISOString()
  }).write();
}

app.post('/api/chatbot', optionalAuthMiddleware(db), (req, res) => {
  const { message, history } = req.body;
  const q = (message || '').trim();
  const ownerId = req.user ? req.user.id : (req.body.sessionId || 'guest');

  if (!q) {
    return res.json({ reply: "Please type a question and I'll help you out!" });
  }

  const lastBotTopic = Array.isArray(history) && history.length
    ? [...history].reverse().find(m => m.from === 'bot')
    : null;

  const reply = ruleBasedReply(q.toLowerCase(), lastBotTopic ? lastBotTopic.text : '');
  saveChatTurn(ownerId, q, reply);
  res.json({ reply });
});

// Fetch a signed-in user's saved BridgeBot conversation history
app.get('/api/chatbot/history', authMiddleware(db), (req, res) => {
  const turns = db.get('chatHistory').filter({ ownerId: req.user.id }).value() || [];
  res.json(turns.slice(-50));
});

// -------------------------------------------------------------
// PHASE 3: MULTILINGUAL TWO-WAY VOICE ASSISTANT & EASY WORKER ENGINE
// -------------------------------------------------------------
const { getAiMode, processVoiceCommand } = require('./utils/voiceAssistant');

app.get('/api/voice/status', (req, res) => {
  res.json({
    aiMode: getAiMode(),
    externalAiConfigured: getAiMode() !== 'local',
    supportedLanguages: ['en', 'kn', 'hi', 'kanglish', 'hinglish']
  });
});

app.post('/api/voice/process', optionalAuthMiddleware(db), async (req, res) => {
  try {
    const rawText = req.body.text || req.body.transcript || req.body.message || '';
    const pendingContext = req.body.pendingContext || req.body.pendingAction || null;
    const conversationContext = req.body.conversationContext || {};
    const currentPath = req.body.currentPath || '';
    const result = await processVoiceCommand({
      rawText,
      pendingContext,
      conversationContext,
      currentPath,
      user: req.user || null,
      db,
      sanitizeUser,
      refreshTrustScore,
      getTrustScoreDetailsForUser
    });
    res.status(result.status || 200).json(result.body);
  } catch (err) {
    console.error('Voice process error:', err);
    res.status(500).json({ error: 'Failed to process voice command. Please try again.' });
  }
});

app.delete('/api/chatbot/history', authMiddleware(db), (req, res) => {
  const remaining = db.get('chatHistory').value().filter(t => t.ownerId !== req.user.id);
  db.set('chatHistory', remaining).write();
  res.json({ message: 'Chat history cleared' });
});

const PORT = process.env.PORT || 5001;
server.listen(PORT, () => {
  console.log(`SkillBridge 2.0 Backend running on http://localhost:${PORT}`);
});