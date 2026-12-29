/**
 * SkillBridge Multilingual AI Voice Assistant & Full Website Operator
 *
 * Operates the entire SkillBridge website alongside manual controls without
 * duplicating business logic:
 * - Read-only queries run directly against the real SkillBridge database.
 * - Mutating actions (apply, post job, delete job, boost job, update profile,
 *   switch mode, toggle availability, mark notifications read, send message,
 *   admin approvals, logout) ALWAYS require explicit confirmation where
 *   sensitive and return `executeAction` instructions so the frontend executes
 *   the EXACT SAME authenticated APIs / Socket.io events as manual clicks.
 * - Supports English, Kannada, Hindi, Kanglish, and Hinglish automatically.
 * - Optional LLM intent enhancement when GEMINI_API_KEY or OPENAI_API_KEY is set.
 * - Never exposes passwords, OTPs, or authentication tokens.
 */

const KNOWN_AREAS = [
  { key: 'vidyanagar', label: 'Vidyanagar', aliases: ['vidyanagar', 'vidya nagar', 'ವಿದ್ಯಾನಗರ', 'विद्यानगर'] },
  { key: 'gokul road', label: 'Gokul Road', aliases: ['gokul road', 'gokul', 'ಗೋಕುಲ ರಸ್ತೆ', 'गोकुल रोड'] },
  { key: 'old hubli', label: 'Old Hubli', aliases: ['old hubli', 'old hubballi', 'ಹಳೆ ಹುಬ್ಬಳ್ಳಿ', 'ओल्ड हुबली'] },
  { key: 'keshwapur', label: 'Keshwapur', aliases: ['keshwapur', 'ಕೇಶ್ವಾಪುರ', 'केशवापुर'] },
  { key: 'navanagar', label: 'Navanagar', aliases: ['navanagar', 'ನವನಗರ', 'नवनगर'] },
  { key: 'unkal', label: 'Unkal', aliases: ['unkal', 'ಉಣಕಲ್', 'उनकल'] },
  { key: 'dharwad', label: 'Dharwad', aliases: ['dharwad', 'dharwar', 'ಧಾರವಾಡ', 'धारवाड़'] },
  { key: 'hubli', label: 'Hubli', aliases: ['hubli', 'hubballi', 'ಹುಬ್ಬಳ್ಳಿ', 'हुबली', 'हुब्बल्ली'] }
];

const SKILLS_MAP = [
  { name: 'Data Entry', keywords: ['data entry', 'dataentry', 'data-entry', 'ಡೇಟಾ ಎಂಟ್ರಿ', 'डेटा एंट्री', 'typing', 'computer operator'] },
  { name: 'Electrician', keywords: ['electrician', 'wiring', 'electrical', 'ಇಲೆಕ್ಟ್ರಿಷಿಯನ್', 'ಎಲೆಕ್ಟ್ರಿಷಿಯನ್', 'ವೈರಿಂಗ್', 'इलेक्ट्रिशियन', 'बिजली'] },
  { name: 'Plumber', keywords: ['plumber', 'plumbing', 'pipe', 'leak', 'ಪ್ಲಂಬರ್', 'प्लंबर', 'नल'] },
  { name: 'Carpenter', keywords: ['carpenter', 'wood', 'furniture', 'ಮರಗೆಲಸ', 'ಕಾರ್ಪೆಂಟರ್', 'बढ़ई', 'कारपेंटर'] },
  { name: 'Driver', keywords: ['driver', 'driving', 'car driver', 'ಡ್ರೈವರ್', 'ಚಾಲಕ', 'ड्राइवर', 'गाड़ी'] },
  { name: 'Mechanic', keywords: ['mechanic', 'auto mechanic', 'engine', 'vehicle repair', 'ಮೆಕ್ಯಾನಿಕ್', 'मैकेनिक'] },
  { name: 'Farmer', keywords: ['farmer', 'farm', 'agriculture', 'ರೈತ', 'ಕೃಷಿ', 'किसान', 'खेती'] },
  { name: 'Beautician', keywords: ['beautician', 'salon', 'makeup', 'ಬ್ಯೂಟೀಷಿಯನ್', 'ब्यूटीशियन'] },
  { name: 'Mason', keywords: ['mason', 'construction', 'ಮೇಸ್ತ್ರಿ', 'राजमिस्त्री'] },
  { name: 'Painter', keywords: ['painter', 'painting', 'ಪೇಂಟರ್', 'पेंटर'] },
  { name: 'Tailor', keywords: ['tailor', 'stitching', 'garment', 'ಟೈಲರ್', 'ದರ್ಜಿ', 'दर्जी', 'सिलाई'] },
  { name: 'Cleaner', keywords: ['cleaner', 'maid', 'housekeeping', 'cleaning', 'helper', 'ಮನೆ ಕೆಲಸ', 'ಸಫಾಯಿ', 'सफाई', 'कामवाली'] },
  { name: 'Full Stack', keywords: ['full stack', 'fullstack', 'full-stack', 'ಫುಲ್ ಸ್ಟ್ಯಾಕ್', 'ಫುಲ್‌ಸ್ಟ್ಯಾಕ್', 'फुल स्टैक'] },
  { name: 'Backend', keywords: ['backend', 'back end', 'back-end', 'ಬ್ಯಾಕ್‌ಎಂಡ್', 'ಬ್ಯಾಕ್ ಎಂಡ್', 'ಬ್ಯಾಕೆಂಡ್', 'बैकएंड', 'बैक एंड'] },
  { name: 'Frontend', keywords: ['frontend', 'front end', 'front-end', 'ಫ್ರಂಟ್‌ಎಂಡ್', 'ಫ್ರಂಟ್ ಎಂಡ್', 'ಫ್ರಂಟೆಂಡ್', 'फ्रंटएंड', 'फ्रंट एंड'] },
  { name: 'Web Design', keywords: ['web design', 'web designer', 'ವೆಬ್ ಡಿಸೈನ್', 'वेब डिजाइन'] },
  { name: 'Software Engineer', keywords: ['software engineer', 'software developer', 'ಸಾಫ್ಟ್‌ವೇರ್ ಎಂಜಿನಿಯರ್', 'सॉफ्टवेयर इंजीनियर'] },
  { name: 'Developer', keywords: ['web developer', 'software', 'developer', 'react', 'node', 'ಡೆವಲಪರ್', 'डेवलपर'] },
  { name: 'Accountant', keywords: ['accountant', 'accounts', 'accounting', 'tally', 'gst', 'tax', 'financial', 'ಅಕೌಂಟೆಂಟ್', 'अಕೌಂಟೆಂಟ್', 'अकाउंटेंट'] }
];

const COURSE_KEYWORDS = [
  'course', 'courses', 'learn', 'learning', 'lesson', 'lessons', 'training',
  'tutorial', 'quiz', 'class', 'computer', 'ಕೋರ್ಸ್', 'ಕಲಿ', 'ಕಲಿಕೆ', 'कोर्स', 'सीखना', 'पढ़ाई', 'ट्रेनिंग'
];

function hasWord(text, words) {
  return words.some(w => {
    const escaped = w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return new RegExp(`(?:^|[^a-zA-Z0-9])${escaped}(?:$|[^a-zA-Z0-9])`, 'i').test(text);
  });
}

function detectLanguage(text = '') {
  const s = String(text || '').trim();
  if (!s) return { lang: 'en', ttsLang: 'en-IN', label: 'English' };

  const hasKannada = /[\u0C80-\u0CFF]/.test(s);
  const hasHindi = /[\u0900-\u097F]/.test(s);
  const latinWords = s.match(/[a-zA-Z]{2,}/g) || [];
  const hasLatin = latinWords.length > 0;

  const kanglishWords = [
    'nanage', 'nanag', 'nanna', 'namma', 'kelsa', 'kelasa', 'torsu', 'torsi', 'torisi',
    'huduku', 'huduki', 'beku', 'haudu', 'illa', 'sari', 'alli', 'hatira', 'hattira',
    'namaskara', 'modala', 'ondu', 'madu', 'maadu', 'iruvaga', 'yaava', 'eshtu',
    'arjigalu', 'arji', 'sallisu', 'tege', 'odu', 'helu', 'hege', 'nimma', 'beda',
    'tereyi', 'mukhya', 'sandesha', 'kalisu'
  ];
  const hinglishWords = [
    'mujhe', 'mujhko', 'mera', 'meri', 'mere', 'dikhao', 'dikhayein', 'dhundo', 'dhoondho',
    'khojo', 'kaam', 'naukri', 'nokri', 'chahiye', 'haan', 'nahi', 'nahin', 'namaste',
    'karo', 'batao', 'btao', 'padho', 'kholo', 'pehle', 'pehla', 'wali', 'wala',
    'aapka', 'sirf', 'aur', 'mein', 'ke', 'ki', 'kya', 'hai', 'hoon', 'bhi', 'bilkul',
    'kaise', 'bhejo', 'sandesh', 'wapas'
  ];

  if (hasKannada) {
    return hasLatin
      ? { lang: 'kanglish', ttsLang: 'kn-IN', label: 'Kanglish (ಕನ್ನಡ+EN)' }
      : { lang: 'kn', ttsLang: 'kn-IN', label: 'Kannada (ಕನ್ನಡ)' };
  }
  if (hasHindi) {
    return hasLatin
      ? { lang: 'hinglish', ttsLang: 'hi-IN', label: 'Hinglish (हिंदी+EN)' }
      : { lang: 'hi', ttsLang: 'hi-IN', label: 'Hindi (हिंदी)' };
  }

  const lower = s.toLowerCase();
  if (hasWord(lower, kanglishWords)) {
    return { lang: 'kanglish', ttsLang: 'en-IN', label: 'Kanglish (ಕನ್ನಡ+EN)' };
  }
  if (hasWord(lower, hinglishWords)) {
    return { lang: 'hinglish', ttsLang: 'en-IN', label: 'Hinglish (हिंदी+EN)' };
  }

  return { lang: 'en', ttsLang: 'en-IN', label: 'English' };
}

function getAiMode() {
  if (process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim()) return 'gemini';
  if (process.env.OPENAI_API_KEY && process.env.OPENAI_API_KEY.trim()) return 'openai';
  return 'local';
}

function pickMsg(lang, msgs) {
  if (lang === 'kn') return msgs.kn || msgs.kanglish || msgs.en;
  if (lang === 'kanglish') return msgs.kanglish || msgs.kn || msgs.en;
  if (lang === 'hi') return msgs.hi || msgs.hinglish || msgs.en;
  if (lang === 'hinglish') return msgs.hinglish || msgs.hi || msgs.en;
  return msgs.en;
}

function parseLocation(text = '') {
  const lower = text.toLowerCase();
  for (const area of KNOWN_AREAS) {
    if (area.aliases.some(a => lower.includes(a.toLowerCase()))) return area;
  }
  return null;
}

function matchesLocation(job, locObj) {
  if (!locObj) return true;
  const hay = `${job.area || ''} ${job.location || ''}`.toLowerCase();
  if (locObj.key === 'hubli') return hay.includes('hubli') || hay.includes('hubballi');
  return hay.includes(locObj.key);
}

function parseWorkerVoiceProfile(text = '') {
  const lower = text.toLowerCase();
  let primarySkill = '';
  let expYears = 1;

  for (const s of SKILLS_MAP) {
    if (s.keywords.some(k => lower.includes(k.toLowerCase()))) {
      primarySkill = s.name;
      break;
    }
  }

  const numMatch = lower.match(/(\d+)\s*(years|year|yr|yrs|ಸಾಲ್|साल|ವರ್ಷ)/i) || lower.match(/(\d+)/);
  if (numMatch) {
    expYears = Math.min(60, Math.max(0, parseInt(numMatch[1], 10)));
  } else if (lower.includes('ten') || lower.includes('ಹತ್ತು') || lower.includes('दस')) expYears = 10;
  else if (lower.includes('five') || lower.includes('ಐದು') || lower.includes('पाँच') || lower.includes('पांच')) expYears = 5;
  else if (lower.includes('three') || lower.includes('ಮೂರು') || lower.includes('तीन')) expYears = 3;
  else if (lower.includes('two') || lower.includes('ಎರಡು') || lower.includes('दो')) expYears = 2;

  return { primarySkill, expYears };
}

function extractSearchSkill(text = '', allJobs = []) {
  const lower = text.toLowerCase();
  for (const s of SKILLS_MAP) {
    if (s.keywords.some(k => lower.includes(k.toLowerCase()))) return s.name;
  }
  for (const job of allJobs) {
    const skillStr = String(job.skill || '').trim();
    if (skillStr.length >= 3 && lower.includes(skillStr.toLowerCase())) return skillStr;
  }
  return '';
}

function extractCategoryFilter(text = '') {
  const lower = text.toLowerCase();
  if (lower.includes('professional job') || lower.includes('salaried') || lower.includes('corporate')) return 'professional';
  if (lower.includes('skilled work') || lower.includes('trade job') || lower.includes('trade skill')) return 'skilled';
  if (lower.includes('general work') || lower.includes('local work') || lower.includes('daily wage')) return 'general';
  return '';
}

function filterJobs(allJobs, { searchSkill = '', locObj = null, category = '', urgentOnly = false, womenOnly = false }) {
  let list = allJobs.filter(j => j && j.status !== 'rejected' && j.status !== 'closed');

  if (searchSkill) {
    const needle = searchSkill.toLowerCase();
    const altTerms = [needle];
    if (needle === 'developer') altTerms.push('frontend', 'backend', 'full stack', 'software', 'web design', 'react', 'node');
    if (needle === 'full stack') altTerms.push('fullstack', 'full-stack');
    if (needle === 'backend') altTerms.push('back end', 'back-end');
    if (needle === 'frontend') altTerms.push('front end', 'front-end');
    if (needle === 'accountant') altTerms.push('accounts', 'tax', 'financial', 'tally', 'gst');
    if (needle === 'cleaner') altTerms.push('helper', 'housekeeping', 'maid');
    list = list.filter(j => {
      const hay = `${j.title || ''} ${j.skill || ''} ${j.category || ''} ${j.description || ''}`.toLowerCase();
      return altTerms.some(term => hay.includes(term));
    });
    // Prioritize direct title matches first so specific jobs (e.g. "backend") always rank above broad description matches
    list.sort((a, b) => {
      const aTitle = String(a.title || '').toLowerCase();
      const bTitle = String(b.title || '').toLowerCase();
      const aHit = altTerms.some(t => aTitle.includes(t)) ? 1 : 0;
      const bHit = altTerms.some(t => bTitle.includes(t)) ? 1 : 0;
      return bHit - aHit;
    });
  }

  if (locObj) list = list.filter(j => matchesLocation(j, locObj));
  if (category) list = list.filter(j => (j.category || j.jobCategory || '').toLowerCase() === category);
  if (urgentOnly) list = list.filter(j => Boolean(j.urgent));
  if (womenOnly) list = list.filter(j => Boolean(j.womenOnly));

  return list;
}

function formatJobPay(job) {
  if (job.jobType === 'professional' && job.ctcMin) {
    return `₹${(job.ctcMin / 100000).toFixed(1)}L/yr`;
  }
  const amt = job.salaryMax || job.salaryMin || 0;
  return amt ? `₹${amt}` : 'As per employer';
}

function parseOrdinalIndex(lower) {
  if (/\b(first|1st|one|modala|pehla|pehle)\b/.test(lower) || lower.includes('ಮೊದಲ') || lower.includes('पहला') || lower.includes('पहली')) return 0;
  if (/\b(second|2nd|two|eradane|dusra|dusri)\b/.test(lower) || lower.includes('ಎರಡನೇ') || lower.includes('दूसरा') || lower.includes('दूसरी')) return 1;
  if (/\b(third|3rd|three|moorane|teesra|teesri)\b/.test(lower) || lower.includes('ಮೂರನೇ') || lower.includes('तीसरा') || lower.includes('तीसरी')) return 2;
  return -1;
}

function buildResponse({ langInfo, text, spoken, action = 'general_assistant', extra = {} }) {
  return {
    language: langInfo.lang,
    detectedLang: langInfo.lang,
    ttsLang: langInfo.ttsLang,
    languageLabel: langInfo.label,
    aiMode: getAiMode(),
    textResponse: text,
    displayText: text,
    spokenResponse: spoken || text,
    action,
    ...extra
  };
}

async function tryExternalIntentParse(text, conversationContext) {
  const mode = getAiMode();
  if (mode === 'local') return null;

  const systemPrompt = `You classify SkillBridge voice operator commands (English, Kannada, Hindi, Kanglish, Hinglish) into JSON ONLY:
{"intent":"SEARCH_JOBS|FILTER_JOBS|OPEN_JOB|APPLY_JOB|APPLICATION_STATUS|OPEN_PROFILE|SKILL_PASSPORT|READ_NOTIFICATIONS|MARK_NOTIFS_READ|MESSAGES|SEND_MESSAGE|COURSES|TRUST_SCORE|REGISTER_HELP|NAVIGATE|SWITCH_MODE|TOGGLE_AVAILABLE|LOGOUT|GENERAL","skill":"","location":"","route":"","ordinal":null}
No markdown, no explanation.`;

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);

    if (mode === 'gemini') {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${encodeURIComponent(process.env.GEMINI_API_KEY.trim())}`;
      const resp = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          contents: [{ parts: [{ text: `${systemPrompt}\nContext: ${JSON.stringify({ lastSkill: conversationContext?.searchSkill || '' })}\nUser: ${text}` }] }]
        })
      });
      clearTimeout(timer);
      if (!resp.ok) return null;
      const json = await resp.json();
      const raw = json?.candidates?.[0]?.content?.parts?.[0]?.text || '';
      const match = raw.match(/\{[\s\S]*\}/);
      return match ? JSON.parse(match[0]) : null;
    }

    if (mode === 'openai') {
      const resp = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${process.env.OPENAI_API_KEY.trim()}`
        },
        signal: controller.signal,
        body: JSON.stringify({
          model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
          temperature: 0,
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: `Context: ${JSON.stringify({ lastSkill: conversationContext?.searchSkill || '' })}\nUser: ${text}` }
          ]
        })
      });
      clearTimeout(timer);
      if (!resp.ok) return null;
      const json = await resp.json();
      const raw = json?.choices?.[0]?.message?.content || '';
      const match = raw.match(/\{[\s\S]*\}/);
      return match ? JSON.parse(match[0]) : null;
    }
  } catch (_) {
    return null;
  }
  return null;
}

async function processVoiceCommand({
  rawText = '',
  pendingContext = null,
  conversationContext = {},
  currentPath = '',
  user = null,
  db,
  sanitizeUser,
  refreshTrustScore,
  getTrustScoreDetailsForUser
}) {
  const q = String(rawText || '').trim();
  const langInfo = detectLanguage(q);
  const { lang } = langInfo;

  if (!q && !pendingContext) {
    const msg = pickMsg(lang, {
      en: 'Please tap the microphone and speak naturally, or type a command. I can operate SkillBridge for you.',
      kn: 'ದಯವಿಟ್ಟು ಮೈಕ್ರೋಫೋನ್ ಒತ್ತಿ ಮಾತನಾಡಿ ಅಥವಾ ಟೈಪ್ ಮಾಡಿ. ನಾನು ನಿಮಗಾಗಿ ಸ್ಕಿಲ್‌ಬ್ರಿಡ್ಜ್ ಅನ್ನು ನಡೆಸಬಲ್ಲೆ.',
      kanglish: 'Please mic tap madi mathadi athva type madi. Naanu nimma kelsa madtini.',
      hi: 'कृपया माइक्रोफ़ोन दबाकर बोलें या टाइप करें। मैं आपके लिए स्किलब्रिज चला सकता हूँ।',
      hinglish: 'Please mic tap karke bolein ya type karein. Main aapke liye SkillBridge operate kar sakta hoon.'
    });
    return { status: 200, body: buildResponse({ langInfo, text: msg, action: 'none' }) };
  }

  const qLower = q.toLowerCase();

  // -----------------------------------------------------------
  // 1. CONFIRMATION YES / NO FOR PENDING ACTIONS
  //    Uses `executeAction` so the frontend calls the EXACT SAME
  //    existing REST APIs / Socket.io events as manual clicks!
  // -----------------------------------------------------------
  const isYes = hasWord(qLower, ['yes', 'yeah', 'yep', 'ok', 'okay', 'sure', 'save', 'submit', 'confirm', 'apply', 'proceed', 'send', 'haa', 'haudu', 'hodu', 'sari', 'haan', 'ha', 'han', 'do it', 'go ahead']) ||
    qLower.includes('go ahead') || qLower.includes('do it') || qLower.includes('apply madu') || qLower.includes('apply karo') ||
    q.includes('ಹೌದು') || q.includes('ಸರಿ') || q.includes('ಅರ್ಜಿ ಸಲ್ಲಿಸಿ') || q.includes('हाँ') || q.includes('हां') || q.includes('ठीक') || q.includes('सेव करो') || q.includes('ಉಳಿಸು');
  const isNo = hasWord(qLower, ['no', 'nope', 'cancel', 'stop', 'dont', "don't", 'illa', 'beda', 'nahi', 'nahin', 'naha']) ||
    q.includes('ಇಲ್ಲ') || q.includes('ಬೇಡ') || q.includes('नहीं') || q.includes('रद्द');

  if (pendingContext && pendingContext.type) {
    if (isYes) {
      // A. Job Application -> SAME POST /api/jobs/:id/apply
      if (pendingContext.type === 'job_apply') {
        if (!user) {
          return { status: 401, body: buildResponse({ langInfo, text: 'Please log in to submit your job application.', action: 'auth_required', extra: { navigationUrl: '/auth' } }) };
        }
        if (user.role !== 'seeker') {
          return { status: 403, body: buildResponse({ langInfo, text: 'Access denied: Only Youth / Job Seeker accounts can apply for jobs.', action: 'forbidden' }) };
        }
        const jobRecord = db.get('jobs').find({ id: pendingContext.jobId }).value();
        if (!jobRecord) {
          return { status: 404, body: buildResponse({ langInfo, text: 'Sorry, this job listing is no longer available.', action: 'error', extra: { pendingAction: null } }) };
        }
        if (jobRecord.status === 'rejected' || jobRecord.status === 'closed') {
          return { status: 400, body: buildResponse({ langInfo, text: 'This job is closed and not accepting applications.', action: 'error', extra: { pendingAction: null } }) };
        }
        const existing = db.get('applications').find({ jobId: jobRecord.id, seekerId: user.id }).value();
        if (existing) {
          return {
            status: 200,
            body: buildResponse({
              langInfo,
              text: pickMsg(lang, {
                en: `You have already applied for "${jobRecord.title}".`,
                kn: `ನೀವು ಈಗಾಗಲೇ "${jobRecord.title}" ಕೆಲಸಕ್ಕೆ ಅರ್ಜಿ ಸಲ್ಲಿಸಿದ್ದೀರಿ.`,
                hi: `आप पहले ही "${jobRecord.title}" के लिए आवेदन कर चुके हैं।`
              }),
              action: 'already_applied',
              extra: { pendingAction: null }
            })
          };
        }

        const successText = pickMsg(lang, {
          en: `Your application for "${jobRecord.title}" has been submitted successfully.`,
          kn: `"${jobRecord.title}" ಕೆಲಸಕ್ಕೆ ನಿಮ್ಮ ಅರ್ಜಿಯನ್ನು ಯಶಸ್ವಿಯಾಗಿ ಸಲ್ಲಿಸಲಾಗಿದೆ.`,
          kanglish: `"${jobRecord.title}" job ge nimma application successfully submit agide.`,
          hi: `"${jobRecord.title}" के लिए आपका आवेदन सफलतापूर्वक जमा कर दिया गया है।`,
          hinglish: `"${jobRecord.title}" ke liye aapka application successfully submit ho gaya hai.`
        });

        return {
          status: 200,
          body: buildResponse({
            langInfo,
            text: pickMsg(lang, {
              en: `Submitting your application for "${jobRecord.title}" now...`,
              kn: `"${jobRecord.title}" ಕೆಲಸಕ್ಕೆ ನಿಮ್ಮ ಅರ್ಜಿಯನ್ನು ಸಲ್ಲಿಸುತ್ತಿದ್ದೇನೆ...`,
              hi: `"${jobRecord.title}" के लिए आपका आवेदन जमा कर रहा हूँ...`
            }),
            action: 'execute_api',
            extra: {
              pendingAction: null,
              executeAction: {
                kind: 'http',
                method: 'POST',
                path: `/jobs/${jobRecord.id}/apply`,
                body: { message: 'Submitted via SkillBridge AI Voice Assistant' },
                successText,
                spokenSuccess: successText,
                navigationUrl: '/applications',
                refreshUser: false
              }
            }
          })
        };
      }

      // B. Profile Skill/Experience Update -> SAME PUT /api/users/profile
      if (pendingContext.type === 'profile_save') {
        if (!user) return { status: 401, body: buildResponse({ langInfo, text: 'Please log in first to update your profile.', action: 'auth_required', extra: { navigationUrl: '/auth' } }) };
        const updatedSkills = Array.from(new Set([...(user.skills || []), pendingContext.primarySkill])).filter(Boolean);
        const successText = pickMsg(lang, {
          en: `Your profile has been updated: ${pendingContext.primarySkill}, ${pendingContext.expYears} years experience.`,
          kn: `ನಿಮ್ಮ ಪ್ರೊಫೈಲ್ ಉಳಿಸಲಾಗಿದೆ: ${pendingContext.primarySkill}, ${pendingContext.expYears} ವರ್ಷಗಳ ಅನುಭವ.`,
          hi: `आपकी प्रोफ़ाइल अपडेट हो गई है: ${pendingContext.primarySkill}, ${pendingContext.expYears} साल का अनुभव।`
        });
        return {
          status: 200,
          body: buildResponse({
            langInfo,
            text: 'Updating your profile now...',
            action: 'execute_api',
            extra: {
              pendingAction: null,
              executeAction: {
                kind: 'http',
                method: 'PUT',
                path: '/users/profile',
                body: {
                  primarySkill: pendingContext.primarySkill || user.primarySkill || 'Skilled Worker',
                  experienceYears: Number(pendingContext.expYears ?? user.experienceYears ?? 1),
                  skills: updatedSkills,
                  headline: `${user.name} | ${pendingContext.primarySkill || user.primarySkill || 'Skilled Professional'}`
                },
                successText,
                spokenSuccess: successText,
                navigationUrl: '/profile',
                refreshUser: true
              }
            }
          })
        };
      }

      // C. Phone Update -> SAME PUT /api/users/profile
      if (pendingContext.type === 'profile_phone_update') {
        if (!user) return { status: 401, body: buildResponse({ langInfo, text: 'Please log in first.', action: 'auth_required' }) };
        const successText = pickMsg(lang, {
          en: `Your phone number has been updated to ${pendingContext.phone}.`,
          kn: `ನಿಮ್ಮ ಫೋನ್ ಸಂಖ್ಯೆಯನ್ನು ${pendingContext.phone} ಗೆ ನವೀಕರಿಸಲಾಗಿದೆ.`,
          hi: `आपका फ़ोन नंबर ${pendingContext.phone} पर अपडेट हो गया है।`
        });
        return {
          status: 200,
          body: buildResponse({
            langInfo,
            text: 'Updating your phone number...',
            action: 'execute_api',
            extra: {
              pendingAction: null,
              executeAction: {
                kind: 'http',
                method: 'PUT',
                path: '/users/profile',
                body: { phone: pendingContext.phone },
                successText,
                spokenSuccess: successText,
                navigationUrl: '/profile',
                refreshUser: true
              }
            }
          })
        };
      }

      // D. Mark All Notifications Read -> SAME PUT /api/notifications/read-all
      if (pendingContext.type === 'mark_notifications_read') {
        if (!user) return { status: 401, body: buildResponse({ langInfo, text: 'Please log in first.', action: 'auth_required' }) };
        const successText = pickMsg(lang, {
          en: 'All your notifications have been marked as read.',
          kn: 'ನಿಮ್ಮ ಎಲ್ಲಾ ನೋಟಿಫಿಕೇಶನ್‌ಗಳನ್ನು ಓದಿದ್ದಾಗಿ ಗುರುತಿಸಲಾಗಿದೆ.',
          hi: 'आपकी सभी सूचनाएं पढ़ी हुई चिह्नित कर दी गई हैं।'
        });
        return {
          status: 200,
          body: buildResponse({
            langInfo,
            text: 'Marking all notifications as read...',
            action: 'execute_api',
            extra: {
              pendingAction: null,
              executeAction: {
                kind: 'http',
                method: 'PUT',
                path: '/notifications/read-all',
                body: {},
                successText,
                spokenSuccess: successText,
                navigationUrl: null
              }
            }
          })
        };
      }

      // E. Send Message -> SAME Socket.io send_message event used by MessagesPage
      if (pendingContext.type === 'send_message') {
        if (!user) return { status: 401, body: buildResponse({ langInfo, text: 'Please log in to send messages.', action: 'auth_required' }) };
        const successText = pickMsg(lang, {
          en: `Your message to ${pendingContext.recipientName || 'the recipient'} has been sent.`,
          kn: `${pendingContext.recipientName || 'ಅವರಿಗೆ'} ನಿಮ್ಮ ಸಂದೇಶವನ್ನು ಕಳುಹಿಸಲಾಗಿದೆ.`,
          hi: `${pendingContext.recipientName || 'प्राप्तकर्ता'} को आपका संदेश भेज दिया गया है।`
        });
        return {
          status: 200,
          body: buildResponse({
            langInfo,
            text: 'Sending your message now...',
            action: 'execute_api',
            extra: {
              pendingAction: null,
              executeAction: {
                kind: 'socket_message',
                payload: {
                  conversationId: pendingContext.conversationId,
                  fromId: user.id,
                  toId: pendingContext.toId,
                  text: pendingContext.text
                },
                successText,
                spokenSuccess: successText,
                navigationUrl: '/messages'
              }
            }
          })
        };
      }

      // F. Employer Post Job -> SAME POST /api/jobs
      if (pendingContext.type === 'job_create') {
        if (!user || (user.role !== 'employer' && user.role !== 'admin')) {
          return { status: 403, body: buildResponse({ langInfo, text: 'Access denied: Only verified employers or admins can post jobs.', action: 'forbidden' }) };
        }
        const jd = pendingContext.jobData;
        const successText = pickMsg(lang, {
          en: `Your job "${jd.title}" in ${jd.area} has been posted.`,
          kn: `${jd.area} ನಲ್ಲಿ ನಿಮ್ಮ "${jd.title}" ಕೆಲಸವನ್ನು ಪೋಸ್ಟ್ ಮಾಡಲಾಗಿದೆ.`,
          hi: `${jd.area} में आपकी "${jd.title}" नौकरी पोस्ट कर दी गई है।`
        });
        return {
          status: 200,
          body: buildResponse({
            langInfo,
            text: `Posting job "${jd.title}"...`,
            action: 'execute_api',
            extra: {
              pendingAction: null,
              executeAction: {
                kind: 'http',
                method: 'POST',
                path: '/jobs',
                body: {
                  title: jd.title,
                  skill: jd.skill,
                  category: jd.category || 'skilled',
                  area: jd.area,
                  salaryMin: jd.salaryMin,
                  salaryMax: jd.salaryMax,
                  description: jd.description || `Job vacancy for ${jd.title} in ${jd.area}.`
                },
                successText,
                spokenSuccess: successText,
                navigationUrl: '/employer/dashboard'
              }
            }
          })
        };
      }

      // G. Employer Delete Job -> SAME DELETE /api/jobs/:id
      if (pendingContext.type === 'job_delete') {
        if (!user || (user.role !== 'employer' && user.role !== 'admin')) {
          return { status: 403, body: buildResponse({ langInfo, text: 'Access denied: Only authorized employers can delete jobs.', action: 'forbidden' }) };
        }
        const targetJob = db.get('jobs').find({ id: pendingContext.jobId }).value();
        if (!targetJob) return { status: 404, body: buildResponse({ langInfo, text: 'Job not found.', action: 'error', extra: { pendingAction: null } }) };
        if (user.role !== 'admin' && targetJob.employerId !== user.id) {
          return { status: 403, body: buildResponse({ langInfo, text: 'Access denied: You can only delete your own posted jobs.', action: 'forbidden', extra: { pendingAction: null } }) };
        }
        const successText = pickMsg(lang, {
          en: `The job "${targetJob.title}" has been deleted.`,
          kn: `"${targetJob.title}" ಕೆಲಸದ ಪೋಸ್ಟ್ ಅನ್ನು ಅಳಿಸಲಾಗಿದೆ.`,
          hi: `"${targetJob.title}" नौकरी हटा दी गई है।`
        });
        return {
          status: 200,
          body: buildResponse({
            langInfo,
            text: 'Deleting the job posting...',
            action: 'execute_api',
            extra: {
              pendingAction: null,
              executeAction: {
                kind: 'http',
                method: 'DELETE',
                path: `/jobs/${targetJob.id}`,
                successText,
                spokenSuccess: successText,
                navigationUrl: '/employer/dashboard'
              }
            }
          })
        };
      }

      // H. Employer Boost Job -> SAME POST /api/jobs/:id/boost
      if (pendingContext.type === 'job_boost') {
        if (!user || (user.role !== 'employer' && user.role !== 'admin')) {
          return { status: 403, body: buildResponse({ langInfo, text: 'Access denied: Only employers can boost jobs.', action: 'forbidden' }) };
        }
        const successText = `Your job "${pendingContext.jobTitle}" has been boosted to the top of the feed and marked Urgent.`;
        return {
          status: 200,
          body: buildResponse({
            langInfo,
            text: 'Boosting your job posting...',
            action: 'execute_api',
            extra: {
              pendingAction: null,
              executeAction: {
                kind: 'http',
                method: 'POST',
                path: `/jobs/${pendingContext.jobId}/boost`,
                body: {},
                successText,
                spokenSuccess: successText,
                navigationUrl: '/employer/dashboard'
              }
            }
          })
        };
      }

      // I. Admin Approve Employer / Job -> SAME existing admin PUT endpoints
      if (pendingContext.type === 'admin_approve_employer') {
        if (!user || user.role !== 'admin') return { status: 403, body: buildResponse({ langInfo, text: 'Access denied: Admin privileges required.', action: 'forbidden' }) };
        return {
          status: 200,
          body: buildResponse({
            langInfo,
            text: 'Approving employer...',
            action: 'execute_api',
            extra: {
              pendingAction: null,
              executeAction: {
                kind: 'http',
                method: 'PUT',
                path: `/admin/employers/${pendingContext.employerId}/verify`,
                body: { status: 'approved', adminNotes: 'Approved via Voice Assistant' },
                successText: 'Employer approved successfully.',
                spokenSuccess: 'Employer approved successfully.',
                navigationUrl: '/admin'
              }
            }
          })
        };
      }

      if (pendingContext.type === 'admin_approve_job') {
        if (!user || user.role !== 'admin') return { status: 403, body: buildResponse({ langInfo, text: 'Access denied: Admin privileges required.', action: 'forbidden' }) };
        return {
          status: 200,
          body: buildResponse({
            langInfo,
            text: 'Approving job...',
            action: 'execute_api',
            extra: {
              pendingAction: null,
              executeAction: {
                kind: 'http',
                method: 'PUT',
                path: `/admin/jobs/${pendingContext.jobId}/status`,
                body: { status: 'open' },
                successText: 'Job approved successfully.',
                spokenSuccess: 'Job approved successfully.',
                navigationUrl: '/admin'
              }
            }
          })
        };
      }

      // J. Logout confirmation -> SAME AuthContext.logout()
      if (pendingContext.type === 'logout') {
        return {
          status: 200,
          body: buildResponse({
            langInfo,
            text: 'Signing you out now...',
            action: 'execute_api',
            extra: {
              pendingAction: null,
              executeAction: {
                kind: 'logout',
                successText: pickMsg(lang, {
                  en: 'You have been logged out safely.',
                  kn: 'ನೀವು ಸುರಕ್ಷಿತವಾಗಿ ಲಾಗ್ ಔಟ್ ಆಗಿದ್ದೀರಿ.',
                  hi: 'आप सुरक्षित रूप से लॉग आउट हो गए हैं।'
                }),
                navigationUrl: '/auth'
              }
            }
          })
        };
      }
    }

    if (isNo) {
      const cancelMsg = pickMsg(lang, {
        en: 'Okay, cancelled. No changes were made.',
        kn: 'ಸರಿ, ರದ್ದುಗೊಳಿಸಲಾಗಿದೆ. ಯಾವುದೇ ಬದಲಾವಣೆ ಮಾಡಿಲ್ಲ.',
        kanglish: 'Sari, cancel madidini. Yaava change agilla.',
        hi: 'ठीक है, रद्द कर दिया गया। कोई बदलाव नहीं किया गया।',
        hinglish: 'Theek hai, cancel kar diya hai. Koi change nahi kiya.'
      });
      return { status: 200, body: buildResponse({ langInfo, text: cancelMsg, action: 'cancelled', extra: { pendingAction: null } }) };
    }
  }

  const aiHint = await tryExternalIntentParse(q, conversationContext);

  // Security guard: never reveal secrets
  if (qLower.includes('password') || qLower.includes('otp') || qLower.includes('secret') || qLower.includes('token')) {
    const safeMsg = pickMsg(lang, {
      en: 'For your safety, I never read, type, or share passwords, OTP codes, or login tokens. Please enter them privately on the Login / Register screen.',
      kn: 'ನಿಮ್ಮ ಸುರಕ್ಷತೆಗಾಗಿ, ಪಾಸ್‌ವರ್ಡ್, OTP ಅಥವಾ ಟೋಕನ್‌ಗಳನ್ನು ನಾನು ಹಂಚಿಕೊಳ್ಳುವುದಿಲ್ಲ. ದಯವಿಟ್ಟು ಅವುಗಳನ್ನು ಲಾಗಿನ್ ಪುಟದಲ್ಲಿ ನೀವೇ ನಮೂದಿಸಿ.',
      hi: 'आपकी सुरक्षा के लिए, मैं पासवर्ड, OTP या टोकन नहीं पढ़ता या साझा करता हूँ। कृपया उन्हें लॉगिन पेज पर स्वयं दर्ज करें।'
    });
    return { status: 200, body: buildResponse({ langInfo, text: safeMsg, action: 'security_notice' }) };
  }

  // -----------------------------------------------------------
  // 2. HELP / WHAT CAN I DO
  // -----------------------------------------------------------
  if (qLower === 'help' || qLower.includes('what can you do') || qLower.includes('how to use') || qLower.includes('voice commands') || q.includes('ಸಹಾಯ')) {
    const helpMsg = pickMsg(lang, {
      en: 'I can operate the whole SkillBridge website for you! Just speak naturally to: open any page, register/login guide, search and filter jobs, open job descriptions, apply with confirmation, check application status, edit profile, switch modes, turn on Available Now, open Skill Passport, browse courses, read messages or send a message with confirmation, read or clear notifications, check your Trust Score, or manage employer/admin tasks based on your role.',
      kn: 'ನಾನು ಇಡೀ ಸ್ಕಿಲ್‌ಬ್ರಿಡ್ಜ್ ವೆಬ್‌ಸೈಟ್ ಅನ್ನು ನಡೆಸಬಲ್ಲೆ: ಕೆಲಸ ಹುಡುಕಿ, ಅರ್ಜಿ ಸಲ್ಲಿಸಿ, ಅರ್ಜಿ ಸ್ಥಿತಿ, ಪ್ರೊಫೈಲ್, ಕೌಶಲ್ಯ ಪಾಸ್‌ಪೋರ್ಟ್, ಕೋರ್ಸ್‌ಗಳು, ಸಂದೇಶಗಳು, ನೋಟಿಫಿಕೇಶನ್‌ಗಳು, ವಿಶ್ವಾಸಾರ್ಹತೆ ಅಂಕ ಮತ್ತು ಪಾತ್ರ-ಆಧಾರಿತ ಕಾರ್ಯಗಳನ್ನು ಧ್ವನಿಯ ಮೂಲಕ ಮಾಡಿ.',
      hi: 'मैं पूरा स्किलब्रिज वेबसाइट चला सकता हूँ: नौकरी खोजें, आवेदन करें, आवेदन स्थिति, प्रोफ़ाइल, स्किल पासपोर्ट, कोर्स, संदेश, सूचनाएं, ट्रस्ट स्कोर और अपनी भूमिका के अनुसार सभी कार्य बोलकर करें।'
    });
    return { status: 200, body: buildResponse({ langInfo, text: helpMsg, action: 'help' }) };
  }

  // -----------------------------------------------------------
  // 3. REGISTRATION / LOGIN GUIDANCE
  // -----------------------------------------------------------
  if (aiHint?.intent === 'REGISTER_HELP' || qLower.includes('register') || qLower.includes('sign up') || qLower.includes('signup') || qLower.includes('create account') || qLower.includes('login') || qLower.includes('sign in') || q.includes('ನೋಂದಣಿ') || q.includes('ಲಾಗಿನ್') || q.includes('रजिस्टर') || q.includes('लॉगिन')) {
    const guideMsg = pickMsg(lang, {
      en: 'Opening the Login and Registration page. To register: 1) Choose Create Account, 2) Enter your name, mobile or email, and area, 3) Choose Youth/Job Seeker or Employer, 4) Verify the 6-digit OTP sent to your email privately on the screen. You can continue using the form directly.',
      kn: 'ಲಾಗಿನ್ ಮತ್ತು ನೋಂದಣಿ ಪುಟ ತೆರೆಯುತ್ತಿದ್ದೇನೆ. ನೋಂದಣಿಗೆ: 1) Create Account ಆಯ್ಕೆಮಾಡಿ, 2) ಹೆಸರು, ಮೊಬೈಲ್/ಇಮೇಲ್, ಸ್ಥಳ ನಮೂದಿಸಿ, 3) ಉದ್ಯೋಗಾಕಾಂಕ್ಷಿ ಅಥವಾ ಉದ್ಯೋಗದಾತ ಆಯ್ಕೆಮಾಡಿ, 4) ಇಮೇಲ್‌ಗೆ ಬಂದ OTP ಯನ್ನು ನೀವೇ ನಮೂದಿಸಿ.',
      kanglish: 'Login mattu Registration page open madtiddini. Register madalu: 1) Create Account select madi, 2) Name, phone/email, area enter madi, 3) Role choose madi, 4) Email ge banda OTP private agi enter madi.',
      hi: 'लॉगिन और रजिस्ट्रेशन पेज खोल रहा हूँ। रजिस्टर करने के लिए: 1) Create Account चुनें, 2) नाम, फ़ोन या ईमेल और क्षेत्र भरें, 3) जॉब सीकर या एम्प्लॉयर चुनें, 4) ईमेल पर आया 6 अंकों का OTP स्क्रीन पर स्वयं डालें।',
      hinglish: 'Login aur Registration page open kar raha hoon. Register karne ke liye: 1) Create Account chunein, 2) Naam, phone/email aur area bharein, 3) Role chunein, 4) Email par aaya OTP privately enter karein.'
    });
    return { status: 200, body: buildResponse({ langInfo, text: guideMsg, action: 'register_guide', extra: { navigationUrl: '/auth' } }) };
  }

  // -----------------------------------------------------------
  // 4. LOGOUT (with confirmation)
  // -----------------------------------------------------------
  if (aiHint?.intent === 'LOGOUT' || qLower.includes('logout') || qLower.includes('log out') || qLower.includes('sign out')) {
    if (!user) return { status: 200, body: buildResponse({ langInfo, text: 'You are not currently logged in.', action: 'info' }) };
    const pCtx = { type: 'logout' };
    return {
      status: 200,
      body: buildResponse({
        langInfo,
        text: 'Do you want to log out of SkillBridge? Please say Yes to confirm or No to cancel.',
        action: 'confirm_logout',
        extra: { pendingAction: pCtx, pendingContext: pCtx }
      })
    };
  }

  // -----------------------------------------------------------
  // 5. SWITCH MODE / EASY WORKER MODE
  // -----------------------------------------------------------
  if (qLower.includes('easy worker') || qLower.includes('easy mode') || qLower.includes('simple mode')) {
    const msg = pickMsg(lang, {
      en: 'Opening Easy Worker Mode with large buttons and simple language.',
      kn: 'ದೊಡ್ಡ ಬಟನ್‌ಗಳೊಂದಿಗೆ ಸುಲಭ ಕೆಲಸಗಾರ ಮೋಡ್ ತೆರೆಯುತ್ತಿದ್ದೇನೆ.',
      hi: 'बड़े बटन और सरल भाषा वाला इज़ी वर्कर मोड खोल रहा हूँ।'
    });
    return { status: 200, body: buildResponse({ langInfo, text: msg, action: 'navigate', extra: { navigationUrl: '/easy-worker' } }) };
  }

  if (qLower.includes('professional mode') || qLower.includes('trade mode') || qLower.includes('trade skills mode') || qLower.includes('informal mode') || qLower.includes('switch mode')) {
    const targetMode = qLower.includes('professional') ? 'professional' : 'informal';
    if (!user) {
      return {
        status: 200,
        body: buildResponse({
          langInfo,
          text: `Switched view to ${targetMode === 'professional' ? 'Professional' : 'Trade Skills'} mode. Log in to save this preference.`,
          action: 'mode_switched_local',
          extra: { switchMode: targetMode }
        })
      };
    }
    return {
      status: 200,
      body: buildResponse({
        langInfo,
        text: `Switching to ${targetMode === 'professional' ? 'Professional' : 'Trade Skills'} mode...`,
        action: 'execute_api',
        extra: {
          executeAction: {
            kind: 'http',
            method: 'PUT',
            path: '/users/mode',
            body: { preferredMode: targetMode },
            switchMode: targetMode,
            refreshUser: true,
            successText: `Switched to ${targetMode === 'professional' ? 'Professional' : 'Trade Skills'} mode.`,
            spokenSuccess: `Switched to ${targetMode === 'professional' ? 'Professional' : 'Trade Skills'} mode.`
          }
        }
      })
    };
  }

  // -----------------------------------------------------------
  // 5B. SEND MESSAGE (check BEFORE other keyword intents so message text
  //     like "Hello sir I am available" isn't intercepted by Available Now!)
  // -----------------------------------------------------------
  const earlySendMsgMatch = q.match(/^(?:send message|reply|send msg)\s+(?:to\s+[\w\s]+?:\s*)?(.+)$/i);
  if (earlySendMsgMatch && !qLower.includes('open message') && !qLower.includes('my message') && !qLower.includes('show message') && !qLower.includes('read message')) {
    if (!user) return { status: 200, body: buildResponse({ langInfo, text: 'Please log in to send messages.', action: 'auth_required', extra: { navigationUrl: '/auth' } }) };
    const convs = (db.get('conversations').value() || []).filter(c => (c.participantIds || []).includes(user.id));
    if (!convs.length) {
      return { status: 200, body: buildResponse({ langInfo, text: 'You do not have any active chat conversations yet. Opening Messages.', action: 'messages_info', extra: { navigationUrl: '/messages' } }) };
    }
    const targetConv = convs[0];
    const toId = targetConv.participantIds.find(id => id !== user.id);
    const otherUser = db.get('users').find({ id: toId }).value();
    const messageText = earlySendMsgMatch[1].trim();
    const pCtx = {
      type: 'send_message',
      conversationId: targetConv.id,
      toId,
      recipientName: otherUser ? otherUser.name : 'Recipient',
      text: messageText
    };
    return {
      status: 200,
      body: buildResponse({
        langInfo,
        text: `Do you want me to send "${messageText}" to ${pCtx.recipientName}? Please say Yes to confirm or No to cancel.`,
        action: 'confirm_send_message',
        extra: { pendingAction: pCtx, pendingContext: pCtx, navigationUrl: '/messages' }
      })
    };
  }

  // -----------------------------------------------------------
  // 6. AVAILABLE NOW TOGGLE -> SAME PUT /api/users/available-now
  // -----------------------------------------------------------
  if (qLower.includes('available now') || qLower.includes('i am available') || qLower.includes('not available') || qLower.includes('turn off available') || qLower.includes('mark me available')) {
    if (!user) return { status: 200, body: buildResponse({ langInfo, text: 'Please log in to change your Available Now status.', action: 'auth_required', extra: { navigationUrl: '/auth' } }) };
    const turnOff = qLower.includes('not available') || qLower.includes('turn off') || qLower.includes('disable') || qLower.includes('busy');
    const available = !turnOff;
    return {
      status: 200,
      body: buildResponse({
        langInfo,
        text: available ? 'Turning on Available Now...' : 'Turning off Available Now...',
        action: 'execute_api',
        extra: {
          executeAction: {
            kind: 'http',
            method: 'PUT',
            path: '/users/available-now',
            body: { available },
            refreshUser: true,
            successText: available
              ? 'You are now marked Available Now for the next 4 hours.'
              : 'Your Available Now status has been turned off.',
            spokenSuccess: available
              ? 'You are now marked Available Now for the next 4 hours.'
              : 'Your Available Now status has been turned off.'
          }
        }
      })
    };
  }

  // -----------------------------------------------------------
  // 7. SKILL PASSPORT -> Navigate /profile?tab=passport + real summary
  // -----------------------------------------------------------
  if (aiHint?.intent === 'SKILL_PASSPORT' || qLower.includes('skill passport') || qLower.includes('passport') || q.includes('ಪಾಸ್‌ಪೋರ್ಟ್') || q.includes('पासपोर्ट')) {
    if (!user) return { status: 200, body: buildResponse({ langInfo, text: 'Please log in to view your Skill Passport.', action: 'auth_required', extra: { navigationUrl: '/auth' } }) };
    const ts = getTrustScoreDetailsForUser(user.id);
    const completedCount = ts.breakdown.workPerformance.completedJobsCount;
    const msg = pickMsg(lang, {
      en: `Opening your Skill Passport. Trust Score: ${ts.score}/100 (${ts.level}), completed jobs: ${completedCount}, verified evidence: ${ts.breakdown.workPerformance.verifiedEvidenceCount}.`,
      kn: `ನಿಮ್ಮ ಕೌಶಲ್ಯ ಪಾಸ್‌ಪೋರ್ಟ್ ತೆರೆಯುತ್ತಿದ್ದೇನೆ. ವಿಶ್ವಾಸಾರ್ಹತೆ ಅಂಕ: ${ts.score}/100 (${ts.level}), ಪೂರ್ಣಗೊಂಡ ಕೆಲಸಗಳು: ${completedCount}.`,
      kanglish: `Nimma Skill Passport open madtiddini. Trust Score: ${ts.score}/100 (${ts.level}), completed jobs: ${completedCount}.`,
      hi: `आपका स्किल पासपोर्ट खोल रहा हूँ। ट्रस्ट स्कोर: ${ts.score}/100 (${ts.level}), पूरे काम: ${completedCount}।`,
      hinglish: `Aapka Skill Passport open kar raha hoon. Trust Score: ${ts.score}/100 (${ts.level}), completed jobs: ${completedCount}.`
    });
    return {
      status: 200,
      body: buildResponse({
        langInfo,
        text: msg,
        action: 'skill_passport',
        extra: { trustScoreDetails: ts, navigationUrl: '/profile?tab=passport' }
      })
    };
  }

  // -----------------------------------------------------------
  // 8. TRUST SCORE (exact 3 factors)
  // -----------------------------------------------------------
  const isTrustScoreIntent = aiHint?.intent === 'TRUST_SCORE' ||
    qLower.includes('trust score') || qLower.includes('trustscore') || qLower.includes('credibility score') ||
    qLower.includes('my score') || q.includes('ವಿಶ್ವಾಸಾರ್ಹತೆ') || q.includes('ट्रस्ट स्कोर');

  if (isTrustScoreIntent) {
    if (!user) return { status: 200, body: buildResponse({ langInfo, text: pickMsg(lang, { en: 'Please log in to check your Trust Score.', kn: 'ನಿಮ್ಮ ವಿಶ್ವಾಸಾರ್ಹತೆ ಅಂಕವನ್ನು ನೋಡಲು ಲಾಗ್ ಇನ್ ಆಗಿ.', hi: 'अपना ट्रस्ट स्कोर देखने के लिए लॉगिन करें।' }), action: 'auth_required', extra: { navigationUrl: '/auth' } }) };
    const details = getTrustScoreDetailsForUser(user.id);
    const pv = details.breakdown.profileVerification.score;
    const wp = details.breakdown.workPerformance.score;
    const ef = details.breakdown.employerFeedback.score;
    const msg = pickMsg(lang, {
      en: `Your Trust Score is ${details.score} out of 100 (${details.level}). Profile Verification: ${pv}/30, Work Performance: ${wp}/40, Employer Feedback: ${ef}/30.${details.tips[0] ? ' Tip: ' + details.tips[0] : ''}`,
      kn: `ನಿಮ್ಮ ವಿಶ್ವಾಸಾರ್ಹತೆ ಅಂಕ 100 ಕ್ಕೆ ${details.score} (${details.level}). ಪ್ರೊಫೈಲ್ ಪರಿಶೀಲನೆ: ${pv}/30, ಕೆಲಸದ ಕಾರ್ಯಕ್ಷಮತೆ: ${wp}/40, ಉದ್ಯೋಗದಾತರ ಪ್ರತಿಕ್ರಿಯೆ: ${ef}/30.`,
      kanglish: `Nimma Trust Score ${details.score}/100 (${details.level}). Profile Verification: ${pv}/30, Work Performance: ${wp}/40, Employer Feedback: ${ef}/30.`,
      hi: `आपका ट्रस्ट स्कोर 100 में से ${details.score} है (${details.level})। प्रोफ़ाइल सत्यापन: ${pv}/30, कार्य प्रदर्शन: ${wp}/40, नियोक्ता प्रतिक्रिया: ${ef}/30।`,
      hinglish: `Aapka Trust Score ${details.score}/100 hai (${details.level}). Profile Verification: ${pv}/30, Work Performance: ${wp}/40, Employer Feedback: ${ef}/30.`
    });
    return { status: 200, body: buildResponse({ langInfo, text: msg, action: 'trust_score_checked', extra: { trustScoreDetails: details, navigationUrl: '/profile' } }) };
  }

  // -----------------------------------------------------------
  // 9. MESSAGING (navigate & read conversations)
  // -----------------------------------------------------------
  if (aiHint?.intent === 'MESSAGES' || qLower.includes('message') || qLower.includes('chat') || q.includes('ಸಂದೇಶ') || q.includes('संदेश')) {
    if (!user) return { status: 200, body: buildResponse({ langInfo, text: 'Please log in to open your messages.', action: 'auth_required', extra: { navigationUrl: '/auth' } }) };
    const convs = (db.get('conversations').value() || []).filter(c => (c.participantIds || []).includes(user.id));
    const latestConv = convs[0];
    let latestPreview = '';
    if (latestConv) {
      const msgs = db.get('messages').filter({ conversationId: latestConv.id }).value() || [];
      const last = msgs[msgs.length - 1];
      if (last) latestPreview = ` Latest message: "${last.text}".`;
    }
    const msg = pickMsg(lang, {
      en: `Opening Messages. You have ${convs.length} conversation(s).${latestPreview}`,
      kn: `ಸಂದೇಶಗಳನ್ನು ತೆರೆಯುತ್ತಿದ್ದೇನೆ. ನಿಮಗೆ ${convs.length} ಸಂಭಾಷಣೆಗಳಿವೆ.${latestPreview}`,
      kanglish: `Messages open madtiddini. Nimma ${convs.length} chats ide.${latestPreview}`,
      hi: `संदेश खोल रहा हूँ। आपकी ${convs.length} बातचीत हैं।${latestPreview}`,
      hinglish: `Messages open kar raha hoon. Aapki ${convs.length} chats hain.${latestPreview}`
    });
    return { status: 200, body: buildResponse({ langInfo, text: msg, action: 'view_messages', extra: { navigationUrl: '/messages' } }) };
  }

  // -----------------------------------------------------------
  // 10. NOTIFICATIONS (read + mark all read with confirmation)
  // -----------------------------------------------------------
  if (qLower.includes('mark all') && qLower.includes('read') || qLower.includes('clear notification')) {
    if (!user) return { status: 200, body: buildResponse({ langInfo, text: 'Please log in to manage notifications.', action: 'auth_required' }) };
    const pCtx = { type: 'mark_notifications_read' };
    return {
      status: 200,
      body: buildResponse({
        langInfo,
        text: 'Do you want me to mark all your notifications as read? Say Yes or No.',
        action: 'confirm_mark_read',
        extra: { pendingAction: pCtx, pendingContext: pCtx }
      })
    };
  }

  if (aiHint?.intent === 'READ_NOTIFICATIONS' || qLower.includes('notification') || qLower.includes('alerts') || q.includes('ನೋಟಿಫಿಕೇಶನ್') || q.includes('ಸೂಚನೆ') || q.includes('नोटिफिकेशन') || q.includes('सूचना')) {
    if (!user) return { status: 200, body: buildResponse({ langInfo, text: pickMsg(lang, { en: 'Please log in to read your notifications.', kn: 'ನೋಟಿಫಿಕೇಶನ್‌ಗಳನ್ನು ಓದಲು ಲಾಗ್ ಇನ್ ಆಗಿ.', hi: 'सूचनाएं पढ़ने के लिए लॉगिन करें।' }), action: 'auth_required', extra: { navigationUrl: '/auth' } }) };
    const notifs = (db.get('notifications').filter({ userId: user.id }).value() || []).slice().reverse();
    const unread = notifs.filter(n => !n.read);
    const summarizeNotif = (n) => {
      if (n.type === 'new_application') return `${n.payload?.applicantName || 'A candidate'} applied for ${n.payload?.jobTitle || 'your job'}`;
      if (n.type === 'application_status') return `${n.payload?.jobTitle || 'Job'} status updated to ${n.payload?.status || 'Updated'}`;
      return n.payload?.message || n.payload?.jobTitle || n.type || 'Update';
    };
    const recentText = notifs.slice(0, 3).map((n, i) => `${i + 1}. ${summarizeNotif(n)}`).join('. ');
    const msg = notifs.length === 0
      ? pickMsg(lang, { en: 'You have no notifications right now.', kn: 'ನಿಮಗೆ ಈಗ ಯಾವುದೇ ಸೂಚನೆಗಳಿಲ್ಲ.', hi: 'आपके पास अभी कोई सूचना नहीं है।' })
      : pickMsg(lang, {
          en: `You have ${notifs.length} notification(s), ${unread.length} unread. Latest: ${recentText}`,
          kn: `ನಿಮಗೆ ${notifs.length} ಸೂಚನೆಗಳಿವೆ (${unread.length} ಹೊಸವು). ಇತ್ತೀಚಿನದು: ${recentText}`,
          kanglish: `Nimma ${notifs.length} notifications ide (${unread.length} unread). Latest: ${recentText}`,
          hi: `आपके पास ${notifs.length} सूचनाएं हैं (${unread.length} नई)। नवीनतम: ${recentText}`,
          hinglish: `Aapke paas ${notifs.length} notifications hain (${unread.length} unread). Latest: ${recentText}`
        });
    return { status: 200, body: buildResponse({ langInfo, text: msg, action: 'read_notifications', extra: { notifications: notifs.slice(0, 5) } }) };
  }

  // -----------------------------------------------------------
  // 11. SIMPLE PAGE NAVIGATION COMMANDS
  // -----------------------------------------------------------
  if (qLower.includes('go home') || qLower.includes('open home') || qLower.includes('home page') || q.includes('ಮುಖ್ಯ ಪುಟ') || q.includes('होम पेज')) {
    return { status: 200, body: buildResponse({ langInfo, text: pickMsg(lang, { en: 'Opening Home page.', kn: 'ಮುಖ್ಯ ಪುಟ ತೆರೆಯುತ್ತಿದ್ದೇನೆ.', hi: 'होम पेज खोल रहा हूँ।' }), action: 'navigate', extra: { navigationUrl: '/' } }) };
  }
  if (qLower.includes('open chatbot') || qLower.includes('bridgebot')) {
    return { status: 200, body: buildResponse({ langInfo, text: 'Opening BridgeBot AI support page.', action: 'navigate', extra: { navigationUrl: '/chatbot' } }) };
  }
  if (qLower.includes('employer dashboard') || qLower.includes('open employer')) {
    if (!user || (user.role !== 'employer' && user.role !== 'admin')) {
      return { status: 403, body: buildResponse({ langInfo, text: 'Access denied: Only Employer or Admin accounts can open the Employer Dashboard.', action: 'forbidden' }) };
    }
    return { status: 200, body: buildResponse({ langInfo, text: 'Opening your Employer Dashboard.', action: 'navigate', extra: { navigationUrl: '/employer/dashboard' } }) };
  }
  if (qLower.includes('admin dashboard') || qLower.includes('open admin')) {
    if (!user || user.role !== 'admin') {
      return { status: 403, body: buildResponse({ langInfo, text: 'Access denied: Only Administrators can open the Admin Dashboard.', action: 'forbidden' }) };
    }
    return { status: 200, body: buildResponse({ langInfo, text: 'Opening the Admin Dashboard.', action: 'navigate', extra: { navigationUrl: '/admin' } }) };
  }

  // -----------------------------------------------------------
  // 12. EMPLOYER & ADMIN ACTIONS (RBAC + confirmation)
  // -----------------------------------------------------------
  const wantsPost = qLower.includes('post job') || qLower.includes('post a job') || qLower.includes('create job');
  const wantsDelete = qLower.includes('delete job') || qLower.includes('delete my job') || qLower.includes('remove job');
  const wantsBoost = qLower.includes('boost job') || qLower.includes('boost my job');

  if ((wantsPost || wantsDelete || wantsBoost) && (!user || (user.role !== 'employer' && user.role !== 'admin'))) {
    return { status: 403, body: buildResponse({ langInfo, text: pickMsg(lang, { en: 'Access denied: Only Employer or Admin accounts can manage jobs.', kn: 'ಅನುಮತಿ ಇಲ್ಲ: ಕೇವಲ ಉದ್ಯೋಗದಾತರು ಅಥವಾ ಅಡ್ಮಿನ್‌ಗಳು ಮಾತ್ರ ಕೆಲಸಗಳನ್ನು ನಿರ್ವಹಿಸಬಹುದು.', hi: 'अनुमति नहीं है: केवल नियोक्ता या एडमिन ही नौकरियां प्रबंधित कर सकते हैं।' }), action: 'forbidden' }) };
  }

  if (wantsPost) {
    if (qLower.includes('open post') || qLower.includes('go to post')) {
      return { status: 200, body: buildResponse({ langInfo, text: 'Opening the Post a Job page.', action: 'navigate', extra: { navigationUrl: '/post-job' } }) };
    }
    const { primarySkill } = parseWorkerVoiceProfile(q);
    const title = primarySkill || 'New Job Vacancy';
    const locObj = parseLocation(q);
    const salaryMatch = qLower.match(/(\d+[\d,]*)/);
    const salaryVal = salaryMatch ? parseInt(salaryMatch[1].replace(/,/g, ''), 10) : 15000;
    const jobData = { title, skill: primarySkill || 'General', area: locObj ? locObj.label : 'Hubli', salaryMin: salaryVal, salaryMax: salaryVal + 3000 };
    const pCtx = { type: 'job_create', jobData };
    return {
      status: 200,
      body: buildResponse({
        langInfo,
        text: `Create job "${jobData.title}" in ${jobData.area} with pay ₹${jobData.salaryMin}? Please say Yes to confirm or No to cancel.`,
        action: 'confirm_job_create',
        extra: { pendingContext: pCtx, pendingAction: pCtx }
      })
    };
  }

  if (wantsDelete || wantsBoost) {
    const empJobs = db.get('jobs').filter({ employerId: user.id }).value() || [];
    if (!empJobs.length) return { status: 200, body: buildResponse({ langInfo, text: 'You do not have any posted jobs yet.', action: 'info' }) };
    const targetJob = empJobs.find(j => qLower.includes((j.title || '').toLowerCase()) || qLower.includes((j.skill || '').toLowerCase())) || empJobs[0];
    if (wantsBoost) {
      const pCtx = { type: 'job_boost', jobId: targetJob.id, jobTitle: targetJob.title };
      return { status: 200, body: buildResponse({ langInfo, text: `Boost "${targetJob.title}" to the top of the feed? Say Yes or No.`, action: 'confirm_job_boost', extra: { pendingContext: pCtx, pendingAction: pCtx } }) };
    }
    const pCtx = { type: 'job_delete', jobId: targetJob.id, jobTitle: targetJob.title };
    return { status: 200, body: buildResponse({ langInfo, text: `This will permanently delete "${targetJob.title}". Say Yes to confirm or No to cancel.`, action: 'confirm_job_delete', extra: { pendingContext: pCtx, pendingAction: pCtx } }) };
  }

  if (qLower.includes('posted jobs') || qLower.includes('my posted') || qLower.includes('show applicants')) {
    if (!user || (user.role !== 'employer' && user.role !== 'admin')) {
      return { status: 403, body: buildResponse({ langInfo, text: 'Access denied: Only employer accounts can view posted jobs and applicants.', action: 'forbidden' }) };
    }
    const empJobs = db.get('jobs').filter({ employerId: user.id }).value() || [];
    const empApps = (db.get('applications').value() || []).filter(a => empJobs.some(j => j.id === a.jobId));
    return { status: 200, body: buildResponse({ langInfo, text: `You have ${empJobs.length} posted job(s) and ${empApps.length} applicant(s). Opening Employer Dashboard.`, action: 'view_my_jobs', extra: { jobs: empJobs, applicantsCount: empApps.length, navigationUrl: '/employer/dashboard' } }) };
  }

  if (qLower.includes('admin stat') || qLower.includes('platform stat') || qLower.includes('how many users') || qLower.includes('pending employer') || qLower.includes('pending job')) {
    if (!user || user.role !== 'admin') return { status: 403, body: buildResponse({ langInfo, text: 'Access denied: Only Administrators can access platform stats.', action: 'forbidden' }) };
    const allUsers = db.get('users').value() || [];
    const allJobs = db.get('jobs').value() || [];
    const allApps = db.get('applications').value() || [];
    const pendingEmployers = allUsers.filter(u => u.role === 'employer' && !u.verifiedEmployer);
    const pendingJobs = allJobs.filter(j => j.status === 'pending');
    const msg = `Platform Summary: ${allUsers.length} users, ${allJobs.length} jobs, ${allApps.length} applications, ${pendingEmployers.length} pending employers, and ${pendingJobs.length} pending jobs.`;
    return { status: 200, body: buildResponse({ langInfo, text: msg, action: 'view_admin_stats', extra: { navigationUrl: '/admin' } }) };
  }

  // -----------------------------------------------------------
  // 13. LEARNING COURSES & QUIZZES
  // -----------------------------------------------------------
  if (aiHint?.intent === 'COURSES' || COURSE_KEYWORDS.some(k => qLower.includes(k))) {
    const allLessons = db.get('lessons').value() || [];
    const skillMatch = SKILLS_MAP.find(s => s.keywords.some(k => qLower.includes(k)));
    let matched = allLessons;
    if (qLower.includes('computer') || qLower.includes('react') || qLower.includes('software') || qLower.includes('coding') || qLower.includes('web')) {
      matched = allLessons.filter(l => /react|node|web|computer|software|excel|data|coding/i.test(`${l.skill || ''} ${l.title || ''} ${l.description || ''}`));
    } else if (skillMatch) {
      matched = allLessons.filter(l => `${l.skill || ''} ${l.title || ''}`.toLowerCase().includes(skillMatch.name.toLowerCase()));
    }
    const displayList = matched.length > 0 ? matched : allLessons;
    const msg = matched.length > 0
      ? pickMsg(lang, {
          en: `I found ${matched.length} matching course(s) in Learning. Opening the Learning section now.`,
          kn: `ಕಲಿಕೆ ವಿಭಾಗದಲ್ಲಿ ${matched.length} ಕೋರ್ಸ್‌ಗಳು ಸಿಕ್ಕಿವೆ. ಈಗ ತೆರೆಯುತ್ತಿದ್ದೇನೆ.`,
          kanglish: `Learning section alli ${matched.length} courses sikkive. Eega open madtiddini.`,
          hi: `लर्निंग सेक्शन में ${matched.length} कोर्स मिले हैं। अभी खोल रहा हूँ।`,
          hinglish: `Learning section mein ${matched.length} courses mile hain. Abhi open kar raha hoon.`
        })
      : pickMsg(lang, {
          en: `No exact match found for that topic, so I am showing all ${allLessons.length} available course(s) in Learning.`,
          kn: `ನಿಖರವಾದ ಕೋರ್ಸ್ ಸಿಗಲಿಲ್ಲ. ಲಭ್ಯವಿರುವ ಎಲ್ಲಾ ${allLessons.length} ಕೋರ್ಸ್‌ಗಳನ್ನು ತೋರಿಸುತ್ತಿದ್ದೇನೆ.`,
          hi: `सटीक कोर्स नहीं मिला, इसलिए सभी ${allLessons.length} उपलब्ध कोर्स दिखा रहा हूँ।`
        });
    return { status: 200, body: buildResponse({ langInfo, text: msg, action: 'courses_found', extra: { lessons: displayList, navigationUrl: '/learn' } }) };
  }

  // -----------------------------------------------------------
  // 14. APPLICATION STATUS
  // -----------------------------------------------------------
  if (aiHint?.intent === 'APPLICATION_STATUS' || qLower.includes('application status') || qLower.includes('my application') || qLower.includes('view application') || q.includes('ನನ್ನ ಅರ್ಜಿ') || q.includes('ಅರ್ಜಿ ಸ್ಥಿತಿ') || q.includes('मेरे आवेदन') || q.includes('आवेदन की स्थिति')) {
    if (!user) return { status: 200, body: buildResponse({ langInfo, text: pickMsg(lang, { en: 'Please log in to check your application status.', kn: 'ಅರ್ಜಿ ಸ್ಥಿತಿ ನೋಡಲು ಲಾಗ್ ಇನ್ ಆಗಿ.', hi: 'आवेदन की स्थिति देखने के लिए लॉगिन करें।' }), action: 'auth_required', extra: { navigationUrl: '/auth' } }) };
    const myApps = db.get('applications').filter({ seekerId: user.id }).value() || [];
    if (!myApps.length) {
      return { status: 200, body: buildResponse({ langInfo, text: pickMsg(lang, { en: 'You have not submitted any job applications yet.', kn: 'ನೀವು ಇನ್ನೂ ಯಾವುದೇ ಕೆಲಸಗಳಿಗೆ ಅರ್ಜಿ ಸಲ್ಲಿಸಿಲ್ಲ.', hi: 'आपने अभी तक किसी नौकरी के लिए आवेदन नहीं किया है।' }), action: 'view_applications', extra: { applicationsCount: 0, navigationUrl: '/applications' } }) };
    }
    const statusCounts = {};
    for (const a of myApps) statusCounts[a.status || 'Applied'] = (statusCounts[a.status || 'Applied'] || 0) + 1;
    const statusSummary = Object.entries(statusCounts).map(([s, c]) => `${c} ${s}`).join(', ');
    const msg = pickMsg(lang, {
      en: `You have ${myApps.length} application(s): ${statusSummary}. Opening Applications.`,
      kn: `ನಿಮಗೆ ${myApps.length} ಅರ್ಜಿಗಳಿವೆ: ${statusSummary}.`,
      kanglish: `Nimma ${myApps.length} applications ide: ${statusSummary}.`,
      hi: `आपके ${myApps.length} आवेदन हैं: ${statusSummary}।`,
      hinglish: `Aapke ${myApps.length} applications hain: ${statusSummary}.`
    });
    return { status: 200, body: buildResponse({ langInfo, text: msg, action: 'view_applications', extra: { applicationsCount: myApps.length, statusCounts, navigationUrl: '/applications' } }) };
  }

  // -----------------------------------------------------------
  // 15. OPEN PROFILE & UPDATE PHONE
  // -----------------------------------------------------------
  if (qLower.includes('change my phone') || qLower.includes('update phone') || qLower.includes('update my phone')) {
    const phoneMatch = qLower.match(/(\d{10})/);
    if (phoneMatch) {
      const pCtx = { type: 'profile_phone_update', phone: phoneMatch[1] };
      return { status: 200, body: buildResponse({ langInfo, text: `Update your phone number to ${phoneMatch[1]}? Say Yes to confirm or No to cancel.`, action: 'confirm_phone_update', extra: { pendingContext: pCtx, pendingAction: pCtx } }) };
    }
  }

  if (aiHint?.intent === 'OPEN_PROFILE' || qLower.includes('open my profile') || qLower.includes('show my profile') || qLower.includes('view profile') || qLower.includes('my profile') || q.includes('ನನ್ನ ಪ್ರೊಫೈಲ್') || q.includes('मेरा प्रोफाइल') || q.includes('मेरी प्रोफ़ाइल')) {
    if (!user) return { status: 200, body: buildResponse({ langInfo, text: pickMsg(lang, { en: 'Please log in to open your profile.', kn: 'ಪ್ರೊಫೈಲ್ ತೆರೆಯಲು ಲಾಗ್ ಇನ್ ಆಗಿ.', hi: 'प्रोफ़ाइल खोलने के लिए लॉगिन करें।' }), action: 'auth_required', extra: { navigationUrl: '/auth' } }) };
    const msg = pickMsg(lang, {
      en: `Opening your profile, ${user.name}. Role: ${user.role}, Area: ${user.area || 'Hubli-Dharwad'}, Trust Score: ${user.trustScore ?? 0}/100.`,
      kn: `ನಿಮ್ಮ ಪ್ರೊಫೈಲ್ ತೆರೆಯುತ್ತಿದ್ದೇನೆ, ${user.name}. ವಿಶ್ವಾಸಾರ್ಹತೆ ಅಂಕ: ${user.trustScore ?? 0}/100.`,
      kanglish: `Nimma profile open madtiddini, ${user.name}. Trust Score: ${user.trustScore ?? 0}/100.`,
      hi: `आपकी प्रोफ़ाइल खोल रहा हूँ, ${user.name}। ट्रस्ट स्कोर: ${user.trustScore ?? 0}/100।`,
      hinglish: `Aapka profile open kar raha hoon, ${user.name}. Trust Score: ${user.trustScore ?? 0}/100.`
    });
    return { status: 200, body: buildResponse({ langInfo, text: msg, action: 'view_profile', extra: { user: sanitizeUser(user), navigationUrl: '/profile' } }) };
  }

  // -----------------------------------------------------------
  // 16. APPLY / OPEN / EXPLAIN JOB (WITH CONTEXT)
  // -----------------------------------------------------------
  const allJobs = db.get('jobs').value() || [];
  const routeJobMatch = String(currentPath || '').match(/^\/jobs\/([^/?#]+)/i);
  const routeJob = routeJobMatch ? db.get('jobs').find({ id: decodeURIComponent(routeJobMatch[1]) }).value() : null;
  const explicitJobIdMatch = q.match(/job-[a-zA-Z0-9-]+/i);
  const explicitJob = explicitJobIdMatch ? db.get('jobs').find({ id: explicitJobIdMatch[0] }).value() : null;
  const ordinalIdx = parseOrdinalIndex(qLower);

  const wantsApply = aiHint?.intent === 'APPLY_JOB' ||
    qLower.includes('apply') || qLower.includes('submit') ||
    q.includes('ಅರ್ಜಿ') || q.includes('ಸಲ್ಲಿಸು') || q.includes('ಸಲ್ಲಿಸಿ') || q.includes('ಅಪ್ಲೈ') || q.includes('ಅಪ್ಲೆ') ||
    q.includes('आवेदन') || q.includes('अप्लाई') || q.includes('सबमिट');
  if (wantsApply) {
    if (!user) return { status: 200, body: buildResponse({ langInfo, text: pickMsg(lang, { en: 'Please log in before applying for a job.', kn: 'ಅರ್ಜಿ ಸಲ್ಲಿಸುವ ಮೊದಲು ಲಾಗ್ ಇನ್ ಆಗಿ.', hi: 'आवेदन करने से पहले लॉगिन करें।' }), action: 'auth_required', extra: { navigationUrl: '/auth' } }) };
    if (user.role !== 'seeker') return { status: 403, body: buildResponse({ langInfo, text: 'Only Youth / Job Seeker accounts can apply for jobs.', action: 'forbidden' }) };

    let targetJob = explicitJob;
    let userNamedASpecificJob = false;
    if (!targetJob) {
      const applySkill = extractSearchSkill(q, allJobs);
      const applyLoc = parseLocation(q);
      if (applySkill) {
        userNamedASpecificJob = true;
        const matches = filterJobs(allJobs, { searchSkill: applySkill, locObj: applyLoc });
        if (matches.length > 0) {
          targetJob = matches[ordinalIdx >= 0 ? ordinalIdx : 0] || matches[0];
        } else {
          // Do NOT fall back to an older unrelated job when the user asked for a specific job!
          const notFoundMsg = pickMsg(lang, {
            en: `I couldn't find an open ${applySkill} job${applyLoc ? ` in ${applyLoc.label}` : ''}. Please check the job name and try again.`,
            kn: `${applyLoc ? `${applyLoc.label} ನಲ್ಲಿ ` : ''}ಯಾವುದೇ ತೆರೆದ ${applySkill} ಕೆಲಸ ಸಿಗಲಿಲ್ಲ. ದಯವಿಟ್ಟು ಕೆಲಸದ ಹೆಸರನ್ನು ಪರಿಶೀಲಿಸಿ ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.`,
            kanglish: `${applyLoc ? `${applyLoc.label} alli ` : ''}yaava ${applySkill} job sigalla. Please job name check madi.`,
            hi: `${applyLoc ? `${applyLoc.label} में ` : ''}कोई खुली ${applySkill} नौकरी नहीं मिली। कृपया नौकरी का नाम जांचकर फिर कोशिश करें।`,
            hinglish: `${applyLoc ? `${applyLoc.label} mein ` : ''}koi open ${applySkill} job nahi mili. Please job name check karein.`
          });
          return { status: 200, body: buildResponse({ langInfo, text: notFoundMsg, action: 'job_not_found', extra: { pendingAction: null } }) };
        }
      } else {
        // Also try matching distinctive job-title tokens from DB directly (e.g. "web design", "office cleaner", "tax")
        const directMatches = allJobs.filter(j => {
          if (!j || j.status === 'rejected' || j.status === 'closed') return false;
          const tLower = String(j.title || '').toLowerCase();
          const tokens = tLower.split(/[^a-z0-9]+/).filter(w => w.length >= 4 && !['need', 'jobs', 'work', 'this', 'that', 'with', 'from', 'full', 'time', 'senior', 'master', 'urgent', 'certified', 'commercial', 'residential'].includes(w));
          return tokens.some(tok => hasWord(qLower, [tok]));
        });
        if (directMatches.length > 0) {
          userNamedASpecificJob = true;
          targetJob = directMatches[ordinalIdx >= 0 ? ordinalIdx : 0] || directMatches[0];
        } else if (ordinalIdx >= 0 && Array.isArray(conversationContext.lastJobResults) && conversationContext.lastJobResults[ordinalIdx]) {
          targetJob = conversationContext.lastJobResults[ordinalIdx];
        } else if (routeJob) {
          // User is currently viewing this job page (/jobs/:id) manually or via voice!
          targetJob = routeJob;
        } else {
          // Check if the user actually named a different specific job (not a pronoun like "it"/"this"/"first")
          const genericApplyWords = new Set([
            'apply', 'submit', 'for', 'the', 'this', 'that', 'it', 'now', 'please', 'pls', 'job', 'jobs',
            'work', 'role', 'position', 'vacancy', 'post', 'opening', 'one', 'first', 'second', 'third',
            'here', 'me', 'my', 'to', 'in', 'on', 'at', 'ge', 'madu', 'maadu', 'karo', 'kar', 'kardo',
            'sir', 'boss', 'bhai', 'yes', 'ok', 'okay', 'same', 'above', 'selected', 'opened', 'open'
          ]);
          const remainingWords = (qLower.match(/[a-z]{3,}/g) || []).filter(w => !genericApplyWords.has(w));
          const hasUnmatchedKannadaOrHindi = /[\u0C80-\u0CFF\u0900-\u097F]{3,}/.test(
            q.replace(/ಅರ್ಜಿ|ಸಲ್ಲಿಸಿ|ಸಲ್ಲಿಸು|ಹಾಕಿ|ಹಾಕು|ಅಪ್ಲೈ|ಅಪ್ಲೆ|ಕೆಲಸಕ್ಕೆ|ಕೆಲಸ|ಜಾಬ್‌ಗೆ|ಜಾಬ್|ಇದಕ್ಕೆ|ಮೊದಲನೇ|ಮೊದಲ|ಹೌದು|ಸರಿ|ಆದರೆ|ದಯವಿಟ್ಟು|ನನಗೆ|ನನ್ನ|आवेदन|अप्लाई|सबमिट|नौकरी|काम|इस|यह|पहली|पहला|हाँ|हां|कृपया|मुझे/g, '')
          );

          if (remainingWords.length > 0 || hasUnmatchedKannadaOrHindi) {
            const requestedLabel = remainingWords.join(' ') || q;
            const notFoundMsg = pickMsg(lang, {
              en: `I couldn't find an open job matching "${requestedLabel}". Please check the job title and try again.`,
              kn: `"${requestedLabel}" ಗೆ ಹೊಂದುವ ಯಾವುದೇ ತೆರೆದ ಕೆಲಸ ಸಿಗಲಿಲ್ಲ. ದಯವಿಟ್ಟು ಕೆಲಸದ ಹೆಸರನ್ನು ಪರಿಶೀಲಿಸಿ ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.`,
              kanglish: `"${requestedLabel}" ge match ago open job sigalla. Please job hesaru check madi.`,
              hi: `"${requestedLabel}" से मेल खाने वाली कोई खुली नौकरी नहीं मिली। कृपया नाम जांचकर फिर कोशिश करें।`,
              hinglish: `"${requestedLabel}" se match karne wali koi open job nahi mili. Please job name check karein.`
            });
            return { status: 200, body: buildResponse({ langInfo, text: notFoundMsg, action: 'job_not_found', extra: { pendingAction: null } }) };
          }

          targetJob = conversationContext.lastSelectedJob || (Array.isArray(conversationContext.lastJobResults) && conversationContext.lastJobResults[0]) || null;
        }
      }
    }
    if (!targetJob) {
      return { status: 200, body: buildResponse({ langInfo, text: pickMsg(lang, { en: 'Please tell me which job you want to apply for, or search for jobs first.', kn: 'ಯಾವ ಕೆಲಸಕ್ಕೆ ಅರ್ಜಿ ಸಲ್ಲಿಸಬೇಕು ಎಂದು ತಿಳಿಸಿ, ಅಥವಾ ಮೊದಲು ಕೆಲಸ ಹುಡುಕಿ.', hi: 'कृपया बताएं कि आप किस नौकरी के लिए आवेदन करना चाहते हैं।' }), action: 'info' }) };
    }
    const already = db.get('applications').find({ jobId: targetJob.id, seekerId: user.id }).value();
    if (already) {
      return {
        status: 200,
        body: buildResponse({
          langInfo,
          text: pickMsg(lang, {
            en: `You have already applied for "${targetJob.title}". Please mention a different job name if you want to apply for another one.`,
            kn: `ನೀವು ಈಗಾಗಲೇ "${targetJob.title}" ಕೆಲಸಕ್ಕೆ ಅರ್ಜಿ ಸಲ್ಲಿಸಿದ್ದೀರಿ. ಬೇರೆ ಕೆಲಸಕ್ಕೆ ಅರ್ಜಿ ಸಲ್ಲಿಸಲು ಆ ಕೆಲಸದ ಹೆಸರನ್ನು ಹೇಳಿ.`,
            kanglish: `Neevu already "${targetJob.title}" job ge apply madidira. Bere job apply madalu aa job hesaru heli.`,
            hi: `आप पहले ही "${targetJob.title}" के लिए आवेदन कर चुके हैं। दूसरी नौकरी के लिए उसका नाम बताएं।`,
            hinglish: `Aap pehle hi "${targetJob.title}" ke liye apply kar chuke hain. Doosri job ke liye uska naam bolein.`
          }),
          action: 'already_applied',
          extra: {
            pendingAction: null,
            ...(userNamedASpecificJob ? { conversationContext: { ...conversationContext, lastSelectedJob: targetJob } } : {})
          }
        })
      };
    }
    const empObj = db.get('users').find({ id: targetJob.employerId }).value();
    const companyName = empObj ? (empObj.companyName || empObj.name) : (targetJob.employerName || 'Verified Employer');
    const pCtx = { type: 'job_apply', jobId: targetJob.id, jobTitle: targetJob.title, companyName };
    return {
      status: 200,
      body: buildResponse({
        langInfo,
        text: pickMsg(lang, {
          en: `Do you want me to apply for "${targetJob.title}" at ${companyName}? Say Yes to confirm or No to cancel.`,
          kn: `${companyName} ನಲ್ಲಿ "${targetJob.title}" ಕೆಲಸಕ್ಕೆ ಅರ್ಜಿ ಸಲ್ಲಿಸಬೇಕೇ? ಹೌದು ಅಥವಾ ಇಲ್ಲ ಎಂದು ಹೇಳಿ.`,
          kanglish: `${companyName} alli "${targetJob.title}" job ge apply madabeka? Yes athva No heli.`,
          hi: `क्या आप ${companyName} में "${targetJob.title}" के लिए आवेदन करना चाहते हैं? हाँ या नहीं बोलें।`,
          hinglish: `Kya main ${companyName} mein "${targetJob.title}" job ke liye apply karoon? Yes ya No bolein.`
        }),
        action: 'confirm_job_application',
        extra: { pendingContext: pCtx, pendingAction: pCtx, conversationContext: { ...conversationContext, lastSelectedJob: targetJob } }
      })
    };
  }

  const wantsExplainOrOpen = aiHint?.intent === 'OPEN_JOB' || qLower.includes('explain job') || qLower.includes('open the') ||
    qLower.includes('open first') || qLower.includes('open second') || qLower.includes('open third') || qLower.includes('open it') ||
    qLower.includes('first one') || qLower.includes('first job') || qLower.includes('second job') || qLower.includes('tell me about') || qLower.includes('read description') || qLower.includes('job details');

  if (wantsExplainOrOpen) {
    let targetJob = explicitJob;
    if (!targetJob && Array.isArray(conversationContext.lastJobResults) && conversationContext.lastJobResults.length > 0) {
      targetJob = conversationContext.lastJobResults[ordinalIdx >= 0 ? ordinalIdx : 0] || conversationContext.lastJobResults[0];
    }
    if (!targetJob && routeJob) targetJob = routeJob;
    if (!targetJob) targetJob = conversationContext.lastSelectedJob || allJobs[0] || null;
    if (targetJob) {
      const empObj = db.get('users').find({ id: targetJob.employerId }).value();
      const empName = empObj ? (empObj.companyName || empObj.name) : (targetJob.employerName || 'Verified Employer');
      const payText = formatJobPay(targetJob);
      const msg = pickMsg(lang, {
        en: `${targetJob.title} at ${empName} in ${targetJob.area || 'Hubli'}. Pay: ${payText}. ${targetJob.description || ''}`.trim(),
        kn: `${targetJob.area || 'Hubli'} ನಲ್ಲಿ ${empName} ಕಂಪನಿಯ ${targetJob.title}. ವೇತನ: ${payText}.`,
        kanglish: `${targetJob.area || 'Hubli'} alli ${empName} company ${targetJob.title} job ide. Pay: ${payText}.`,
        hi: `${targetJob.area || 'Hubli'} में ${empName} की ${targetJob.title} नौकरी। वेतन: ${payText}।`,
        hinglish: `${targetJob.area || 'Hubli'} mein ${empName} ki ${targetJob.title} job hai. Pay: ${payText}.`
      });
      return {
        status: 200,
        body: buildResponse({
          langInfo,
          text: msg,
          action: 'explained_job',
          extra: { job: targetJob, navigationUrl: `/jobs/${targetJob.id}`, conversationContext: { ...conversationContext, lastSelectedJob: targetJob } }
        })
      };
    }
  }

  // -----------------------------------------------------------
  // 17. SEARCH & FILTER JOBS (supports category, urgent, womenOnly, area)
  // -----------------------------------------------------------
  const locObj = parseLocation(q) || (aiHint?.location ? parseLocation(aiHint.location) : null);
  const category = extractCategoryFilter(q);
  const urgentOnly = qLower.includes('urgent');
  const womenOnly = qLower.includes('women only') || qLower.includes('women job') || qLower.includes('female job');

  const isFilterFollowUp = (
    (qLower.includes('only') || qLower.includes('filter') || qLower.includes('sirf') || q.includes('ಮಾತ್ರ') || q.includes('सिर्फ')) &&
    (locObj || category || urgentOnly || womenOnly) &&
    (conversationContext.lastIntent === 'SEARCH_JOBS' || Array.isArray(conversationContext.lastJobResults))
  );

  const hasJobSearchKeyword = aiHint?.intent === 'SEARCH_JOBS' || aiHint?.intent === 'FILTER_JOBS' ||
    qLower.includes('find') || qLower.includes('job') || qLower.includes('jobs') || qLower.includes('search') ||
    qLower.includes('show') || qLower.includes('matching') || qLower.includes('near me') ||
    qLower.includes('kelsa') || qLower.includes('kelasa') || qLower.includes('huduku') || qLower.includes('torsi') ||
    qLower.includes('naukri') || qLower.includes('nokri') || qLower.includes('kaam') || qLower.includes('dikhao') || qLower.includes('dhundo') ||
    q.includes('ಕೆಲಸ') || q.includes('ಹುಡುಕು') || q.includes('ತೋರಿಸು') || q.includes('ನೌಕರಿ') ||
    q.includes('नौकरी') || q.includes('ढूंढो') || q.includes('दिखाओ') || q.includes('काम');

  if (hasJobSearchKeyword || isFilterFollowUp || locObj || category || urgentOnly || womenOnly) {
    let searchSkill = '';
    if (qLower.includes('match my skills') || qLower.includes('matching my skills')) {
      searchSkill = user ? (user.primarySkill || (user.skills && user.skills[0]) || '') : '';
    } else if (isFilterFollowUp) {
      searchSkill = conversationContext.searchSkill || '';
    } else {
      searchSkill = extractSearchSkill(q, allJobs) || (aiHint?.skill ? String(aiHint.skill) : '');
    }

    const filtered = filterJobs(allJobs, { searchSkill, locObj, category, urgentOnly, womenOnly });
    const params = new URLSearchParams();
    if (searchSkill) params.set('q', searchSkill);
    if (locObj) params.set('area', locObj.label);
    if (category) params.set('category', category);
    if (urgentOnly) params.set('urgent', 'true');
    if (womenOnly) params.set('womenOnly', 'true');
    const navUrl = params.toString() ? `/jobs?${params.toString()}` : '/jobs';

    const locLabel = locObj ? locObj.label : '';
    if (!filtered.length) {
      const noMsg = pickMsg(lang, {
        en: `I couldn't find any matching ${searchSkill} jobs${locLabel ? ` in ${locLabel}` : ''} right now.`,
        kn: `${locLabel ? `${locLabel} ನಲ್ಲಿ ` : ''}ಯಾವುದೇ ${searchSkill} ಕೆಲಸಗಳು ಈಗ ಲಭ್ಯವಿಲ್ಲ.`,
        kanglish: `${locLabel ? `${locLabel} alli ` : ''}yaava ${searchSkill} jobs sigalla.`,
        hi: `${locLabel ? `${locLabel} में ` : ''}कोई ${searchSkill} नौकरी अभी उपलब्ध नहीं है।`,
        hinglish: `${locLabel ? `${locLabel} mein ` : ''}koi ${searchSkill} jobs abhi nahi mili.`
      });
      return {
        status: 200,
        body: buildResponse({
          langInfo,
          text: noMsg,
          action: 'jobs_found',
          extra: { jobs: [], totalFound: 0, navigationUrl: navUrl, conversationContext: { lastIntent: 'SEARCH_JOBS', lastJobResults: [], lastSelectedJob: null, searchSkill, searchLocation: locLabel } }
        })
      };
    }

    const firstJob = filtered[0];
    const msg = pickMsg(lang, {
      en: `I found ${filtered.length} ${searchSkill ? searchSkill + ' ' : ''}job(s)${locLabel ? ` in ${locLabel}` : ''}. Showing them on your screen. First one: ${firstJob.title} (${formatJobPay(firstJob)}).`,
      kn: `ಖಂಡಿತ! ${locLabel ? `${locLabel} ನಲ್ಲಿ ` : ''}ನಿಮಗಾಗಿ ${filtered.length} ${searchSkill ? searchSkill + ' ' : ''}ಕೆಲಸಗಳು ಸಿಕ್ಕಿವೆ. ಮೊದಲನೆಯದು ${firstJob.title}.`,
      kanglish: `Khanditha! ${locLabel ? `${locLabel} alli ` : ''}${filtered.length} ${searchSkill ? searchSkill + ' ' : ''}jobs sikkive. Screen mele toristiddini. Modalaneyadu ${firstJob.title}.`,
      hi: `बिल्कुल! मुझे ${locLabel ? `${locLabel} में ` : ''}${filtered.length} ${searchSkill ? searchSkill + ' ' : ''}नौकरियां मिली हैं। पहली है ${firstJob.title}।`,
      hinglish: `Bilkul! Mujhe ${locLabel ? `${locLabel} mein ` : ''}${filtered.length} ${searchSkill ? searchSkill + ' ' : ''}jobs mili hain. Screen par dikha raha hoon. Pehli hai ${firstJob.title}.`
    });
    return {
      status: 200,
      body: buildResponse({
        langInfo,
        text: msg,
        action: 'jobs_found',
        extra: {
          jobs: filtered.slice(0, 10),
          totalFound: filtered.length,
          navigationUrl: navUrl,
          conversationContext: { lastIntent: 'SEARCH_JOBS', lastJobResults: filtered.slice(0, 10), lastSelectedJob: firstJob, searchSkill, searchLocation: locLabel }
        }
      })
    };
  }

  // -----------------------------------------------------------
  // 18. VOICE PROFILE UPDATE (skill / experience)
  // -----------------------------------------------------------
  if (qLower.includes('i am') || qLower.includes('my skill') || qLower.includes('experience') || q.includes('ಅನುಭವ') || q.includes('अनुभव')) {
    const { primarySkill, expYears } = parseWorkerVoiceProfile(q);
    const detectedSkill = primarySkill || (user ? user.primarySkill : '') || 'Skilled Worker';
    const pCtx = { type: 'profile_save', primarySkill: detectedSkill, expYears };
    return {
      status: 200,
      body: buildResponse({
        langInfo,
        text: pickMsg(lang, {
          en: `I understood: ${detectedSkill}, ${expYears} years experience. Should I save this to your profile? (Yes / No)`,
          kn: `ನಾನು ಅರ್ಥಮಾಡಿಕೊಂಡಿದ್ದೇನೆ: ${detectedSkill}, ${expYears} ವರ್ಷಗಳ ಅನುಭವ. ಇದನ್ನು ಉಳಿಸಬೇಕೇ? (ಹೌದು / ಇಲ್ಲ)`,
          hi: `मैंने समझा: ${detectedSkill}, ${expYears} साल का अनुभव। क्या मैं इसे सहेजूं? (हाँ / नहीं)`
        }),
        action: 'confirm_profile_creation',
        extra: { pendingContext: pCtx, pendingAction: pCtx }
      })
    };
  }

  // -----------------------------------------------------------
  // 19. DEFAULT FRIENDLY GUIDE
  // -----------------------------------------------------------
  const fallback = pickMsg(lang, {
    en: 'I can operate SkillBridge for you! Try saying: "Show me Data Entry jobs", "Open my Skill Passport", "Turn on Available Now", "Open messages", "Show computer courses", "Check my Trust Score", or "Help".',
    kn: 'ನಾನು ನಿಮಗಾಗಿ ಸ್ಕಿಲ್‌ಬ್ರಿಡ್ಜ್ ನಡೆಸಬಲ್ಲೆ! "ಎಲೆಕ್ಟ್ರಿಷಿಯನ್ ಕೆಲಸ ಹುಡುಕು", "ನನ್ನ ಕೌಶಲ್ಯ ಪಾಸ್‌ಪೋರ್ಟ್", "ನನ್ನ ಅರ್ಜಿ ಸ್ಥಿತಿ", "ನನ್ನ ವಿಶ್ವಾಸಾರ್ಹತೆ ಅಂಕ", ಅಥವಾ "ಸಹಾಯ" ಎಂದು ಹೇಳಿ.',
    kanglish: 'Naanu SkillBridge operate madtini! "Hubli alli data entry jobs huduku", "My Skill Passport", "Open messages", "My Trust Score" heli.',
    hi: 'मैं स्किलब्रिज चला सकता हूँ! बोलें: "डेटा एंट्री जॉब दिखाओ", "मेरा स्किल पासपोर्ट खोलो", "मेरे आवेदन", "संदेश खोलो", या "मेरा ट्रस्ट स्कोर"।',
    hinglish: 'Main SkillBridge operate kar sakta hoon! Boliye: "Mujhe data entry jobs dikhao", "Skill Passport kholo", "Open messages", ya "My Trust Score".'
  });

  return { status: 200, body: buildResponse({ langInfo, text: fallback, action: 'general_assistant' }) };
}

module.exports = {
  detectLanguage,
  getAiMode,
  processVoiceCommand
};
